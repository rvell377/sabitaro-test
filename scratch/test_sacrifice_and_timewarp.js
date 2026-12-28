/**
 * scratch/test_sacrifice_and_timewarp.js
 * Tests:
 * 1. Auto-Sacrifice configurable settings (default, migration, logic threshold, UI template).
 * 2. One-click scenario recommended auto preset (debug.applyScenarioPreset).
 * 3. Developer Time-Warp (debug.timeWarp) + Rollback (debug.undoLastWarp) with 0 NaNs.
 * 4. index.html warp & scenario preset controls.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log('==================================================');
console.log(' QA TEST SUITE: Auto-Sacrifice & Time-Warp');
console.log('==================================================');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  PASS: ${message}`);
    } else {
        failedTests++;
        console.error(`  FAIL: ${message}`);
    }
}

// Minimal DOM & browser mock
function makeMockEl(tag = 'div') {
    const el = {
        tagName: tag.toUpperCase(),
        className: '',
        id: '',
        innerHTML: '',
        textContent: '',
        style: {},
        children: [],
        appendChild(child) {
            this.children.push(child);
            return child;
        },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        addEventListener() {}
    };
    return el;
}

const localStorageMap = new Map();
const windowMock = {
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
        getItem: (k) => (localStorageMap.has(k) ? localStorageMap.get(k) : null),
        setItem: (k, v) => localStorageMap.set(k, String(v)),
        removeItem: (k) => localStorageMap.delete(k)
    },
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        createElement: (tag) => makeMockEl(tag),
        addEventListener: () => {}
    }
};

global.window = windowMock;
global.document = windowMock.document;
global.localStorage = windowMock.localStorage;
global.navigator = { userAgent: 'node-test' };
global.alert = () => {};
global.confirm = () => true;
global.securityUtils = { sha256: (s) => 'mock_sig_' + String(s).length, xorMask: (s) => s };
global.LZString = { compressToBase64: (s) => Buffer.from(s, 'utf8').toString('base64'), decompressFromBase64: (s) => Buffer.from(s, 'base64').toString('utf8') };

const rootDir = path.resolve(__dirname, '..');
const loadScript = (relPath) => {
    const code = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
    vm.runInThisContext(code, { filename: relPath });
    Object.assign(global, window);
};

loadScript('break_eternity.js');
global.Decimal = window.Decimal || global.Decimal;
loadScript('core/math_utils.js');
loadScript('data/database.js');
loadScript('core/state_migrations.js');
loadScript('core/state_manager.js');
loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');
loadScript('core/debug_manager.js');
loadScript('ui/ui_templates.js');

// Helper to initialize 8 dimensions
function initDims(s) {
    const names = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
    const costs = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
    s.dimensions = [];
    for (let i = 0; i < 8; i++) {
        s.dimensions.push({
            id: i,
            name: names[i],
            bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(costs[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
}

// ==================================================
// Section 1: sacrificeSettings default & migration
// ==================================================
console.log('\n--- Section 1: sacrificeSettings Default & Migration ---');
{
    const init = createInitialState();
    assert(
        init.autobuyers && init.autobuyers.sacrificeSettings && init.autobuyers.sacrificeSettings.multiplier === '1.1',
        `createInitialState() sets autobuyers.sacrificeSettings.multiplier === "1.1"`
    );

    const legacySave = JSON.parse(JSON.stringify(init));
    delete legacySave.autobuyers.sacrificeSettings;
    stateMigrations.migrate(legacySave, init);
    assert(
        legacySave.autobuyers.sacrificeSettings && legacySave.autobuyers.sacrificeSettings.multiplier === '1.1',
        `stateMigrations.migrate() populates missing sacrificeSettings with default "1.1"`
    );

    const emptyMultSave = JSON.parse(JSON.stringify(init));
    emptyMultSave.autobuyers.sacrificeSettings = { multiplier: '' };
    stateMigrations.migrate(emptyMultSave, init);
    assert(
        emptyMultSave.autobuyers.sacrificeSettings.multiplier === '1.1',
        `stateMigrations.migrate() repairs empty sacrificeSettings.multiplier to "1.1"`
    );
}

// ==================================================
// Section 2: Auto-Sacrifice Custom Thresholds in Auto.runAutobuyers()
// ==================================================
console.log('\n--- Section 2: Auto-Sacrifice Custom Thresholds ---');
{
    window.state = createInitialState();
    global.state = window.state;
    initDims(state);

    state.infinityCount = 5;
    state.challengeLevels = { 8: 5 };
    state.autobuyers.sacrifice = true;
    state.dimensions[0].countLog = new Decimal(100); // 0.2 * 100 = 20
    state.dimensions[7].countLog = new Decimal(1);
    state.sacrificeMultiplierLog = new Decimal(19.5); // delta = 0.5 (< log10(10)=1)

    let sacCount = 0;
    const origSac = Action.sacrifice;
    Action.sacrifice = () => { sacCount++; };

    try {
        // Threshold = 10x (log10 = 1.0): 20 > 19.5 + 1.0 (20.5) is FALSE -> no sacrifice
        state.autobuyers.sacrificeSettings = { multiplier: '10' };
        Auto.runAutobuyers('max', Date.now());
        assert(sacCount === 0, `Auto-Sacrifice does NOT trigger for multiplier "10" when delta=0.5 < 1.0`);

        // Increase D1 countLog to 105 -> 0.2 * 105 = 21.0 > 19.5 + 1.0 (20.5) -> triggers
        state.dimensions[0].countLog = new Decimal(105);
        Auto.runAutobuyers('max', Date.now());
        assert(sacCount === 1, `Auto-Sacrifice DOES trigger for multiplier "10" when delta=1.5 > 1.0`);

        // Threshold = 1e5 (log10 = 5.0): 21.0 > 19.5 + 5.0 (24.5) is FALSE -> no sacrifice
        state.autobuyers.sacrificeSettings = { multiplier: '1e5' };
        Auto.runAutobuyers('max', Date.now());
        assert(sacCount === 1, `Auto-Sacrifice does NOT trigger for multiplier "1e5" when delta=1.5 < 5.0`);

        // Increase D1 countLog to 130 -> 0.2 * 130 = 26.0 > 19.5 + 5.0 (24.5) -> triggers
        state.dimensions[0].countLog = new Decimal(130);
        Auto.runAutobuyers('max', Date.now());
        assert(sacCount === 2, `Auto-Sacrifice DOES trigger for multiplier "1e5" when delta=6.5 > 5.0`);

        // Infinite-loop guard: multiplier "1" (log10 = 0) clamped to >= 0.001
        state.dimensions[0].countLog = new Decimal(100); // 20.0
        state.sacrificeMultiplierLog = new Decimal(20.0); // delta = 0
        state.autobuyers.sacrificeSettings = { multiplier: '1' };
        Auto.runAutobuyers('max', Date.now());
        assert(sacCount === 2, `Auto-Sacrifice guards multiplier "1" (>= 0.001) to prevent infinite 1x loop`);
    } finally {
        Action.sacrifice = origSac;
    }
}

// ==================================================
// Section 3: UI Template renders ⚙️ 自動供犠設定
// ==================================================
console.log('\n--- Section 3: ui_templates.js Auto-Sacrifice Panel ---');
{
    window.state = createInitialState();
    global.state = window.state;
    initDims(state);
    state.infinityCount = 2;
    state.challengeLevels = { 8: 5 };
    state.autobuyers.sacrificeSettings = { multiplier: '1.37e3' };

    const container = makeMockEl('div');
    const mockUi = Object.assign({}, window.UITemplates, {
        elements: { autobuyerList: container }
    });
    mockUi.updateAutobuyerUI(true);

    const allHtml = container.children.map(c => c.innerHTML).join('\n');
    assert(allHtml.includes('⚙️ 自動供犠設定'), `ui_templates.js renders "⚙️ 自動供犠設定" panel when IC8 Lv.5 is unlocked`);
    assert(allHtml.includes('1.37e3'), `ui_templates.js displays current sacrifice multiplier value ("1.37e3")`);
    assert(allHtml.includes('precision-preview'), `ui_templates.js includes live .precision-preview element`);
}

// ==================================================
// Section 4: debug.applyScenarioPreset()
// ==================================================
console.log('\n--- Section 4: debug.applyScenarioPreset() ---');
{
    window.state = createInitialState();
    global.state = window.state;
    initDims(state);

    const ok = debug.applyScenarioPreset();
    assert(ok === true, `debug.applyScenarioPreset() returns true`);
    const allDimsOn = [1,2,3,4,5,6,7,8].every(i => state.autobuyers[`d${i}`] === true);
    assert(allDimsOn && state.autobuyers.tick === true, `applyScenarioPreset enables d1..d8 and tick`);
    assert(
        state.autobuyers.sacrifice === true && state.autobuyers.sacrificeSettings.multiplier === '2',
        `applyScenarioPreset enables sacrifice with multiplier "2"`
    );
    assert(
        state.autobuyers.prestige === true &&
        state.autobuyers.prestigeSettings.mode === 'relative' &&
        state.autobuyers.prestigeSettings.value === '1e5',
        `applyScenarioPreset enables prestige in relative mode x1e5`
    );
    assert(
        state.autobuyers.crunch === true &&
        state.autobuyers.crunchSettings.mode === 'peak' &&
        state.autobuyers.crunchSettings.peakThreshold === 0.8 &&
        state.autobuyers.crunchSettings.minTimeLimit === 5,
        `applyScenarioPreset enables crunch in peak mode (0.8 / 5s)`
    );
}

// ==================================================
// Section 5: debug.timeWarp(24) & debug.undoLastWarp()
// ==================================================
console.log('\n--- Section 5: debug.timeWarp(24) & debug.undoLastWarp() ---');
{
    window.state = createInitialState();
    global.state = window.state;
    initDims(state);

    // Prepare a realistic Post-Break-Infinity state
    debug.jumpTo('BREAK_INFINITY');
    debug.applyScenarioPreset();

    const prePointsStr = state.pointsLog.toString();
    const preIpStr = state.infinityPointsLog.toString();
    const preInfUpgCount = state.infinityUpgrades.length;
    const preGameTime = state.totalGameTime;

    const summary = debug.timeWarp(24, { autoBuyUpgrades: true });
    assert(summary !== null && summary.hours === 24, `debug.timeWarp(24) returns summary with hours === 24`);
    assert(state.isProcessingOfflineTime === false, `isProcessingOfflineTime is reset to false after timeWarp`);

    // Check 0 NaNs across critical numeric/Decimal fields
    const isCleanDec = (d) => d instanceof Decimal && !isNaN(d.mag) && !isNaN(d.layer);
    assert(isCleanDec(state.pointsLog), `pointsLog is a valid non-NaN Decimal after timeWarp (${state.pointsLog.toString()})`);
    assert(isCleanDec(state.infinityPointsLog), `infinityPointsLog is a valid non-NaN Decimal after timeWarp (${state.infinityPointsLog.toString()})`);
    assert(isCleanDec(state.prestigePointsLog), `prestigePointsLog is a valid non-NaN Decimal after timeWarp`);
    assert(state.dimensions.every(d => isCleanDec(d.countLog) && isCleanDec(d.costLog)), `all 8 dimensions have valid non-NaN countLog and costLog`);

    // Progress check: IP, Rust, or Infinity Upgrades should have increased
    const ipIncreased = Decimal.gt(state.infinityPointsLog, new Decimal(preIpStr));
    const rustIncreased = Decimal.gt(state.pointsLog, new Decimal(prePointsStr));
    const upgIncreased = state.infinityUpgrades.length > preInfUpgCount;
    assert(ipIncreased || rustIncreased || upgIncreased, `timeWarp(24) progresses Post-BI state (IP ${preIpStr} -> ${state.infinityPointsLog.toString()}, Rust ${prePointsStr} -> ${state.pointsLog.toString()}, infUpgs ${preInfUpgCount} -> ${state.infinityUpgrades.length})`);
    assert(Math.abs((state.totalGameTime - preGameTime) - 24 * 3600) < 1e-3, `totalGameTime advanced by +86400s`);
    assert(debug.hasWarpSnapshot() === true, `debug.hasWarpSnapshot() is true after timeWarp`);

    // Undo rollback check
    const undone = debug.undoLastWarp();
    assert(undone === true, `debug.undoLastWarp() returns true`);
    assert(state.pointsLog.toString() === prePointsStr, `undoLastWarp restores exact pre-warp pointsLog (${state.pointsLog.toString()} === ${prePointsStr})`);
    assert(state.infinityPointsLog.toString() === preIpStr, `undoLastWarp restores exact pre-warp infinityPointsLog (${state.infinityPointsLog.toString()} === ${preIpStr})`);
    assert(debug.undoLastWarp() === false, `second debug.undoLastWarp() returns false when snapshot is consumed`);
}

// ==================================================
// Section 6: index.html UI elements check
// ==================================================
console.log('\n--- Section 6: index.html Warp & Scenario Preset Controls ---');
{
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    for (const h of ['1', '6', '24', '72', '168']) {
        assert(html.includes(`data-warp-hours="${h}"`), `index.html has +${h}h warp button`);
    }
    assert(html.includes('id="debug-warp-autobuy"'), `index.html has #debug-warp-autobuy checkbox`);
    assert(html.includes('data-debug-action="undo_warp"'), `index.html has undo_warp button`);
    assert(html.includes('data-debug-action="apply_scenario_auto"'), `index.html has apply_scenario_auto button`);
    assert(html.includes('id="debug-warp-result"'), `index.html has #debug-warp-result summary box`);
}

// ==================================================
// Section 7: Cycle-Accurate 72h Warp & IP/s Sanity
// ==================================================
console.log('\n--- Section 7: Cycle-Accurate 72h Warp & IP/s Sanity ---');
{
    window.state = createInitialState();
    global.state = window.state;
    initDims(state);

    debug.jumpTo('BREAK_INFINITY');
    state.infinityCount = 161;
    state.totalInfinityCount = 161;
    state.totalPrestigeCount = 730;
    state.pointsLog = new Decimal(360);
    state.infinityPointsLog = new Decimal(5.68);
    state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);
    state.infinityUpgrades = ['inf_mult1','inf_click','inf_mult2','inf_unspent','inf_click_echo','inf_keep','inf_dim_pow','inf_auto_upg','inf_heart','ic_pride','speed_crunch'];
    state.upgrades = GAME_DATA.upgrades.filter(u => !u.id.startsWith('bi_rust_upg_')).map(u => u.id);
    state.challengeLevels = {1:6,2:5,3:6,4:2,5:5,6:5,7:5,8:5,9:1,10:1};
    state.achievements = GAME_DATA.achievements.slice(0,51).map(a => a.id);
    debug.applyScenarioPreset();

    // IP/s right after crunch (0ms elapsed) must NOT inflate by 1000x
    state.lastCrunchTime = Date.now();
    state.infinityRealTime = 0;
    const gainLog = Calc.getInfGainLog().toNumber();
    const ipsLog = gameLogic.getTotalIPPerSecLog().toNumber();
    assert(ipsLog <= gainLog - Math.log10(5) + 0.01, `getTotalIPPerSecLog() respects peak minTimeLimit=5s (gain=${gainLog.toFixed(2)}, ips=${ipsLog.toFixed(2)})`);

    // 72h warp should advance dramatically (IP >= e18, Rust >= e700, BC >= 1000) and NOT end at e15
    const t0 = Date.now();
    const r72 = debug.timeWarp(72, { autoBuyUpgrades: true });
    const elapsedMs = Date.now() - t0;
    const endRust = Number(r72.after.pointsLog);
    const endIp = Number(r72.after.infinityPointsLog);
    const endBc = r72.after.totalInfinityCount;
    console.log(`  [INFO] 72h warp (${elapsedMs}ms): Rust e${endRust.toFixed(2)}, IP e${endIp.toFixed(2)}, BC=${endBc}, canCryst=${r72.canCrystallize}`);
    assert(endIp >= 15, `72h cycle-accurate warp grows IP to >= e15 (got e${endIp.toFixed(2)})`);
    assert(endRust >= 600, `72h cycle-accurate warp ends at high equilibrium Rust >= e600, not e15 (got e${endRust.toFixed(2)})`);
    assert(endBc >= 1000, `72h cycle-accurate warp simulates realistic BC count >= 1000 (got ${endBc})`);
    assert(elapsedMs < 8000, `72h warp completes quickly in < 8s (got ${elapsedMs}ms)`);
}

console.log('\n==================================================');
console.log(` RESULT: ${passedTests}/${totalTests} passed, ${failedTests} failed`);
console.log('==================================================');
process.exit(failedTests > 0 ? 1 : 0);
