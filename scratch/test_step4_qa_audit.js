// scratch/test_step4_qa_audit.js
// Independent QA Double-Audit Suite for Step 4: Ostwald Warm-Bath Ripening & Seed Bedrock Chamber
// Sabitaro (超次元・錆び落とし職人・錆太郎) v0.1.7.03

const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log("=======================================================================");
console.log("🔍 STARTING INDEPENDENT DOUBLE-AUDIT: STEP 4 (OSTWALD RIPENING & SEED BEDROCK)");
console.log("=======================================================================\n");

// 1. Mock Environment Setup
global.window = global;
global.localStorage = {
    setItem: () => {},
    getItem: () => null,
    removeItem: () => {}
};

// DOM Mock
const mockDOMElements = {};
function createMockElement(id) {
    return {
        id: id,
        textContent: '',
        value: '50',
        min: '0',
        max: '100',
        disabled: false,
        className: '',
        classList: {
            classes: new Set(),
            add(c) { this.classes.add(c); },
            remove(c) { this.classes.delete(c); },
            toggle(c, force) {
                if (force !== undefined) {
                    if (force) this.classes.add(c); else this.classes.delete(c);
                } else {
                    if (this.classes.has(c)) this.classes.delete(c); else this.classes.add(c);
                }
            },
            contains(c) { return this.classes.has(c); }
        },
        style: {},
        setAttribute(k, v) { this[k] = v; },
        addEventListener() {},
        appendChild() {},
        querySelector(sel) { return createMockElement('sub-' + sel); },
        querySelectorAll(sel) { return []; },
        getContext() {
            return {
                clearRect() {},
                beginPath() {},
                moveTo() {},
                lineTo() {},
                closePath() {},
                stroke() {},
                fill() {},
                arc() {},
                fillText() {}
            };
        }
    };
}

global.document = {
    getElementById: (id) => {
        if (!mockDOMElements[id]) {
            mockDOMElements[id] = createMockElement(id);
        }
        return mockDOMElements[id];
    },
    querySelectorAll: () => [],
    createElement: (tag) => createMockElement(tag),
    body: {
        classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
        setAttribute: () => {},
        removeAttribute: () => {}
    }
};

global.Decimal = require('../break_eternity.js');
global.saveGame = () => {};

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code, { filename: fullPath });
};

// Load production files strictly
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

// Audit Assertion Helper
let auditAssertionCount = 0;
function auditAssert(cond, message) {
    auditAssertionCount++;
    if (!cond) {
        console.error(`❌ ASSERTION FAILED: ${message}`);
        throw new Error(message);
    }
}

// ============================================================================
// SECTION 1: Save Migration & Corrupted/Malicious Input Stress Test
// ============================================================================
console.log("--- 🧪 1. Save Migration & Corrupted/Extreme Value Stress Test ---");

const initState = window.createInitialState();
auditAssert(initState.reactorRipeningActive === false, "Default reactorRipeningActive must be false");
auditAssert(initState.reactorSeedBedrock && typeof initState.reactorSeedBedrock === 'object', "Default reactorSeedBedrock must be an object");
auditAssert(initState.reactorSeedBedrock.goethite === 0.0, "Default seed goethite must be 0.0");
auditAssert(initState.reactorSeedBedrock.hematite === 0.0, "Default seed hematite must be 0.0");
auditAssert(initState.reactorSeedBedrock.magnetite === 0.0, "Default seed magnetite must be 0.0");

// 1.1: 5 Generations of Legacy Saves Migration
const legacySaves = [
    { name: "Pre-BC Legacy (v0.1.5)", save: { version: "0.1.5", pointsLog: new Decimal(20.0), crystallizationCount: 0 } },
    { name: "Early BC Legacy (v0.1.6.00)", save: { version: "0.1.6.00", pointsLog: new Decimal(100.0), crystallizationCount: 1 } },
    { name: "Step 1 (v0.1.7.00)", save: { version: "0.1.7.00", pointsLog: new Decimal(200.0), crystallizationCount: 1, reactorSupersaturation: 50.0 } },
    { name: "Step 2 (v0.1.7.01)", save: { version: "0.1.7.01", pointsLog: new Decimal(300.0), crystallizationCount: 2, reactorSettings: { temperature: 50, aeration: 20 } } },
    { name: "Step 3 (v0.1.7.02)", save: { version: "0.1.7.02", pointsLog: new Decimal(400.0), crystallizationCount: 3, reactorPressure: 45.0, reactorBlowoutPenalty: 0.0 } }
];

for (const leg of legacySaves) {
    const s = Object.assign({}, leg.save);
    window.stateMigrations.migrate(s, initState);
    auditAssert(s.reactorRipeningActive === false, `${leg.name}: reactorRipeningActive must initialize to false`);
    auditAssert(s.reactorSeedBedrock && typeof s.reactorSeedBedrock === 'object', `${leg.name}: reactorSeedBedrock must be object`);
    auditAssert(s.reactorSeedBedrock.goethite === 0.0, `${leg.name}: seed goethite must be 0.0`);
    auditAssert(s.reactorSeedBedrock.hematite === 0.0, `${leg.name}: seed hematite must be 0.0`);
    auditAssert(s.reactorSeedBedrock.magnetite === 0.0, `${leg.name}: seed magnetite must be 0.0`);
    console.log(`  ✓ ${leg.name} safely migrated.`);
}

