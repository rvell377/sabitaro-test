// test_step4_ostwald_seed.js
// Verification test suite for Step 4: Ostwald Warm-Bath Ripening & Seed Bedrock Chamber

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
        removeAttribute: () => {},
        querySelector: () => ({ style: {} })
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

console.log("=== Testing Step 4: Ostwald Warm-Bath Ripening & Seed Bedrock Chamber ===");

// -------------------------------------------------------------
// 1. Initial State & Migrations
// -------------------------------------------------------------
console.log("\n--- 1. Initial State & Migrations ---");
const initSt = window.createInitialState();
assert.strictEqual(initSt.reactorRipeningActive, false, `Initial reactorRipeningActive should be false, got ${initSt.reactorRipeningActive}`);
assert.deepStrictEqual(initSt.reactorSeedBedrock, { goethite: 0.0, hematite: 0.0, magnetite: 0.0 }, `Initial reactorSeedBedrock mismatch`);

// Test migration with missing fields
const legacyState = {
    crystallizationCount: 1,
    reactorPressure: Infinity,
    reactorBlowoutPenalty: NaN,
    reactorSteamBoostTimer: 999.0,
    reactorVentCooldown: -5.0
};
window.stateMigrations.migrate(legacyState, initSt);
assert.strictEqual(legacyState.reactorRipeningActive, false, "Migration should initialize reactorRipeningActive to false");
assert.deepStrictEqual(legacyState.reactorSeedBedrock, { goethite: 0.0, hematite: 0.0, magnetite: 0.0 }, "Migration should initialize reactorSeedBedrock");
assert.strictEqual(legacyState.reactorPressure, 0.0, "Migration should clamp Infinity reactorPressure to 0.0");
assert.strictEqual(legacyState.reactorBlowoutPenalty, 0.0, "Migration should clamp NaN reactorBlowoutPenalty to 0.0");
assert.strictEqual(legacyState.reactorSteamBoostTimer, 60.0, "Migration should clamp 999s steamBoostTimer to 60.0s");
assert.strictEqual(legacyState.reactorVentCooldown, 0.0, "Migration should clamp negative ventCooldown to 0.0");

// Test migration with invalid/overcapped seed bedrock
const malformedState = {
    reactorRipeningActive: 1,
    reactorSeedBedrock: { goethite: 1500.0, hematite: -10.0, magnetite: NaN }
};
window.stateMigrations.migrate(malformedState, initSt);
assert.strictEqual(malformedState.reactorRipeningActive, true, "Boolean coercion should keep true");
assert.strictEqual(malformedState.reactorSeedBedrock.goethite, 1000.0, "Goethite should be capped at 1000.0g");
assert.strictEqual(malformedState.reactorSeedBedrock.hematite, 0.0, "Negative hematite should be clamped to 0.0g");
assert.strictEqual(malformedState.reactorSeedBedrock.magnetite, 0.0, "NaN magnetite should be clamped to 0.0g");
console.log("✓ Initial state and migrations validated successfully.");

// -------------------------------------------------------------
// 2. Ostwald Ripening Kinetics
// -------------------------------------------------------------
console.log("\n--- 2. Ostwald Ripening Kinetics ---");
global.state = window.createInitialState();
state.crystallizationCount = 1;
state.crystalMass = { goethite: 100.0, hematite: 100.0, magnetite: 100.0, akaganeite: 100.0 };
state.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: 0 };
state.reactorRipeningActive = false;

// When inactive, no ripening occurs
assert.strictEqual(window.Calc.isRipeningActive(), false, "isRipeningActive should be false when toggle is off");
Calc.simulateReactorTick(1.0);
assert.strictEqual(state.crystalMass.akaganeite, 100.0, "Akaganeite should not decay when toggle is off");

// Toggle ripening ON
const toggleResult = Action.toggleReactorRipening(true);
assert.strictEqual(toggleResult, true, "toggleReactorRipening should return true");
assert.strictEqual(state.reactorRipeningActive, true, "state.reactorRipeningActive should be true");
assert.strictEqual(window.Calc.isRipeningActive(), true, "isRipeningActive should be true at 70°C");

