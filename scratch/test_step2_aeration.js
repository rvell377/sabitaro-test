// test_step2_aeration.js
// Verification script for Step 2: Redox (Eh) Aeration Valve & Pourbaix Phase Deepening

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock browser environment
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

global.Decimal = require('../break_eternity.js');
global.saveGame = () => {};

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

console.log("=== Testing Step 2: Redox (Eh) Aeration Valve & Pourbaix Kinetics ===");

// 1. Initial State & Migrations
console.log("\n--- 1. Initial State & Migrations ---");
const initSt = window.createInitialState();
assert(initSt.reactorSettings !== undefined, "reactorSettings should exist in initial state");
assert.strictEqual(initSt.reactorSettings.aeration, 0, `Initial aeration should be 0, got ${initSt.reactorSettings.aeration}`);

// Test migration: missing aeration
const oldSave = {
    version: "0.1.7.00",
    reactorSettings: { temperature: 30, humidity: 90, ph: 6.0 }
};
window.stateMigrations.migrate(oldSave, initSt);
assert.strictEqual(oldSave.reactorSettings.aeration, 0, `Migrated oldSave missing aeration should default to 0, got ${oldSave.reactorSettings.aeration}`);

// Test migration: clamping out-of-range values
const outOfRangeSave = {
    version: "0.1.7.00",
    reactorSettings: { temperature: 30, humidity: 90, ph: 6.0, aeration: 250 }
};
window.stateMigrations.migrate(outOfRangeSave, initSt);
assert.strictEqual(outOfRangeSave.reactorSettings.aeration, 100, `Migrated aeration should clamp 250 to 100, got ${outOfRangeSave.reactorSettings.aeration}`);

const underRangeSave = {
    version: "0.1.7.00",
    reactorSettings: { temperature: 30, humidity: 90, ph: 6.0, aeration: -150 }
};
window.stateMigrations.migrate(underRangeSave, initSt);
assert.strictEqual(underRangeSave.reactorSettings.aeration, -100, `Migrated aeration should clamp -150 to -100, got ${underRangeSave.reactorSettings.aeration}`);

// Test migration: NaN handling
const nanSave = {
    version: "0.1.7.00",
    reactorSettings: { temperature: 30, humidity: 90, ph: 6.0, aeration: NaN }
};
window.stateMigrations.migrate(nanSave, initSt);
assert.strictEqual(nanSave.reactorSettings.aeration, 0, `Migrated NaN aeration should default to 0, got ${nanSave.reactorSettings.aeration}`);
console.log("✅ All state initializations and migration checks passed!");

// 2. Crystal Fitness Curves (Pourbaix Redox Validation)
console.log("\n--- 2. Crystal Fitness Curves (Pourbaix Redox Validation) ---");
global.state = window.createInitialState();
state.unlockedStudies = [];

// A. Goethite (alpha-FeOOH): Aerobic bonus (+40~+100 up to 1.30x), deaeration reduction (-50~-100 down to 0.60x)
const fitG_neutral = Calc.getCrystalFitness('goethite', 30, 92.5, 6.0, 0);
const fitG_oxidized = Calc.getCrystalFitness('goethite', 30, 92.5, 6.0, 100);
const fitG_deaerated = Calc.getCrystalFitness('goethite', 30, 92.5, 6.0, -100);

console.log(`  Goethite Fitness: Neutral=${fitG_neutral.toFixed(4)}, O2 Aerated(+100)=${fitG_oxidized.toFixed(4)}, N2 Deaerated(-100)=${fitG_deaerated.toFixed(4)}`);
assert(Math.abs(fitG_oxidized / fitG_neutral - 1.30) < 0.001, `Goethite at +100 aeration should have 1.30x multiplier, got ${(fitG_oxidized / fitG_neutral).toFixed(4)}`);
assert(Math.abs(fitG_deaerated / fitG_neutral - 0.60) < 0.001, `Goethite at -100 aeration should have 0.60x multiplier, got ${(fitG_deaerated / fitG_neutral).toFixed(4)}`);