// 1.2: Check Step 3 QA Observation Incorporation (!Number.isFinite & upper clamps)
console.log("  Verifying Step 3 QA observation incorporation (finite checks and clamping)...");
const finiteCheckSave = {
    version: "0.1.7.02",
    crystallizationCount: 1,
    reactorPressure: Infinity,
    reactorBlowoutPenalty: Infinity,
    reactorSteamBoostTimer: 99999.0,
    reactorVentCooldown: 120.0
};
window.stateMigrations.migrate(finiteCheckSave, initState);
auditAssert(finiteCheckSave.reactorPressure === 0.0, "Infinity pressure must be sanitized to 0.0");
auditAssert(finiteCheckSave.reactorBlowoutPenalty === 0.0, "Infinity blowout penalty must be sanitized to 0.0");
auditAssert(finiteCheckSave.reactorSteamBoostTimer === 60.0, "99999s steam boost timer must clamp to max 60.0s");
auditAssert(finiteCheckSave.reactorVentCooldown === 60.0, "120s vent cooldown must clamp to max 60.0s");
console.log("  ✓ Step 3 QA recommendation confirmed incorporated: !Number.isFinite() and [0, 60] clamping active!");

// 1.3: Malicious Injection into reactorSeedBedrock & reactorRipeningActive
console.log("  Testing 14 malicious/corrupted inputs into reactorSeedBedrock and ripening toggle...");
const maliciousBedrockTests = [
    { desc: "NaN", input: NaN, expected: 0.0 },
    { desc: "undefined", input: undefined, expected: 0.0 },
    { desc: "null", input: null, expected: 0.0 },
    { desc: "Infinity", input: Infinity, expected: 0.0 },
    { desc: "-Infinity", input: -Infinity, expected: 0.0 },
    { desc: "Positive overflow 99999", input: 99999, expected: 1000.0 },
    { desc: "Negative underflow -99999", input: -99999, expected: 0.0 },
    { desc: "String corrupted", input: "corrupted", expected: 0.0 },
    { desc: "Empty Object", input: {}, expected: 0.0 },
    { desc: "Array", input: [100], expected: 0.0 },
    { desc: "Boolean true", input: true, expected: 0.0 },
    { desc: "Boolean false", input: false, expected: 0.0 },
    { desc: "Valid float 456.78", input: 456.78, expected: 456.78 },
    { desc: "Overcap 1500.0g", input: 1500.0, expected: 1000.0 }
];

for (const m of maliciousBedrockTests) {
    const testSave = {
        version: "0.1.7.02",
        crystallizationCount: 1,
        reactorRipeningActive: m.input,
        reactorSeedBedrock: {
            goethite: m.input,
            hematite: m.input,
            magnetite: m.input
        }
    };
    window.stateMigrations.migrate(testSave, initState);
    
    // Ripening toggle must be boolean
    auditAssert(typeof testSave.reactorRipeningActive === 'boolean', `Ripening toggle must be boolean for [${m.desc}]`);
    
    // Seed bedrock phases must be clamped to [0.0, 1000.0]
    for (const phase of ['goethite', 'hematite', 'magnetite']) {
        const val = testSave.reactorSeedBedrock[phase];
        auditAssert(typeof val === 'number' && Number.isFinite(val), `Seed bedrock ${phase} must be finite for [${m.desc}]`);
        auditAssert(val === m.expected, `Seed bedrock ${phase} expected ${m.expected}, got ${val} for [${m.desc}]`);
    }
}

// Corrupted seed bedrock container tests
const malformedContainers = [null, undefined, "not an object", 12345, [1, 2, 3], true];
for (const malContainer of malformedContainers) {
    const testSave = {
        version: "0.1.7.02",
        crystallizationCount: 1,
        reactorSeedBedrock: malContainer
    };
    window.stateMigrations.migrate(testSave, initState);
    auditAssert(testSave.reactorSeedBedrock && typeof testSave.reactorSeedBedrock === 'object', "Container must reset to valid object");
    auditAssert(testSave.reactorSeedBedrock.goethite === 0.0, "Reset container goethite must be 0.0");
}
console.log("  ✓ All 14 malicious bedrock and container inputs successfully sanitized!\n");

// ============================================================================
// SECTION 2: Ostwald Warm-Bath Ripening Kinetics & Boundary Analysis
// ============================================================================
console.log("--- 🧪 2. Ostwald Warm-Bath Ripening Kinetics & Boundary Analysis ---");

