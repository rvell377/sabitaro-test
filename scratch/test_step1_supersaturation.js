const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

global.window = global;
global.localStorage = { setItem: () => {}, getItem: () => null, removeItem: () => {} };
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

console.log("=== ⚡ Testing Step 1: Supersaturation & Crystal Surge ===");

// 1. Initial State verification
console.log("[TEST 1] Initial State verification...");
assert.strictEqual(window.state.reactorSupersaturation, 0.0);
assert.strictEqual(window.state.reactorDissolvedSolute, 0.0);
assert.strictEqual(window.state.crystalPolishingPowder, 0.0);
console.log("  Passed.");

// 2. Migration verification
console.log("[TEST 2] Migration verification...");
const initSt = window.createInitialState();
const legacyState = {
    version: '0.1.7.00',
    reactorSettings: { temperature: 20, humidity: 50, ph: 7.0 }
};
window.stateMigrations.migrate(legacyState, initSt);
assert.strictEqual(legacyState.reactorSupersaturation, 0.0);
assert.strictEqual(legacyState.reactorDissolvedSolute, 0.0);
assert.strictEqual(legacyState.crystalPolishingPowder, 0.0);

const dirtyState = {
    version: '0.1.7.00',
    reactorSupersaturation: 250.0,
    reactorDissolvedSolute: -5.0,
    crystalPolishingPowder: NaN
};
window.stateMigrations.migrate(dirtyState, initSt);
assert.strictEqual(dirtyState.reactorSupersaturation, 200.0);
assert.strictEqual(dirtyState.reactorDissolvedSolute, 0.0);
assert.strictEqual(dirtyState.crystalPolishingPowder, 0.0);
console.log("  Passed.");

// 3. Dissolution & Supersaturation Accumulation
console.log("[TEST 3] Solute dissolution & Supersaturation Accumulation...");
window.state = window.createInitialState();
window.state.crystallizationCount = 1;
window.state.rawCrystallon = 100.0;
window.state.reactorDissolvedSolute = 0.0;
window.state.reactorSupersaturation = 0.0;

assert.strictEqual(Calc.getSaturationThreshold(), 10.0);

// Tick 1s: raw 100g, desired dissolution = Math.max(0.5, 100 * 0.05) * 1 = 5.0g
Calc.simulateReactorTick(1.0);
assert(Math.abs(window.state.reactorDissolvedSolute - 5.0) < 1e-4, `Expected solute ~5.0, got ${window.state.reactorDissolvedSolute}`);
assert(Math.abs(window.state.reactorSupersaturation - 50.0) < 1e-4, `Expected supersat ~50%, got ${window.state.reactorSupersaturation}`);
assert(Math.abs(window.state.rawCrystallon - 95.0) < 1e-4, `Expected raw ~95.0, got ${window.state.rawCrystallon}`);
console.log("  Passed: 1s dissolution -> 5.0g solute, 50.0% supersat.");

// Tick another 1s: desired dissolution = Math.max(0.5, 95 * 0.05) * 1 = 4.75g
Calc.simulateReactorTick(1.0);
assert(Math.abs(window.state.reactorDissolvedSolute - 9.75) < 1e-4);
assert(Math.abs(window.state.reactorSupersaturation - 97.5) < 1e-4);
console.log("  Passed: 2s dissolution -> 9.75g solute, 97.5% supersat.");

// 4. Surge blocked below 100%
console.log("[TEST 4] Trigger Crystal Surge blocked when sigma < 100%...");
let surgeResult = Action.triggerCrystalSurge();
assert.strictEqual(surgeResult, false, "Surge should fail when sigma < 100%");
console.log("  Passed: blocked at 97.5%.");

// 5. Trigger Surge at >= 100%
console.log("[TEST 5] Trigger Crystal Surge when sigma >= 100%...");
Calc.simulateReactorTick(1.0);
assert(window.state.reactorSupersaturation >= 100.0, `Expected supersat >= 100%, got ${window.state.reactorSupersaturation}`);

const preGoethite = window.state.crystalMass.goethite;
const preHematite = window.state.crystalMass.hematite;
const preMagnetite = window.state.crystalMass.magnetite;
const soluteBeforeSurge = window.state.reactorDissolvedSolute;
const sigmaBeforeSurge = window.state.reactorSupersaturation;

const expectedBonus = 1 + Math.pow(sigmaBeforeSurge / 100.0, 1.8) * 0.75;
const expectedTotalMass = soluteBeforeSurge * expectedBonus;
const expectedPowder = Math.floor(expectedTotalMass * 0.1);

surgeResult = Action.triggerCrystalSurge();
assert.strictEqual(surgeResult.success, true);
assert(Math.abs(surgeResult.surgedMass - expectedTotalMass) < 1e-4);
assert.strictEqual(surgeResult.powderGain, expectedPowder);
assert.strictEqual(window.state.crystalPolishingPowder, expectedPowder);
assert.strictEqual(window.state.reactorSupersaturation, 0.0);
assert.strictEqual(window.state.reactorDissolvedSolute, 0.0);

const totalGain = (window.state.crystalMass.goethite - preGoethite) +
                  (window.state.crystalMass.hematite - preHematite) +
                  (window.state.crystalMass.magnetite - preMagnetite);
assert(Math.abs(totalGain - expectedTotalMass) < 1e-4, `Expected total crystal mass gain ${expectedTotalMass}, got ${totalGain}`);
console.log(`  Passed: Surge successfully converted ${soluteBeforeSurge.toFixed(2)}g solute (bonus x${expectedBonus.toFixed(2)}) into ${totalGain.toFixed(2)}g crystals and +${expectedPowder} polishing powder.`);

// 6. Spontaneous Nucleation at >= 150%
console.log("[TEST 6] Spontaneous Nucleation at >= 150%...");
window.state.rawCrystallon = 0;
window.state.reactorDissolvedSolute = 16.0;
window.state.reactorSupersaturation = 160.0;

const autoExpectedConvert = 16.0 * 0.30;

Calc.simulateReactorTick(0.1);

const expectedRemainingSolute = 16.0 - autoExpectedConvert;
assert(Math.abs(window.state.reactorDissolvedSolute - expectedRemainingSolute) < 1e-4, `Expected solute ${expectedRemainingSolute}, got ${window.state.reactorDissolvedSolute}`);
const expectedRemainingSigma = (expectedRemainingSolute / 10.0) * 100.0;
assert(Math.abs(window.state.reactorSupersaturation - expectedRemainingSigma) < 1e-4, `Expected supersat ${expectedRemainingSigma}, got ${window.state.reactorSupersaturation}`);
console.log(`  Passed: Spontaneous nucleation converted 30% (${autoExpectedConvert.toFixed(2)}g) at 1.0x, supersaturation reduced from 160% to ${expectedRemainingSigma.toFixed(1)}%.`);

// 7. Clean Separation Policy for Pre-BC
console.log("[TEST 7] Clean separation policy: Pre-BC cannot accumulate supersaturation or surge...");
window.state = window.createInitialState();
window.state.crystallizationCount = 0;
window.state.pointsLog = new Decimal(50);
window.state.rawCrystallon = 0;
window.state.reactorDissolvedSolute = 0;

Calc.simulateReactorTick(10.0);
assert.strictEqual(window.state.reactorDissolvedSolute, 0);
assert.strictEqual(window.state.reactorSupersaturation, 0);
assert.strictEqual(Action.triggerCrystalSurge(), false);
console.log("  Passed.");

console.log("=========================================");
console.log("🎉 ALL STEP 1 TESTS PASSED SUCCESSFULLY!");
console.log("=========================================");
