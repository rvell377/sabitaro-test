// test_step3_hydrothermal.js
// Verification script for Step 3: Hydrothermal Critical Overclock & Vent Control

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

console.log("=== Testing Step 3: Hydrothermal Critical Overclock & Vent Control ===");

// 1. Initial State & Migrations
console.log("\n--- 1. Initial State & Migrations ---");
const initSt = window.createInitialState();
assert.strictEqual(initSt.reactorPressure, 0.0, `Initial reactorPressure should be 0.0, got ${initSt.reactorPressure}`);
assert.strictEqual(initSt.reactorBlowoutPenalty, 0.0, `Initial reactorBlowoutPenalty should be 0.0, got ${initSt.reactorBlowoutPenalty}`);
assert.strictEqual(initSt.reactorSteamBoostTimer, 0.0, `Initial reactorSteamBoostTimer should be 0.0, got ${initSt.reactorSteamBoostTimer}`);
assert.strictEqual(initSt.reactorVentCooldown, 0.0, `Initial reactorVentCooldown should be 0.0, got ${initSt.reactorVentCooldown}`);
console.log("✓ Initial state defaults verified.");

// Test migration: missing fields
const oldSave = {
    version: "0.1.7.01",
    reactorSettings: { temperature: 120, humidity: 80, ph: 6.0, aeration: 0 }
};
window.stateMigrations.migrate(oldSave, initSt);
assert.strictEqual(oldSave.reactorPressure, 0.0, "Migrated save should initialize reactorPressure to 0.0");
assert.strictEqual(oldSave.reactorBlowoutPenalty, 0.0, "Migrated save should initialize reactorBlowoutPenalty to 0.0");
assert.strictEqual(oldSave.reactorSteamBoostTimer, 0.0, "Migrated save should initialize reactorSteamBoostTimer to 0.0");
assert.strictEqual(oldSave.reactorVentCooldown, 0.0, "Migrated save should initialize reactorVentCooldown to 0.0");
console.log("✓ Migration defaults verified for missing fields.");

// Test migration: clamping & NaN guards
const corruptSave = {
    version: "0.1.7.01",
    reactorPressure: 150.0,
    reactorBlowoutPenalty: NaN,
    reactorSteamBoostTimer: -5.0,
    reactorVentCooldown: "invalid"
};
window.stateMigrations.migrate(corruptSave, initSt);
assert.strictEqual(corruptSave.reactorPressure, 100.0, `Migrated pressure should clamp 150.0 to 100.0, got ${corruptSave.reactorPressure}`);
assert.strictEqual(corruptSave.reactorBlowoutPenalty, 0.0, "Migrated blowout penalty should sanitize NaN to 0.0");
assert.strictEqual(corruptSave.reactorSteamBoostTimer, 0.0, "Migrated steam boost timer should sanitize negative to 0.0");
assert.strictEqual(corruptSave.reactorVentCooldown, 0.0, "Migrated vent cooldown should sanitize invalid string to 0.0");
console.log("✓ Migration clamping and NaN guards verified.");

// 2. Clean Separation Policy (Pre-BC Safety)
console.log("\n--- 2. Clean Separation Policy (Pre-BC) ---");
global.state = window.createInitialState();
global.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    bought: 0,
    countLog: new Decimal(-Infinity),
    costLog: new Decimal(1),
    baseProduction: 1
}));
global.state.crystallizationCount = 0;
global.state.pointsLog = new Decimal(100.0); // Early game
global.state.reactorPressure = 0.0;
global.state.reactorSteamBoostTimer = 0.0;

// Test tick in early game
global.gameLogic.produce(1.0);
// Ensure game tick runs cleanly and without error
assert(global.state.pointsLog instanceof Decimal, "pointsLog must be a valid Decimal");
console.log("✓ Pre-BC early game tick runs without impact.");

// 3. Pressure Buildup and Dissipation Logic
console.log("\n--- 3. Pressure Buildup and Dissipation ---");
global.state.crystallizationCount = 1;
global.state.pointsLog = 950.0;
global.state.rawCrystallon = 100.0;
global.state.reactorPressure = 0.0;
global.state.reactorBlowoutPenalty = 0.0;
global.state.reactorSteamBoostTimer = 0.0;
global.state.reactorVentCooldown = 0.0;

// (A) Temperature <= 100°C: natural dissipation
global.state.reactorSettings.temperature = 90;
global.state.reactorPressure = 10.0;
Calc.simulateReactorTick(1.0);
// Dissipation is 2.0%/s, so 10.0 - 2.0 = 8.0
assert(Math.abs(global.state.reactorPressure - 8.0) < 1e-4, `Expected pressure ~8.0%, got ${global.state.reactorPressure}`);
Calc.simulateReactorTick(5.0); // 8.0 - 10.0 => clamped to 0.0
assert.strictEqual(global.state.reactorPressure, 0.0, `Expected pressure 0.0%, got ${global.state.reactorPressure}`);
console.log("✓ Natural dissipation below 100°C verified.");

// (B) Temperature > 100°C: pressure accumulation
// Formula: rate = Math.max(0, (temp - 100) / 10) * (1 + humidity / 100) * 1.5 * dt
global.state.reactorSettings.temperature = 140; // temp - 100 = 40 => excess = 4
global.state.reactorSettings.humidity = 50;     // 1 + 0.5 = 1.5
// Expected rate per second: 4 * 1.5 * 1.5 = 9.0% / s
Calc.simulateReactorTick(1.0);
assert(Math.abs(global.state.reactorPressure - 9.0) < 1e-4, `Expected pressure 9.0%, got ${global.state.reactorPressure}`);
console.log("✓ Pressure accumulation above 100°C verified.");