// B. Magnetite (Fe3O4): Reducing bonus (-40~-80 up to 1.40x), strong oxidation inhibition (+50~+100 down to 0.25x)
const fitM_neutral = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, 0);
const fitM_reducingPeak = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -60);
const fitM_reducing40 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -40);
const fitM_reducing80 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -80);
const fitM_oxidized100 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, 100);

console.log(`  Magnetite Fitness: Neutral=${fitM_neutral.toFixed(4)}, Peak(-60)=${fitM_reducingPeak.toFixed(4)}, -40=${fitM_reducing40.toFixed(4)}, -80=${fitM_reducing80.toFixed(4)}, +100=${fitM_oxidized100.toFixed(4)}`);
assert(Math.abs(fitM_reducingPeak / fitM_neutral - 1.40) < 0.001, `Magnetite at -60 aeration should have 1.40x bonus, got ${(fitM_reducingPeak / fitM_neutral).toFixed(4)}`);
assert(fitM_reducing40 > fitM_neutral, "Magnetite at -40 aeration should be significantly higher than neutral");
assert(fitM_reducing80 > fitM_neutral, "Magnetite at -80 aeration should be significantly higher than neutral");
assert(Math.abs(fitM_oxidized100 / fitM_neutral - 0.25) < 0.001, `Magnetite at +100 aeration should drop to 0.25x, got ${(fitM_oxidized100 / fitM_neutral).toFixed(4)}`);

// C. Hematite (alpha-Fe2O3): Stable in -20~+40
const fitH_neutral = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, 0);
const fitH_peak10 = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, 10);
const fitH_neg100 = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, -100);
console.log(`  Hematite Fitness: Neutral=${fitH_neutral.toFixed(4)}, Peak(+10)=${fitH_peak10.toFixed(4)}, -100=${fitH_neg100.toFixed(4)}`);
assert(fitH_peak10 >= fitH_neutral, "Hematite should peak around slight oxidation");
assert(fitH_neutral > fitH_neg100, "Hematite should be slightly lower under strong deaeration than neutral");

// D. Akaganeite (beta-FeOOH): High under oxidation & low pH, 80% suppressed under N2 deaeration <= -50
const fitA_neutral = Calc.getCrystalFitness('akaganeite', 30, 90.0, 2.0, 0);
const fitA_oxidized = Calc.getCrystalFitness('akaganeite', 30, 90.0, 2.0, 100);
const fitA_deaerated50 = Calc.getCrystalFitness('akaganeite', 30, 90.0, 2.0, -50);
const fitA_deaerated100 = Calc.getCrystalFitness('akaganeite', 30, 90.0, 2.0, -100);

console.log(`  Akaganeite Fitness: Neutral=${fitA_neutral.toFixed(4)}, +100=${fitA_oxidized.toFixed(4)}, -50=${fitA_deaerated50.toFixed(4)}, -100=${fitA_deaerated100.toFixed(4)}`);
assert(fitA_oxidized > fitA_neutral, "Akaganeite should accelerate under strong oxidation");
assert(Math.abs(fitA_deaerated50 / fitA_neutral - 0.20) < 0.001, `Akaganeite at -50 should be suppressed by 80% (0.20x), got ${(fitA_deaerated50 / fitA_neutral).toFixed(4)}`);
assert(fitA_deaerated100 <= fitA_deaerated50, "Akaganeite at -100 should remain suppressed");
console.log("✅ Pourbaix redox fitness curves verified across all 4 crystal phases!");

// 3. In-Game Akaganeite Suppression in tickCrystallization
console.log("\n--- 3. In-Game Akaganeite Suppression in tickCrystallization ---");

// Test condition 1: Acidic (pH 2.0, Temp 30, Hum 90), Neutral Aeration (0%)
state = window.createInitialState();
state.crystallizationCount = 1;
state.rawCrystallon = 1000;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.crystalMassCap = 100000;
state.reactorSettings = { temperature: 30, humidity: 90, ph: 2.0, aeration: 0 };