global.state = window.createInitialState();
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i, bought: 0, countLog: new Decimal(-Infinity), costLog: new Decimal(1), baseProduction: 1
}));
state.crystallizationCount = 1;
state.rawCrystallon = 1000;
state.crystalMass = { goethite: 100.0, hematite: 100.0, magnetite: 100.0, akaganeite: 100.0 };
state.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: 0 };
state.reactorRipeningActive = false;

// 2.1: Toggle OFF behavior at ideal temperature (70℃)
auditAssert(Calc.isRipeningActive() === false, "When toggle is OFF, isRipeningActive must be false at 70℃");
Calc.simulateReactorTick(1.0);
auditAssert(state.crystalMass.akaganeite === 100.0, "When toggle is OFF, akaganeite must not decay");

// 2.2: Toggle ON behavior
const toggleOn = Action.toggleReactorRipening(true);
auditAssert(toggleOn === true, "toggleReactorRipening(true) must return true");
auditAssert(state.reactorRipeningActive === true, "state.reactorRipeningActive must be true");
auditAssert(Calc.isRipeningActive() === true, "isRipeningActive must be true at 70℃ when toggle is ON");

// 2.3: Temperature boundary checks: 59℃, 60℃, 70℃, 80℃, 81℃
const tempBoundaries = [
    { temp: 59, expected: false, desc: "59℃ (Below 60℃ lower bound)" },
    { temp: 60, expected: true, desc: "60℃ (Exact lower boundary)" },
    { temp: 70, expected: true, desc: "70℃ (Within warm-bath band)" },
    { temp: 80, expected: true, desc: "80℃ (Exact upper boundary)" },
    { temp: 81, expected: false, desc: "81℃ (Above 80℃ upper bound)" }
];

for (const tb of tempBoundaries) {
    state.reactorSettings.temperature = tb.temp;
    const active = Calc.isRipeningActive();
    auditAssert(active === tb.expected, `Ripening boundary test [${tb.desc}]: expected ${tb.expected}, got ${active}`);
}
console.log("  ✓ Temperature boundary conditions (59℃ off, 60℃-80℃ on, 81℃ off) verified.");

// 2.4: Crystal Trial 1 special condition: temp forced to 0
state.reactorSettings.temperature = 70;
state.activeCrystalTrial = 1;
auditAssert(Calc.isRipeningActive() === false, "During Crystal Trial 1, temperature is forced to 0, ripening must be inactive");
state.activeCrystalTrial = null;
auditAssert(Calc.isRipeningActive() === true, "After leaving Crystal Trial 1, ripening is active again");

// 2.5: Quantitative Decay Rate & 50% Recrystallization Phase Steering
console.log("  Testing quantitative decay (-5%/s) and 50% recrystallization into highest-fitness phase...");
state.rawCrystallon = 0;
state.reactorDissolvedSolute = 0.0;
state.reactorSupersaturation = 0.0;

// Scenario A: Conditions favor Magnetite (70℃, pH 7.0, humidity 50%, aeration -60%)
state.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: -60 };
state.crystalMass = { goethite: 10.0, hematite: 10.0, magnetite: 10.0, akaganeite: 100.0 };
Calc.simulateReactorTick(1.0);
// Decay = 100.0 * 0.05 * 1.0 = 5.0g. Remaining = 95.0g.
// Converted = 5.0 * 0.5 = 2.5g into Magnetite.
auditAssert(Math.abs(state.crystalMass.akaganeite - 95.0) < 1e-4, `Magnetite favored: Akaganeite should decay to 95.0g, got ${state.crystalMass.akaganeite}`);
auditAssert(Math.abs(state.crystalMass.magnetite - 12.5) < 1e-4, `Magnetite favored: Magnetite should increase by 2.5g to 12.5g, got ${state.crystalMass.magnetite}`);
auditAssert(state.crystalMass.goethite === 10.0, "Goethite should remain unchanged");
auditAssert(state.crystalMass.hematite === 10.0, "Hematite should remain unchanged");

// Scenario B: Conditions favor Goethite (60℃, pH 5.0, humidity 50%, aeration 0)
state.reactorSettings = { temperature: 60, humidity: 50, ph: 5.0, aeration: 0 };
state.crystalMass = { goethite: 10.0, hematite: 10.0, magnetite: 10.0, akaganeite: 50.0 };
Calc.simulateReactorTick(1.0);
// Decay = 50.0 * 0.05 * 1.0 = 2.5g. Remaining = 47.5g.
// Converted = 2.5 * 0.5 = 1.25g into Goethite.
auditAssert(Math.abs(state.crystalMass.akaganeite - 47.5) < 1e-4, `Goethite favored: Akaganeite should decay to 47.5g, got ${state.crystalMass.akaganeite}`);
auditAssert(Math.abs(state.crystalMass.goethite - 11.25) < 1e-4, `Goethite favored: Goethite should increase by 1.25g to 11.25g, got ${state.crystalMass.goethite}`);