// Test ripening temperature bounds
state.reactorSettings.temperature = 55; // Below 60°C
assert.strictEqual(window.Calc.isRipeningActive(), false, "isRipeningActive should be false at 55°C");
state.reactorSettings.temperature = 85; // Above 80°C
assert.strictEqual(window.Calc.isRipeningActive(), false, "isRipeningActive should be false at 85°C");
state.reactorSettings.temperature = 60; // Boundary 60°C
assert.strictEqual(window.Calc.isRipeningActive(), true, "isRipeningActive should be true at 60°C");
state.reactorSettings.temperature = 80; // Boundary 80°C
assert.strictEqual(window.Calc.isRipeningActive(), true, "isRipeningActive should be true at 80°C");

// Test decay rate and recrystallization at 70°C, pH 7.0 (Magnetite fitness highest)
state.reactorSettings.temperature = 70;
state.reactorSettings.humidity = 50;
state.reactorSettings.ph = 7.0;
state.crystalMass.akaganeite = 100.0;
state.crystalMass.magnetite = 10.0;
const prevMagnetite = state.crystalMass.magnetite;
// 1 second tick: decay = 100 * 0.05 * 1 = 5.0g; converted = 2.5g into magnetite
Calc.simulateReactorTick(1.0);
assert.ok(Math.abs(state.crystalMass.akaganeite - 95.0) < 1e-4, `Akaganeite decay should be 5.0g, got ${state.crystalMass.akaganeite}`);
assert.ok(Math.abs(state.crystalMass.magnetite - (prevMagnetite + 2.5)) < 1e-4, `Magnetite should receive 2.5g converted mass, got ${state.crystalMass.magnetite}`);

// Test recrystallization into Goethite when conditions favor Goethite (60°C, pH 5.0)
state.reactorSettings.temperature = 60;
state.reactorSettings.ph = 5.0;
state.crystalMass.akaganeite = 50.0;
const prevGoethite = state.crystalMass.goethite;
Calc.simulateReactorTick(1.0);
// decay = 50 * 0.05 = 2.5g, converted = 1.25g into goethite
assert.ok(Math.abs(state.crystalMass.akaganeite - 47.5) < 1e-4, `Akaganeite should decay to 47.5, got ${state.crystalMass.akaganeite}`);
assert.ok(Math.abs(state.crystalMass.goethite - (prevGoethite + 1.25)) < 1e-4, `Goethite should receive 1.25g converted mass`);

// Test recrystallization into Hematite when conditions favor Hematite (e.g. 80°C, low humidity 10%, pH 7.0)
state.reactorSettings.temperature = 80;
state.reactorSettings.humidity = 10;
state.reactorSettings.ph = 7.0;
state.crystalMass.akaganeite = 50.0;
const prevHematite = state.crystalMass.hematite;
Calc.simulateReactorTick(1.0);
// decay = 50 * 0.05 = 2.5g, converted = 1.25g into hematite
assert.ok(Math.abs(state.crystalMass.akaganeite - 47.5) < 1e-4, `Akaganeite should decay to 47.5, got ${state.crystalMass.akaganeite}`);
assert.ok(Math.abs(state.crystalMass.hematite - (prevHematite + 1.25)) < 1e-4, `Hematite should receive 1.25g converted mass`);
console.log("✓ Ostwald ripening kinetics and phase conversion for all 3 phases validated successfully.");

// -------------------------------------------------------------
// 3. Mother Rock / Seed Bedrock Imprint
// -------------------------------------------------------------
console.log("\n--- 3. Mother Rock / Seed Bedrock Imprint ---");
state.crystalMass = { goethite: 200.0, hematite: 400.0, magnetite: 600.0, akaganeite: 50.0 };
state.reactorSeedBedrock = { goethite: 0.0, hematite: 0.0, magnetite: 0.0 };
state.reactorBlowoutPenalty = 0.0;

