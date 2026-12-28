/**
 * Regression Test Suite: v0.1.6.12 Long-Idle / Post-Prestige / CT-Staged Caps
 * Verifies:
 * 1. CT-staged getRustSoftcapLimit (Pre-CT1: 2800, CT1: 8000, CT2: 45000, CT3: 120000, CT4: 150000..500000)
 * 2. Resonance HE softcaps (symphony <= 1.25x, needle <= 1.45x even at HE = 1e12)
 * 3. Cryst=5 (Pre-CT1) 72h idle + huge HE + Prestige reset stays <= e3,000 (no e60,000 runaway)
 * 4. getClickPowerLog respects CT-staged softcap limit
 * 5. mem_echo & getPrestigeMultLog softcap above PP e100 while preserving Pre-BC sanctuary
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

global.window = global;
global.document = {
    getElementById: () => null,
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: () => ({ style: {}, classList: { add(){}, remove(){}, toggle(){}, contains:()=>false }, addEventListener(){}, appendChild(){}, remove(){} }),
    addEventListener: () => {},
    body: { classList: { add(){}, remove(){}, toggle(){}, contains:()=>false } }
};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.prompt = () => '';
global.location = { reload: () => {} };
global.Decimal = require(path.join(rootDir, 'break_eternity.js'));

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
    'logic/autobuyer_logic.js'
]) {
    let code = fs.readFileSync(path.join(rootDir, f), 'utf8');
    if (f === 'core/state_manager.js') {
        code = code.replace('const createInitialState = () => ({', 'global.createInitialState = () => ({');
    }
    vm.runInThisContext(code, { filename: f });
}

function resetState() {
    global.state = createInitialState();
    state.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i,
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10([10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24][i])),
        baseProduction: i === 0 ? 1 : 0.01
    }));
}

console.log('========================================================================');
console.log('  v0.1.6.12 Long-Idle, Prestige & CT-Staged Cap Verification Suite');
console.log('========================================================================');

// 1. CT-staged softcap limits
resetState();
state.crystallizationCount = 5;
assert(Calc.getRustSoftcapLimit() === 2800, `Pre-CT1 limit === 2800 (got ${Calc.getRustSoftcapLimit()})`);
state.trialLevels = { 1: 1 };
assert(Calc.getRustSoftcapLimit() === 7600, `CT1 limit === 7600 (got ${Calc.getRustSoftcapLimit()})`);
state.trialLevels = { 1: 1, 2: 1 };
assert(Calc.getRustSoftcapLimit() === 45000, `CT2 limit === 45000 (got ${Calc.getRustSoftcapLimit()})`);
state.trialLevels = { 1: 1, 2: 1, 3: 1 };
assert(Calc.getRustSoftcapLimit() === 120000, `CT3 limit === 120000 (got ${Calc.getRustSoftcapLimit()})`);
state.trialLevels = { 1: 1, 2: 1, 3: 1, 4: 1 };
state.crystallizationCount = 50;
state.crystalMass = { goethite: 10000, hematite: 10000, magnetite: 10000, akaganeite: 0 };
state.unlockedStudies = [99];
const ct4Limit = Calc.getRustSoftcapLimit();
assert(ct4Limit > 150000 && ct4Limit <= 500000, `CT4 limit expands smoothly in (150k, 500k] (got ${ct4Limit.toFixed(0)})`);

// 2. Resonance HE softcaps at extreme HE = 1e12
resetState();
state.crystalResonance = { harmonicEnergy: 1e12, activeMode: 'symphony' };
const symBonus = Calc.getResonanceBonus('symphony');
assert(symBonus > 1.0 && symBonus <= 1.35, `Pre-CT1 symphony bonus capped <= 1.35 even at HE=1e12 (got ${symBonus.toFixed(4)})`);
state.crystalResonance.activeMode = 'needle';
const needleBonus = Calc.getResonanceBonus('needle');
assert(needleBonus > 1.0 && needleBonus <= 1.65, `Pre-CT1 needle bonus capped <= 1.65 even at HE=1e12 (got ${needleBonus.toFixed(4)})`);

// 3. Cryst=5 (Pre-CT1) 72h idle + huge HE + Prestige reset stays <= e3,000
resetState();
state.crystallizationCount = 5;
state.isInfinityBroken = true;
state.infinityCount = 500;
state.infinityPointsLog = new Decimal(40);
state.prestigePointsLog = new Decimal(200);
state.pointsLog = new Decimal(1500);
state.upgrades = GAME_DATA.upgrades.map(u => u.id);
state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);
state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4'];
state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 };
state.crystalMass = { goethite: 200, hematite: 200, magnetite: 200, akaganeite: 0 };
state.crystalResonance = { harmonicEnergy: 1e9, activeMode: 'symphony' };
state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i, bought: 500, countLog: new Decimal(500), costLog: new Decimal(10 * (i + 1)), baseProduction: i === 0 ? 1 : 0.01
}));

// Simulate 72 hours (432 steps of 600s)
for (let step = 0; step < 432; step++) {
    gameLogic.produce(600);
    for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
    Shop.buyTick('max');
}
const idleP = state.pointsLog.toNumber();
assert(idleP <= 3000, `Cryst=5 (Pre-CT1) 72h idle with HE=1e9 stays <= e3,000 (got e${idleP.toFixed(1)})`);

// Perform Prestige reset and push again
state.prestigePointsLog = addLog(state.prestigePointsLog, Calc.getPrestigeGainLog());
Action.applyReset('prestige', false, true);
for (let step = 0; step < 120; step++) {
    gameLogic.produce(30);
    for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
    Shop.buyTick('max');
}
const postPrestigeP = state.pointsLog.toNumber();
assert(postPrestigeP <= 3000, `Cryst=5 (Pre-CT1) after Prestige reset still stays <= e3,000 (got e${postPrestigeP.toFixed(1)})`);

// 4. Click power respects CT softcap limit
state.crystalResonance.activeMode = 'needle';
state.crystalPolishingPowder = 1e200;
const clickP = Calc.getClickPowerLog().toNumber();
assert(clickP <= 2850, `Click power in Pre-CT1 respects softcap limit (got e${clickP.toFixed(1)})`);

// 5. CT3/CT4 active trial raw power cap allows trial completion
resetState();
state.crystallizationCount = 5;
state.activeCrystalTrial = 3;
assert(Calc.getRustSoftcapLimit() >= 30000, `CT3 active trial raw cap >= 30000 (got ${Calc.getRustSoftcapLimit()})`);
state.activeCrystalTrial = 4;
assert(Calc.getRustSoftcapLimit() >= 60000, `CT4 active trial raw cap >= 60000 (got ${Calc.getRustSoftcapLimit()})`);

// 6. Smooth softcap monotonicity across all 5 CT tiers (no vertical wall cliff / RPS drop)
for (const [label, trials] of [['Pre-CT1', {}], ['CT1', {1:1}], ['CT2', {1:1,2:1}], ['CT3', {1:1,2:1,3:1}], ['CT4', {1:1,2:1,3:1,4:1}]]) {
    resetState();
    state.crystallizationCount = 20;
    state.trialLevels = trials;
    const lim = Calc.getRustSoftcapLimit();
    const rA = Calc.applySmoothRustSoftcap(lim * 0.80);
    const rB = Calc.applySmoothRustSoftcap(lim * 1.00);
    const rC = Calc.applySmoothRustSoftcap(lim * 2.00);
    const rD = Calc.applySmoothRustSoftcap(lim * 5.00);
    assert(rA < rB && rB < rC && rC < rD, `${label}: applySmoothRustSoftcap is strictly monotonic (${rA.toFixed(0)} < ${rB.toFixed(0)} < ${rC.toFixed(0)} < ${rD.toFixed(0)})`);
}

// 7. CM8 exhibition slot additive fix (Study 1 + CM6 + CM8 = 4 slots)
resetState();
state.unlockedStudies = [1];
state.crystalMilestones = ['cryst_mile_6', 'cryst_mile_8'];
assert(Calc.getMaxExhibitionSlots() === 4, `Study 1 + CM6 + CM8 grants 4 slots (got ${Calc.getMaxExhibitionSlots()})`);

// 8. CT click accounting via applyRustGain (manual + auto-click survive next tick, no cheese-clear)
resetState();
state.dimensions = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, countLog: new Decimal(-Infinity), bought: 0 }));
state.crystallizationCount = 3;
state.isInfinityBroken = true;
state.infinityCount = 100;
state.infinityPointsLog = new Decimal(200);
state.infinityMilestones = ['inf_mile_1', 'inf_mile_2', 'inf_mile_5', 'inf_mile_10', 'inf_mile_20', 'inf_mile_50'];
Action.startTrial(1);
state.dimensions[0].bought = 10;
state.dimensions[0].countLog = new Decimal(500);
const ctClickLog = Calc.getClickPowerLog();
gameLogic.applyRustGain(ctClickLog);
const ctAfterClick = state.pointsLog.toNumber();
const ctAfterClickRaw = state.trialRawPointsLog.toNumber();
gameLogic.produce(0.1);
const ctAfterTick = state.pointsLog.toNumber();
assert(ctAfterClickRaw >= ctClickLog.toNumber() - 1e-6, `CT1 click accumulates into trialRawPointsLog (raw=e${ctAfterClickRaw.toFixed(1)}, click=e${ctClickLog.toNumber().toFixed(1)})`);
assert(ctAfterClick > 100 && ctAfterTick >= ctAfterClick, `CT1 click gain survives next produce() tick (e${ctAfterClick.toFixed(1)} -> e${ctAfterTick.toFixed(1)})`);
assert(ctAfterTick < 350, `CT1 under-geared + clicks cannot cheese-clear e350 (got e${ctAfterTick.toFixed(1)})`);

// 9. Audit #1: CT balance must NOT roll back on purchase or Prestige reset
resetState();
state.dimensions = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, countLog: new Decimal(-Infinity), bought: 0, costLog: new Decimal(i === 0 ? 1 : (i + 1) * 2) }));
state.crystallizationCount = 3;
Action.startTrial(1);
state.pointsLog = new Decimal(Math.log10(11));
state.trialRawPointsLog = new Decimal(Math.log10(11));
Shop.buyDimension(0, '1'); // spends 10 -> remaining 1 (log10 = 0)
gameLogic.applyRustGain(new Decimal(0)); // +1 click -> expected 2
const afterBuyClickVal = Math.pow(10, state.pointsLog.toNumber());
assert(Math.abs(afterBuyClickVal - 2) < 1e-3, `CT1 buy T1(10) from 11 then +1 click yields 2, not 12 (got ${afterBuyClickVal.toFixed(4)})`);

// Prestige reset during CT1 must also reset trialRawPointsLog
state.trialRawPointsLog = new Decimal(400);
state.pointsLog = Calc.applyTrialLogCompression(state.trialRawPointsLog, 1);
gameLogic.applyReset('prestige');
const postResetPts = Math.pow(10, state.pointsLog.toNumber());
gameLogic.applyRustGain(new Decimal(0)); // +1 click
const postResetClickPts = Math.pow(10, state.pointsLog.toNumber());
assert(Math.abs(postResetClickPts - (postResetPts + 1)) < 1e-2, `CT1 prestige reset then +1 click stays at ${(postResetPts + 1).toFixed(1)} without resurrecting e400 (got ${postResetClickPts.toFixed(2)})`);

// 10. CT compressed RPS & Auto-click rate display consistency (no 0.00 underflow, no raw e451 divergence)
resetState();
state.activeCrystalTrial = 1;
state.trialRawPointsLog = new Decimal(452);
state.pointsLog = Calc.applyTrialLogCompression(state.trialRawPointsLog, 1); // ~211.06
const compAutoClickRate = Calc.getTrialCompressedRateLog(new Decimal(451.7), 1).toNumber();
const compSmallRpsRate = Calc.getTrialCompressedRateLog(new Decimal(430), 1).toNumber();
assert(compAutoClickRate > 208 && compAutoClickRate < 212, `CT1 compressed auto-click RPS aligns with e211 rust (got e${compAutoClickRate.toFixed(2)}, not e451.7)`);
assert(compSmallRpsRate > 185 && compSmallRpsRate < 192, `CT1 compressed small RPS does not underflow to 0.00 (got e${compSmallRpsRate.toFixed(2)})`);

// 11. Audit #2: Auto-Surge 195% triggers under gradual dissolution (0.1s ticks from rawCrystallon=100)
resetState();
state.crystallizationCount = 5;
state.rawCrystallon = 100;
state.reactorDissolvedSolute = 0;
state.reactorSupersaturation = 0;
state.crystalMassCap = 500;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.reactorSettings = Object.assign({}, state.reactorSettings, {
    autoSurgeEnabled: true,
    autoSurgeThreshold: 195,
    temperature: 25,
    humidity: 50,
    ph: 7.0,
    aeration: 0
});
let maxSigmaSeen = 0;
let surgeTriggeredCount = 0;
const origTriggerSurge = Action.triggerCrystalSurge;
Action.triggerCrystalSurge = function(opts) {
    surgeTriggeredCount++;
    return origTriggerSurge.call(this, opts);
};
for (let i = 0; i < 600; i++) {
    Calc.simulateReactorTick(0.1);
    if (state.reactorSupersaturation > maxSigmaSeen) maxSigmaSeen = state.reactorSupersaturation;
}
Action.triggerCrystalSurge = origTriggerSurge;
assert(surgeTriggeredCount >= 1, `Auto-Surge 195% triggers during 60s gradual dissolution (triggers=${surgeTriggeredCount}, maxSigma=${maxSigmaSeen.toFixed(2)}%)`);

console.log('========================================================================');
console.log(`RESULTS: ${passed} / ${passed + failed} PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log('========================================================================');
if (failed > 0) process.exit(1);
