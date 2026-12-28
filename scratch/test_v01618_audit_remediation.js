/**
 * Regression Test Suite: v0.1.6.18 Two-Persona Independent Audit Remediation
 * Covers:
 * - C1: CT2/CT3/CT4 dimension visibility & frozen button state when infinityCount === 0
 * - C2: Dissolved solute & rawCrystallon preservation when crystalMassCap is full (live & offline)
 * - C3: deepRestore preserves historyLog object & trialRawPointsLog === null
 * - H1: Veteran pre-cryst e10,000 getInfGainLog() capped cleanly (no e295 IP runaway; R<=924.75 intact)
 * - H2: Auto-Crunch suppressed during Crystal Trials (CT1-CT4)
 * - H3: applyCrystallizationReset unlocks CM before wiping milestones/upgrades (no 1-reset lag)
 * - H4: crystalMassCap migration defaults to 200.0
 * - P3: Action.polishSculptureWithPowder consumes powder & levels sculpture
 * - P3: getNextGoalInfo prioritizes active CT, orders pre_cnt_250 before pre_180, caps CM trialReq at 99%
 * - P3: Study 3 / Study 83 expand reactor slider min/max; topotaxy banner respects topotaxyEnabled; CP gain floored
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function assert(cond, msg) {
    if (cond) {
        passed++;
        console.log(`  [PASS] ${msg}`);
    } else {
        failed++;
        console.error(`  [FAIL] ${msg}`);
    }
}

const domMap = {};
function makeEl(id) {
    return {
        id: id || '',
        style: {},
        textContent: '',
        innerHTML: '',
        value: '',
        min: '0',
        max: '150',
        disabled: false,
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        addEventListener() {},
        querySelector: () => null,
        querySelectorAll: () => [],
        getAttribute: () => null,
        setAttribute() {}
    };
}

global.window = global;
global.document = {
    body: makeEl('body'),
    getElementById: (id) => {
        if (!domMap[id]) domMap[id] = makeEl(id);
        return domMap[id];
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: (tag) => makeEl(tag),
    addEventListener: () => {}
};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.prompt = () => '';
global.location = { reload: () => {} };
global.Decimal = require(path.join(rootDir, 'break_eternity.js'));
global.LZString = { compressToBase64: (s) => s, decompressFromBase64: (s) => s };

for (const f of [
    'core/math_utils.js',
    'core/security_utils.js',
    'core/state_migrations.js',
    'data/database.js',
    'core/state_manager.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/crystallization_logic.js',
    'logic/challenge_logic.js',
    'logic/autobuyer_logic.js',
    'ui/ui_formatter.js',
    'ui/ui_templates.js',
    'ui/ui_crystallization.js'
]) {
    let code = fs.readFileSync(path.join(rootDir, f), 'utf8');
    if (f === 'core/state_manager.js') {
        code = code.replace('const createInitialState = () => ({', 'global.createInitialState = () => ({');
    }
    vm.runInThisContext(code, { filename: f });
}

function resetState() {
    global.state = createInitialState();
    global.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i,
        countLog: new Decimal(-Infinity),
        bought: 0,
        costLog: new Decimal([1, 2, 4, 6, 9, 13, 18, 24][i]),
        baseProduction: i === 0 ? 1 : 0.01
    }));
}

console.log('========================================================================');
console.log('  v0.1.6.18 Two-Persona Independent Audit Remediation Suite');
console.log('========================================================================');

// [C1] CT3/CT4 visibility & frozen button state when infinityCount === 0
resetState();
state.crystallizationCount = 1;
state.infinityCount = 0;
Action.startTrial(3); // Only T5-T8 (indices 4..7) buyable
global.currentTab = 'dimensions';
const tplCtx = Object.assign({ buyQuantity: '1', elements: {} }, window.uiManager || {});
// Ensure updateUIDimensionTab exists on uiManager
if (typeof tplCtx.updateUIDimensionTab === 'function') {
    tplCtx.updateUIDimensionTab('Scientific');
    assert(document.getElementById('dim-row-4').style.display === 'table-row', 'C1: CT3 reveals T5 (dim-row-4) even when infinityCount === 0');
    assert(document.getElementById('buy-dim-0').disabled === true, 'C1: CT3 disables frozen T1 buy button');
} else {
    assert(false, 'C1: uiManager.updateUIDimensionTab missing');
}

// [C2] Dissolved solute & rawCrystallon preserved when crystalMassCap is full
resetState();
state.crystallizationCount = 1;
state.crystalMassCap = 200;
state.crystalMass = { goethite: 200, hematite: 0, magnetite: 0, akaganeite: 0 };
state.rawCrystallon = 50;
state.reactorDissolvedSolute = 18; // sigma = 180% >= 150%
state.reactorSupersaturation = 180;
for (let i = 0; i < 20; i++) Calc.simulateReactorTick(0.1);
assert(state.reactorDissolvedSolute >= 18, `C2 (live): Dissolved solute not destroyed when cap full (solute=${state.reactorDissolvedSolute.toFixed(2)})`);

// Offline C2 check
resetState();
state.crystallizationCount = 1;
state.crystalMassCap = 200;
state.crystalMass = { goethite: 200, hematite: 0, magnetite: 0, akaganeite: 0 };
state.rawCrystallon = 50;
state.reactorDissolvedSolute = 20; // already at maxSolute = 20
Calc.calculateOfflineProgress(3600);
assert(state.rawCrystallon === 50 && state.reactorDissolvedSolute === 20, `C2 (offline): Raw crystallon (${state.rawCrystallon}) & solute (${state.reactorDissolvedSolute}) preserved when cap full`);

// [C3] deepRestore preserves historyLog & trialRawPointsLog === null
{
    const sample = {
        pointsLog: "100",
        trialRawPointsLog: null,
        historyLog: {
            prestige: [{ gainLog: "10", realTime: 5, gameTime: 5, efficiencyLog: "9", timestamp: 12345 }],
            infinity: [],
            eternity: [],
            crystallization: []
        }
    };
    const restored = stateManager.deepRestore(sample);
    assert(!(restored.historyLog instanceof Decimal) && Array.isArray(restored.historyLog.prestige) && restored.historyLog.prestige.length === 1, 'C3: deepRestore preserves historyLog object and entries');
    assert(restored.trialRawPointsLog === null, 'C3: deepRestore preserves trialRawPointsLog === null');
}

// [H1] Veteran pre-cryst e10,000 getInfGainLog() capped cleanly (no e295 IP runaway)
resetState();
state.crystallizationCount = 0;
state.isInfinityBroken = true;
state.pointsLog = new Decimal(924.75);
const gainAt924 = Calc.getInfGainLog().toNumber();
state.pointsLog = new Decimal(10000);
const gainAt10k = Calc.getInfGainLog().toNumber();
assert(gainAt924 >= 18 && gainAt924 <= 25, `H1: R=924.75 pre-cryst IP gain intact (e${gainAt924.toFixed(2)})`);
assert(gainAt10k > gainAt924 && gainAt10k < 45, `H1: Veteran pre-cryst e10,000 IP gain softcapped cleanly without e295 runaway (e${gainAt10k.toFixed(2)})`);

// [H2] Auto-Crunch suppressed during Crystal Trials
resetState();
state.crystallizationCount = 3;
state.isInfinityBroken = true;
state.challengeLevels = { 6: 5 };
state.autobuyers.crunch = true;
state.autobuyers.crunchSettings = { mode: 'fixed', value: '308', peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) };
Action.startTrial(1);
state.pointsLog = new Decimal(320);
state.trialRawPointsLog = Calc.invertTrialLogCompression(state.pointsLog, 1);
const infBefore = state.infinityCount || 0;
gameLogic.runAutobuyers('max', Date.now() + 10000);
assert((state.infinityCount || 0) === infBefore && state.activeCrystalTrial === 1, 'H2: Auto-Crunch does NOT fire during Crystal Trial');

// [H3] applyCrystallizationReset unlocks CM1 BEFORE wiping pre_pp_4 / pre_20
resetState();
state.crystallizationCount = 0;
state.pointsLog = new Decimal(950);
state.prestigeMilestones = ['pre_pp_4', 'pre_20', 'pre_16'];
Action.applyCrystallizationReset(950);
assert(state.crystalMilestones.includes('cryst_mile_1'), 'H3: CM1 unlocked on 1st crystallization');
assert(state.prestigeMilestones.includes('pre_pp_4') && state.prestigeMilestones.includes('pre_20'), 'H3: CM1 preserves pre_pp_4 & pre_20 on the very 1st crystallization (no 1-reset lag)');

// [H4] crystalMassCap migration defaults to 200.0
{
    const oldSave = createInitialState();
    delete oldSave.crystalMassCap;
    stateMigrations.migrate(oldSave, createInitialState());
    assert(oldSave.crystalMassCap === 200.0, `H4: crystalMassCap migration defaults to 200.0 (got ${oldSave.crystalMassCap})`);
}

// [P3] Action.polishSculptureWithPowder consumes powder and levels sculpture
resetState();
state.unlockedSculptures = ['sc_scraper'];
state.crystalPolishingPowder = 10;
const powderOk = Action.polishSculptureWithPowder('sc_scraper');
assert(powderOk === true && state.crystalPolishingPowder === 8 && state.sculpturePolish.sc_scraper.level >= 1, `P3: polishSculptureWithPowder consumes 2g powder and levels up (rem=${state.crystalPolishingPowder}, lvl=${state.sculpturePolish.sc_scraper && state.sculpturePolish.sc_scraper.level})`);

// [P3] getNextGoalInfo: active CT priority, pre_cnt_250 before pre_180, CM trialReq <= 99%
resetState();
state.crystallizationCount = 1;
state.activeCrystalTrial = 1;
state.pointsLog = new Decimal(175);
const ctGoal = Calc.getNextGoalInfo();
assert(ctGoal && ctGoal.name.includes('CT1'), `P3: getNextGoalInfo prioritizes active CT (${ctGoal && ctGoal.name})`);

const idx80 = GAME_DATA.prestigeMilestones.findIndex(m => m.id === 'pre_cnt_250');
const idx180 = GAME_DATA.prestigeMilestones.findIndex(m => m.id === 'pre_180');
assert(idx80 !== -1 && idx180 !== -1 && idx80 < idx180, `P3: pre_cnt_250 (80) ordered before pre_180 (180) (${idx80} < ${idx180})`);

resetState();
state.crystallizationCount = 10;
state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4'];
state.trialLevels = {}; // CT1 not cleared yet
const cm5Goal = Calc.getNextGoalInfo();
assert(cm5Goal && cm5Goal.progress <= 99, `P3: CM5 progress capped <= 99% when CT1 not cleared (got ${cm5Goal && cm5Goal.progress}%)`);

// [P3] Study 83 expands reactor slider ranges & topotaxy banner respects topotaxyEnabled
resetState();
state.crystallizationCount = 5;
state.unlockedStudies = [83];
state.crystalMass.goethite = 100;
state.reactorSettings.temperature = 140;
state.reactorSettings.topotaxyEnabled = false;
const tSlider = document.getElementById('reactor-temp-slider');
const pSlider = document.getElementById('reactor-ph-slider');
const topoBanner = document.getElementById('topotaxy-active-banner');
const crystCtx = Object.assign({ elements: { reactorTempSlider: tSlider, reactorPhSlider: pSlider } }, window.uiManager || {});
if (typeof crystCtx.updateReactorUI === 'function') {
    crystCtx.updateReactorUI();
    assert(tSlider.min === '-50' && tSlider.max === '300' && pSlider.min === '0.0', `P3: Study 83 expands slider DOM ranges (temp=${tSlider.min}..${tSlider.max}, phMin=${pSlider.min})`);
    assert(topoBanner.style.display === 'none', `P3: Topotaxy banner hidden when topotaxyEnabled === false (display=${topoBanner.style.display})`);
} else {
    assert(false, 'P3: uiManager.updateReactorUI missing');
}

// [v0.1.6.19] High-speed Auto-BC immediately buys post-reset dimensions (no 1-tick dead stall)
resetState();
state.crystallizationCount = 5;
state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4'];
state.infinityMilestones = ['inf_mile_1', 'inf_mile_4'];
state.infinityCount = 50;
state.isInfinityBroken = true;
state.pointsLog = new Decimal(400);
state.challengeLevels = { 1: 5, 3: 5, 4: 5, 6: 5, 9: 5 };
state.autobuyers.d1 = true;
state.autobuyers.tick = true;
state.autobuyers.crunch = true;
state.autobuyers.crunchSettings = { mode: 'fixed', value: '308', peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) };
gameLogic.runAutobuyers('max', Date.now() + 10000);
assert(state.infinityCount === 51 && state.dimensions[0].bought > 0, `v0.1.6.19: Auto-BC immediately buys T1 on new run (BC=${state.infinityCount}, T1.bought=${state.dimensions[0].bought})`);

const mainSrc = fs.readFileSync(path.join(rootDir, 'main.js'), 'utf8');
assert(mainSrc.includes('}, 50);') && mainSrc.includes('uiUpdateAccumulator >= 0.095'), 'v0.1.6.19: main.js runs 50ms (20Hz) logic loop with 100ms UI throttle');

// [v0.1.6.20] Ostwald Ripening requires akaganeite > 0 & Akaganeite accumulates in acidic/aerobic surge+growth
resetState();
state.crystallizationCount = 2;
state.reactorSettings.temperature = 70;
state.reactorRipeningActive = true;
state.crystalMass.akaganeite = 0;
assert(Calc.isRipeningActive() === false, 'v0.1.6.20: isRipeningActive() is false when akaganeite === 0');
state.crystalMass.akaganeite = 5.0;
assert(Calc.isRipeningActive() === true, 'v0.1.6.20: isRipeningActive() is true when akaganeite > 0 at 70C');

// Akaganeite accumulates in acidic/aerobic Surge and stays 0 in Goethite optimal
resetState();
state.crystallizationCount = 2;
state.crystalMassCap = 200;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.reactorSettings = Object.assign({}, state.reactorSettings, { temperature: 30, humidity: 90, ph: 1.5, aeration: 100 });
state.reactorDissolvedSolute = 15;
state.reactorSupersaturation = 150;
Action.triggerCrystalSurge({ silent: true });
assert(state.crystalMass.akaganeite >= 3.0, `v0.1.6.20: Acidic/aerobic surge generates Akaganeite (${state.crystalMass.akaganeite.toFixed(2)}g)`);

resetState();
state.crystallizationCount = 2;
state.crystalMassCap = 200;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.reactorSettings = Object.assign({}, state.reactorSettings, { temperature: 30, humidity: 93, ph: 6.0, aeration: 100 });
state.reactorDissolvedSolute = 15;
state.reactorSupersaturation = 150;
Action.triggerCrystalSurge({ silent: true });
assert(state.crystalMass.akaganeite === 0, `v0.1.6.20: Optimal Goethite surge produces 0g Akaganeite (got ${state.crystalMass.akaganeite})`);

// [v0.1.6.21] CM5 always keeps Break Infinity (isInfinityBroken = true)
resetState();
state.crystallizationCount = 7;
state.trialLevels = { 1: 1 };
state.pointsLog = new Decimal(950);
state.isInfinityBroken = false;
Action.applyCrystallizationReset(950); // 8th cryst -> unlocks CM5
assert(state.crystalMilestones.includes('cryst_mile_5') && state.isInfinityBroken === true, 'v0.1.6.21: CM5 keeps isInfinityBroken === true on crystallization reset');
gameLogic.applyReset('eternity');
assert(state.isInfinityBroken === true, 'v0.1.6.21: CM5 keeps isInfinityBroken === true across eternity reset');

// [v0.1.6.22] URL hash auto-import (#import=...) & Netlify migration bridge
vm.runInThisContext(fs.readFileSync(path.join(rootDir, 'core/netlify_migration_bridge.js'), 'utf8'), { filename: 'core/netlify_migration_bridge.js' });
{
    assert(netlifyMigrationBridge.runBridge({ hostname: 'rvell377.github.io', search: '' }) === 'noop_host', 'v0.1.6.22: Bridge is no-op on GitHub Pages');
    assert(netlifyMigrationBridge.runBridge({ hostname: 'mmm2025.netlify.app', search: '?legacy=1' }) === 'legacy_mode', 'v0.1.6.22: Bridge allows ?legacy=1 direct access on Netlify');
    let redirectedTo = null;
    const resEmpty = netlifyMigrationBridge.runBridge({ hostname: 'mmm2025.netlify.app', search: '', replace: (u) => { redirectedTo = u; } });
    assert(resEmpty === 'redirect_empty' && redirectedTo === netlifyMigrationBridge.TARGET_URL, 'v0.1.6.22: Bridge redirects immediately when no save on Netlify');

    // Hash import end-to-end test
    resetState();
    state.crystallizationCount = 12;
    state.crystalPoints = 77;
    const exported = stateManager.exportSave();
    resetState();
    stateManager.isFreshSave = true;
    let clearedUrl = null;
    global.window.history = { replaceState: (_a, _b, u) => { clearedUrl = u; } };
    global.location = { pathname: '/rvell377-sabitaro/', search: '', hash: '#import=' + encodeURIComponent(exported), reload: () => {} };
    global.window.location = global.location;
    const importedOk = stateManager.handleHashImport({ silent: true });
    assert(importedOk === true && state.crystallizationCount === 12 && state.crystalPoints === 77 && clearedUrl === '/rvell377-sabitaro/', 'v0.1.6.22: handleHashImport imports save from #import= and clears URL hash');
}

console.log('========================================================================');
console.log(`RESULTS: ${passed} / ${passed + failed} PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log('========================================================================');
if (failed > 0) process.exit(1);