// Imprint 5%
const imprintRes = Action.imprintSeedBedrock();
assert.strictEqual(imprintRes.success, true, "Imprint should succeed");
// 5% of 200 = 10.0g, 5% of 400 = 20.0g, 5% of 600 = 30.0g. Total = 60.0g
assert.ok(Math.abs(imprintRes.totalImprinted - 60.0) < 1e-4, `Total imprinted should be 60.0g, got ${imprintRes.totalImprinted}`);
assert.ok(Math.abs(state.crystalMass.goethite - 190.0) < 1e-4, `Goethite remaining should be 190.0g, got ${state.crystalMass.goethite}`);
assert.ok(Math.abs(state.reactorSeedBedrock.goethite - 10.0) < 1e-4, `Seed bedrock goethite should be 10.0g, got ${state.reactorSeedBedrock.goethite}`);
assert.ok(Math.abs(state.reactorSeedBedrock.hematite - 20.0) < 1e-4, `Seed bedrock hematite should be 20.0g, got ${state.reactorSeedBedrock.hematite}`);
assert.ok(Math.abs(state.reactorSeedBedrock.magnetite - 30.0) < 1e-4, `Seed bedrock magnetite should be 30.0g, got ${state.reactorSeedBedrock.magnetite}`);

// Test Cap of 1,000.0g per phase
state.reactorSeedBedrock.goethite = 998.0;
state.crystalMass.goethite = 200.0; // 5% = 10.0g, but room is only 2.0g
const imprintCapRes = Action.imprintSeedBedrock();
assert.strictEqual(imprintCapRes.success, true);
assert.ok(Math.abs(state.reactorSeedBedrock.goethite - 1000.0) < 1e-4, `Goethite should be capped at 1000.0g, got ${state.reactorSeedBedrock.goethite}`);

// Test Blowout Penalty Lock
state.reactorBlowoutPenalty = 5.0;
const imprintBlowoutRes = Action.imprintSeedBedrock();
assert.strictEqual(imprintBlowoutRes.success, false, "Imprint should fail during blowout penalty");
assert.strictEqual(imprintBlowoutRes.reason, 'blowout_penalty');
state.reactorBlowoutPenalty = 0.0;
console.log("✓ Mother rock / seed bedrock imprint validated successfully.");

// -------------------------------------------------------------
// 4. Permanent Passive Growth Multiplier
// -------------------------------------------------------------
console.log("\n--- 4. Permanent Passive Growth Multiplier ---");
state.reactorSeedBedrock = { goethite: 0.0, hematite: 0.0, magnetite: 0.0 };
assert.strictEqual(Calc.getSeedBedrockGrowthMultiplier(), 1.0, "Multiplier at 0g should be 1.0");

// 9g total: 1 + log10(1 + 9) * 0.15 = 1 + 1 * 0.15 = 1.15
state.reactorSeedBedrock = { goethite: 3.0, hematite: 3.0, magnetite: 3.0 };
assert.ok(Math.abs(Calc.getSeedBedrockGrowthMultiplier() - 1.15) < 1e-4, `Multiplier at 9g should be 1.15, got ${Calc.getSeedBedrockGrowthMultiplier()}`);

// 99g total: 1 + log10(1 + 99) * 0.15 = 1 + 2 * 0.15 = 1.30
state.reactorSeedBedrock = { goethite: 33.0, hematite: 33.0, magnetite: 33.0 };
assert.ok(Math.abs(Calc.getSeedBedrockGrowthMultiplier() - 1.30) < 1e-4, `Multiplier at 99g should be 1.30, got ${Calc.getSeedBedrockGrowthMultiplier()}`);

// Max total 3,000g: 1 + log10(3001) * 0.15 ~= 1 + 3.477 * 0.15 = 1.52159
state.reactorSeedBedrock = { goethite: 1000.0, hematite: 1000.0, magnetite: 1000.0 };
const maxMult = Calc.getSeedBedrockGrowthMultiplier();
assert.ok(maxMult > 1.52 && maxMult < 1.53, `Max multiplier should be ~1.5216, got ${maxMult}`);
console.log("✓ Permanent passive growth multiplier validated successfully.");