// 4. Overclock Multiplier Calculations
console.log("\n--- 4. Overclock Multiplier Calculations ---");
global.state.reactorPressure = 50.0;
global.state.reactorBlowoutPenalty = 0.0;
assert.strictEqual(Calc.getHydrothermalOverclockMultiplier(), 1.0, "Normal pressure (<85%) should give 1.0x multiplier");

// Redline critical range: 85% to 98%
global.state.reactorPressure = 85.0;
assert(Math.abs(Calc.getHydrothermalOverclockMultiplier() - 5.0) < 1e-4, "Pressure at 85% should give 5.0x multiplier");

global.state.reactorPressure = 91.5;
// 5.0 + ((91.5 - 85) / 13) * 5.0 = 5.0 + 0.5 * 5.0 = 7.5x
assert(Math.abs(Calc.getHydrothermalOverclockMultiplier() - 7.5) < 1e-4, `Pressure at 91.5% should give 7.5x, got ${Calc.getHydrothermalOverclockMultiplier()}`);

global.state.reactorPressure = 98.0;
assert(Math.abs(Calc.getHydrothermalOverclockMultiplier() - 10.0) < 1e-4, "Pressure at 98% should give 10.0x multiplier");

global.state.reactorPressure = 99.0;
assert.strictEqual(Calc.getHydrothermalOverclockMultiplier(), 10.0, "Pressure > 98% should give 10.0x cap");

// Blowout penalty active => halts to 0.0x
global.state.reactorBlowoutPenalty = 5.0;
assert.strictEqual(Calc.getHydrothermalOverclockMultiplier(), 0.0, "During blowout penalty, multiplier must be 0.0x");
console.log("✓ Overclock multiplier curves and penalty halt verified.");

// 5. Blowout Trigger & Emergency Cooldown
console.log("\n--- 5. Blowout Trigger & Emergency Cooldown ---");
global.state.reactorBlowoutPenalty = 0.0;
global.state.reactorSettings.temperature = 160;
global.state.reactorPressure = 99.5;

// Tick that pushes pressure past 100%
Calc.simulateReactorTick(1.0);
assert.strictEqual(global.state.reactorPressure, 0.0, `Blowout must reset pressure to 0.0%, got ${global.state.reactorPressure}`);
assert.strictEqual(global.state.reactorSettings.temperature, 20, `Blowout must force temperature to 20°C, got ${global.state.reactorSettings.temperature}`);
assert.strictEqual(global.state.reactorBlowoutPenalty, 10.0, `Blowout must set blowout penalty to 10.0s, got ${global.state.reactorBlowoutPenalty}`);

// Crystal surge must be blocked during blowout penalty
const surgeAttempt = Action.triggerCrystalSurge();
assert.strictEqual(surgeAttempt, false, "Surge must fail (return false) during blowout penalty");

// Check penalty decay
Calc.simulateReactorTick(2.0);
assert(Math.abs(global.state.reactorBlowoutPenalty - 8.0) < 1e-4, `Penalty should decay by 2s to 8.0s, got ${global.state.reactorBlowoutPenalty}`);
console.log("✓ Blowout event, emergency quenching to 20°C, penalty timer, and surge block verified.");

// 6. Vent Valve Mechanics & Steam Boost
console.log("\n--- 6. Vent Valve Mechanics & Steam Boost ---");
global.state.reactorBlowoutPenalty = 0.0;
global.state.reactorVentCooldown = 0.0;
global.state.reactorSteamBoostTimer = 0.0;
global.state.reactorPressure = 0.0;

// Cannot vent with 0 pressure
const ventZero = Action.ventReactorPressure();
assert.strictEqual(ventZero.success, false, "Cannot vent when pressure is 0");

// Venting with 50% pressure
global.state.reactorPressure = 50.0;
const ventRes = Action.ventReactorPressure();
assert.strictEqual(ventRes.success, true, "Venting should succeed");
assert.strictEqual(ventRes.vented, 35.0, "Should vent 35% pressure");
assert(Math.abs(global.state.reactorPressure - 15.0) < 1e-4, `Pressure should decrease to 15.0%, got ${global.state.reactorPressure}`);
assert.strictEqual(global.state.reactorSteamBoostTimer, 5.0, "Steam boost timer should be set to 5.0s");
assert.strictEqual(global.state.reactorVentCooldown, 1.0, "Vent cooldown should be set to 1.0s");

// Venting during cooldown should be blocked
const ventCooldownAttempt = Action.ventReactorPressure();
assert.strictEqual(ventCooldownAttempt.success, false, "Cannot vent during cooldown");

// Production boost effect during steam boost
// In gameLogic.tick, when steamBoostTimer > 0, dt is accelerated by +50%
assert(global.state.reactorSteamBoostTimer > 0, "Steam boost should be active");

// Decay timers in tick
Calc.simulateReactorTick(1.0);
assert.strictEqual(global.state.reactorVentCooldown, 0.0, "Vent cooldown should expire after 1.0s");
assert(Math.abs(global.state.reactorSteamBoostTimer - 4.0) < 1e-4, `Steam boost timer should decay to 4.0s, got ${global.state.reactorSteamBoostTimer}`);

console.log("✓ Vent valve reduction, cooldown, and 5-second steam boost verified.");

console.log("\n=======================================================");
console.log("🎉 ALL STEP 3 TESTS PASSED SUCCESSFULLY! (100% GREEN)");
console.log("=======================================================");
