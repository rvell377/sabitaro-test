/**
 * scratch/test_priority1_bugs.js
 * 緊急度1 不具合・仕様改修（課題①・②・③）の検証テストスイート
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock window and browser environment
const windowMock = {
    addEventListener: () => {},
    removeEventListener: () => {},
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    }
};
global.window = windowMock;
global.document = windowMock.document;

// Load break_eternity.js
const breakEternityPath = path.join(__dirname, '..', 'break_eternity.js');
const breakEternityCode = fs.readFileSync(breakEternityPath, 'utf8');
vm.runInThisContext(breakEternityCode);
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

// Global state mock
global.state = {
    pointsLog: new Decimal(0),
    trialRawPointsLog: null,
    activeCrystalTrial: null,
    trialLevels: {},
    infinityUpgrades: {},
    unlockedStudies: [],
    crystalPoints: 10,
    exhibitionSlots: [null],
    unlockedSculptures: [],
    sculpturePolish: {},
    reactorSettings: { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 },
    crystalMass: { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 },
    dimensions: Array(8).fill(null).map(() => ({ amount: new Decimal(0), bought: 0 })),
    prestigeCount: 0,
    totalPrestigeCount: 0,
    infinityCount: 0,
    totalInfinityCount: 0,
    isInfinityBroken: false,
    prestigePointsLog: new Decimal(-Infinity),
    infinityPointsLog: new Decimal(-Infinity),
    historyLog: { prestige: [], infinity: [], eternity: [] },
    eternalUpgrades: [],
    upgrades: [],
    achievements: [],
    prestigeMilestones: [],
    infinityMilestones: [],
    autobuyers: {}
};
window.state = global.state;
global.saveGame = () => {};

// Load application files
const filesToLoad = [
    'core/math_utils.js',
    'data/database.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/challenge_logic.js',
    'logic/crystallization_logic.js'
];

filesToLoad.forEach(f => {
    const filePath = path.join(__dirname, '..', f);
    const code = fs.readFileSync(filePath, 'utf8');
    vm.runInThisContext(code);
});

Object.assign(global, window);

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  ✅ PASS: ${message}`);
    } else {
        console.error(`  ❌ FAIL: ${message}`);
    }
}

console.log('====================================================');
console.log('🧪 PRIORITY 1 BUGS VERIFICATION SUITE');
console.log('====================================================\n');

// ----------------------------------------------------
// TASK 1: CRYSTALLIZATION TRIALS (CT1 - CT4)
// ----------------------------------------------------
console.log('--- [Task 1] Crystallization Trials Reconstruction ---');

// 1.1 Goal Logs & Cap Bonuses in database
assert(GAME_DATA.crystalTrials.length === 4, '4 crystal trials defined in GAME_DATA');
assert(GAME_DATA.crystalTrials[0].goalLog === 350, 'CT1 goalLog is e350');
assert(GAME_DATA.crystalTrials[1].goalLog === 700, 'CT2 goalLog is e700');
assert(GAME_DATA.crystalTrials[2].goalLog === 1400, 'CT3 goalLog is e1400');
assert(GAME_DATA.crystalTrials[3].goalLog === 2200, 'CT4 goalLog is e2200');
assert(GAME_DATA.crystalTrials[0].capBonus === 500, 'CT1 capBonus is +500g');
assert(GAME_DATA.crystalTrials[1].capBonus === 1500, 'CT2 capBonus is +1500g');
assert(GAME_DATA.crystalTrials[2].capBonus === 5000, 'CT3 capBonus is +5000g');
assert(GAME_DATA.crystalTrials[3].capBonus === 20000, 'CT4 capBonus is +20000g');

// 1.2 Dimension constraints per trial (0-indexed: T1=0, T2=1, ..., T8=7)
state.activeCrystalTrial = 1;
assert(Calc.canBuyDimension(0) && Calc.canBuyDimension(3), 'CT1 allows buying T1-T4 (0-3)');
assert(!Calc.canBuyDimension(4) && !Calc.canBuyDimension(7), 'CT1 blocks buying T5-T8 (4-7)');
assert(Calc.isDimensionActive(0) && Calc.isDimensionActive(3), 'CT1 T1-T4 are active');
assert(!Calc.isDimensionActive(4) && !Calc.isDimensionActive(7), 'CT1 T5-T8 are inactive');

state.activeCrystalTrial = 2;
assert(Calc.canBuyDimension(0) && Calc.canBuyDimension(2) && Calc.canBuyDimension(6), 'CT2 allows buying odd dimensions (T1, T3, T5, T7 => 0, 2, 4, 6)');
assert(!Calc.canBuyDimension(1) && !Calc.canBuyDimension(3) && !Calc.canBuyDimension(7), 'CT2 blocks buying even dimensions (T2, T4, T6, T8 => 1, 3, 5, 7)');
assert(Calc.isDimensionActive(0) && !Calc.isDimensionActive(1), 'CT2 only odd dimensions are active');

state.activeCrystalTrial = 3;
assert(!Calc.canBuyDimension(0) && !Calc.canBuyDimension(3), 'CT3 blocks buying T1-T4 (0-3)');
assert(Calc.canBuyDimension(4) && Calc.canBuyDimension(7), 'CT3 allows buying T5-T8 (4-7)');
assert(!Calc.isDimensionActive(0) && Calc.isDimensionActive(4), 'CT3 T5-T8 are active');

state.activeCrystalTrial = 4;
assert(!Calc.canBuyDimension(0) && !Calc.canBuyDimension(6), 'CT4 blocks direct buying T1-T7 (0-6)');
assert(Calc.canBuyDimension(7), 'CT4 allows direct buying T8 (7)');
assert(Calc.isDimensionActive(0) && Calc.isDimensionActive(7), 'CT4 all dimensions are active via cascade');

// 1.3 Disabled IMs
state.activeCrystalTrial = 1;
state.infinityMilestones = ['inf_mile_1', 'inf_mile_2', 'inf_mile_3', 'inf_mile_20'];
assert(!Calc.hasInfinityMilestone('inf_mile_1'), 'CT1 disables inf_mile_1');
assert(!Calc.hasInfinityMilestone('inf_mile_2'), 'CT1 disables inf_mile_2');
assert(!Calc.hasInfinityMilestone('inf_mile_20'), 'CT1 disables inf_mile_20');
assert(Calc.hasInfinityMilestone('inf_mile_3'), 'CT1 leaves inf_mile_3 enabled');

state.activeCrystalTrial = 2;
state.infinityMilestones = ['inf_mile_2', 'inf_mile_4', 'inf_mile_7', 'inf_mile_3'];
assert(!Calc.hasInfinityMilestone('inf_mile_2'), 'CT2 disables inf_mile_2');
assert(!Calc.hasInfinityMilestone('inf_mile_4'), 'CT2 disables inf_mile_4');
assert(!Calc.hasInfinityMilestone('inf_mile_7'), 'CT2 disables inf_mile_7');
assert(Calc.hasInfinityMilestone('inf_mile_3'), 'CT2 leaves inf_mile_3 enabled');

state.activeCrystalTrial = 3;
state.infinityMilestones = ['inf_mile_5', 'inf_mile_10', 'inf_mile_1'];
assert(!Calc.hasInfinityMilestone('inf_mile_5'), 'CT3 disables inf_mile_5');
assert(!Calc.hasInfinityMilestone('inf_mile_10'), 'CT3 disables inf_mile_10');
assert(Calc.hasInfinityMilestone('inf_mile_1'), 'CT3 leaves inf_mile_1 enabled');

state.activeCrystalTrial = 4;
state.infinityMilestones = ['inf_mile_1', 'inf_mile_20', 'inf_mile_3'];
assert(!Calc.hasInfinityMilestone('inf_mile_1'), 'CT4 disables inf_mile_1');
assert(!Calc.hasInfinityMilestone('inf_mile_20'), 'CT4 disables inf_mile_20');
assert(Calc.hasInfinityMilestone('inf_mile_3'), 'CT4 leaves inf_mile_3 enabled');

// 1.4 Trial Log Compression (no constant subtraction!)
// CT1: >150 -> ^0.75, >250 -> ^0.5
let raw = 100;
let comp100 = Calc.applyTrialLogCompression(raw, 1);
assert(Decimal.fromValue_noAlloc(comp100).toNumber() === 100, 'CT1 <= 150 pointsLog uncompressed');
raw = 200; // 150 + 50^0.75 = 150 + 18.80 = 168.80
let comp = Decimal.fromValue_noAlloc(Calc.applyTrialLogCompression(raw, 1)).toNumber();
assert(comp > 165 && comp < 175, `CT1 raw 200 compressed to ${comp.toFixed(2)} (smooth power, no sub(150))`);

// CT3: >600 -> ^0.7, >1000 -> ^0.5
raw = 500;
let comp500 = Calc.applyTrialLogCompression(raw, 3);
assert(Decimal.fromValue_noAlloc(comp500).toNumber() === 500, 'CT3 <= 600 pointsLog uncompressed');
raw = 800; // 600 + 200^0.7
comp = Decimal.fromValue_noAlloc(Calc.applyTrialLogCompression(raw, 3)).toNumber();
assert(comp > 635 && comp < 645, `CT3 raw 800 compressed to ${comp.toFixed(2)}`);

// CT4: >600 -> ^0.75, >1200 -> ^0.5
raw = 500;
let comp500_4 = Calc.applyTrialLogCompression(raw, 4);
assert(Decimal.fromValue_noAlloc(comp500_4).toNumber() === 500, 'CT4 <= 600 pointsLog uncompressed');

// 1.5 Decayed purchase multipliers (marginal multiplier drops: 2.0 -> 1.6 -> 1.3 -> 1.15)
let multStep1 = Calc.getDecayedDimMultLog(5) - Calc.getDecayedDimMultLog(4); // 2.0x => log10(2.0)
let multStep2 = Calc.getDecayedDimMultLog(15) - Calc.getDecayedDimMultLog(14); // 1.6x => log10(1.6)
let multStep3 = Calc.getDecayedDimMultLog(30) - Calc.getDecayedDimMultLog(29); // 1.3x => log10(1.3)
let multStep4 = Calc.getDecayedDimMultLog(60) - Calc.getDecayedDimMultLog(59); // 1.15x => log10(1.15)
assert(multStep1 > multStep2 && multStep2 > multStep3 && multStep3 > multStep4, 'CT2/CT4 purchase multiplier decays smoothly (2.0 -> 1.6 -> 1.3 -> 1.15)');

// 1.6 Clear rewards and Cap bonuses
state.trialLevels = { 1: 1, 2: 1, 3: 1, 4: 1 };
let maxCap = Calc.getMaxCrystalMassCap();
// Base cap is 100 + 500 + 1500 + 5000 + 20000 = 27100
assert(maxCap >= 27100, `Cap with all 4 trials cleared is ${maxCap}g (>= 27,100g)`);

// 1.7 Permanent Passive Bonuses
// CT1: Goethite growth +25%
state.activeCrystalTrial = null;
state.trialLevels = { 1: 1 };
let gFit = Calc.getCrystalFitness('goethite', 20, 50, 7.0, 0);
assert(gFit > 0, 'Goethite fitness calculated');

// CT2: Hematite PP/IP +20%
state.pointsLog = new Decimal(50);
state.achievements = [];
state.upgrades = [];
state.prestigeMilestones = [];
state.trialLevels = { 2: 1 };
state.crystalMass = { goethite: 0, hematite: 100, magnetite: 0, akaganeite: 0 };
let ppGainWithCT2 = Calc.getPrestigeGainLog();
state.trialLevels = { 2: 0 };
let ppGainWithoutCT2 = Calc.getPrestigeGainLog();
assert(ppGainWithCT2.gt(ppGainWithoutCT2), 'CT2 passive boosts Hematite PP gain by +20%');

// 1.8 Reset Hierarchy
state.pointsLog = new Decimal(50);
state.trialRawPointsLog = 50;
state.reactorSettings.temperature = 20;
Action.startTrial(1);
assert(state.activeCrystalTrial === 1, 'Active trial is 1 after startTrial');
assert(state.reactorSettings.temperature === 0, 'CT1 temperature forced to 0');
assert(state.pointsLog.toNumber() <= 1, 'startTrial resets points to base (<= 1)');
assert(state.trialRawPointsLog === null, 'startTrial resets trialRawPointsLog to null');

Action.exitTrial();
assert(state.activeCrystalTrial === null, 'Active trial is null after exitTrial');
assert(state.trialRawPointsLog === null, 'exitTrial resets trialRawPointsLog to null');

// ----------------------------------------------------
// TASK 2: SCULPTURE GALLERY EXHIBITION UI
// ----------------------------------------------------
console.log('\n--- [Task 2] Sculpture Gallery UI & Replacement ---');

// 2.1 Slots synchronization
state.exhibitionSlots = [null];
state.unlockedStudies = [1]; // Study 1 gives +1 slot -> max 2 slots
Calc.ensureExhibitionSlots();
assert(state.exhibitionSlots.length === 2, `Exhibition slots ensured to length 2 (was 1, now ${state.exhibitionSlots.length})`);

// 2.2 Exhibit to first empty slot
state.unlockedSculptures = ['sc_compass', 'sc_chisel'];
let exRes1 = Action.exhibitSculpture('sc_compass');
assert(exRes1 === true, 'First sculpture exhibited successfully');
assert(state.exhibitionSlots[0] === 'sc_compass', 'sc_compass in slot 0');

let exRes2 = Action.exhibitSculpture('sc_chisel');
assert(exRes2 === true, 'Second sculpture exhibited successfully');
assert(state.exhibitionSlots[1] === 'sc_chisel', 'sc_chisel in slot 1');

// 2.3 Replacement in full slots
state.unlockedSculptures.push('sc_gear');
// slots are now ['sc_compass', 'sc_chisel'], full!
let fullExWithoutSlot = Action.exhibitSculpture('sc_gear');
assert(fullExWithoutSlot === false, 'exhibitSculpture without targetSlotIndex fails when full');

// Now provide targetSlotIndex = 0 (replace sc_compass with sc_gear)
let replaceRes = Action.exhibitSculpture('sc_gear', 0);
assert(replaceRes === true, 'exhibitSculpture with targetSlotIndex replaces sculpture');
assert(state.exhibitionSlots[0] === 'sc_gear', 'Slot 0 successfully replaced with sc_gear');
assert(state.exhibitionSlots[1] === 'sc_chisel', 'Slot 1 remains sc_chisel');

// ----------------------------------------------------
// TASK 3: LATTICE STUDIES RESPEC & GUIDANCE
// ----------------------------------------------------
console.log('\n--- [Task 3] Lattice Studies Respec & Guidance ---');

// 3.1 Immediate Respec with 100% refund
state.crystalPoints = 5;
state.unlockedStudies = [1, 2]; // study 1 cost 1, study 2 cost 1 (total 2 CP)
Action.respecStudiesImmediately();
assert(state.unlockedStudies.length === 0, 'unlockedStudies cleared after immediate respec');
assert(state.crystalPoints === 7, `CP refunded: 5 + 2 = ${state.crystalPoints} (100% full refund)`);

// 3.2 Buy Study alias and robustness
state.crystalPoints = 10;
state.unlockedStudies = [];
let buyRes1 = Action.buyStudy("1"); // string argument
assert(buyRes1 === true, 'Action.buyStudy handles string argument "1"');
assert(state.unlockedStudies.includes(1), 'Study 1 unlocked as integer 1');

let buyResAlias = Action.buyLatticeStudy(2);
assert(buyResAlias === true, 'Action.buyLatticeStudy alias works properly');
assert(state.unlockedStudies.includes(2), 'Study 2 unlocked via alias');

console.log('\n====================================================');
console.log(`RESULTS: ${passedTests} / ${totalTests} PASSED (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('====================================================');

if (passedTests === totalTests) {
    process.exit(0);
} else {
    process.exit(1);
}
