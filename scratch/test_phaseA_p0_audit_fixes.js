/**
 * scratch/test_phaseA_p0_audit_fixes.js
 * Phase A P0 Critical Audit Fixes Regression Suite (C1, C2, C3/Offline, C4, C7, C8)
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
global.window = global;
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.location = { reload: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.setTimeout = () => 0;
global.clearTimeout = () => {};
global.requestAnimationFrame = () => 0;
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
global.saveGame = () => {};

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function createFreshState() {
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

console.log('========================================================================');
console.log('  Phase A P0 Critical Audit Fixes Regression Suite');
console.log('========================================================================\n');

// ------------------------------------------------------------------------
// C1: CT1 / CT3 / CT4 clearability vs getRustSoftcapLimit (<= 50,000)
// ------------------------------------------------------------------------
console.log('--- [C1] CT1 / CT3 / CT4 Clearability & Under-Geared Rejection ---');
{
    // Under-geared checks
    const ct1Under = Calc.applyTrialLogCompression(500, 1).toNumber();
    const ct3Under = Calc.applyTrialLogCompression(5000, 3).toNumber();
    const ct4Under = Calc.applyTrialLogCompression(10000, 4).toNumber();
    assert(ct1Under < 250, `CT1 under-geared (raw e500) stays < e250 (got e${ct1Under.toFixed(2)})`);
    assert(ct3Under < 1100, `CT3 under-geared (raw e5000) stays < e1100 (got e${ct3Under.toFixed(2)})`);
    assert(ct4Under < 1500, `CT4 under-geared (raw e10000) stays < e1500 (got e${ct4Under.toFixed(2)})`);

    // Clearable well below 50,000 softcap limit
    const ct1Clear = Calc.applyTrialLogCompression(2000, 1).toNumber();
    const ct3Clear = Calc.applyTrialLogCompression(15000, 3).toNumber();
    const ct4Clear = Calc.applyTrialLogCompression(28000, 4).toNumber();
    assert(ct1Clear >= 350, `CT1 geared (raw e2000) clears e350 (got e${ct1Clear.toFixed(2)})`);
    assert(ct3Clear >= 1400, `CT3 geared (raw e15000) clears e1400 (got e${ct3Clear.toFixed(2)})`);
    assert(ct4Clear >= 2200, `CT4 geared (raw e28000) clears e2200 (got e${ct4Clear.toFixed(2)})`);

    // Real Action.startTrial(1..4) + tick simulation
    const trialConfigs = [
        { id: 1, goal: 350, producerIdx: 0, countLog: 1900, crystCount: 10 },
        { id: 2, goal: 700, producerIdx: 0, countLog: 800, crystCount: 10 },
        { id: 3, goal: 1400, producerIdx: 4, countLog: 15000, crystCount: 12 },
        { id: 4, goal: 2200, producerIdx: 7, countLog: 28000, crystCount: 16 }
    ];

    for (const tc of trialConfigs) {
        createFreshState();
        state.crystallizationCount = tc.crystCount;
        state.isInfinityBroken = true;
        state.infinityCount = 100;
        state.totalInfinityCount = 100;
        Action.startTrial(tc.id);
        assert(state.activeCrystalTrial === tc.id, `Action.startTrial(${tc.id}) activated trial ${tc.id}`);
        const softcap = Calc.getRustSoftcapLimit();
        assert(tc.countLog <= softcap, `CT${tc.id} simulated raw power (e${tc.countLog}) <= softcap (e${softcap})`);

        if (tc.id === 4) {
            // CT4: T8 cascades down to T1; simulate T8 present and run ticks
            state.dimensions[7].bought = 100;
            state.dimensions[7].countLog = new Decimal(tc.countLog);
            for (let t = 0; t < 20; t++) {
                gameLogic.produce(1.0);
            }
        } else {
            state.dimensions[tc.producerIdx].bought = 100;
            state.dimensions[tc.producerIdx].countLog = new Decimal(tc.countLog);
            for (let t = 0; t < 5; t++) {
                gameLogic.produce(1.0);
            }
        }

        const reached = state.pointsLog.toNumber();
        const clearedByHook = Boolean(state.trialLevels && state.trialLevels[tc.id] >= 1);
        assert(clearedByHook || reached >= tc.goal, `CT${tc.id} real tick simulation clears goal e${tc.goal} (trialCleared=${clearedByHook}, pointsLog=e${reached.toFixed(2)})`);
        if (state.activeCrystalTrial) Action.exitTrial();
    }
}

// ------------------------------------------------------------------------
// C2: getInfGainLog() monotonicity across R in [308.25, 924.75] (crystCount === 0, Post-BI)
// ------------------------------------------------------------------------
console.log('\n--- [C2] getInfGainLog() Monotonicity (crystCount === 0, Post-BI, High Bonus) ---');
{
    createFreshState();
    state.crystallizationCount = 0;
    state.isInfinityBroken = true;
    state.infinityCount = 200;
    state.totalInfinityCount = 200;
    state.prestigePointsLog = new Decimal(120); // High PP for latent_mem
    state.infinityPointsLog = new Decimal(15);
    state.infinityMilestones = ['inf_mile_7', 'inf_mile_10', 'inf_mile_50', 'inf_mile_100'];
    state.infinityUpgrades = ['latent_mem', 'break_after', 'speed_crunch'];
    state.achievements = ['fast_inf', 'inf_pts_6', 'ch_all_clr', 'reach_308', 'ch_overkill', 'ach_82'];
    state.challengeLevels = { 10: 5 };
    state.lastCrunchTime = Date.now();

    const sampleRs = [308.25, 308.5, 310, 320, 338.25, 350, 368.25, 380, 420, 500, 650, 800, 924.75];
    let prevGain = -Infinity;
    let monotonic = true;
    let maxDrop = 0;

    for (const r of sampleRs) {
        state.pointsLog = new Decimal(r);
        const g = Calc.getInfGainLog().toNumber();
        if (g < prevGain - 1e-12) {
            monotonic = false;
            maxDrop = Math.max(maxDrop, prevGain - g);
        }
        prevGain = g;
    }

    assert(monotonic, `getInfGainLog() is strictly monotonically non-decreasing across [308.25, 924.75] (maxDrop=${maxDrop.toFixed(4)})`);

    // Check specifically no cliff between 308.25 and 368.25
    state.pointsLog = new Decimal(308.25);
    const g308 = Calc.getInfGainLog().toNumber();
    state.pointsLog = new Decimal(368.25);
    const g368 = Calc.getInfGainLog().toNumber();
    assert(g368 > g308, `getInfGainLog(368.25)=${g368.toFixed(2)} > getInfGainLog(308.25)=${g308.toFixed(2)} (no cliff)`);
}

// ------------------------------------------------------------------------
// C3: Offline Progress CT Compression Enforcement & No Double-Dipping
// ------------------------------------------------------------------------
console.log('\n--- [C3] Offline CT Compression & No Double-Dipping ---');
{
    // CT1 offline compression
    createFreshState();
    state.crystallizationCount = 5;
    state.isInfinityBroken = true;
    Action.startTrial(1);
    state.dimensions[0].bought = 10;
    state.dimensions[0].countLog = new Decimal(500);
    Calc.calculateOfflineProgress(3600);
    const expectedCT1 = Calc.applyTrialLogCompression(state.trialRawPointsLog, 1).toNumber();
    assert(state.trialRawPointsLog !== null && state.trialRawPointsLog.toNumber() >= 500, `CT1 offline accumulates trialRawPointsLog (${state.trialRawPointsLog.toNumber().toFixed(2)})`);
    assert(Math.abs(state.pointsLog.toNumber() - expectedCT1) < 1e-6, `CT1 offline applies trial compression (pointsLog=${state.pointsLog.toNumber().toFixed(2)} === ${expectedCT1.toFixed(2)})`);
    assert(state.pointsLog.toNumber() < 350, `CT1 offline with under-geared e500 cannot exploit-clear e350 (got e${state.pointsLog.toNumber().toFixed(2)})`);

    // CT3 offline uses T5 (dimensions[4]), ignores T1 (dimensions[0])
    createFreshState();
    state.crystallizationCount = 5;
    state.isInfinityBroken = true;
    Action.startTrial(3);
    state.dimensions[0].bought = 100;
    state.dimensions[0].countLog = new Decimal(5000); // T1 inactive in CT3!
    state.dimensions[4].countLog = new Decimal(-Infinity); // T5 not owned
    Calc.calculateOfflineProgress(3600);
    assert(state.pointsLog.toNumber() <= 1, `CT3 offline ignores disabled T1 (pointsLog=${state.pointsLog.toNumber().toFixed(2)})`);

    state.dimensions[4].bought = 10;
    state.dimensions[4].countLog = new Decimal(5000); // T5 active in CT3
    Calc.calculateOfflineProgress(3600);
    const expectedCT3 = Calc.applyTrialLogCompression(state.trialRawPointsLog, 3).toNumber();
    assert(Math.abs(state.pointsLog.toNumber() - expectedCT3) < 1e-6, `CT3 offline uses T5 and applies CT3 compression (${state.pointsLog.toNumber().toFixed(2)})`);
    assert(state.pointsLog.toNumber() < 1400, `CT3 offline under-geared e5000 cannot exploit-clear e1400`);

    // Verify main.js no longer auto-calls calculateOfflineProgress on load or visibilitychange
    const mainSrc = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
    assert(!mainSrc.includes('Calc.calculateOfflineProgress('), 'main.js does not double-dip by auto-calling Calc.calculateOfflineProgress()');
}

// ------------------------------------------------------------------------
// C4: Study 99 Sequence Break Fixed
// ------------------------------------------------------------------------
console.log('\n--- [C4] Study 99 Sequence Break Fixed ---');
{
    const study99 = GAME_DATA.crystalStudies.find(s => s.id === 99);
    assert(study99 && Array.isArray(study99.req) && !study99.req.includes(1), 'Study 99 req does NOT include Study 1');
    assert(study99 && study99.req.includes(91) && study99.req.includes(92), 'Study 99 req includes [91, 92]');
    assert(study99 && Array.isArray(study99.visualLoopbacks) && study99.visualLoopbacks.includes(1), 'Study 99 visualLoopbacks includes [1]');

    createFreshState();
    state.crystalPoints = 1000;
    state.unlockedStudies = [1];
    const buyWith1Only = Action.buyStudy(99);
    assert(buyWith1Only === false && !state.unlockedStudies.includes(99), 'Study 1 alone CANNOT buy Study 99');

    state.unlockedStudies = [1, 91];
    const buyWith91 = Action.buyStudy(99);
    assert(buyWith91 === true && state.unlockedStudies.includes(99), 'Study 91 unlocks Study 99 properly');
}

// ------------------------------------------------------------------------
// C7: 1e20 Prestige Threshold Consistency & No Blocking 1e25 Alert
// ------------------------------------------------------------------------
console.log('\n--- [C7] 1e20 Prestige Threshold & Removal of Blocking 1e25 Alert ---');
{
    const fastPre10 = GAME_DATA.achievements.find(a => a.id === 'fast_pre_10');
    const noClickPre = GAME_DATA.achievements.find(a => a.id === 'no_click_pre');

    createFreshState();
    state.lastPrestigeTime = Date.now();
    state.totalClicks = 0;

    state.pointsLog = new Decimal(12);
    assert(!fastPre10.check(state), 'fast_pre_10 does NOT trigger at 1e12');
    assert(!noClickPre.check(state), 'no_click_pre does NOT trigger at 1e12');

    state.pointsLog = new Decimal(20);
    assert(fastPre10.check(state), 'fast_pre_10 triggers at 1e20');
    assert(noClickPre.check(state), 'no_click_pre triggers at 1e20');

    const help2 = GAME_DATA.help.find(h => h.title && h.title.includes('転生'));
    assert(help2 && help2.content.includes('1.00e20') && !help2.content.includes('1.00e12'), 'Help #2 specifies 1.00e20 (not 1.00e12)');

    const uiMgrSrc = fs.readFileSync(path.join(ROOT, 'ui/ui_manager.js'), 'utf8');
    assert(uiMgrSrc.includes('if (pts >= 20)') && !uiMgrSrc.includes('1.00e12（1兆）'), 'Apprentice Tutorial Step 5 checks pts >= 20 and displays 1.00e20');

    const mainSrc = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
    assert(!mainSrc.includes('1e25 錆に到達して転生すると'), 'Stale blocking 1e25 alert removed from main.js');
}

// ------------------------------------------------------------------------
// C8: IM50 Break Infinity 5e5 Discount UI & Logic
// ------------------------------------------------------------------------
console.log('\n--- [C8] IM50 Break Infinity Discount UI (5.00e5 vs 1.00e6) ---');
{
    createFreshState();
    const biBtn = createMockEl('button');
    uiManager.elements = { breakInfinityBtn: biBtn };
    state.infinityPointsLog = new Decimal(Math.log10(5e5));
    state.isInfinityBroken = false;

    // Before reaching Infinity (no BC, IP = -Infinity): button stays hidden
    state.infinityCount = 0;
    state.totalInfinityCount = 0;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.infinityMilestones = [];
    uiManager.updateUIResetButtons('Scientific');
    assert(biBtn.style.display === 'none' && biBtn.disabled === true, 'Before reaching Infinity, Break Infinity button stays hidden');

    // After reaching Infinity (5e5 IP) without IM50: visible & disabled with 1.00e6 cost
    state.infinityCount = 1;
    state.infinityPointsLog = new Decimal(Math.log10(5e5));
    state.infinityMilestones = [];
    uiManager.updateUIResetButtons('Scientific');
    assert(biBtn.style.display === 'block' && biBtn.disabled === true, 'Without IM50, Break Infinity button visible & disabled at 5e5 IP');
    assert(biBtn.textContent.includes('1.00e6'), `Without IM50, Break Infinity button shows 1.00e6 (${biBtn.textContent})`);

    // With IM50
    state.infinityMilestones = ['inf_mile_50'];
    uiManager.updateUIResetButtons('Scientific');
    assert(biBtn.style.display === 'block' && biBtn.disabled === false, 'With IM50, Break Infinity button visible & enabled at 5e5 IP');
    assert(biBtn.textContent.includes('5.00e5'), `With IM50, Break Infinity button shows 5.00e5 (${biBtn.textContent})`);

    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert(!indexHtml.includes('コスト: 100 ∞錆'), 'index.html no longer has stale "コスト: 100 ∞錆" placeholder');
    assert(indexHtml.includes('コスト: 1.00e6 ∞錆'), 'index.html has updated "コスト: 1.00e6 ∞錆" label');
}

console.log('\n========================================================================');
console.log(`  Phase A P0 Audit Fixes Results: ${passCount} passed, ${failCount} failed`);
console.log('========================================================================');
process.exit(failCount > 0 ? 1 : 0);
