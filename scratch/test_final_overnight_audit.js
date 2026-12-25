/**
 * scratch/test_final_overnight_audit.js
 * Phase 4 Independent Final QA Audit: Exploit, Edge-Case, Sanctuary, Formatter & Toast Verification
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

let passCount = 0;
let failCount = 0;

function assert(cond, msg) {
    if (cond) {
        console.log(`  [PASS] ${msg}`);
        passCount++;
    } else {
        console.error(`  [FAIL] ${msg}`);
        failCount++;
    }
}

function isFiniteDecimal(d) {
    if (d instanceof Decimal) {
        return Number.isFinite(d.mag) && Number.isFinite(d.layer) && !Number.isNaN(d.mag) && !Number.isNaN(d.layer);
    }
    return typeof d === 'number' && Number.isFinite(d) && !Number.isNaN(d);
}

// --- Mock Browser Environment ---
function createMockEl(tag = 'div') {
    const classes = new Set();
    return {
        tagName: tag.toUpperCase(),
        style: {},
        textContent: '',
        innerHTML: '',
        value: '',
        children: [],
        attributes: {},
        classList: {
            add: (c) => classes.add(c),
            remove: (c) => classes.delete(c),
            toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
            contains: (c) => classes.has(c)
        },
        setAttribute: (k, v) => {},
        getAttribute: () => null,
        removeAttribute: () => {},
        addEventListener: () => {},
        appendChild: function(c) { this.children.push(c); return c; },
        remove: () => {},
        querySelectorAll: () => [],
        querySelector: () => null,
        get offsetHeight() { return 0; }
    };
}

const domMap = {};
global.window = global;
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.location = { reload: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.setTimeout = () => 0;
global.clearTimeout = () => {};
global.document = {
    body: createMockEl('body'),
    getElementById: (id) => {
        if (!domMap[id]) domMap[id] = createMockEl('div');
        return domMap[id];
    },
    createElement: (tag) => createMockEl(tag),
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener: () => {}
};

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;
window.Decimal = Decimal;

const loadScript = (relPath) => {
    const full = path.join(ROOT, relPath);
    let code = fs.readFileSync(full, 'utf8');
    if (relPath.includes('game_logic.js')) {
        code = code
            .replace('const Calc = {', 'global.Calc = {')
            .replace('const Action = {', 'global.Action = {')
            .replace('const Shop = {', 'global.Shop = {')
            .replace('const Auto = {', 'global.Auto = {');
    }
    if (relPath.includes('state_manager.js')) {
        code = code
            .replace('const createInitialState = () => ({', 'global.createInitialState = () => ({')
            .replace('window.stateManager = stateManager;', 'stateManager.createInitialState = createInitialState; window.stateManager = stateManager;');
    }
    vm.runInThisContext(code, { filename: relPath });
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
loadScript('ui/ui_manager.js');

global.SoundManager = { play: () => {} };

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function initDimensionsOnState(s) {
    s.dimensions = [];
    for (let i = 0; i < 8; i++) {
        s.dimensions.push({
            id: i, name: DIMENSION_NAMES[i], bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
}

function setupPostBIState(ipLogVal = 6.5, pointsLogVal = 310) {
    const s = stateManager.createInitialState();
    initDimensionsOnState(s);
    window.state = s; global.state = s; state = s;
    state.version = '0.1.7.00';
    state.crystallizationCount = 0;
    state.isInfinityBroken = true;
    state.infinityCount = 100;
    state.totalInfinityCount = 100;
    state.prestigeCount = 200;
    state.totalPrestigeCount = 200;
    state.prestigePointsLog = new Decimal(30);
    state.infinityPointsLog = new Decimal(ipLogVal);
    state.pointsLog = new Decimal(pointsLogVal);
    state.infinityUpgrades = [
        'time_mult', 'dim_boost', 'ach_mult', 'passive_crunch', 'inf_time_scale',
        'break_after', 'bi_dim_mult', 'bi_tick_boost', 'bi_prestige_mult', 'bi_inf_mult'
    ];
    state.upgrades = ['eff_invest', 'rusty_gear', 'bi_rust_upg_1', 'bi_rust_upg_2', 'bi_rust_upg_3', 'bi_rust_upg_4'];
    state.prestigeMilestones = ['pre_rust_240'];
    state.challengeLevels = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1 };
    for (let i = 0; i < 8; i++) {
        state.dimensions[i].bought = 100;
        state.dimensions[i].countLog = new Decimal(20 + (7 - i) * 15);
    }
    state.tickReductionCount = 500;
    return state;
}

console.log('=== 1. Offline Exploit Check (24h skip @ crystCount=0, isInfinityBroken=true, IP=e6.5) ===');
{
    setupPostBIState(6.5, 310);
    const rawRate = Decimal.add(state.dimensions[0].countLog, Math.log10(state.dimensions[0].baseProduction || 1))
        .add(gameLogic.getDimMultLog(0));
    const beforePts = state.pointsLog.toNumber();
    const summary = Calc.calculateOfflineProgress(86400);
    const afterPts = state.pointsLog.toNumber();
    const gainLog = summary.rustGainedLog.toNumber();

    console.log(`  rawRateLog=${rawRate.toNumber().toFixed(2)}, beforePts=${beforePts.toFixed(2)}, gainLog(24h)=${gainLog.toFixed(2)}, afterPts=${afterPts.toFixed(2)}`);
    assert(isFiniteDecimal(state.pointsLog), `pointsLog is finite (no NaN): ${afterPts}`);
    assert(isFiniteDecimal(summary.rustGainedLog), `rustGainedLog is finite (no NaN): ${gainLog}`);
    assert(afterPts < 924.75, `24h offline Rust (${afterPts.toFixed(2)}) does NOT bypass pre-cryst wall (924.75)`);
    assert(afterPts >= 310 && afterPts <= 600, `24h offline Rust (${afterPts.toFixed(2)}) stays safely in Phase 3-4 range [310, 600]`);

    // Extreme stress test: artificially high dim0 count (1e600) -> raw rate > 1000
    setupPostBIState(6.5, 310);
    state.dimensions[0].countLog = new Decimal(600);
    const extremeSummary = Calc.calculateOfflineProgress(86400);
    const extremeAfter = state.pointsLog.toNumber();
    console.log(`  [Extreme dim0=1e600] gainLog(24h)=${extremeSummary.rustGainedLog.toNumber().toFixed(2)}, afterPts=${extremeAfter.toFixed(2)}`);
    assert(isFiniteDecimal(state.pointsLog), `Extreme 24h offline pointsLog finite (no NaN): ${extremeAfter}`);
    assert(extremeAfter < 924.75, `Extreme 24h offline Rust (${extremeAfter.toFixed(2)}) still cannot bypass e924.75`);
}

console.log('\n=== 2. Click Exploit Check (10,000 manual clicks @ crystCount=0, isInfinityBroken=true, IP=e6.5) ===');
{
    setupPostBIState(6.5, 310);
    // Boost click-related stats to try to exploit clicks
    state.sacrificeMultiplierLog = new Decimal(200);
    const firstClickLog = gameLogic.getClickPowerLog().toNumber();
    for (let i = 0; i < 10000; i++) {
        const pL = gameLogic.getClickPowerLog();
        state.pointsLog = addLog(state.pointsLog, pL);
        state.totalClicks++;
    }
    const finalPts = state.pointsLog.toNumber();
    const lastClickLog = gameLogic.getClickPowerLog().toNumber();
    console.log(`  firstClickLog=${firstClickLog.toFixed(2)}, lastClickLog=${lastClickLog.toFixed(2)}, after 10,000 clicks pointsLog=${finalPts.toFixed(2)}`);
    assert(isFiniteDecimal(state.pointsLog), `After 10,000 clicks pointsLog is finite (no NaN): ${finalPts}`);
    assert(Number.isFinite(firstClickLog) && Number.isFinite(lastClickLog), `Click power logs are finite`);
    assert(finalPts < 924.75, `10,000 manual clicks (${finalPts.toFixed(2)}) cannot bypass e924.75`);
    assert(finalPts <= 550, `10,000 manual clicks (${finalPts.toFixed(2)}) stays safely capped in Phase 3-4 range`);

    // High-power click stress test: push raw click power well above 308.25 so softcap actively triggers
    setupPostBIState(6.5, 310);
    state.dimensions[0].countLog = new Decimal(600);
    state.sacrificeMultiplierLog = new Decimal(1000);
    const stressFirstClick = gameLogic.getClickPowerLog().toNumber();
    for (let i = 0; i < 10000; i++) {
        const pL = gameLogic.getClickPowerLog();
        state.pointsLog = addLog(state.pointsLog, pL);
        state.totalClicks++;
    }
    const stressFinalPts = state.pointsLog.toNumber();
    console.log(`  [Stress dim0=1e600, sac=e1000] firstClickLog=${stressFirstClick.toFixed(2)}, after 10,000 clicks pointsLog=${stressFinalPts.toFixed(2)}`);
    assert(isFiniteDecimal(state.pointsLog), `Stress 10,000 clicks pointsLog finite (no NaN): ${stressFinalPts}`);
    assert(stressFirstClick > 308.25 && stressFirstClick < 500, `Stress click power (${stressFirstClick.toFixed(2)}) is actively softcapped between 308.25 and 500`);
    assert(stressFinalPts < 924.75, `Stress 10,000 clicks (${stressFinalPts.toFixed(2)}) still cannot bypass e924.75`);

    // Verify applyPreCrystRustRateSoftcap directly caps click power above wall
    const wallAt65 = 308.25 + 6.0 * 4.5 + 0.5 * 30.0; // 350.25
    const cappedTest = Calc.applyPreCrystRustRateSoftcap(new Decimal(900)).toNumber();
    assert(cappedTest < 400 && cappedTest > wallAt65, `applyPreCrystRustRateSoftcap(900) at IP=e6.5 compresses to ${cappedTest.toFixed(2)} (wall=${wallAt65})`);
}

console.log('\n=== 3. Pre-BC Sanctuary Check (R <= 308.25) ===');
{
    // Pre-BI: isInfinityBroken = false
    const s = stateManager.createInitialState();
    initDimensionsOnState(s);
    window.state = s; global.state = s; state = s;
    state.crystallizationCount = 0;
    state.isInfinityBroken = false;
    state.pointsLog = new Decimal(100);
    state.dimensions[0].bought = 10;
    state.dimensions[0].countLog = new Decimal(50);

    for (const r of [0, 50, 200, 308.25, 400]) {
        const res = Calc.applyPreCrystRustRateSoftcap(new Decimal(r)).toNumber();
        assert(Math.abs(res - r) < 1e-12, `Pre-BI applyPreCrystRustRateSoftcap(${r}) is exact identity (${res})`);
    }

    // Pre-BI produce() & offline skip never exceed 308.25 and produce 0 NaNs
    for (let i = 0; i < 20; i++) {
        gameLogic.produce(1);
    }
    assert(isFiniteDecimal(state.pointsLog) && state.pointsLog.toNumber() <= 308.25, `Pre-BI produce() finite & <= 308.25 (${state.pointsLog.toNumber().toFixed(2)})`);

    state.dimensions[0].countLog = new Decimal(305);
    Calc.calculateOfflineProgress(3600);
    assert(isFiniteDecimal(state.pointsLog) && Math.abs(state.pointsLog.toNumber() - 308.25) < 1e-9, `Pre-BI offline skip caps cleanly at 308.25 (${state.pointsLog.toNumber()})`);

    // Post-BI but R <= 308.25: exact identity
    state.isInfinityBroken = true;
    for (const r of [0, 100, 240, 308.25]) {
        const res = Calc.applyPreCrystRustRateSoftcap(new Decimal(r)).toNumber();
        assert(Math.abs(res - r) < 1e-12, `Post-BI R<=308.25 applyPreCrystRustRateSoftcap(${r}) is exact identity (${res})`);
    }
}

console.log('\n=== 4. Standard Notation & Toast Edge Cases ===');
{
    const cases = [
        { label: 'negative (-1234)', val: new Decimal(-1234), check: (out) => out === '-1.23K' },
        { label: 'negative large (-1e308)', val: Decimal.pow(10, 308).neg(), check: (out) => out.startsWith('-') && !out.includes('undefined') && !out.includes('NaN') && !out.includes('ERR') },
        { label: 'zero (0)', val: new Decimal(0), check: (out) => out === '0.00' },
        { label: 'tiny (1e-15)', val: new Decimal(1e-15), check: (out) => out === '0.00' },
        { label: 'small (0.05)', val: new Decimal(0.05), check: (out) => out === '0.05' },
        { label: 'e308', val: Decimal.pow(10, 308), check: (out) => out === '100.00UCe' },
        { label: 'e924.75', val: Decimal.pow(10, 924.75), check: (out) => out === '5.62SpTc' },
        { label: 'e3005 (scientific fallback)', val: Decimal.pow(10, 3005), check: (out) => /^1\.00e3,?005$/.test(out) },
        { label: 'NaN', val: new Decimal(NaN), check: (out) => out === 'NaN' },
        { label: 'Infinity', val: new Decimal(Infinity), check: (out) => out === 'Infinity' }
    ];
    for (const c of cases) {
        const out = formatDecimal(c.val, 'Standard');
        assert(c.check(out), `formatDecimal(${c.label}, "Standard") => "${out}"`);
    }

    // Toast edge cases
    state.isProcessingOfflineTime = false;
    const toastCases = [
        { label: 'null', arg: null },
        { label: 'undefined', arg: undefined },
        { label: 'empty string', arg: '' },
        { label: 'non-empty string', arg: 'テスト通知メッセージ' },
        { label: 'achievement object', arg: { id: 'ach_test', name: '実績テスト', icon: '🏆', desc: '説明' } },
        { label: 'milestone object', arg: { name: 'マイルストーン', icon: '🚩', desc: '説明', effect: 'マイルストーン達成！' } },
        { label: 'general object', arg: { name: '一般通知', icon: 'ℹ️', desc: '汎用メッセージ' } },
        { label: 'empty object {}', arg: {} }
    ];
    for (const tc of toastCases) {
        let threw = false;
        let errMsg = '';
        try {
            uiManager.showToast(tc.arg);
        } catch (e) {
            threw = true;
            errMsg = e.message;
        }
        assert(!threw, `uiManager.showToast(${tc.label}) does not throw${threw ? ' (' + errMsg + ')' : ''}`);
    }
}

console.log('\n==================================================');
console.log(`FINAL OVERNIGHT AUDIT: ${passCount} passed, ${failCount} failed`);
console.log('==================================================');
process.exit(failCount > 0 ? 1 : 0);
