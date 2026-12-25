const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log("Starting Preset Save/Load Unit Tests...");

// Mock Environment
global.window = global;
global.localStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {}
};
global.confirm = () => true;
global.alert = (msg) => console.log("ALERT:", msg);

// Load break_eternity
const breakEternityCode = fs.readFileSync(path.join(__dirname, '../break_eternity.js'), 'utf8');
vm.runInThisContext(breakEternityCode);

// Load state_migrations
const migrationsCode = fs.readFileSync(path.join(__dirname, '../core/state_migrations.js'), 'utf8');
vm.runInThisContext(migrationsCode);

// Load state_manager
const stateManagerCode = fs.readFileSync(path.join(__dirname, '../core/state_manager.js'), 'utf8');
vm.runInThisContext(stateManagerCode);

// Load data/database
const databaseCode = fs.readFileSync(path.join(__dirname, '../data/database.js'), 'utf8');
vm.runInThisContext(databaseCode);

// Load crystallization_logic
const crystallizationLogicCode = fs.readFileSync(path.join(__dirname, '../logic/crystallization_logic.js'), 'utf8');
vm.runInThisContext(crystallizationLogicCode);

// Ensure state is initialized
console.log("Initial state loaded:", !!global.state);
console.log("Initial crystalPresets:", JSON.stringify(global.state.crystalPresets));

if (!global.state.crystalPresets || global.state.crystalPresets.length !== 3) {
    throw new Error("Failed: crystalPresets should be an array of length 3 initially.");
}
console.log("✅ Initial state check passed.");

// Let's test SavePreset
global.state.unlockedStudies = [1, 2, 3];
global.Action.saveCrystalPreset(0);

console.log("Saved preset slot 0:", JSON.stringify(global.state.crystalPresets[0]));
if (JSON.stringify(global.state.crystalPresets[0]) !== "[1,2,3]") {
    throw new Error("Failed: saveCrystalPreset did not clone unlockedStudies correctly.");
}
console.log("✅ Save preset test passed.");

// Let's test LoadPreset with topological sort.
// We reset state.unlockedStudies and set crystalPoints to a high number to afford all.
global.state.unlockedStudies = [];
global.state.crystalPoints = 100;

// Studies setup in GAME_DATA.crystalStudies
// Let's print requirements of study 2 and 3 to confirm
const study1 = global.GAME_DATA.crystalStudies.find(s => s.id === 1);
const study2 = global.GAME_DATA.crystalStudies.find(s => s.id === 2);
const study3 = global.GAME_DATA.crystalStudies.find(s => s.id === 3);

console.log("Study 1 requirements:", study1 ? study1.req : "Not found");
console.log("Study 2 requirements:", study2 ? study2.req : "Not found");
console.log("Study 3 requirements:", study3 ? study3.req : "Not found");

// Study 2 requires Study 1, Study 3 requires Study 1.
// Let's save a preset with order [2, 3, 1]
global.state.crystalPresets[1] = [2, 3, 1];

// Load preset 1. Since 2 and 3 require 1, 1 must be bought first!
// If topological sort works, 1 will be visited and bought first, then 2 and 3 can be bought.
// If it doesn't work, trying to buy 2 first would fail because its prerequisite (1) is not unlocked.
global.Action.loadCrystalPreset(1);

console.log("After loadPreset(1), unlockedStudies:", JSON.stringify(global.state.unlockedStudies));
if (!global.state.unlockedStudies.includes(1) || !global.state.unlockedStudies.includes(2) || !global.state.unlockedStudies.includes(3)) {
    throw new Error("Failed: Load preset did not unlock all studies in topological dependency order.");
}
console.log("✅ Load preset topological sort test passed.");

console.log("Preset Slot 2 (empty) check:");
const emptyLoadResult = global.Action.loadCrystalPreset(2);
console.log("Empty slot load return value:", emptyLoadResult);
if (emptyLoadResult !== false) {
    throw new Error("Failed: loading empty slot should return false.");
}
console.log("✅ Empty slot check passed.");

console.log("ALL PRESET UNIT TESTS PASSED SUCCESSFULLY!");
