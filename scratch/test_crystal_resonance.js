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

function assert(condition, message) {
    if (!condition) {
        throw new Error("Assertion failed: " + message);
    }
}

console.log("=== 🎵 Crystal Resonance Test Suite ===");

// 1. Initial state test
console.log("[TEST 1] Initial State & Defaults...");
const init = createInitialState();
assert(init.crystalResonance !== undefined, "crystalResonance should exist in createInitialState");
assert(init.crystalResonance.harmonicEnergy === 0, "Default harmonicEnergy should be 0");
assert(init.crystalResonance.activeMode === 'needle', "Default activeMode should be needle");
console.log("  -> PASS");

// 2. State Migration test
console.log("[TEST 2] State Migration...");
const legacySave = {
    version: '0.1.6.0',
    dimensions: []
};
stateMigrations.migrate(legacySave, init);
assert(legacySave.crystalResonance !== undefined, "crystalResonance should be added to legacy save");
assert(legacySave.crystalResonance.harmonicEnergy === 0, "harmonicEnergy should be initialized to 0");
assert(legacySave.crystalResonance.activeMode === 'needle', "activeMode should be initialized to needle");

const corruptSave = {
    version: '0.1.6.0',
    crystalResonance: { harmonicEnergy: NaN, activeMode: 'invalid_mode' }
};
stateMigrations.migrate(corruptSave, init);
assert(corruptSave.crystalResonance.harmonicEnergy === 0, "Corrupt harmonicEnergy NaN should be sanitized to 0");
assert(corruptSave.crystalResonance.activeMode === 'needle', "Invalid activeMode should be sanitized to needle");
console.log("  -> PASS");

// 3. Harmony calculation (Calc.getCrystalHarmony)
console.log("[TEST 3] Harmony Calculation...");
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
assert(Calc.getCrystalHarmony() === 0, "Harmony with 0 mass should be 0");

// Perfect 1:1:1 balance -> Harmony should be exactly 1.0
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
const perfectHarmony = Calc.getCrystalHarmony();
console.log("  Perfect Harmony (10g, 10g, 10g):", perfectHarmony);
assert(Math.abs(perfectHarmony - 1.0) < 1e-6, `Perfect harmony should be 1.0, got ${perfectHarmony}`);

// Single phase (30g, 0g, 0g) -> dev = (2/3)^2 + (-1/3)^2 + (-1/3)^2 = 4/9 + 1/9 + 1/9 = 6/9 = 2/3.
// harmony = 1 - sqrt((2/3)/(2/3)) = 1 - 1 = 0.0
state.crystalMass = { goethite: 30, hematite: 0, magnetite: 0, akaganeite: 0 };
const pureHarmony = Calc.getCrystalHarmony();
console.log("  Single Phase Harmony (30g, 0g, 0g):", pureHarmony);
assert(Math.abs(pureHarmony - 0.0) < 1e-6, `Single phase harmony should be 0.0, got ${pureHarmony}`);
console.log("  -> PASS");

// 4. Harmonic Energy Gain Rate calculation
console.log("[TEST 4] HE Gain Rate Calculation...");
state.crystalMass = { goethite: 12, hematite: 12, magnetite: 12, akaganeite: 0 }; // total M = 36, harmony = 1.0
state.unlockedStudies = [];
// rate = sqrt(36) * 1.0^2 * 0.1 = 6 * 0.1 = 0.6
const baseRate = Calc.getHarmonicEnergyGainPerSec();
console.log("  Base HE Gain Rate (M=36, Hc=1):", baseRate);
assert(Math.abs(baseRate - 0.6) < 1e-6, `Expected rate 0.6, got ${baseRate}`);

// With Study 104: 1.5x multiplier -> 0.9
state.unlockedStudies = [104];
const boostedRate = Calc.getHarmonicEnergyGainPerSec();
console.log("  Boosted HE Gain Rate with Study 104:", boostedRate);
assert(Math.abs(boostedRate - 0.9) < 1e-6, `Expected boosted rate 0.9, got ${boostedRate}`);
console.log("  -> PASS");