// Scenario C: Conditions favor Hematite (80℃, pH 7.0, humidity 10%, aeration 0)
state.reactorSettings = { temperature: 80, humidity: 10, ph: 7.0, aeration: 0 };
state.crystalMass = { goethite: 10.0, hematite: 10.0, magnetite: 10.0, akaganeite: 40.0 };
Calc.simulateReactorTick(1.0);
// Decay = 40.0 * 0.05 * 1.0 = 2.0g. Remaining = 38.0g.
// Converted = 2.0 * 0.5 = 1.0g into Hematite.
auditAssert(Math.abs(state.crystalMass.akaganeite - 38.0) < 1e-4, `Hematite favored: Akaganeite should decay to 38.0g, got ${state.crystalMass.akaganeite}`);
auditAssert(Math.abs(state.crystalMass.hematite - 11.0) < 1e-4, `Hematite favored: Hematite should increase by 1.0g to 11.0g, got ${state.crystalMass.hematite}`);

// Scenario D: Zero Akaganeite stability check
state.crystalMass.akaganeite = 0.0;
Calc.simulateReactorTick(1.0);
auditAssert(state.crystalMass.akaganeite === 0.0, "Zero Akaganeite must remain 0.0 without underflow");
console.log("  ✓ Ostwald ripening decomposition and 50% recrystallization steering verified across all 3 phases.\n");

// ============================================================================
// SECTION 3: Mother Rock Seed Bedrock Imprint, Retention & Multipliers
// ============================================================================
console.log("--- 🧪 3. Mother Rock Seed Bedrock Imprint, Retention & Multipliers ---");

// 3.1: Seed Bedrock Growth Multiplier Mathematical Precision
console.log("  Verifying Seed Bedrock Growth Multiplier: 1 + log10(1 + total) * 0.15...");
const multiplierCases = [
    { g: 0, h: 0, m: 0, total: 0, expected: 1.0, desc: "0g total" },
    { g: 3, h: 3, m: 3, total: 9, expected: 1.15, desc: "9g total (log10(10)=1 -> 1 + 0.15 = 1.15)" },
    { g: 33, h: 33, m: 33, total: 99, expected: 1.30, desc: "99g total (log10(100)=2 -> 1 + 0.30 = 1.30)" },
    { g: 333, h: 333, m: 333, total: 999, expected: 1.45, desc: "999g total (log10(1000)=3 -> 1 + 0.45 = 1.45)" },
    { g: 1000, h: 1000, m: 1000, total: 3000, expected: 1 + Math.log10(3001) * 0.15, desc: "3,000g total (max cap)" }
];

for (const mc of multiplierCases) {
    state.reactorSeedBedrock = { goethite: mc.g, hematite: mc.h, magnetite: mc.m };
    const mult = Calc.getSeedBedrockGrowthMultiplier();
    auditAssert(Math.abs(mult - mc.expected) < 1e-4, `Bedrock Multiplier [${mc.desc}]: expected ${mc.expected.toFixed(4)}, got ${mult.toFixed(4)}`);
}
console.log("  ✓ Multiplier formula validated accurately across all decade orders of magnitude!");

// 3.2: Imprint Action Mechanics (5% extraction per phase, room cap check, exclusion of Akaganeite)
console.log("  Verifying Action.imprintSeedBedrock() mechanics...");
state.reactorSeedBedrock = { goethite: 0.0, hematite: 0.0, magnetite: 0.0 };
state.crystalMass = { goethite: 200.0, hematite: 400.0, magnetite: 600.0, akaganeite: 100.0 };
state.reactorBlowoutPenalty = 0.0;

const imprint1 = Action.imprintSeedBedrock();
auditAssert(imprint1.success === true, "Imprint should succeed");
// 5% of 200 = 10, 5% of 400 = 20, 5% of 600 = 30 -> total 60.0g
auditAssert(Math.abs(imprint1.totalImprinted - 60.0) < 1e-4, `Expected totalImprinted 60.0g, got ${imprint1.totalImprinted}`);
auditAssert(Math.abs(state.crystalMass.goethite - 190.0) < 1e-4, "Remaining goethite should be 190.0g");
auditAssert(Math.abs(state.crystalMass.hematite - 380.0) < 1e-4, "Remaining hematite should be 380.0g");
auditAssert(Math.abs(state.crystalMass.magnetite - 570.0) < 1e-4, "Remaining magnetite should be 570.0g");
auditAssert(state.crystalMass.akaganeite === 100.0, "Akaganeite must NOT be extracted into seed bedrock");
auditAssert(state.reactorSeedBedrock.goethite === 10.0, "Seed goethite should be 10.0g");
auditAssert(state.reactorSeedBedrock.hematite === 20.0, "Seed hematite should be 20.0g");
auditAssert(state.reactorSeedBedrock.magnetite === 30.0, "Seed magnetite should be 30.0g");

