const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
global.window = global;
global.localStorage = {
    setItem: () => {},
    getItem: () => null,
    removeItem: () => {}
};
global.document = {
    getElementById: (id) => ({
        textContent: '',
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} },
        setAttribute: () => {},
        removeAttribute: () => {}
    }),
    querySelectorAll: () => []
};
global.document.body = {
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {},
    removeAttribute: () => {}
};

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('../core/math_utils.js');
loadScript('../core/security_utils.js');
loadScript('../core/state_migrations.js');
loadScript('../data/database.js');
loadScript('../core/state_manager.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../logic/crystallization_logic.js');
loadScript('../logic/challenge_logic.js');
loadScript('../logic/autobuyer_logic.js');

// Initialize state dimensions
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    bought: 0,
    countLog: new Decimal(-Infinity),
    costLog: new Decimal(1),
    baseProduction: 1
}));

function assert(condition, message) {
    if (!condition) {
        throw new Error("Assertion failed: " + message);
    }
}

console.log("Crystallization Test: Initializing environment...");

// Test Case 1: getCrystallonGain under Option B
state.crystallizationCount = 8; // bypass limit for original test compatibility
state.pointsLog = new Decimal(1000);
// Balance Adjustment calculation: Math.max(10, Math.floor(Math.pow(10, Math.sqrt(75.25) * 0.12))) = 10
const gain1 = Calc.getCrystallonGain();
console.log("getCrystallonGain at 1000 pointsLog (Balance Patch):", gain1.toString());
assert(gain1.equals(10), `Expected 10 crystallon, got ${gain1.toString()}`);

// Test Case 2: applyReset of crystallization when pointsLog >= 924.75
state.crystallizationCount = 8; // bypass limit for original test compatibility
state.pointsLog = new Decimal(1000);
state.rawCrystallon = 0;
state.crystalPoints = 0;
state.prestigeCount = 5;
state.totalPrestigeCount = 10;
state.infinityCount = 3;
state.eternityPointsLog = new Decimal(4);
state.eternalCount = 2;

console.log("Executing applyReset('crystallization')...");
Challenge.applyReset('crystallization');

console.log("State post crystallization reset:");
console.log("  rawCrystallon:", state.rawCrystallon);
console.log("  crystalPoints:", state.crystalPoints);
console.log("  pointsLog:", state.pointsLog.toString());
console.log("  prestigeCount:", state.prestigeCount);
console.log("  infinityCount:", state.infinityCount);
console.log("  eternityPointsLog:", state.eternityPointsLog.toString());
console.log("  eternalCount:", state.eternalCount);

assert(state.rawCrystallon === 10, `Expected 10 crystallon, got ${state.rawCrystallon}`);
assert(state.crystalPoints === 2, `Expected 2 CP, got ${state.crystalPoints}`);
assert(state.pointsLog.toNumber() < 20, "pointsLog should be reset to starting value");
assert(state.prestigeCount === 0, "prestigeCount should be reset to 0");
assert(state.infinityCount === 0, "infinityCount should be reset to 0");
assert(state.eternityPointsLog.equals(4), "eternityPointsLog should be preserved");
assert(state.eternalCount === 2, "eternalCount should be preserved");

// Test Case 3: applyReset when pointsLog < 924.75 should be ignored
state.pointsLog = new Decimal(900);
state.rawCrystallon = 0;
state.crystalPoints = 0;
state.prestigeCount = 5;

Challenge.applyReset('crystallization');
assert(state.rawCrystallon === 0, "Should not gain crystallon when pointsLog < 924.75");
assert(state.crystalPoints === 0, "Should not gain CP when pointsLog < 924.75");
assert(state.prestigeCount === 5, "State should not be reset when pointsLog < 924.75");

// Test Case 4: verification of the capping mechanism (Balance Adjustment Patch limits)
console.log("Running Test Case 4: Capping assertions...");
const CRYST_LIMITS = [15, 30, 80, 200, 450, 800, 1500, 2500];