gameLogic.tickCrystallization(1);
const akaganeiteGain_neutral = state.crystalMass.akaganeite;
console.log(`  Akaganeite gain with aeration=0%: ${akaganeiteGain_neutral.toFixed(4)}`);
assert(akaganeiteGain_neutral > 0, "Akaganeite should precipitate under acidic conditions with neutral aeration");

// Test condition 2: Same conditions, but with N2 deaeration (-60%)
state = window.createInitialState();
state.crystallizationCount = 1;
state.rawCrystallon = 1000;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.crystalMassCap = 100000;
state.reactorSettings = { temperature: 30, humidity: 90, ph: 2.0, aeration: -60 };

gameLogic.tickCrystallization(1);
const akaganeiteGain_deaerated = state.crystalMass.akaganeite;
console.log(`  Akaganeite gain with aeration=-60% (N2 deaeration): ${akaganeiteGain_deaerated.toFixed(4)}`);
const suppressionRatio = akaganeiteGain_deaerated / akaganeiteGain_neutral;
console.log(`  Suppression ratio: ${(suppressionRatio * 100).toFixed(1)}% of neutral (suppressed by ${(100 - suppressionRatio * 100).toFixed(1)}%)`);
assert(suppressionRatio <= 0.25, `Akaganeite growth should be suppressed by at least 75-80% under N2 deaeration, got ratio ${suppressionRatio}`);
console.log("✅ In-game akaganeite impurity suppression confirmed!");

// 4. Reactor Supersaturation & Surge with Aeration Settings
console.log("\n--- 4. Reactor Supersaturation & Surge with Aeration ---");
state = window.createInitialState();
state.crystallizationCount = 1;
state.rawCrystallon = 500;
state.reactorDissolvedSolute = 100;
state.reactorSupersaturation = 120.0;
state.crystalPolishingPowder = 10;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.crystalMassCap = 10000;
state.reactorSettings = { temperature: 70, humidity: 95, ph: 10.5, aeration: -60 }; // Optimal for Magnetite

const mMagBefore = state.crystalMass.magnetite;
const surgeRes = Action.triggerCrystalSurge();
assert.strictEqual(surgeRes.success, true, "Surge should succeed at supersaturation >= 100%");
const mMagGained = state.crystalMass.magnetite - mMagBefore;
console.log(`  Magnetite gained during surge at aeration=-60%: ${mMagGained.toFixed(2)}`);
assert(mMagGained > 50, "Magnetite should receive massive surge mass boosted by reducing aeration");
assert(!isNaN(state.reactorSupersaturation), "Supersaturation should not be NaN");
assert(!isNaN(state.reactorDissolvedSolute), "Dissolved solute should not be NaN");
assert(!isNaN(state.crystalPolishingPowder), "Polishing powder should not be NaN");
console.log("✅ Reactor supersaturation and surge confirmed functional!");

// 5. Clean Separation Policy: Pre-BC Untouched
console.log("\n--- 5. Clean Separation Policy ---");
const preBCState = window.createInitialState();
preBCState.crystallizationCount = 0;
preBCState.pointsLog = new Decimal(50); // early game
preBCState.rawCrystallon = 0;
preBCState.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
global.state = preBCState;

const preBCTick = () => {
    Calc.simulateReactorTick(1);
    gameLogic.tickCrystallization(1);
};
preBCTick();

assert.strictEqual(preBCState.rawCrystallon, 0, "Pre-BC rawCrystallon should remain 0");
assert.strictEqual(preBCState.reactorDissolvedSolute, 0, "Pre-BC reactorDissolvedSolute should remain 0");
assert.strictEqual(preBCState.reactorSupersaturation, 0, "Pre-BC reactorSupersaturation should remain 0");
assert.strictEqual(preBCState.crystalPolishingPowder, 0, "Pre-BC crystalPolishingPowder should remain 0");
console.log("✅ Clean separation policy confirmed!");

console.log("\n==========================================");
console.log("🎉 ALL STEP 2 AERATION TESTS PASSED CLEANLY!");
console.log("==========================================");