// 5. Resonance Bonuses (Calc.getResonanceBonus)
console.log("[TEST 5] Resonance Bonus Formulations...");
state.crystalResonance = { harmonicEnergy: 100, activeMode: 'needle' };
const needleBonus = Calc.getResonanceBonus('needle');
const expectedNeedle = 1 + Math.pow(100, 0.35); // 1 + 5.01187 = 6.01187
console.log("  Needle bonus (HE=100, mode=needle):", needleBonus, "Expected:", expectedNeedle);
assert(Math.abs(needleBonus - expectedNeedle) < 1e-4, "Needle bonus should match 1 + HE^0.35");
assert(Calc.getResonanceBonus('plate') === 1.0, "Inactive mode (plate) should return 1.0");

state.crystalResonance.activeMode = 'plate';
const plateBonus = Calc.getResonanceBonus('plate');
const expectedPlate = 1 + Math.pow(100, 0.30); // 1 + 3.98107 = 4.98107
console.log("  Plate bonus (HE=100, mode=plate):", plateBonus, "Expected:", expectedPlate);
assert(Math.abs(plateBonus - expectedPlate) < 1e-4, "Plate bonus should match 1 + HE^0.30");

state.crystalResonance.activeMode = 'octa';
const octaBonus = Calc.getResonanceBonus('octa');
const expectedOcta = 1 + Math.pow(100, 0.25); // 1 + 3.162277 = 4.162277
console.log("  Octa bonus (HE=100, mode=octa):", octaBonus, "Expected:", expectedOcta);
assert(Math.abs(octaBonus - expectedOcta) < 1e-4, "Octa bonus should match 1 + HE^0.25");

state.crystalResonance.activeMode = 'symphony';
const symphonyBonus = Calc.getResonanceBonus('symphony');
const expectedSymphony = 1 + Math.pow(100, 0.20); // 1 + 2.511886 = 3.511886
console.log("  Symphony bonus (HE=100, mode=symphony):", symphonyBonus, "Expected:", expectedSymphony);
assert(Math.abs(symphonyBonus - expectedSymphony) < 1e-4, "Symphony bonus should match 1 + HE^0.20");

// HE = 0 -> bonus = 1.0
state.crystalResonance.harmonicEnergy = 0;
assert(Calc.getResonanceBonus('symphony') === 1.0, "Bonus should be 1.0 when HE = 0");
console.log("  -> PASS");

// 6. Action.setResonanceMode
console.log("[TEST 6] Action.setResonanceMode...");
state.crystalResonance = { harmonicEnergy: 50, activeMode: 'needle' };
assert(Action.setResonanceMode('plate') === true, "Switching to plate should succeed");
assert(state.crystalResonance.activeMode === 'plate', "activeMode should now be plate");
assert(Action.setResonanceMode('octa') === true, "Switching to octa should succeed");
assert(state.crystalResonance.activeMode === 'octa', "activeMode should now be octa");
assert(Action.setResonanceMode('symphony') === true, "Switching to symphony should succeed");
assert(state.crystalResonance.activeMode === 'symphony', "activeMode should now be symphony");
assert(Action.setResonanceMode('invalid') === false, "Switching to invalid mode should fail");
assert(state.crystalResonance.activeMode === 'symphony', "activeMode should remain symphony");
console.log("  -> PASS");

// 7. tickCrystallization accumulation & Octa growth bonus
console.log("[TEST 7] tickCrystallization Accumulation & Octa Growth...");
state.crystalMass = { goethite: 12, hematite: 12, magnetite: 12, akaganeite: 0 };
state.unlockedStudies = [];
state.crystalResonance = { harmonicEnergy: 10, activeMode: 'octa' };
state.rawCrystallon = 100;
state.reactorSettings = { temperature: 20, humidity: 50, ph: 7.0 };
state.activeCrystalTrial = null;
state.crystalMassCap = 100;