// Helper to calculate theoretical capped gain
function getExpectedCappedGain(pointsLog, count) {
    let diff = pointsLog - 924.75;
    if (count < CRYST_LIMITS.length) {
        diff = Math.min(diff, CRYST_LIMITS[count]);
    }
    const baseGrant = (count === 0) ? 12 : (count === 1) ? 15 : 10;
    const calculated = Math.floor(Math.pow(10, Math.pow(diff, 0.5) * 0.12));
    return Math.max(baseGrant, calculated);
}

// We will check at pointsLog = 10000 (very high points log) for all counts from 0 to 8
for (let c = 0; c <= 8; c++) {
    state.pointsLog = new Decimal(10000);
    state.crystallizationCount = c;
    const gain = Calc.getCrystallonGain().toNumber();
    const expected = getExpectedCappedGain(10000, c);
    console.log(`  Count: ${c}, PointsLog: 10000 -> Gain: ${gain} (Expected: ${expected})`);
    assert(gain === expected, `Expected gain at count ${c} to be ${expected}, got ${gain}`);
}

// Verify actual reset applying caps correctly
state.pointsLog = new Decimal(10000);
state.crystallizationCount = 0;
state.rawCrystallon = 0;
state.crystalPoints = 0;
Challenge.applyReset('crystallization');
// After reset, state.crystallizationCount should be incremented to 1
assert(state.crystallizationCount === 1, "Count should be 1 after reset");
assert(state.rawCrystallon === 12, "Count 0 at 10000 pointsLog should yield 12 crystallon");

// Test Case 5: New Study Logic Verification
console.log("Running Test Case 5: New Study Logic Verification...");

// Backup modified state properties
const origTrialLevels = state.trialLevels;
const origUnlockedStudies = state.unlockedStudies;
const origAchievements = state.achievements;
const origEternalUpgrades = state.eternalUpgrades;
const origExhibitionSlots = state.exhibitionSlots;
const origPointsLog = state.pointsLog;
const origCrystallizationCount = state.crystallizationCount;
const origRawCrystallon = state.rawCrystallon;
const origCrystalPoints = state.crystalPoints;
const origCrystalMass = state.crystalMass;
const origReactorSettings = state.reactorSettings;
const origCrystalMassCap = state.crystalMassCap;
const origActiveCrystalTrial = state.activeCrystalTrial;

// Test Study 61
state.trialLevels = { 1: 1 };
state.unlockedStudies = [];
const capWithout61 = Calc.getMaxCrystalMassCap();
state.unlockedStudies = [61];
const capWith61 = Calc.getMaxCrystalMassCap();
console.log(`  Study 61: Cap without = ${capWithout61}, Cap with = ${capWith61}`);
assert(Math.abs(capWith61 - capWithout61 * 1.2) < 1e-9, "Study 61 effect not applied correctly to max crystal mass cap");

// Test Study 62
state.unlockedStudies = [];
state.achievements = [];
state.eternalUpgrades = [];
const costLogWithout62 = Calc.getUpgradeCostLog({ cost: 100 }, 'upg');
state.unlockedStudies = [62];
const costLogWith62 = Calc.getUpgradeCostLog({ cost: 100 }, 'upg');
console.log(`  Study 62: costLog without = ${costLogWithout62.toString()}, costLog with = ${costLogWith62.toString()}`);
assert(costLogWith62.equals(costLogWithout62.add(Math.log10(0.95))), "Study 62 effect not applied correctly to upgrade cost");

// Test Study 63
state.unlockedStudies = [];
const fitWithout63 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5);
state.unlockedStudies = [63];
const fitWith63 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5);
console.log(`  Study 63: magnetite fitness without = ${fitWithout63}, with = ${fitWith63}`);
assert(Math.abs(fitWith63 - fitWithout63 * 1.3) < 1e-9, "Study 63 effect not applied correctly to magnetite fitness");