// 3.3: Cap Enforcement (1,000.0g per phase)
state.reactorSeedBedrock.goethite = 995.0; // Room is only 5.0g
state.crystalMass.goethite = 200.0; // 5% candidate is 10.0g, but room is 5.0g
state.crystalMass.hematite = 0.0;
state.crystalMass.magnetite = 0.0;
const imprintCap = Action.imprintSeedBedrock();
auditAssert(imprintCap.success === true, "Partial room imprint should succeed");
auditAssert(Math.abs(imprintCap.totalImprinted - 5.0) < 1e-4, `Expected exactly 5.0g extracted up to cap, got ${imprintCap.totalImprinted}`);
auditAssert(state.reactorSeedBedrock.goethite === 1000.0, "Goethite should be clamped at 1,000.0g cap");
auditAssert(Math.abs(state.crystalMass.goethite - 195.0) < 1e-4, "Remaining goethite should be 195.0g (200 - 5)");

// Fully capped attempt
state.crystalMass.goethite = 200.0;
const imprintOvercap = Action.imprintSeedBedrock();
auditAssert(imprintOvercap.success === false, "Imprinting when fully capped must fail");
auditAssert(imprintOvercap.reason === 'insufficient_mass_or_capped', `Expected 'insufficient_mass_or_capped', got ${imprintOvercap.reason}`);

// 3.4: Blowout Penalty Lock
state.reactorBlowoutPenalty = 8.0;
state.reactorSeedBedrock.hematite = 0.0;
state.crystalMass.hematite = 100.0;
const imprintBlowout = Action.imprintSeedBedrock();
auditAssert(imprintBlowout.success === false, "Imprinting during blowout penalty must fail");
auditAssert(imprintBlowout.reason === 'blowout_penalty', `Expected 'blowout_penalty', got ${imprintBlowout.reason}`);
state.reactorBlowoutPenalty = 0.0;

// 3.5: Crystallization Prestige Reset Retention & 10% Initial Mass Seeding
console.log("  Verifying Prestige Reset (applyCrystallizationReset) retention and 10% mass seeding...");
state.reactorSeedBedrock = { goethite: 500.0, hematite: 300.0, magnetite: 200.0 };
state.crystalMass = { goethite: 1500.0, hematite: 1200.0, magnetite: 900.0, akaganeite: 80.0 };
state.reactorRipeningActive = true;
state.reactorPressure = 75.0;
state.reactorDissolvedSolute = 40.0;
state.reactorSupersaturation = 125.0;
state.pointsLog = new Decimal(1000.0);

Action.applyCrystallizationReset(1000.0);

// Seed Bedrock MUST remain intact!
auditAssert(state.reactorSeedBedrock.goethite === 500.0, "Goethite bedrock retained across reset");
auditAssert(state.reactorSeedBedrock.hematite === 300.0, "Hematite bedrock retained across reset");
auditAssert(state.reactorSeedBedrock.magnetite === 200.0, "Magnetite bedrock retained across reset");

// Initial masses must receive 10% of bedrock
auditAssert(Math.abs(state.crystalMass.goethite - 50.0) < 1e-4, `Goethite initial mass should be 50.0g (10% of 500), got ${state.crystalMass.goethite}`);
auditAssert(Math.abs(state.crystalMass.hematite - 30.0) < 1e-4, `Hematite initial mass should be 30.0g (10% of 300), got ${state.crystalMass.hematite}`);
auditAssert(Math.abs(state.crystalMass.magnetite - 20.0) < 1e-4, `Magnetite initial mass should be 20.0g (10% of 200), got ${state.crystalMass.magnetite}`);
auditAssert(state.crystalMass.akaganeite === 0.0, "Akaganeite initial mass should be 0.0g");

// State flags reset
auditAssert(state.reactorRipeningActive === false, "Ripening active must reset to false upon prestige");
auditAssert(state.reactorPressure === 0.0, "Pressure must reset to 0.0");
auditAssert(state.reactorDissolvedSolute === 0.0, "Solute must reset to 0.0");
auditAssert(state.reactorSupersaturation === 0.0, "Supersaturation must reset to 0.0");
console.log("  ✓ Seed Bedrock retention, 10% initial mass seeding, and state reset verified.\n");

// ============================================================================
// SECTION 4: 50,000-Tick Multi-Phase Simulation & Extreme Offline Progress
// ============================================================================
console.log("--- 🧪 4. Long-term 50,000-Tick Simulation & Extreme Offline Progress ---");

const simState = window.createInitialState();
simState.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i, bought: 0, countLog: new Decimal(-Infinity), costLog: new Decimal(1), baseProduction: 1
}));
simState.crystallizationCount = 2;
simState.rawCrystallon = 10000;
simState.crystalMassCap = 100000;
simState.reactorRipeningActive = true;
simState.reactorSeedBedrock = { goethite: 50.0, hematite: 50.0, magnetite: 50.0 };
global.state = simState;

let totalVents = 0;
let totalBlowouts = 0;
let totalSurges = 0;
let totalImprints = 0;
let totalAkaganeiteDecayed = 0;

const startTime = Date.now();
const dt = 0.1;

