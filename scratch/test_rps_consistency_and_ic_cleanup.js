/**
 * scratch/test_rps_consistency_and_ic_cleanup.js
 *
 * Regression Test Suite:
 *   1. Single-source Effective RPS (Calc.getEffectiveRawRustRateLog / Calc.getEffectiveRustPerSecLog)
 *      - Pre-Cryst Post-BI softcap alignment with produce(1.0)
 *      - Pre-BI cap (!isInfinityBroken && pointsLog >= 308.25 -> -Infinity)
 *      - Paused state (window.debugSpeed === 0 -> -Infinity)
 *      - Crystal Trials: CT3 uses T5 (id 4) instead of T1 (id 0), CT1/CT3/CT4 reflect compression, CT2 unaffected
 *   2. UI RPS single-source & IC6 card cleanup
 *      - ui/ui_templates.js and ui/ui_manager.js use Calc.getEffectiveRustPerSecLog()
 *      - uiManager.updateChallengeUI omits .precision-panel / 精密クランチ設定 on IC6 Lv.5+, keeping .level-adjustment-block
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  [PASS] ${name}`);
        passed++;
    } catch (err) {
        console.error(`  [FAIL] ${name}`);
        console.error(`         ${err.message}`);
        failed++;
    }
}

// --- Lightweight DOM Mock ---
function createMockElement(tag = 'div') {
    const classes = new Set();
    const children = [];
    const el = {
        tagName: tag.toUpperCase(),
        style: {},
        textContent: '',
        innerHTML: '',
        value: '',
        children,
        classList: {
            add: (c) => classes.add(c),
            remove: (c) => classes.delete(c),
            toggle: (c, force) => (force ? classes.add(c) : classes.delete(c)),
            contains: (c) => classes.has(c)
        },
        setAttribute: () => {},
        removeAttribute: () => {},
        addEventListener: () => {},
        appendChild: (child) => { children.push(child); return child; },
        querySelector: () => null,
        querySelectorAll: () => []
    };
    return el;
}

const domById = {};
global.window = global;
global.debugSpeed = 1;
global.document = {
    body: createMockElement('body'),
    getElementById: (id) => {
        if (!domById[id]) domById[id] = createMockElement('div');
        return domById[id];
    },
    createElement: (tag) => createMockElement(tag),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.location = { reload: () => {} };

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

let currentSimTime = 1700000000000;
Date.now = () => currentSimTime;

const loadScript = (relativePath) => {
    const fullPath = path.join(ROOT, relativePath);
    let code = fs.readFileSync(fullPath, 'utf8');
    if (relativePath.includes('state_manager.js')) {
        code = code
            .replace('const createInitialState = () => ({', 'global.createInitialState = () => ({')
            .replace('window.stateManager = stateManager;', 'stateManager.createInitialState = createInitialState; window.stateManager = stateManager;');
    }
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');
loadScript('ui/ui_formatter.js');
loadScript('ui/ui_templates.js');
loadScript('ui/ui_manager.js');

function resetState() {
    const baseCosts = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
    global.state = stateManager.createInitialState();
    state.dimensions = baseCosts.map((c, i) => ({
        id: i,
        name: `T${i + 1}`,
        countLog: new Decimal(-Infinity),
        bought: 0,
        costLog: new Decimal(Math.log10(c)),
        baseProduction: 1
    }));
    global.debugSpeed = 1;
}

console.log('=== RPS Consistency & IC6 Cleanup Regression Tests ===');

// ------------------------------------------------------------------
// 1. Pre-Cryst Post-BI softcap consistency
// ------------------------------------------------------------------
test('Pre-Cryst Post-BI: effective RPS matches applyPreCrystRustRateSoftcap (not raw e462) and produce(1.0) increases Rust', () => {
    resetState();
    state.crystallizationCount = 0;
    state.isInfinityBroken = true;
    state.infinityPointsLog = new Decimal(6.5);
    state.pointsLog = new Decimal(355);
    state.dimensions[0].countLog = new Decimal(520);
    state.dimensions[0].bought = 1;

    const rawRateLog = Decimal.add(state.dimensions[0].countLog, Math.log10(state.dimensions[0].baseProduction || 1))
        .add(gameLogic.getDimMultLog(0));
    const expectedSoftcapped = Calc.applyPreCrystRustRateSoftcap(rawRateLog);
    const effRps = Calc.getEffectiveRustPerSecLog();

    assert.ok(rawRateLog.toNumber() >= 462, `Raw rate should be >= 462, got ${rawRateLog.toNumber()}`);
    assert.ok(effRps.toNumber() < 400, `Effective RPS must be softcapped (< 400), got ${effRps.toNumber()}`);
    assert.ok(Math.abs(effRps.toNumber() - expectedSoftcapped.toNumber()) < 1e-9,
        `Effective RPS (${effRps.toNumber()}) should match applyPreCrystRustRateSoftcap (${expectedSoftcapped.toNumber()})`);

    // Because effectiveRPS > pointsLog (355), running produce(1.0) must strictly increase pointsLog to match
    assert.ok(effRps.toNumber() > state.pointsLog.toNumber(), 'Setup: effectiveRPS > pointsLog');
    const expectedAfter1s = addLog(state.pointsLog, effRps);
    gameLogic.produce(1.0);
    assert.ok(state.pointsLog.toNumber() > 355, `pointsLog must strictly increase, got ${state.pointsLog.toNumber()}`);
    assert.ok(Math.abs(state.pointsLog.toNumber() - expectedAfter1s.toNumber()) < 1e-6,
        `pointsLog after 1s (${state.pointsLog.toNumber()}) should match addLog(355, effRps) (${expectedAfter1s.toNumber()})`);

    // Even when pointsLog === effRps, 1s of produce strictly increases pointsLog by ~log10(2)
    const beforeEq = state.pointsLog.toNumber();
    const effAtEq = Calc.getEffectiveRustPerSecLog().toNumber();
    state.pointsLog = new Decimal(effAtEq);
    gameLogic.produce(1.0);
    assert.ok(state.pointsLog.toNumber() > effAtEq + 0.29,
        `When pointsLog === effRps, produce(1.0) should increase pointsLog by ~0.301, got delta=${state.pointsLog.toNumber() - effAtEq}`);
    assert.ok(beforeEq > 355);
});

// ------------------------------------------------------------------
// 2. Pre-BI cap & paused debugSpeed === 0
// ------------------------------------------------------------------
test('Pre-BI cap: !isInfinityBroken && pointsLog >= 308.25 returns -Infinity effective RPS', () => {
    resetState();
    state.isInfinityBroken = false;
    state.pointsLog = new Decimal(308.25);
    state.dimensions[0].countLog = new Decimal(100);

    const effRps = Calc.getEffectiveRustPerSecLog();
    assert.strictEqual(effRps.toNumber(), -Infinity, `Expected -Infinity at Pre-BI cap, got ${effRps.toNumber()}`);

    // Below cap should return positive RPS
    state.pointsLog = new Decimal(100);
    const belowCapRps = Calc.getEffectiveRustPerSecLog();
    assert.ok(belowCapRps.toNumber() >= 100, `Expected >= 100 below Pre-BI cap, got ${belowCapRps.toNumber()}`);
});

test('Paused state: window.debugSpeed === 0 returns -Infinity effective RPS', () => {
    resetState();
    state.pointsLog = new Decimal(50);
    state.dimensions[0].countLog = new Decimal(50);
    global.debugSpeed = 0;

    const effRps = Calc.getEffectiveRustPerSecLog();
    assert.strictEqual(effRps.toNumber(), -Infinity, `Expected -Infinity when debugSpeed === 0, got ${effRps.toNumber()}`);
    global.debugSpeed = 1;
});

// ------------------------------------------------------------------
// 3. Crystal Trial constraints (CT1, CT2, CT3, CT4)
// ------------------------------------------------------------------
test('CT3 uses T5 (id 4) instead of T1 (id 0) and reflects trial compression', () => {
    resetState();
    state.crystallizationCount = 1;
    state.isInfinityBroken = true;
    state.activeCrystalTrial = 3;
    state.pointsLog = new Decimal(600);
    state.trialRawPointsLog = new Decimal(600);

    // T1 active count should be ignored in CT3 when T5 is empty
    state.dimensions[0].countLog = new Decimal(500);
    state.dimensions[4].countLog = new Decimal(-Infinity);
    assert.strictEqual(Calc.getEffectiveRawRustRateLog().toNumber(), -Infinity, 'CT3 should ignore T1 when T5 is 0');
    assert.strictEqual(Calc.getEffectiveRustPerSecLog().toNumber(), -Infinity, 'CT3 displayed RPS should be -Infinity when T5 is 0');

    // Give T5 count e2150 -> raw rate >= 2000, compressed displayed RPS must be much lower than raw rate
    state.dimensions[4].countLog = new Decimal(2150);
    const rawEff = Calc.getEffectiveRawRustRateLog();
    const dispEff = Calc.getEffectiveRustPerSecLog();
    const expectedCompressed = Calc.applyTrialLogCompression(addLog(state.trialRawPointsLog, rawEff), 3);
    const expectedDisp = subLog(expectedCompressed, state.pointsLog);

    assert.ok(rawEff.toNumber() >= 2000, `CT3 raw rate from T5 should be >= 2000, got ${rawEff.toNumber()}`);
    assert.ok(dispEff.toNumber() < rawEff.toNumber() - 500,
        `CT3 displayed RPS (${dispEff.toNumber()}) must reflect compression and be << raw (${rawEff.toNumber()})`);
    assert.ok(Math.abs(dispEff.toNumber() - expectedDisp.toNumber()) < 1e-9,
        `CT3 displayed RPS (${dispEff.toNumber()}) should match 1s compressed delta (${expectedDisp.toNumber()})`);
});

test('CT1 and CT4 displayed RPS reflects trial compression (never inflated raw RPS)', () => {
    for (const [trialId, rawStart, t1Count] of [[1, 200, 600], [4, 700, 2500]]) {
        resetState();
        state.crystallizationCount = 1;
        state.isInfinityBroken = true;
        state.activeCrystalTrial = trialId;
        state.trialRawPointsLog = new Decimal(rawStart);
        state.pointsLog = Calc.applyTrialLogCompression(state.trialRawPointsLog, trialId);
        state.dimensions[0].countLog = new Decimal(t1Count);

        const rawEff = Calc.getEffectiveRawRustRateLog();
        const dispEff = Calc.getEffectiveRustPerSecLog();
        assert.ok(dispEff.toNumber() < rawEff.toNumber() - 100,
            `CT${trialId} displayed RPS (${dispEff.toNumber()}) must be compressed below raw (${rawEff.toNumber()})`);

        // Compare against actual 1s produce() delta
        const before = Decimal.fromValue_noAlloc(state.pointsLog);
        gameLogic.produce(1.0);
        const actualDelta = subLog(state.pointsLog, before);
        assert.ok(Math.abs(dispEff.toNumber() - actualDelta.toNumber()) < 1e-6,
            `CT${trialId} displayed RPS (${dispEff.toNumber()}) should match actual 1s produce() delta (${actualDelta.toNumber()})`);
    }
});

test('CT2 (uncompressed trial) returns normal positive effective RPS', () => {
    resetState();
    state.crystallizationCount = 1;
    state.isInfinityBroken = true;
    state.activeCrystalTrial = 2;
    state.trialRawPointsLog = new Decimal(200);
    state.pointsLog = new Decimal(200);
    state.dimensions[0].countLog = new Decimal(100);

    const rawEff = Calc.getEffectiveRawRustRateLog();
    const effRps = Calc.getEffectiveRustPerSecLog();
    assert.ok(effRps.toNumber() > 50, `CT2 should return positive effRateLog (> 50), got ${effRps.toNumber()}`);
    assert.ok(Math.abs(effRps.toNumber() - rawEff.toNumber()) < 1e-9,
        `CT2 displayed RPS (${effRps.toNumber()}) should equal raw effective rate (${rawEff.toNumber()})`);
});

// ------------------------------------------------------------------
// 4. IC6 Card Cleanup & UI Single-Source Check
// ------------------------------------------------------------------
test('uiManager.updateChallengeUI removes .precision-panel / 精密クランチ設定 from IC6 while keeping .level-adjustment-block', () => {
    resetState();
    state.challengeLevels = { 6: 5 };
    state.challengeMaxLevels = { 6: 5 };
    state.achievements = Array.from({ length: 40 }, (_, i) => `ach_${i}`);

    const challengeList = createMockElement('div');
    uiManager.elements = uiManager.elements || {};
    uiManager.elements.challengeList = challengeList;

    uiManager.updateChallengeUI(true);

    assert.ok(challengeList.children.length > 0, 'Challenge cards should be rendered');
    const combinedHtml = challengeList.children.map(c => c.innerHTML).join('\n');
    assert.ok(!combinedHtml.includes('precision-panel'), 'IC6 card must NOT render .precision-panel');
    assert.ok(!combinedHtml.includes('精密クランチ設定'), 'IC6 card must NOT render 精密クランチ設定');
    assert.ok(combinedHtml.includes('level-adjustment-block'), 'Challenge cards must keep .level-adjustment-block');
    assert.ok(combinedHtml.includes('id="ch-down-6"') && combinedHtml.includes('id="ch-up-6"'),
        'IC6 card must keep Lv adjustment buttons (ch-down-6 / ch-up-6)');
});

test('RPS includes steam boost and self-clicks and stops at the pre-BI cap', () => {
    resetState();
    state.dimensions[0].countLog = new Decimal(2);
    state.reactorSteamBoostTimer = 5;
    const steamRps = Calc.getEffectiveRustPerSecLog();
    const initial = state.pointsLog;
    for (let i = 0; i < 20; i++) gameLogic.produce(0.05);
    assert.ok(Math.abs(steamRps.toNumber() - Math.log10(150)) < 1e-10);
    assert.ok(Math.abs(steamRps.toNumber() - subLog(state.pointsLog, initial).toNumber()) < 1e-10);

    resetState();
    state.crystallizationCount = 1;
    state.exhibitionSlots = ['sc_scraper'];
    state.reactorSteamBoostTimer = 5;
    const before = state.pointsLog;
    const displayed = Calc.getEffectiveRustRates();
    for (let i = 0; i < 20; i++) gameLogic.produce(0.05);
    const actual = subLog(state.pointsLog, before);
    assert.ok(Math.abs(displayed.total.toNumber() - actual.toNumber()) < 1e-10);
    assert.ok(Math.abs(displayed.autoClick.toNumber() - Math.log10(15)) < 1e-10);

    state.pointsLog = new Decimal(308.25);
    const capped = Calc.getEffectiveRustRates();
    assert.strictEqual(capped.total.toNumber(), -Infinity);
    assert.strictEqual(capped.autoClick.toNumber(), -Infinity);
    const statusLine = createMockElement();
    const previousElements = uiManager.elements;
    uiManager.elements = { dynamicStatusLine: statusLine, pointDisplay: createMockElement() };
    try {
        uiManager.updateUIHeader('Scientific');
        assert.ok(statusLine.textContent.includes('RPS): 0.00'));
        assert.ok(!statusLine.textContent.includes('自動クリック'));
    } finally {
        uiManager.elements = previousElements;
    }
});

test('Japanese notation uses regular units through Muryotaisu and Kegon thereafter', () => {
    resetState();
    const format = (log) => formatLog(new Decimal(log), 'JapaneseKegon');
    assert.strictEqual(format(12), '1.00兆');
    assert.strictEqual(format(68), '1.00無量大数');
    assert.strictEqual(format(80), '1.00兆 無量大数');
    assert.strictEqual(format(111), '1000.00正 無量大数');
    assert.strictEqual(format(108 + Math.log10(9999.999)), '1.00矜羯羅');
    assert.strictEqual(format(112), '1.00矜羯羅');
    assert.strictEqual(format(124), '1.00兆 矜羯羅');
    assert.strictEqual(format(224), '1.00阿伽羅');
    for (const log of [-40, 308.25, 4000, 500000, '1e40']) {
        assert.doesNotMatch(format(log), /[eE][+-]?\d|ERR|Infinity/);
    }
});

test('Display precision is independent of notation and keeps the legacy Standard default', () => {
    resetState();
    assert.strictEqual(state.numberPrecision, 0);
    const log = new Decimal(12 + Math.log10(1.23456789));
    assert.strictEqual(formatLog(log, 'Standard'), '1.23T');
    assert.strictEqual(formatLog(new Decimal(4000), 'Standard'), '1.00e4,000');
    state.numberPrecision = 6;
    assert.strictEqual(formatLog(log, 'Standard'), '1.23457T');
    assert.strictEqual(formatLog(log, 'JapaneseKegon'), '1.23457兆');
    state.numberPrecision = 9;
    assert.strictEqual(formatLog(log, 'Scientific'), '1.23456789e12');
    assert.strictEqual(formatLog(log, 'JapaneseKegon'), '1.23456789兆');
});

test('UI source files use the shared effective Rust rates with no raw T1 RPS calculation left', () => {
    const templatesSrc = fs.readFileSync(path.join(ROOT, 'ui/ui_templates.js'), 'utf8');
    const managerSrc = fs.readFileSync(path.join(ROOT, 'ui/ui_manager.js'), 'utf8');

    const templatesMatches = templatesSrc.match(/Calc\.getEffectiveRustPerSecLog/g) || [];
    const managerMatches = managerSrc.match(/Calc\.getEffectiveRustPerSecLog/g) || [];
    assert.ok(templatesMatches.length >= 1 && templatesSrc.includes('getEffectiveRustRates'), 'Header and dimension tab use the shared rate calculation');
    assert.ok(managerMatches.length >= 1, `ui_manager.js should call Calc.getEffectiveRustPerSecLog at least once, found ${managerMatches.length}`);

    assert.ok(!/baseProduction\)\.add\(gameLogic\.getDimMultLog\(0\)\)/.test(templatesSrc),
        'ui_templates.js must not contain raw T1 RPS formula');
    assert.ok(!/baseProduction\)\.add\(gameLogic\.getDimMultLog\(0\)\)/.test(managerSrc),
        'ui_manager.js must not contain raw T1 RPS formula');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
