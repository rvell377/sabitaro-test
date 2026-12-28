/**
 * Regression test for the 6 playtest bugs:
 * 1. Crystallizing while inside an IC clears activeChallenge & activeCrystalTrial
 * 2. CM3 preserves normal upgrades across Prestige, Infinity (BC), AND Crystallization
 * 3. Crystallization reset button stays visible (no display:none flicker) after 1st Crystallization
 * 4. T1-T7 multipliers never drop to 0x (negative log) under e240-e308 dragCap or after Sacrifice
 * 5. RPS never spontaneously drops to 0 from dragCap -Infinity or large Decimal overflow
 * 6. Toggling state.debugMode NEVER alters IP/s, autobuyer execution, or displayed multipliers
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const rootDir = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;
function test(name, fn) {
    try {
        fn();
        console.log(`  [PASS] ${name}`);
        passed++;
    } catch (e) {
        console.error(`  [FAIL] ${name}: ${e.message}`);
        failed++;
    }
}

console.log('=== 6 Playtest Bugs Regression Tests ===');

const idMap = new Map();
function makeEl(id) {
    const el = {
        id: id || '',
        innerHTML: '',
        textContent: '',
        disabled: false,
        style: {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {},
        querySelector: () => null,
        querySelectorAll: () => []
    };
    if (id) idMap.set(id, el);
    return el;
}

const sandbox = {
    window: null,
    document: {
        body: makeEl('body'),
        getElementById: (id) => idMap.get(id) || null,
        createElement: () => makeEl(''),
        querySelector: () => null,
        querySelectorAll: () => []
    },
    console, Date, Math, JSON, Number, String, Array, Object, Set, Map,
    parseInt, parseFloat, isNaN, isFinite,
    setTimeout: () => 0, clearTimeout: () => {}, requestAnimationFrame: cb => cb(),
    confirm: () => true, alert: () => {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    LZString: { compressToBase64: s => s, decompressFromBase64: s => s },
    SoundManager: { play: () => {} },
    currentTab: 'dimensions',
    saveGame: () => {}
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);

['break_eternity.js', 'data/database.js', 'core/math_utils.js', 'core/security_utils.js',
 'core/state_migrations.js', 'core/state_manager.js', 'logic/calc_logic.js', 'logic/game_logic.js',
 'logic/crystallization_logic.js', 'logic/challenge_logic.js', 'logic/autobuyer_logic.js',
 'ui/ui_formatter.js', 'ui/ui_templates.js', 'ui/ui_manager.js'
].forEach(rel => vm.runInContext(fs.readFileSync(path.join(rootDir, rel), 'utf8'), ctx, { filename: rel }));

function freshState() {
    ctx.state = ctx.createInitialState();
    ctx.state.dimensions = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24].map((baseCost, id) => ({
        id, countLog: new ctx.Decimal(-Infinity), bought: 0, baseCost, costLog: new ctx.Decimal(Math.log10(baseCost)), baseProduction: 1
    }));
}

// 1. IC cleared on Crystallization
test('1. applyCrystallizationReset clears activeChallenge and activeCrystalTrial', () => {
    freshState();
    ctx.state.activeChallenge = 3;
    ctx.state.activeCrystalTrial = 1;
    ctx.state.trialRawPointsLog = new ctx.Decimal(1500);
    ctx.state.pointsLog = new ctx.Decimal(925);
    ctx.Action.applyCrystallizationReset(925);
    assert.strictEqual(ctx.state.activeChallenge, null, 'activeChallenge must be null after Crystallization');
    assert.strictEqual(ctx.state.activeCrystalTrial, null, 'activeCrystalTrial must be null after Crystallization');
    assert.strictEqual(ctx.state.trialRawPointsLog, null, 'trialRawPointsLog must be null after Crystallization');
});

// 2. CM3 preserves normal upgrades across Prestige, Infinity (BC), and Crystallization
test('2. CM3 keeps state.upgrades across Prestige, Infinity (BC), and Crystallization resets', () => {
    freshState();
    ctx.state.crystalMilestones = ['cryst_mile_3'];
    ctx.state.upgrades = ['click1', 'dim1_up', 'dim_mult_up', 'auto_refine'];
    ctx.Action.applyReset('prestige', false, false);
    assert.deepStrictEqual(ctx.state.upgrades, ['click1', 'dim1_up', 'dim_mult_up', 'auto_refine'], 'CM3 must keep upgrades on Prestige');
    ctx.Action.applyReset('infinity', false, false);
    assert.deepStrictEqual(ctx.state.upgrades, ['click1', 'dim1_up', 'dim_mult_up', 'auto_refine'], 'CM3 must keep upgrades on Infinity (BC)');
    ctx.Action.applyCrystallizationReset(925);
    assert.deepStrictEqual(ctx.state.upgrades, ['click1', 'dim1_up', 'dim_mult_up', 'auto_refine'], 'CM3 must keep upgrades on Crystallization');
});

// 3. Crystallization reset button stays visible after 1st Crystallization (no flicker)
test('3. #cryst-reset-area-btn stays display:block when pointsLog drops below 924.75 after 1st Crystallization', () => {
    freshState();
    ctx.state.crystallizationCount = 1;
    ctx.state.totalCrystallizationCount = 1;
    ctx.state.pointsLog = new ctx.Decimal(50); // below 924.75 (e.g. right after auto-BC)
    const crystArea = makeEl('cryst-reset-area-btn');
    const crystBtn = makeEl('cryst-reset-btn');
    const crystLabel = makeEl('cryst-reset-label');
    const crystGainArea = makeEl('cryst-reset-gain-area');
    ctx.uiManager.elements = { crystResetAreaBtn: crystArea, crystResetBtn: crystBtn };
    ctx.uiManager.updateUIResetButtons('Scientific');
    assert.strictEqual(crystArea.style.display, 'block', 'Cryst button area must stay visible (no flicker)');
    assert.strictEqual(crystBtn.disabled, true, 'Cryst button should be disabled when < e924.75');
    assert.strictEqual(crystLabel.textContent, 'Need e924.75 錆', 'Label should show Need e924.75 錆');
    assert.strictEqual(crystGainArea.style.visibility, 'hidden', 'Gain area uses visibility:hidden to preserve layout height');
});

// 4 & 5. T1-T7 multipliers never drop to 0x under e240-e308 dragCap or after Sacrifice, and RPS stays positive
test('4 & 5. T1-T7 multipliers stay >= 1x under e240-e308 dragCap and Sacrifice never produces Infinity/0 RPS', () => {
    freshState();
    ctx.state.pointsLog = new ctx.Decimal(280);
    // Simulate T1-T7 countLog > pointsLog (previously crushed dragCapL to -21 => 0.00x!)
    for (let i = 0; i < 7; i++) {
        ctx.state.dimensions[i].countLog = new ctx.Decimal(300 - i * 2);
        ctx.state.dimensions[i].bought = 100;
    }
    ctx.state.dimensions[7].countLog = new ctx.Decimal(2);
    ctx.state.dimensions[7].bought = 100;

    for (let i = 0; i < 8; i++) {
        const m = ctx.Calc.getDimMultLog(i);
        assert.ok(m.toNumber() >= 0, `T${i + 1} mult log should be >= 0 (not 0x), got ${m.toNumber()}`);
        assert.notStrictEqual(ctx.formatLog(m, 'Scientific'), '0.00', `T${i + 1} formatted mult must not be 0.00`);
    }
    const rps = ctx.Calc.getEffectiveRustPerSecLog();
    assert.ok(ctx.decGt(rps, new ctx.Decimal(0)), `RPS must be positive, got ${rps.toString()}`);

    // After Sacrifice (T1-T7 countLog = -Infinity), T1-T7 multipliers must stay finite (not +Infinity!)
    ctx.Action.applyReset('sacrifice');
    for (let i = 0; i < 7; i++) {
        const m = ctx.Calc.getDimMultLog(i);
        assert.ok(Number.isFinite(m.toNumber()), `T${i + 1} mult after Sacrifice must be finite, got ${m.toString()}`);
    }
    // Tiny positive numbers format as scientific, never "0.00"
    assert.strictEqual(ctx.formatLog(new ctx.Decimal(-5), 'Scientific'), '1.00e-5', 'Tiny positive number formats as 1.00e-5');
});

// 6. Toggling state.debugMode NEVER changes IP/s or autobuyer execution
test('6. Toggling state.debugMode does NOT alter getTotalIPPerSecLog or autobuyer purchases', () => {
    freshState();
    ctx.state.pointsLog = new ctx.Decimal(309);
    ctx.state.isInfinityBroken = true;
    ctx.state.autobuyers.crunch = true;
    ctx.state.autobuyers.d1 = true;
    ctx.state.challengeLevels = {}; // IC not unlocked

    ctx.state.debugMode = false;
    const ipsOff = ctx.gameLogic.getTotalIPPerSecLog().toString();
    ctx.Auto.runAutobuyers('max', Date.now());
    const d1Off = ctx.state.dimensions[0].bought;

    ctx.state.debugMode = true;
    const ipsOn = ctx.gameLogic.getTotalIPPerSecLog().toString();
    ctx.Auto.runAutobuyers('max', Date.now());
    const d1On = ctx.state.dimensions[0].bought;

    assert.strictEqual(ipsOn, ipsOff, 'Opening debugMode must NOT change IP/s');
    assert.strictEqual(d1On, d1Off, 'Opening debugMode must NOT silently buy dimensions when IC is locked');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