// -------------------------------------------------------------
// 5. Crystallization Reset Retention & Return
// -------------------------------------------------------------
console.log("\n--- 5. Crystallization Reset Retention & Return ---");
state.reactorSeedBedrock = { goethite: 500.0, hematite: 300.0, magnetite: 200.0 };
state.crystalMass = { goethite: 1234.0, hematite: 567.0, magnetite: 890.0, akaganeite: 50.0 };
state.reactorRipeningActive = true;
state.reactorPressure = 90.0;
state.reactorDissolvedSolute = 15.0;
state.reactorSupersaturation = 150.0;

// Execute Crystallization Reset
state.pointsLog = new Decimal(1000.0);
Action.applyCrystallizationReset(1000.0);

// Seed bedrock MUST be retained!
assert.deepStrictEqual(state.reactorSeedBedrock, { goethite: 500.0, hematite: 300.0, magnetite: 200.0 }, "Seed bedrock must be retained after reset");
// Ripening active must be reset to false
assert.strictEqual(state.reactorRipeningActive, false, "Ripening active must be reset to false");
// Solute and pressure reset to 0
assert.strictEqual(state.reactorPressure, 0.0, "Pressure reset to 0.0");
assert.strictEqual(state.reactorDissolvedSolute, 0.0, "Dissolved solute reset to 0.0");
assert.strictEqual(state.reactorSupersaturation, 0.0, "Supersaturation reset to 0.0");
// Initial mass seeded with 10% of seed bedrock
assert.strictEqual(state.crystalMass.goethite, 50.0, "Goethite initial mass should be 10% (50.0g)");
assert.strictEqual(state.crystalMass.hematite, 30.0, "Hematite initial mass should be 10% (30.0g)");
assert.strictEqual(state.crystalMass.magnetite, 20.0, "Magnetite initial mass should be 10% (20.0g)");
assert.strictEqual(state.crystalMass.akaganeite, 0.0, "Akaganeite initial mass should be 0.0g");
console.log("✓ Crystallization reset retention and initial return validated successfully.");

// -------------------------------------------------------------
// 6. Pre-BC Clean Separation Policy
// -------------------------------------------------------------
console.log("\n--- 6. Pre-BC Clean Separation Policy ---");
state = window.createInitialState();
state.crystallizationCount = 0;
state.pointsLog = 0; // Pre-BC

const togglePreBC = Action.toggleReactorRipening(true);
assert.strictEqual(togglePreBC, false, "Pre-BC cannot toggle ripening");
assert.strictEqual(state.reactorRipeningActive, false, "state.reactorRipeningActive remains false");

const imprintPreBC = Action.imprintSeedBedrock();
assert.strictEqual(imprintPreBC.success, false, "Pre-BC cannot imprint seed bedrock");
assert.strictEqual(imprintPreBC.reason, 'locked');
// -------------------------------------------------------------
// 7. UI updateReactorUI Runtime Execution Test
// -------------------------------------------------------------
console.log("\n--- 7. UI updateReactorUI Runtime Execution Test ---");
window.uiManager = { elements: {} };
loadScript('../ui/ui_crystallization.js');

state = window.createInitialState();
state.crystallizationCount = 1;
state.reactorRipeningActive = true;
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 10 };

// Test with 70°C (Magnetite favorite)
state.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: 0 };
assert.doesNotThrow(() => {
    window.uiManager.updateReactorUI();
}, "updateReactorUI should not throw ReferenceError when ripening is active at 70°C");

// Test with 60°C, pH 5.0 (Goethite favorite)
state.reactorSettings = { temperature: 60, humidity: 50, ph: 5.0, aeration: 0 };
assert.doesNotThrow(() => {
    window.uiManager.updateReactorUI();
}, "updateReactorUI should not throw ReferenceError when ripening is active at 60°C");

// Test with 80°C, hum 10% (Hematite favorite)
state.reactorSettings = { temperature: 80, humidity: 10, ph: 7.0, aeration: 0 };
assert.doesNotThrow(() => {
    window.uiManager.updateReactorUI();
}, "updateReactorUI should not throw ReferenceError when ripening is active at 80°C");

console.log("✓ UI updateReactorUI runtime test passed without exceptions.");

console.log("\n=======================================================");
console.log("ALL STEP 4 TEST SUITE ASSERTIONS PASSED WITH 100% SUCCESS!");
console.log("=======================================================");