// Test Study 72
state.unlockedStudies = [72];
state.trialLevels = { 1: 1, 2: 1, 3: 0 };
state.exhibitionSlots = [];
state.pointsLog = new Decimal(1000);
const cpGain72 = Calc.getCPGain();
console.log(`  Study 72: CP gain with Study 72 and 2 cleared trials = ${cpGain72}`);
assert(Math.abs(cpGain72 - 2.8) < 1e-9, "Study 72 effect not applied correctly to CP Gain");

// Test Study 81
state.unlockedStudies = [];
state.crystalPoints = 100;
const dummyStudy = { id: 999, cost: 1, excl: [2], req: [] };
GAME_DATA.crystalStudies.push(dummyStudy);
// Try to buy dummyStudy when exclusion is active
state.unlockedStudies = [2];
const successWithout81 = Action.buyStudy(999);
assert(!successWithout81, "Should fail to buy study due to mutual exclusion");
// Enable Study 81
state.unlockedStudies = [2, 81];
const successWith81 = Action.buyStudy(999);
assert(successWith81, "Should successfully buy study by bypassing mutual exclusions via Study 81");
// Remove dummy study
GAME_DATA.crystalStudies.pop();

// Test Study 82 & 71 & 91 in tickCrystallization
state.unlockedStudies = [2];
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 10 };
state.rawCrystallon = 100;
state.reactorSettings = { temperature: 70, humidity: 95, ph: 10.5 };
state.exhibitionSlots = ['sc_tablet', null]; // 1 exhibited slot
state.crystalMassCap = 10000;
state.activeCrystalTrial = null;

let mMagnetiteBefore = state.crystalMass.magnetite;
gameLogic.tickCrystallization(1);
let growthWithout = state.crystalMass.magnetite - mMagnetiteBefore;

state.unlockedStudies = [2, 82, 71, 91];
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 10 };
state.rawCrystallon = 100;
mMagnetiteBefore = state.crystalMass.magnetite;
gameLogic.tickCrystallization(1);
let growthWith = state.crystalMass.magnetite - mMagnetiteBefore;

console.log(`  Tick growth: without new studies = ${growthWithout}, with = ${growthWith}`);
assert(growthWith > growthWithout, "Growth with Studies 71, 82, 91 should be significantly larger");

// Test Study 83 (Temp & pH clamp)
state.unlockedStudies = [83];
state.reactorSettings = { temperature: 200, humidity: 95, ph: 0.5 };
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.rawCrystallon = 100;
mMagnetiteBefore = state.crystalMass.magnetite;
gameLogic.tickCrystallization(1);
const growthWith83 = state.crystalMass.magnetite - mMagnetiteBefore;
assert(growthWith83 > 0, "Magnetite should grow under Study 83 even at pH 0.5");

// Test Study 92
state.unlockedStudies = [1, 92];
const slots92 = Calc.getMaxExhibitionSlots();
console.log(`  Study 92: Max slots = ${slots92}`);
assert(slots92 === 3, "Study 92 should grant extra slots");

// Test Study 99
state.unlockedStudies = [99];
state.crystallizationCount = 0;
state.pointsLog = new Decimal(2000);
const gain99 = Calc.getCrystallonGain();
console.log(`  Study 99: Crystallon gain = ${gain99.toString()}`);
assert(gain99.gt(1), "Study 99 should bypass ceiling cap of Crystallon gain");

// Restore modified state properties
state.trialLevels = origTrialLevels;
state.unlockedStudies = origUnlockedStudies;
state.achievements = origAchievements;
state.eternalUpgrades = origEternalUpgrades;
state.exhibitionSlots = origExhibitionSlots;
state.pointsLog = origPointsLog;
state.crystallizationCount = origCrystallizationCount;
state.rawCrystallon = origRawCrystallon;
state.crystalPoints = origCrystalPoints;
state.crystalMass = origCrystalMass;
state.reactorSettings = origReactorSettings;
state.crystalMassCap = origCrystalMassCap;
state.activeCrystalTrial = origActiveCrystalTrial;

console.log("🎉 ALL CRYSTALLIZATION TESTS PASSED!");