// Phase 1: High Akaganeite generation + Ostwald Warm-Bath Ripening (70℃, pH 3.0, humidity 80%, aeration 0%)
for (let t = 0; t < 10000; t++) {
    simState.reactorSettings = { temperature: 70, humidity: 80, ph: 3.0, aeration: 0 };
    const prevAkaganeite = simState.crystalMass.akaganeite || 0;
    
    gameLogic.produce(dt);
    Calc.simulateReactorTick(dt);
    gameLogic.tickCrystallization(dt);
    
    // Track decay
    if (simState.crystalMass.akaganeite < prevAkaganeite) {
        totalAkaganeiteDecayed += (prevAkaganeite - simState.crystalMass.akaganeite);
    }
}
console.log(`    ✓ Phase 1 completed: Ostwald Ripening purified ${totalAkaganeiteDecayed.toFixed(1)}g of Akaganeite`);

// Phase 2: Supercritical Overclock (120℃) & Periodic Imprinting
for (let t = 0; t < 10000; t++) {
    simState.reactorSettings = { temperature: 120, humidity: 50, ph: 7.0, aeration: 0 };
    gameLogic.produce(dt);
    Calc.simulateReactorTick(dt);
    gameLogic.tickCrystallization(dt);

    if (simState.reactorPressure >= 95.0) {
        const v = Action.ventReactorPressure();
        if (v && v.success) totalVents++;
    }
    if (simState.reactorBlowoutPenalty > 0 && simState.reactorBlowoutPenalty > 9.9) {
        totalBlowouts++;
    }
    if (t % 500 === 0 && simState.reactorBlowoutPenalty === 0) {
        const imp = Action.imprintSeedBedrock();
        if (imp && imp.success) totalImprints++;
    }
}
console.log(`    ✓ Phase 2 completed: Redline overclock, vents=${totalVents}, imprints=${totalImprints}`);

// Phase 3: Crystallization Prestige Reset during simulation
Action.applyCrystallizationReset(1000.0);
simState.rawCrystallon = 10000;
simState.reactorRipeningActive = true;
auditAssert(simState.crystalMass.goethite > 0, "Post-reset initial goethite seeded from bedrock");
for (let t = 0; t < 10000; t++) {
    simState.reactorSettings = { temperature: 65, humidity: 60, ph: 6.0, aeration: 20 };
    gameLogic.produce(dt);
    Calc.simulateReactorTick(dt);
    gameLogic.tickCrystallization(dt);
}
console.log("    ✓ Phase 3 completed: Post-prestige growth with permanent bedrock multiplier");

// Phase 4: Cold Dissipation & Crystal Surge bursts
for (let t = 0; t < 10000; t++) {
    simState.reactorSettings = { temperature: 25, humidity: 40, ph: 7.0, aeration: 0 };
    gameLogic.produce(dt);
    Calc.simulateReactorTick(dt);
    gameLogic.tickCrystallization(dt);

    if (simState.reactorSupersaturation >= 100.0) {
        const s = Action.triggerCrystalSurge();
        if (s) totalSurges++;
    }
}
console.log(`    ✓ Phase 4 completed: Cold bursts, surges=${totalSurges}`);

// Phase 5: Oscillating Thermal Stress & Ripening Toggling
for (let t = 0; t < 10000; t++) {
    const cycle = Math.sin(t * 0.05);
    const temp = Math.round(70 + cycle * 50); // 20℃ to 120℃
    simState.reactorSettings.temperature = temp;
    
    if (t % 1000 === 0) {
        Action.toggleReactorRipening();
    }
    if (simState.reactorPressure >= 96.0) {
        Action.ventReactorPressure();
    }
    if (simState.reactorSupersaturation >= 120.0) {
        Action.triggerCrystalSurge();
    }
    
    gameLogic.produce(dt);
    Calc.simulateReactorTick(dt);
    gameLogic.tickCrystallization(dt);
}
console.log("    ✓ Phase 5 completed: Oscillating dynamic thermal stress");

const elapsedMs = Date.now() - startTime;
const ticksPerSec = Math.round(50000 / (elapsedMs / 1000));
console.log(`  ✓ 50,000 ticks executed in ${elapsedMs} ms (${ticksPerSec} ticks/sec)`);
console.log(`    Metrics: Akaganeite Purified=${totalAkaganeiteDecayed.toFixed(1)}g, Bedrock=[G:${simState.reactorSeedBedrock.goethite.toFixed(1)}, H:${simState.reactorSeedBedrock.hematite.toFixed(1)}, M:${simState.reactorSeedBedrock.magnetite.toFixed(1)}]`);

// Verify all masses finite & >= 0
for (const k of ['goethite', 'hematite', 'magnetite', 'akaganeite']) {
    const m = simState.crystalMass[k];
    auditAssert(typeof m === 'number' && Number.isFinite(m) && m >= 0, `Mass of ${k} must be finite >= 0, got ${m}`);
}
for (const k of ['goethite', 'hematite', 'magnetite']) {
    const bm = simState.reactorSeedBedrock[k];
    auditAssert(typeof bm === 'number' && Number.isFinite(bm) && bm >= 0 && bm <= 1000.0, `Bedrock ${k} must be in [0, 1000], got ${bm}`);
}