const initialHE = state.crystalResonance.harmonicEnergy;
const initialGoethite = state.crystalMass.goethite;
gameLogic.tickCrystallization(1.0); // dt = 1.0 sec

assert(state.crystalResonance.harmonicEnergy > initialHE, "HE should increase after tick");
assert(state.crystalMass.goethite > initialGoethite, "Crystals should grow after tick");
console.log("  HE after 1s tick:", state.crystalResonance.harmonicEnergy, `(+${state.crystalResonance.harmonicEnergy - initialHE})`);
console.log("  Goethite mass after 1s tick:", state.crystalMass.goethite);
console.log("  -> PASS");

// 8. Crystallization Reset behavior
console.log("[TEST 8] Crystallization Reset resets HE...");
state.pointsLog = new Decimal(1000);
state.crystallizationCount = 8;
state.crystalResonance = { harmonicEnergy: 500, activeMode: 'plate' };
Action.applyCrystallizationReset(1000);
assert(state.crystalResonance.harmonicEnergy === 0, "harmonicEnergy should be reset to 0 after crystallization reset");
assert(state.crystalResonance.activeMode === 'plate', "activeMode should be preserved after crystallization reset");
console.log("  -> PASS");

// 9. Gameplay Formula Multiplier Integrations
console.log("[TEST 9] Gameplay Integrations (Needle, Plate, Symphony)...");
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    bought: 10,
    countLog: new Decimal(1),
    costLog: new Decimal(1),
    baseProduction: 1
}));
state.pointsLog = new Decimal(100);
state.prestigePointsLog = new Decimal(2);
state.infinityPointsLog = new Decimal(2);
state.upgrades = [];
state.infinityUpgrades = [];
state.achievements = [];
state.prestigeMilestones = [];
state.infinityMilestones = [];
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
state.crystalResonance = { harmonicEnergy: 100, activeMode: 'needle' };

// Needle -> Click power
const clickWithNeedle = Calc.getClickPowerLog();
state.crystalResonance.activeMode = 'plate';
const clickWithoutNeedle = Calc.getClickPowerLog();
console.log("  ClickPowerLog with Needle:", clickWithNeedle.toString(), "without:", clickWithoutNeedle.toString());
assert(clickWithNeedle.gt(clickWithoutNeedle), "Needle resonance should increase click power");

// Plate -> Prestige Gain
state.crystalResonance.activeMode = 'plate';
const prestigeWithPlate = Calc.getPrestigeGainLog();
state.crystalResonance.activeMode = 'octa';
const prestigeWithoutPlate = Calc.getPrestigeGainLog();
console.log("  PrestigeGainLog with Plate:", prestigeWithPlate.toString(), "without:", prestigeWithoutPlate.toString());
assert(prestigeWithPlate.gt(prestigeWithoutPlate), "Plate resonance should increase prestige gain");

// Plate -> Inf Gain
state.pointsLog = new Decimal(309);
state.isInfinityBroken = true;
state.crystalResonance.activeMode = 'plate';
const infWithPlate = Calc.getInfGainLog();
state.crystalResonance.activeMode = 'octa';
const infWithoutPlate = Calc.getInfGainLog();
console.log("  InfGainLog with Plate:", infWithPlate.toString(), "without:", infWithoutPlate.toString());
assert(infWithPlate.gt(infWithoutPlate), "Plate resonance should increase infinity gain");

// Symphony -> Dimension Mult
state.pointsLog = new Decimal(10);
state.crystalResonance.activeMode = 'symphony';
const dimMultWithSymphony = Calc.getDimMultLog(0);
state.crystalResonance.activeMode = 'octa';
const dimMultWithoutSymphony = Calc.getDimMultLog(0);
console.log("  DimMultLog(0) with Symphony:", dimMultWithSymphony.toString(), "without:", dimMultWithoutSymphony.toString());
assert(dimMultWithSymphony.gt(dimMultWithoutSymphony), "Symphony resonance should increase dimension multiplier");
console.log("  -> PASS");

console.log("🎉 ALL CRYSTAL RESONANCE TESTS PASSED!");
