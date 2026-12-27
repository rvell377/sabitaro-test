/**
 * scratch/test_phaseB_p1_audit_fixes.js
 * Phase B P1 Spec Mismatches, Broken Achievements/Upgrades, Help & LaTeX Cleanup,
 * Save Migration/Round-Trip, and State Integrity Regression Suite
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

// --- Mock Browser Environment ---
function createMockEl(tag = 'div') {
    const classes = new Set();
    return {
        tagName: tag.toUpperCase(),
        style: {},
        textContent: '',
        innerHTML: '',
        value: '',
        disabled: false,
        children: [],
        classList: {
            add: (c) => classes.add(c),
            remove: (c) => classes.delete(c),
            toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
            contains: (c) => classes.has(c)
        },
        setAttribute: () => {},
        getAttribute: () => null,
        removeAttribute: () => {},
        addEventListener: () => {},
        appendChild: function(c) { this.children.push(c); return c; },
        remove: () => {},
        querySelectorAll: () => [],
        querySelector: () => null
    };
}

const domMap = {};
const lsStore = {};
global.window = global;
global.localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(lsStore, k) ? lsStore[k] : null),
    setItem: (k, v) => { lsStore[k] = String(v); },
    removeItem: (k) => { delete lsStore[k]; }
};
global.location = { reload: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.prompt = () => null;
global.setTimeout = () => 0;
global.clearTimeout = () => {};
global.requestAnimationFrame = () => 0;
global.atob = (b64) => Buffer.from(b64, 'base64').toString('binary');
global.btoa = (bin) => Buffer.from(bin, 'binary').toString('base64');
global.LZString = {
    compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
    decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
};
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
loadScript('ui/ui_templates.js');

global.SoundManager = { play: () => {} };

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function resetFreshState() {
    const s = stateManager.createInitialState();
    s.dimensions = [];
    for (let i = 0; i < 8; i++) {
        s.dimensions.push({
            id: i, name: DIMENSION_NAMES[i], bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
    window.state = s;
    global.state = s;
    state = s;
    return s;
}

console.log('=== Phase B P1 Audit Fixes Regression Suite ===\n');

// ------------------------------------------------------------------
// 1. Normal Upgrades: click_combo, invest_re, auto_refine
// ------------------------------------------------------------------
console.log('[1] Normal Upgrades (click_combo, invest_re, auto_refine)');
resetFreshState();
{
    const clickComboUpg = GAME_DATA.upgrades.find(u => u.id === 'click_combo');
    assert(clickComboUpg && clickComboUpg.name === '連続研磨の極意', 'click_combo renamed from duplicate to 連続研磨の極意');

    state.dimensions[0].countLog = new Decimal(2);
    state.totalClicks = 10000;
    const baseClick = Calc.getClickPowerLog().toNumber();
    state.upgrades.push('click_combo');
    const boostedClick = Calc.getClickPowerLog().toNumber();
    assert(boostedClick > baseClick + 0.5, `click_combo boosts click power (${baseClick.toFixed(3)} -> ${boostedClick.toFixed(3)})`);

    resetFreshState();
    state.dimensions[0].bought = 100;
    state.dimensions[1].bought = 0;
    const d0Before = Calc.getDimMultLog(0).toNumber();
    const d1Before = Calc.getDimMultLog(1).toNumber();
    state.upgrades.push('invest_re');
    const d0After = Calc.getDimMultLog(0).toNumber();
    const d1After = Calc.getDimMultLog(1).toNumber();
    assert(Math.abs(d0After - d0Before) < 1e-9, 'invest_re does not boost max-bought dimension');
    assert(d1After > d1Before + 0.1, `invest_re gently boosts lowest-bought dimension (${d1Before.toFixed(3)} -> ${d1After.toFixed(3)})`);

    resetFreshState();
    state.dimensions[0].countLog = new Decimal(5);
    state.pointsLog = new Decimal(5);
    const s1 = Calc.calculateOfflineProgress(100);
    resetFreshState();
    state.dimensions[0].countLog = new Decimal(5);
    state.pointsLog = new Decimal(5);
    state.upgrades.push('auto_refine');
    const s2 = Calc.calculateOfflineProgress(100);
    const diffLog = s2.rustGainedLog.sub(s1.rustGainedLog).toNumber();
    assert(Math.abs(diffLog - Math.log10(1.15)) < 1e-4, `auto_refine grants +15% offline efficiency (deltaLog=${diffLog.toFixed(4)})`);
}

// ------------------------------------------------------------------
// 2. Achievements: ach_77, ch_overkill, reach_e1e500, ach_89, ach_ic_downshift
// ------------------------------------------------------------------
console.log('\n[2] Achievements (ach_77, ch_overkill, reach_e1e500, ach_89, ach_ic_downshift)');
resetFreshState();
{
    // ach_77: 10 consecutive auto-prestiges within 1500ms (e.g. 1200ms)
    let t = 100000;
    state.lastPrestigeTime = t;
    for (let i = 0; i < 10; i++) {
        t += 1200; // >1000ms (autobuyer guard) and <=1500ms (new ach_77 threshold)
        Challenge.applyReset('prestige', false, true, t);
    }
    assert(state.achievements.includes('ach_77'), 'ach_77 unlocks on 10 auto-prestiges at 1200ms interval (<=1500ms)');

    // ch_overkill: uses goalLog + 1 without NaN
    resetFreshState();
    const chOverkill = GAME_DATA.achievements.find(a => a.id === 'ch_overkill');
    state.activeChallenge = 1; // goalLogs[0] = 16
    state.pointsLog = new Decimal(16.5);
    assert(chOverkill.check(state) === false, 'ch_overkill false below goalLog + 1 (16.5 < 17)');
    state.pointsLog = new Decimal(17.1);
    assert(chOverkill.check(state) === true, 'ch_overkill true at goalLog + 1 (17.1 >= 17)');

    // reach_e1e500: requires true ee500 (pointsLog >= 1e500), NOT 500
    resetFreshState();
    const reachEE500 = GAME_DATA.achievements.find(a => a.id === 'reach_e1e500');
    state.pointsLog = new Decimal(600);
    assert(reachEE500.check(state) === false, 'reach_e1e500 false at e600');
    state.pointsLog = Decimal.fromString('1e500');
    assert(reachEE500.check(state) === true, 'reach_e1e500 true at ee500');

    // ach_89 (1.15x) & ach_ic_downshift (1.1x)
    resetFreshState();
    const baseMult = Calc.getDimMultLog(0).toNumber();
    state.achievements.push('ach_89');
    const mult89 = Calc.getDimMultLog(0).toNumber();
    const achBasePerAch = Math.log10(1.01); // 1% per achievement from getAchievementMultLog
    assert(Math.abs((mult89 - baseMult) - (Math.log10(1.15) + achBasePerAch)) < 1e-4, 'ach_89 applies 1.15x global multiplier');

    state.achievements.push('ach_ic_downshift');
    const multDown = Calc.getDimMultLog(0).toNumber();
    const expectedExtra = Math.log10(1.1) + (Math.log10(1.02) - Math.log10(1.01));
    assert(Math.abs((multDown - mult89) - expectedExtra) < 1e-4, 'ach_ic_downshift applies 1.1x global multiplier');
}

// ------------------------------------------------------------------
// 3. Shop.buyTick IC5 scaling, t1_100 consistency, ach_84 IP/s
// ------------------------------------------------------------------
console.log('\n[3] Shop.buyTick IC5 scaling, t1_100 consistency, ach_84 IP/s');
resetFreshState();
{
    state.infinityCount = 1;
    state.isInfinityBroken = true;
    state.challengeLevels[5] = 5; // IC5 Lv.5 => reward 0.80
    state.pointsLog = new Decimal(50);
    state.tickCostLog = new Decimal(3);
    Shop.buyTick('1');
    const expectedTickCost = 3 + Math.log10(Math.pow(10, 0.80));
    assert(Math.abs(state.tickCostLog.toNumber() - expectedTickCost) < 1e-6, `buyTick applies IC5 reward (${state.tickCostLog.toNumber().toFixed(4)} vs ${expectedTickCost.toFixed(4)})`);

    // t1_100 consistency between getBuyCostLog and buyDimension
    resetFreshState();
    state.achievements.push('t1_100');
    state.pointsLog = new Decimal(20);
    const cost10 = Shop.getBuyCostLog(0, 10).toNumber();
    const baseM = Math.log10(Math.pow(15, 0.9));
    const expectedCost10 = 1 + Math.log10((Math.pow(10, 10 * baseM) - 1) / (Math.pow(10, baseM) - 1));
    assert(Math.abs(cost10 - expectedCost10) < 1e-5, 'getBuyCostLog applies t1_100 matching buyDimension');

    // ach_84 in getTotalIPPerSecLog
    resetFreshState();
    state.infinityCount = 1;
    state.isInfinityBroken = true;
    state.pointsLog = new Decimal(400);
    state.infinityUpgrades.push('passive_crunch');
    const ipsWithout84 = gameLogic.getTotalIPPerSecLog().toNumber();
    state.achievements.push('ach_84');
    const ipsWith84 = gameLogic.getTotalIPPerSecLog().toNumber();
    assert(Math.abs((ipsWith84 - ipsWithout84) - Math.log10(3)) < 1e-4, `getTotalIPPerSecLog applies ach_84 30% vs 10% (+log10(3)=${(ipsWith84 - ipsWithout84).toFixed(4)})`);
}

// ------------------------------------------------------------------
// 4. IC / CT Mutual Exclusion, CT3/4 IM10 disabled, CT2 pH=1.0
// ------------------------------------------------------------------
console.log('\n[4] IC/CT Mutual Exclusion, CT3/4 IM10 Disabled, CT2 pH=1.0');
resetFreshState();
{
    state.infinityCount = 10;
    state.infinityMilestones = ['inf_mile_1', 'inf_mile_4', 'inf_mile_10', 'inf_mile_50'];
    state.crystallizationCount = 1;

    Challenge.startChallenge(2);
    assert(state.activeChallenge === 2 && state.activeCrystalTrial === null, 'startChallenge activates IC2');
    Action.startTrial(3);
    assert(state.activeCrystalTrial === 3 && state.activeChallenge === null, 'startTrial clears activeChallenge (mutual exclusion)');
    assert(state.tempSetting === undefined && state.phSetting === undefined && state.humSetting === undefined, 'startTrial does not write dead tempSetting/phSetting/humSetting');
    Challenge.startChallenge(1);
    assert(state.activeChallenge === 1 && state.activeCrystalTrial === null, 'startChallenge clears activeCrystalTrial (mutual exclusion)');

    // CT3 disables inf_mile_10 in autobuyer_logic.js
    resetFreshState();
    state.infinityCount = 10;
    state.infinityMilestones = ['inf_mile_1', 'inf_mile_4', 'inf_mile_10', 'inf_mile_50'];
    state.activeCrystalTrial = 3;
    state.autobuyers.prestige = true;
    state.autobuyers.prestigeSettings = { mode: 'fixed', value: '1' };
    state.pointsLog = new Decimal(50);
    state.lastPrestigeTime = 0;
    const preBefore = state.prestigeCount;
    gameLogic.runAutobuyers(Date.now());
    assert(state.prestigeCount === preBefore, 'CT3 disables inf_mile_10 prestige autobuyer');

    // CT4 disables inf_mile_1 and inf_mile_4 startPointsLog in applyReset
    state.activeCrystalTrial = 4;
    Challenge.applyReset('prestige', false, false, Date.now());
    assert(state.pointsLog.toNumber() === 1, `CT4 disables IM1/IM4 startPointsLog (pointsLog=${state.pointsLog.toNumber()})`);

    // CT2 Ostwald Ripening pH=1.0 check in source
    const crystSrc = fs.readFileSync(path.join(ROOT, 'logic/crystallization_logic.js'), 'utf8');
    assert(!crystSrc.includes('if (state.activeCrystalTrial === 2) calcPh = 7.0'), 'CT2 Ostwald Ripening calcPh=7.0 bug removed');
    assert(crystSrc.includes('if (state.activeCrystalTrial === 2) calcPh = 1.0'), 'CT2 uses calcPh = 1.0');
}

// ------------------------------------------------------------------
// 5. getNextGoalInfo, CM8 clamp, Study 112, Surge mass-cap guard
// ------------------------------------------------------------------
console.log('\n[5] getNextGoalInfo, CM8 clamp, Study 112, Surge mass-cap guard');
resetFreshState();
{
    // getNextGoalInfo unlockedSculptures
    state.crystallizationCount = 50;
    state.crystalMilestones = GAME_DATA.crystalMilestones.map(m => m.id);
    state.unlockedSculptures = GAME_DATA.sculptures.map(sc => sc.id);
    const goalAllSculpted = Calc.getNextGoalInfo(state);
    assert(goalAllSculpted && goalAllSculpted.targetName === '至高の結晶工房', 'getNextGoalInfo checks unlockedSculptures and advances when all crafted');

    // getNextGoalInfo IC maxLevel clamp
    resetFreshState();
    state.infinityCount = 100;
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);
    GAME_DATA.challenges.forEach(c => {
        state.challengeLevels[c.id] = c.maxLevel || c.goalLogs.length;
    });
    const goalAfterIC = Calc.getNextGoalInfo(state);
    assert(goalAfterIC && goalAfterIC.targetName === '永久の風 (Eternity)', 'getNextGoalInfo clamps IC goal to ch.maxLevel (moves to Eternity when all maxed)');

    // CM8 clamp in getChallengeReward
    resetFreshState();
    state.infinityCount = 10;
    state.crystalMilestones = ['cryst_mile_8'];
    assert(Calc.getChallengeReward(5) === 0.65, 'CM8 gives IC5 Lv.8 reward (0.65)');
    assert(Calc.getChallengeReward(6) === 'precision', 'CM8 gives IC6 maxLevel Lv.5 reward (precision)');

    // Study 112 uses Math.max(rawCrystallon, totalCrystalMass)
    resetFreshState();
    state.pointsLog = new Decimal(950);
    state.rawCrystallon = 0;
    state.crystalMass = { goethite: 10000, hematite: 0, magnetite: 0, akaganeite: 0 };
    const cpBefore112 = Calc.getCPGain();
    state.unlockedStudies = [112];
    const cpAfter112 = Calc.getCPGain();
    assert(cpAfter112 >= cpBefore112 + 10, `Study 112 grants CP bonus from crystalMass even when rawCrystallon=0 (${cpBefore112} -> ${cpAfter112})`);

    // triggerCrystalSurge mass-cap guard
    resetFreshState();
    state.crystalMassCap = 100;
    state.crystalMass = { goethite: 100, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.reactorSupersaturation = 140;
    state.reactorDissolvedSolute = 25;
    const surged = Action.triggerCrystalSurge();
    assert(surged === false && state.reactorDissolvedSolute === 25 && state.reactorSupersaturation === 140, 'triggerCrystalSurge blocks and preserves solute when remainingCap <= 0');
}

// ------------------------------------------------------------------
// 6. Zero raw LaTeX / Markdown, duplicate %, version check
// ------------------------------------------------------------------
console.log('\n[6] Help & HTML Cleanup + Version Integrity');
{
    const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const dbSrc = fs.readFileSync(path.join(ROOT, 'data/database.js'), 'utf8');
    const smSrc = fs.readFileSync(path.join(ROOT, 'core/state_manager.js'), 'utf8');

    assert(!htmlSrc.includes('$\\sigma'), 'index.html has zero raw LaTeX ($\\sigma)');
    assert(!dbSrc.includes('$\\sigma') && !dbSrc.includes('$('), 'database.js has zero raw LaTeX');
    const helpCombined = GAME_DATA.help.map(h => h.content).join('\n');
    assert(!helpCombined.includes('**') && !helpCombined.includes('`sbt2_`'), 'Help entries have zero raw Markdown (** or `sbt2_`)');
    assert(!htmlSrc.includes('reactor-aeration-val">0</span> %'), 'index.html has no duplicate trailing % on reactor-aeration-val');
    assert(/const CURRENT_VERSION = "0\.1\.6\.\d+";/.test(smSrc), 'CURRENT_VERSION remains 0.1.6.xx (not bumped to 0.1.7.00)');
}

// ------------------------------------------------------------------
// 7. Legacy Save Migration & sbt3_ Round-Trip + Fresh Save Popup Suppression
// ------------------------------------------------------------------
console.log('\n[7] Save Migration (v0.1.4/v0.1.5/v0.1.6.00), sbt3_ Round-Trip, Fresh Save Popup');
{
    // Fresh save suppresses major update popup
    delete lsStore['sabitaro-save-v010'];
    resetFreshState();
    const loadedFresh = stateManager.loadGame();
    assert(loadedFresh === false && stateManager.isFreshSave === true && state.lastSeenMajorUpdateVersion === '0.1.7', 'Fresh save sets isFreshSave=true and suppresses major update popup');

    // Legacy migrations
    const legacyVersions = ['0.1.4', '0.1.5', '0.1.6.00'];
    for (const ver of legacyVersions) {
        const legacyPayload = JSON.stringify({
            version: ver,
            pointsLog: '123.45',
            prestigePointsLog: '12.3',
            infinityPointsLog: '4.5',
            infinityCount: 3,
            dimensions: [{ id: 1, countLog: '10', bought: 25, costLog: '30', baseProduction: 1 }]
        });
        const imported = stateManager.importSave(legacyPayload);
        assert(imported === true, `Legacy v${ver} JSON save imports cleanly`);
        const loaded = stateManager.loadGame();
        assert(loaded === true && state.infinityCount === 3 && Math.abs(state.pointsLog.toNumber() - 123.45) < 1e-4, `Legacy v${ver} loads and preserves progress`);
    }

    // sbt3_ export/import round-trip
    resetFreshState();
    state.pointsLog = new Decimal(555.5);
    state.infinityCount = 7;
    state.crystallizationCount = 2;
    const exported = stateManager.exportSave();
    assert(typeof exported === 'string' && exported.startsWith('sbt3_'), 'exportSave produces sbt3_ format');
    resetFreshState();
    const impOk = stateManager.importSave(exported);
    const loadOk = stateManager.loadGame();
    assert(impOk && loadOk && state.infinityCount === 7 && state.crystallizationCount === 2 && Math.abs(state.pointsLog.toNumber() - 555.5) < 1e-4, 'sbt3_ export/import/load round-trip preserves state');
}

console.log(`\n=== Results: ${passCount} passed, ${failCount} failed ===`);
process.exit(failCount > 0 ? 1 : 0);