// 4.2: Extreme Offline Progress (dt = 3,600s, 86,400s)
console.log("  Testing extreme offline dt progression (dt = 1 hour, 24 hours)...");
const offlineDtCases = [3600, 86400];
for (const dtVal of offlineDtCases) {
    const offSt = window.createInitialState();
    offSt.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i, bought: 0, countLog: new Decimal(-Infinity), costLog: new Decimal(1), baseProduction: 1
    }));
    offSt.crystallizationCount = 2;
    offSt.rawCrystallon = 10000;
    offSt.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: 0 };
    offSt.reactorRipeningActive = true;
    offSt.crystalMass = { goethite: 50.0, hematite: 50.0, magnetite: 50.0, akaganeite: 100.0 };
    global.state = offSt;

    Calc.simulateReactorTick(dtVal);
    gameLogic.produce(dtVal);
    gameLogic.tickCrystallization(dtVal);

    auditAssert(Number.isFinite(offSt.crystalMass.akaganeite) && offSt.crystalMass.akaganeite >= 0, `Offline ${dtVal}s: Akaganeite must be finite >= 0`);
    auditAssert(offSt.crystalMass.akaganeite < 1.0, `Offline ${dtVal}s: In 1h/24h at 70℃, Akaganeite should be completely purified`);
    for (const key of ['goethite', 'hematite', 'magnetite']) {
        const val = offSt.crystalMass[key];
        auditAssert(Number.isFinite(val) && val >= 50.0, `Offline ${dtVal}s: crystalMass.${key} must receive recrystallized mass, got ${val}`);
    }
}
console.log("  ✓ Extreme offline progress safely purifies akaganeite without overflow or NaN.\n");

// ============================================================================
// SECTION 5: Clean Separation Policy (Pre-BC Verification)
// ============================================================================
console.log("--- 🧪 5. Clean Separation Policy & Pre-BC Verification ---");

const preBC = window.createInitialState();
preBC.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i, bought: 0, countLog: new Decimal(-Infinity), costLog: new Decimal(1), baseProduction: 1
}));
preBC.crystallizationCount = 0;
preBC.pointsLog = new Decimal(20.0);
preBC.rawCrystallon = 0;
preBC.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: 0 };
global.state = preBC;

// 1. Toggle Ripening must be locked
const preBCToggle = Action.toggleReactorRipening(true);
auditAssert(preBCToggle === false, "Pre-BC player cannot toggle ripening mode");
auditAssert(preBC.reactorRipeningActive === false, "Pre-BC reactorRipeningActive remains false");

// 2. Imprint Action must be locked
const preBCImprint = Action.imprintSeedBedrock();
auditAssert(preBCImprint.success === false && preBCImprint.reason === 'locked', "Pre-BC seed imprint must be locked");

// 3. Seed multiplier must be 1.0
auditAssert(Calc.getSeedBedrockGrowthMultiplier() === 1.0, "Pre-BC seed multiplier must be 1.0");

// 4. Run 10,000 ticks in pre-BC
for (let t = 0; t < 10000; t++) {
    gameLogic.produce(0.1);
    Calc.simulateReactorTick(0.1);
    gameLogic.tickCrystallization(0.1);
}
auditAssert(preBC.reactorRipeningActive === false, "Pre-BC ripening remains false after 10,000 ticks");
auditAssert(preBC.reactorSeedBedrock.goethite === 0.0, "Pre-BC bedrock goethite remains 0.0");
auditAssert(preBC.reactorSeedBedrock.hematite === 0.0, "Pre-BC bedrock hematite remains 0.0");
auditAssert(preBC.reactorSeedBedrock.magnetite === 0.0, "Pre-BC bedrock magnetite remains 0.0");
console.log("  ✓ 10,000 Pre-BC ticks verified: 100% clean isolation from ripening & seed bedrock mechanics.\n");

// ============================================================================
// SECTION 6: UI & Mobile Accessibility Audit
// ============================================================================
console.log("--- 🧪 6. UI & Mobile Accessibility Audit ---");

const htmlPath = path.join(__dirname, '../index.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');

const requiredStep4DOMs = [
    'reactor-ripening-badge',
    'reactor-ripening-text',
    'reactor-ripening-condition-badge',
    'reactor-ripening-indicator',
    'reactor-ripening-indicator-text',
    'reactor-ripening-toggle-btn',
    'reactor-ripening-toggle-label',
    'seed-goethite-val',
    'seed-hematite-val',
    'seed-magnetite-val',
    'seed-growth-mult-val',
    'seed-initial-mass-val',
    'reactor-seed-imprint-btn',
    'reactor-seed-imprint-label'
];

for (const elId of requiredStep4DOMs) {
    auditAssert(htmlContent.includes(`id="${elId}"`), `index.html must contain DOM element: ${elId}`);
}
console.log("  ✓ index.html verified: all Step 4 DOM elements present.");

// CSS Check: 44px touch target compliance
const cssPath = path.join(__dirname, '../style.css');
const cssContent = fs.readFileSync(cssPath, 'utf8');

auditAssert(cssContent.includes('.ripening-toggle-btn'), "style.css must define .ripening-toggle-btn");
auditAssert(cssContent.includes('.seed-imprint-btn'), "style.css must define .seed-imprint-btn");
auditAssert(cssContent.includes('min-height: 44px;'), "style.css must enforce min-height: 44px; touch targets");
auditAssert(htmlContent.includes('id="reactor-ripening-toggle-btn"') && htmlContent.includes('min-height: 44px;'), "HTML inline must enforce 44px on ripening toggle");
auditAssert(htmlContent.includes('id="reactor-seed-imprint-btn"') && htmlContent.includes('min-height: 44px;'), "HTML inline must enforce 44px on seed imprint button");
console.log("  ✓ style.css & index.html verified: mobile touch target (44px) strictly respected.");

// updateReactorUI live test
loadScript('../ui/ui_crystallization.js');
loadScript('../ui/ui_manager.js');

const uiState = window.createInitialState();
uiState.crystallizationCount = 1;
uiState.rawCrystallon = 1000;
uiState.crystalMass = { goethite: 100, hematite: 100, magnetite: 100, akaganeite: 50 };
uiState.reactorSettings = { temperature: 70, humidity: 50, ph: 7.0, aeration: 0 };
uiState.reactorRipeningActive = true;
uiState.reactorSeedBedrock = { goethite: 50.0, hematite: 25.0, magnetite: 25.0 };
global.state = uiState;

// Verify native updateReactorUI executes cleanly without ReferenceError
let uiRipeningCrashDetected = false;
try {
    window.uiManager.updateReactorUI();
} catch (e) {
    uiRipeningCrashDetected = true;
    console.error(`  🚨 [UNEXPECTED EXCEPTION]: ${e.name}: ${e.message}`);
    throw e;
}
auditAssert(uiRipeningCrashDetected === false, "updateReactorUI must execute without ReferenceError or any exception");

const ripeningBadge = mockDOMElements['reactor-ripening-badge'];
const ripeningText = mockDOMElements['reactor-ripening-text'];
const ripeningIndicator = mockDOMElements['reactor-ripening-indicator'];
const ripeningIndicatorText = mockDOMElements['reactor-ripening-indicator-text'];
const seedMultVal = mockDOMElements['seed-growth-mult-val'];
const imprintBtn = mockDOMElements['reactor-seed-imprint-btn'];

auditAssert(ripeningBadge.className.includes('active'), "Ripening badge should have 'active' class at 70℃ with toggle ON");
auditAssert(ripeningText.textContent.includes('温浴熟成稼働中'), "Ripening text should indicate active ripening");
auditAssert(ripeningIndicator.style.display === 'block', "Ripening indicator should be visible (display: block)");
auditAssert(ripeningIndicatorText.textContent.includes('磁鉄鉱'), `At 70℃/pH 7.0/hum 50%, indicator should display '磁鉄鉱', got: ${ripeningIndicatorText.textContent}`);

// Test dynamic phase name steering in UI indicator:
// Case A: 60℃, pH 5.0, humidity 50% -> Goethite (針鉄鉱)
uiState.reactorSettings = { temperature: 60, humidity: 50, ph: 5.0, aeration: 0 };
window.uiManager.updateReactorUI();
auditAssert(ripeningIndicatorText.textContent.includes('針鉄鉱'), `At 60℃/pH 5.0, indicator should display '針鉄鉱', got: ${ripeningIndicatorText.textContent}`);

// Case B: 80℃, humidity 10%, pH 7.0 -> Hematite (赤鉄鉱)
uiState.reactorSettings = { temperature: 80, humidity: 10, ph: 7.0, aeration: 0 };
window.uiManager.updateReactorUI();
auditAssert(ripeningIndicatorText.textContent.includes('赤鉄鉱'), `At 80℃/hum 10%, indicator should display '赤鉄鉱', got: ${ripeningIndicatorText.textContent}`);

// Bedrock & Imprint button assertions
auditAssert(seedMultVal.textContent.includes('x1.30'), "Seed mult value should display x1.30 (for 100g bedrock)");
auditAssert(imprintBtn.disabled === false, "Imprint button should be enabled when crystals are available");

// Test UI update when Blowout Penalty is active
uiState.reactorBlowoutPenalty = 10.0;
window.uiManager.updateReactorUI();
auditAssert(imprintBtn.disabled === true, "Imprint button must be disabled during blowout penalty");
const imprintLabel = mockDOMElements['reactor-seed-imprint-label'];
auditAssert(imprintLabel.textContent.includes('急冷中'), "Imprint label should indicate blowout penalty lock");
console.log("  ✓ ui_crystallization.updateReactorUI() fully tested natively across all ripening phases and states.");

// ============================================================================
// SUMMARY
// ============================================================================
console.log("\n=======================================================================");
console.log(`🎯 DOUBLE-AUDIT COMPLETE: All ${auditAssertionCount} assertions PASSED!`);
console.log("=======================================================================\n");
