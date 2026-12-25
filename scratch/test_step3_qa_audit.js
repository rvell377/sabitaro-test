// scratch/test_step3_qa_audit.js
// Independent QA Double-Audit Test Suite for Step 3: 水熱臨界オーバークロック ＆ 排気制御
// Target: Sabitaro v0.1.7.02 (Step 3)

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log("=======================================================================");
console.log("🔍 STARTING INDEPENDENT DOUBLE-AUDIT: STEP 3 (HYDROTHERMAL OVERCLOCK & VENT)");
console.log("=======================================================================\n");

// Setup sandbox DOM environment
const domElements = {};
function getOrCreateMockElement(id) {
    if (!domElements[id]) {
        domElements[id] = {
            id: id,
            value: '0',
            textContent: '',
            style: {},
            classList: {
                _classes: new Set(),
                add: function(...classes) { classes.forEach(c => this._classes.add(c)); },
                remove: function(...classes) { classes.forEach(c => this._classes.delete(c)); },
                contains: function(c) { return this._classes.has(c); },
                toggle: function(c) {
                    if (this._classes.has(c)) this._classes.delete(c);
                    else this._classes.add(c);
                }
            },
            setAttribute: (k, v) => {},
            removeAttribute: (k) => {},
            addEventListener: (ev, handler) => {},
            querySelector: () => getOrCreateMockElement('mock-sub-' + Math.random()),
            querySelectorAll: () => []
        };
    }
    return domElements[id];
}

global.window = global;
global.localStorage = {
    _data: {},
    getItem: (k) => global.localStorage._data[k] || null,
    setItem: (k, v) => { global.localStorage._data[k] = v; },
    removeItem: (k) => { delete global.localStorage._data[k]; },
    clear: () => { global.localStorage._data = {}; }
};
global.document = {
    getElementById: (id) => getOrCreateMockElement(id),
    querySelectorAll: () => []
};
global.document.body = getOrCreateMockElement('body');
global.saveGame = () => {};

// Load BreakEternity
const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

// Helper to load code in VM
const loadScript = (relPath) => {
    const fullPath = path.resolve(__dirname, relPath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code, { filename: fullPath });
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

let assertionCount = 0;
function auditAssert(condition, message) {
    assertionCount++;
    if (!condition) {
        console.error(`❌ ASSERTION FAILED: ${message}`);
        throw new Error(message);
    }
}

// ============================================================================
// SECTION 1: Save Migration & Malicious/Extreme Value Stress Test
// ============================================================================
console.log("--- 🧪 1. Save Migration & Corrupted/Extreme Value Stress Test ---");

const initState = window.createInitialState();
auditAssert(initState.reactorPressure === 0.0, "Initial state reactorPressure must be 0.0");
auditAssert(initState.reactorBlowoutPenalty === 0.0, "Initial state reactorBlowoutPenalty must be 0.0");
auditAssert(initState.reactorSteamBoostTimer === 0.0, "Initial state reactorSteamBoostTimer must be 0.0");
auditAssert(initState.reactorVentCooldown === 0.0, "Initial state reactorVentCooldown must be 0.0");

// Test 1.1: Legacy save migrations across 4 historical eras
const legacySaves = [
    { name: "Pre-BC Legacy (v0.1.5)", save: { version: "0.1.5", pointsLog: new Decimal(25.0) } },
    { name: "Early BC Legacy (v0.1.6.00)", save: { version: "0.1.6.00", pointsLog: new Decimal(950.0), crystallizationCount: 1 } },
    { name: "Step 1 (v0.1.7.00)", save: { version: "0.1.7.00", pointsLog: new Decimal(1000.0), crystallizationCount: 2, reactorSupersaturation: 50.0 } },
    { name: "Step 2 (v0.1.7.01)", save: { version: "0.1.7.01", pointsLog: new Decimal(1000.0), crystallizationCount: 3, reactorSettings: { temperature: 120, humidity: 80, ph: 6.0, aeration: 30 } } }
];

for (const leg of legacySaves) {
    const s = Object.assign({}, leg.save);
    window.stateMigrations.migrate(s, initState);
    auditAssert(s.reactorPressure === 0.0, `${leg.name}: reactorPressure must initialize to 0.0`);
    auditAssert(s.reactorBlowoutPenalty === 0.0, `${leg.name}: reactorBlowoutPenalty must initialize to 0.0`);
    auditAssert(s.reactorSteamBoostTimer === 0.0, `${leg.name}: reactorSteamBoostTimer must initialize to 0.0`);
    auditAssert(s.reactorVentCooldown === 0.0, `${leg.name}: reactorVentCooldown must initialize to 0.0`);
    console.log(`  ✓ ${leg.name} safely migrated.`);
}

// Test 1.2: Boundary and Malicious Value Injection into Step 3 parameters
const maliciousPressureTests = [
    { input: NaN, expected: 0.0, desc: "NaN" },
    { input: undefined, expected: 0.0, desc: "undefined" },
    { input: null, expected: 0.0, desc: "null" },
    { input: Infinity, expected: 0.0, desc: "Infinity (sanitized to 0.0 via finite check)" },
    { input: -Infinity, expected: 0.0, desc: "-Infinity (sanitized to 0.0 via finite check)" },
    { input: 99999, expected: 100.0, desc: "+99999 (clamped to 100.0)" },
    { input: -99999, expected: 0.0, desc: "-99999 (clamped to 0.0)" },
    { input: "corrupted", expected: 0.0, desc: 'String "corrupted"' },
    { input: {}, expected: 0.0, desc: "Empty object {}" },
    { input: [], expected: 0.0, desc: "Array []" },
    { input: true, expected: 0.0, desc: "Boolean true" },
    { input: false, expected: 0.0, desc: "Boolean false" },
    { input: 85.73, expected: 85.73, desc: "Float within range 85.73" }
];

for (const m of maliciousPressureTests) {
    const testSave = {
        version: "0.1.7.01",
        crystallizationCount: 1,
        reactorPressure: m.input,
        reactorBlowoutPenalty: m.input,
        reactorSteamBoostTimer: m.input,
        reactorVentCooldown: m.input
    };
    window.stateMigrations.migrate(testSave, initState);
    const p = testSave.reactorPressure;
    auditAssert(p === m.expected, `Malicious test [${m.desc}]: expected pressure ${m.expected}, got ${p}`);
    auditAssert(typeof p === 'number' && Number.isFinite(p), `Pressure must be finite number, got ${p}`);

    // Verify timer sanitization: invalid/negative inputs reset to 0.0, valid positive numbers preserved
    if (typeof m.input !== 'number' || isNaN(m.input) || m.input < 0) {
        auditAssert(testSave.reactorBlowoutPenalty === 0.0, `Blowout penalty must be sanitized to 0.0 for [${m.desc}]`);
        auditAssert(testSave.reactorSteamBoostTimer === 0.0, `Steam boost timer must be sanitized to 0.0 for [${m.desc}]`);
        auditAssert(testSave.reactorVentCooldown === 0.0, `Vent cooldown must be sanitized to 0.0 for [${m.desc}]`);
    } else {
        auditAssert(testSave.reactorBlowoutPenalty >= 0, `Valid positive timer should be preserved >= 0 for [${m.desc}]`);
    }
}
console.log("  ✓ All 13 malicious/extreme inputs successfully handled and sanitized for reactorPressure!");

// Test 1.3: Live Runtime Malicious Injection without migration
console.log("  Testing live runtime injection into Step 3 state variables...");
const liveMalicious = [NaN, undefined, null, Infinity, -Infinity, 99999, -99999, "corrupted"];
for (const mal of liveMalicious) {
    const liveSt = window.createInitialState();
    liveSt.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i,
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(1),
        baseProduction: 1
    }));
    liveSt.crystallizationCount = 1;
    liveSt.rawCrystallon = 1000;
    liveSt.reactorPressure = mal;
    liveSt.reactorBlowoutPenalty = mal;
    liveSt.reactorSteamBoostTimer = mal;
    liveSt.reactorVentCooldown = mal;
    global.state = liveSt;

    let threw = false;
    try {
        gameLogic.produce(0.1);
        Calc.simulateReactorTick(0.1);
        gameLogic.tickCrystallization(0.1);
        Calc.getHydrothermalOverclockMultiplier();
        Action.ventReactorPressure();
        Action.triggerCrystalSurge();
    } catch (e) {
        threw = true;
        console.error("Runtime injection error:", e);
    }
    auditAssert(!threw, `Runtime injection [${mal}] must execute safely without throwing`);
    auditAssert(!isNaN(liveSt.reactorPressure) && Number.isFinite(liveSt.reactorPressure), `Pressure must remain finite after [${mal}]`);
    auditAssert(liveSt.reactorPressure >= 0.0 && liveSt.reactorPressure <= 100.0, `Pressure must be between 0 and 100 after [${mal}]`);
}
console.log("  ✓ Live runtime injection safely handled without crashes or corruption.\n");

// ============================================================================
// SECTION 2: Hydrothermal Pressure & Supercritical Overclock Kinetics
// ============================================================================
console.log("--- 🧪 2. Hydrothermal Pressure & Supercritical Overclock Kinetics ---");

global.state = window.createInitialState();
state.crystallizationCount = 1;
state.rawCrystallon = 1000;
state.unlockedStudies = [];
state.reactorSettings = { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 };
state.reactorPressure = 0.0;
state.reactorBlowoutPenalty = 0.0;

// 2.1: Accumulation Formula Precision Verification
// Formula: pRate = Math.max(0, (calcTemp - 100) / 10) * (1 + calcHum / 100) * 1.5 * dt
const accumTestCases = [
    { temp: 110, hum: 0, dt: 1.0, expectedRate: 1.0 * 1.0 * 1.5 * 1.0 },       // (10/10) * 1.0 * 1.5 = 1.5%/s
    { temp: 120, hum: 50, dt: 1.0, expectedRate: 2.0 * 1.5 * 1.5 * 1.0 },      // (20/10) * 1.5 * 1.5 = 4.5%/s
    { temp: 140, hum: 80, dt: 0.5, expectedRate: 4.0 * 1.8 * 1.5 * 0.5 },      // (40/10) * 1.8 * 1.5 * 0.5 = 5.4%
    { temp: 150, hum: 100, dt: 2.0, expectedRate: 5.0 * 2.0 * 1.5 * 2.0 }      // (50/10) * 2.0 * 1.5 * 2.0 = 30.0%
];

for (const tc of accumTestCases) {
    state.reactorPressure = 10.0;
    state.reactorSettings.temperature = tc.temp;
    state.reactorSettings.humidity = tc.hum;
    Calc.simulateReactorTick(tc.dt);
    const expectedP = 10.0 + tc.expectedRate;
    auditAssert(Math.abs(state.reactorPressure - expectedP) < 1e-4,
        `Temp ${tc.temp}℃, Hum ${tc.hum}%: expected pressure ${expectedP}%, got ${state.reactorPressure}%`);
}
console.log("  ✓ Hydrothermal pressure accumulation formula verified across multiple temp/hum configurations.");

// 2.2: Natural Cooling Dissipation (< 100℃)
// Formula: pressure = Math.max(0, pressure - 2.0 * dt)
state.reactorSettings.temperature = 90;
state.reactorPressure = 50.0;
Calc.simulateReactorTick(5.0); // 50 - 2.0 * 5 = 40.0%
auditAssert(Math.abs(state.reactorPressure - 40.0) < 1e-4, `Dissipation: expected 40.0%, got ${state.reactorPressure}%`);
Calc.simulateReactorTick(25.0); // 40 - 2.0 * 25 = -10 -> clamped to 0.0%
auditAssert(state.reactorPressure === 0.0, `Dissipation clamp: expected 0.0%, got ${state.reactorPressure}%`);
console.log("  ✓ Natural dissipation at < 100℃ verified (2.0%/s with 0% lower bound).");

// 2.3: Overclock Multiplier Curve Precision
console.log("  Checking Overclock Multiplier curve precision across entire pressure spectrum...");
const overclockTests = [
    { p: 0.0, expected: 1.0 },
    { p: 50.0, expected: 1.0 },
    { p: 84.99, expected: 1.0 },
    { p: 85.0, expected: 5.0 },
    { p: 88.25, expected: 5.0 + ((88.25 - 85.0) / 13.0) * 5.0 }, // 6.25x
    { p: 91.5, expected: 5.0 + ((91.5 - 85.0) / 13.0) * 5.0 },   // 7.50x
    { p: 94.75, expected: 5.0 + ((94.75 - 85.0) / 13.0) * 5.0 }, // 8.75x
    { p: 98.0, expected: 10.0 },
    { p: 98.01, expected: 10.0 },
    { p: 99.5, expected: 10.0 },
    { p: 99.99, expected: 10.0 }
];

for (const oct of overclockTests) {
    state.reactorPressure = oct.p;
    state.reactorBlowoutPenalty = 0.0;
    const mult = Calc.getHydrothermalOverclockMultiplier();
    auditAssert(Math.abs(mult - oct.expected) < 1e-4,
        `Overclock at ${oct.p}%: expected ${oct.expected}x, got ${mult}x`);
}
console.log("  ✓ Overclock curve (1.0x -> 5.0x〜10.0x linear in [85%, 98%] -> 10.0x cap) verified.");

// 2.4: BLOWOUT Trigger & Emergency Quenching
console.log("  Testing BLOWOUT event at 100% threshold...");
state.reactorSettings.temperature = 150;
state.reactorSettings.humidity = 80;
state.reactorPressure = 99.0;
state.reactorBlowoutPenalty = 0.0;

// Advance tick to cross 100%
Calc.simulateReactorTick(1.0); // pRate = 5 * 1.8 * 1.5 * 1.0 = 13.5% => 99 + 13.5 = 112.5% >= 100%
auditAssert(state.reactorPressure === 0.0, `Blowout must reset pressure to 0.0%, got ${state.reactorPressure}%`);
auditAssert(state.reactorSettings.temperature === 20, `Blowout must quench temperature to 20℃, got ${state.reactorSettings.temperature}℃`);
auditAssert(state.reactorBlowoutPenalty === 10.0, `Blowout must set blowout penalty to 10.0s, got ${state.reactorBlowoutPenalty}s`);

// During blowout penalty:
auditAssert(Calc.getHydrothermalOverclockMultiplier() === 0.0, "During blowout penalty, overclock multiplier must be 0.0x");

// Growth during blowout penalty must be halted
state.rawCrystallon = 1000;
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
const preMass = state.crystalMass.goethite;
gameLogic.tickCrystallization(1.0); // This also invokes simulateReactorTick(1.0), decaying penalty from 10.0s to 9.0s
auditAssert(state.crystalMass.goethite === preMass, "During blowout penalty, crystal growth must be halted (0.0x)");
auditAssert(Math.abs(state.reactorBlowoutPenalty - 9.0) < 1e-4, `Blowout penalty should decay by 1.0s to 9.0s via tickCrystallization, got ${state.reactorBlowoutPenalty}s`);

// Surge during blowout penalty must be blocked
state.reactorSupersaturation = 120.0;
state.reactorDissolvedSolute = 50.0;
const blowoutSurge = Action.triggerCrystalSurge();
auditAssert(blowoutSurge === false, "Surge must be blocked (return false) during blowout penalty");

// Penalty countdown decay: additional 4.0s brings it to 5.0s
Calc.simulateReactorTick(4.0);
auditAssert(Math.abs(state.reactorBlowoutPenalty - 5.0) < 1e-4, `Blowout penalty should decay by 4.0s to 5.0s, got ${state.reactorBlowoutPenalty}s`);
Calc.simulateReactorTick(6.0); // remaining 5.0s should expire to 0.0s
auditAssert(state.reactorBlowoutPenalty === 0.0, "Blowout penalty must expire to 0.0s");
auditAssert(Calc.getHydrothermalOverclockMultiplier() === 1.0, "After penalty expires, multiplier returns to 1.0x (normal)");
console.log("  ✓ BLOWOUT sequence (0% reset, 20℃ quench, 10s halt, surge lock, and clean recovery) verified.\n");

// ============================================================================
// SECTION 3: Vent Valve Mechanics & Steam Boost
// ============================================================================
console.log("--- 🧪 3. Vent Valve Mechanics & Steam Boost ---");

// Reset state
state.reactorPressure = 0.0;
state.reactorBlowoutPenalty = 0.0;
state.reactorVentCooldown = 0.0;
state.reactorSteamBoostTimer = 0.0;

// 3.1: Reject venting with no pressure
const vNoP = Action.ventReactorPressure();
auditAssert(vNoP.success === false && vNoP.reason === 'no_pressure', "Venting at 0% pressure must fail with reason 'no_pressure'");

// 3.2: Successful venting
state.reactorPressure = 50.0;
const vOk = Action.ventReactorPressure();
auditAssert(vOk.success === true, "Venting at 50% pressure must succeed");
auditAssert(vOk.vented === 35.0, `Vented amount must be 35.0%, got ${vOk.vented}%`);
auditAssert(Math.abs(state.reactorPressure - 15.0) < 1e-4, `Pressure after vent must be 15.0%, got ${state.reactorPressure}%`);
auditAssert(state.reactorSteamBoostTimer === 5.0, `Steam boost timer must be set to 5.0s, got ${state.reactorSteamBoostTimer}s`);
auditAssert(state.reactorVentCooldown === 1.0, `Vent cooldown must be set to 1.0s, got ${state.reactorVentCooldown}s`);

// 3.3: Reject venting during cooldown
const vCd = Action.ventReactorPressure();
auditAssert(vCd.success === false && vCd.reason === 'cooldown', "Venting during cooldown must fail with reason 'cooldown'");

// 3.4: Decay cooldown and steam boost
Calc.simulateReactorTick(1.0);
auditAssert(state.reactorVentCooldown === 0.0, "Vent cooldown must expire after 1.0s");
auditAssert(Math.abs(state.reactorSteamBoostTimer - 4.0) < 1e-4, `Steam boost timer must decay to 4.0s, got ${state.reactorSteamBoostTimer}s`);

// 3.5: Reject venting during blowout penalty
state.reactorBlowoutPenalty = 5.0;
state.reactorPressure = 40.0;
const vBlowout = Action.ventReactorPressure();
auditAssert(vBlowout.success === false && vBlowout.reason === 'blowout_penalty', "Venting during blowout penalty must fail with 'blowout_penalty'");
state.reactorBlowoutPenalty = 0.0;

// 3.6: Partial venting clamp (pressure < 35%)
state.reactorPressure = 20.0;
const vPartial = Action.ventReactorPressure();
auditAssert(vPartial.success === true && vPartial.vented === 20.0, `Partial vent: vented must be 20.0%, got ${vPartial.vented}%`);
auditAssert(state.reactorPressure === 0.0, `Partial vent: pressure must clamp to 0.0%, got ${state.reactorPressure}%`);

// 3.7: Production acceleration by steam boost in gameLogic.produce
console.log("  Verifying steam boost dt acceleration (1.5x) in gameLogic.produce...");

function makeTestState(boostTimer) {
    const s = window.createInitialState();
    s.crystallizationCount = 1;
    s.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i,
        bought: 1,
        countLog: i === 0 ? new Decimal(2) : new Decimal(-Infinity),
        costLog: new Decimal(10),
        baseProduction: 10
    }));
    s.pointsLog = new Decimal(1);
    s.pendingPointsLog = new Decimal(-Infinity);
    s.achievements = [];
    s.eternalUpgrades = [];
    s.exhibitionSlots = [];
    s.reactorSteamBoostTimer = boostTimer;
    return s;
}

// 1) Unboosted produce
global.state = makeTestState(0.0);
gameLogic.produce(1.0);
const unboostedGain = Decimal.pow(10, state.pointsLog).sub(10).toNumber();

// 2) Boosted produce (steamBoostTimer > 0)
global.state = makeTestState(5.0);
gameLogic.produce(1.0);
const boostedGain = Decimal.pow(10, state.pointsLog).sub(10).toNumber();

const boostRatio = boostedGain / unboostedGain;
auditAssert(Math.abs(boostRatio - 1.5) < 1e-4, `Steam boost ratio: expected 1.500x, got ${boostRatio.toFixed(4)}x`);
console.log(`  ✓ Steam boost dt acceleration verified: unboosted=${unboostedGain.toFixed(1)}, boosted=${boostedGain.toFixed(1)} (ratio: ${boostRatio.toFixed(3)}x)`);
console.log("  ✓ Vent valve operations, cooldown locking, partial reduction, and steam boost verified.\n");

// ============================================================================
// SECTION 4: 50,000-Tick Multi-Phase Simulation & Extreme Offline Progress
// ============================================================================
console.log("--- 🧪 4. Long-term 50,000-Tick Simulation & Extreme Offline Progress ---");

state.crystallizationCount = 5;
state.pointsLog = new Decimal(1000);
state.rawCrystallon = 100000;
state.crystalMass = { goethite: 100, hematite: 100, magnetite: 100, akaganeite: 0 };
state.crystalMassCap = 1000000;
state.reactorSupersaturation = 0.0;
state.reactorDissolvedSolute = 0.0;
state.reactorPressure = 0.0;
state.reactorBlowoutPenalty = 0.0;
state.reactorVentCooldown = 0.0;
state.reactorSteamBoostTimer = 0.0;

const simPhases = [
    { name: "Phase 1: Supercritical Redline & Active Venting (10,000 ticks)", temp: 130, hum: 80, ph: 6.0, aer: 50, ventAt: 92.0 },
    { name: "Phase 2: Intentional Blowout & Recovery Cycles (10,000 ticks)", temp: 160, hum: 90, ph: 6.0, aer: 0, ventAt: 999.0 },
    { name: "Phase 3: Mild Hydrothermal Sintering (10,000 ticks)", temp: 110, hum: 40, ph: 7.0, aer: 10, ventAt: 85.0 },
    { name: "Phase 4: Cold Dissipation & Surge Burst (10,000 ticks)", temp: 20, hum: 50, ph: 7.0, aer: 0, ventAt: 50.0 },
    { name: "Phase 5: Rapid Oscillating Thermal Stress (10,000 ticks)", temp: 140, hum: 80, ph: 6.0, aer: 20, ventAt: 90.0, oscillate: true }
];

let totalVents = 0;
let totalBlowouts = 0;
let totalSurges = 0;
const simStartTime = Date.now();

for (const phase of simPhases) {
    state.reactorSettings.temperature = phase.temp;
    state.reactorSettings.humidity = phase.hum;
    state.reactorSettings.ph = phase.ph;
    state.reactorSettings.aeration = phase.aer;

    let phaseVents = 0;
    let phaseBlowouts = 0;

    for (let t = 0; t < 10000; t++) {
        if (phase.oscillate && t % 200 === 0) {
            state.reactorSettings.temperature = (t % 400 === 0) ? 150 : 30;
        }

        const preBlowout = state.reactorBlowoutPenalty;
        Calc.simulateReactorTick(0.1);
        if (preBlowout === 0 && state.reactorBlowoutPenalty > 0) {
            phaseBlowouts++;
            totalBlowouts++;
        }

        // Auto vent strategy
        if (state.reactorPressure >= phase.ventAt && state.reactorVentCooldown <= 0 && state.reactorBlowoutPenalty <= 0) {
            const vRes = Action.ventReactorPressure();
            if (vRes && vRes.success) {
                phaseVents++;
                totalVents++;
            }
        }

        gameLogic.produce(0.1);
        gameLogic.tickCrystallization(0.1);

        // Periodic surge if ready and no blowout
        if (state.reactorSupersaturation >= 120.0 && state.reactorBlowoutPenalty <= 0) {
            const sRes = Action.triggerCrystalSurge();
            if (sRes && sRes.success) totalSurges++;
        }

        // Assert sanity every 1000 ticks
        if (t % 1000 === 0) {
            auditAssert(Number.isFinite(state.reactorPressure) && state.reactorPressure >= 0.0 && state.reactorPressure <= 100.0,
                `Pressure must be finite in [0, 100], got ${state.reactorPressure}`);
            auditAssert(Number.isFinite(state.reactorBlowoutPenalty) && state.reactorBlowoutPenalty >= 0.0,
                `Blowout penalty must be finite >= 0, got ${state.reactorBlowoutPenalty}`);
            auditAssert(Number.isFinite(state.reactorSteamBoostTimer) && state.reactorSteamBoostTimer >= 0.0,
                `Steam boost timer must be finite >= 0, got ${state.reactorSteamBoostTimer}`);
            auditAssert(Number.isFinite(state.reactorVentCooldown) && state.reactorVentCooldown >= 0.0,
                `Vent cooldown must be finite >= 0, got ${state.reactorVentCooldown}`);
            for (const key of ['goethite', 'hematite', 'magnetite', 'akaganeite']) {
                const m = state.crystalMass[key];
                auditAssert(Number.isFinite(m) && m >= 0, `Mass ${key} must be finite >= 0, got ${m}`);
            }
        }
    }
    console.log(`    ✓ Completed ${phase.name} (Vents: ${phaseVents}, Blowouts: ${phaseBlowouts})`);
}

const simDuration = Date.now() - simStartTime;
console.log(`  ✓ 50,000 ticks executed in ${simDuration} ms (${(50000 / (simDuration / 1000)).toFixed(0)} ticks/sec)`);
console.log(`    Metrics: Total Vents=${totalVents}, Total Blowouts=${totalBlowouts}, Total Surges=${totalSurges}`);
console.log(`    Final Masses: Goethite=${state.crystalMass.goethite.toFixed(1)}, Hematite=${state.crystalMass.hematite.toFixed(1)}, Magnetite=${state.crystalMass.magnetite.toFixed(1)}`);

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
    offSt.reactorSettings = { temperature: 150, humidity: 80, ph: 6.0, aeration: 20 };
    offSt.reactorPressure = 80.0;
    global.state = offSt;

    Calc.simulateReactorTick(dtVal);
    gameLogic.produce(dtVal);
    gameLogic.tickCrystallization(dtVal);

    // In 3600s or 86400s at 150℃, pressure immediately hits 100%, blows out, sets penalty to 10s, decays to 0, quenches temp to 20℃, dissipates pressure to 0
    auditAssert(Number.isFinite(offSt.reactorPressure) && offSt.reactorPressure === 0.0, `Offline ${dtVal}s: pressure should be 0.0% after blowout & quench`);
    auditAssert(offSt.reactorSettings.temperature === 20, `Offline ${dtVal}s: temperature should be quenched to 20℃`);
    auditAssert(offSt.reactorBlowoutPenalty === 0.0, `Offline ${dtVal}s: blowout penalty should have fully decayed`);
    for (const key of ['goethite', 'hematite', 'magnetite', 'akaganeite']) {
        const val = offSt.crystalMass[key];
        auditAssert(Number.isFinite(val) && val >= 0, `Offline ${dtVal}s: crystalMass.${key} must be finite >= 0, got ${val}`);
    }
}
console.log("  ✓ Extreme offline progress correctly handles blowout quenching and timer decay without NaN.\n");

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
preBC.reactorPressure = 0.0;
preBC.reactorBlowoutPenalty = 0.0;
preBC.reactorSteamBoostTimer = 0.0;
preBC.reactorVentCooldown = 0.0;
preBC.reactorSettings = { temperature: 150, humidity: 80, ph: 6.0, aeration: 50 }; // High temp, but pre-BC!
global.state = preBC;

for (let tick = 0; tick < 10000; tick++) {
    gameLogic.produce(0.1);
    Calc.simulateReactorTick(0.1);
    gameLogic.tickCrystallization(0.1);
}

// Pre-BC player must have ZERO pressure accumulation
auditAssert(preBC.reactorPressure === 0.0, `Pre-BC pressure must remain 0.0%, got ${preBC.reactorPressure}%`);
auditAssert(preBC.reactorBlowoutPenalty === 0.0, `Pre-BC blowout penalty must remain 0.0, got ${preBC.reactorBlowoutPenalty}`);
auditAssert(preBC.reactorSteamBoostTimer === 0.0, `Pre-BC steam boost timer must remain 0.0, got ${preBC.reactorSteamBoostTimer}`);
auditAssert(preBC.reactorVentCooldown === 0.0, `Pre-BC vent cooldown must remain 0.0, got ${preBC.reactorVentCooldown}`);

// Vent action must be strictly locked
const preBCVent = Action.ventReactorPressure();
auditAssert(preBCVent.success === false && preBCVent.reason === 'locked', `Pre-BC venting must be locked, got: ${JSON.stringify(preBCVent)}`);

// Overclock multiplier must be 1.0 (neutral, no impact)
auditAssert(Calc.getHydrothermalOverclockMultiplier() === 1.0, "Pre-BC overclock multiplier must be 1.0");
console.log("  ✓ 10,000 Pre-BC ticks verified: 100% clean isolation from pressure, overclock, and steam boost.\n");

// ============================================================================
// SECTION 6: UI & Mobile Accessibility Audit
// ============================================================================
console.log("--- 🧪 6. UI & Mobile Accessibility Audit ---");

// 6.1: HTML DOM inspection
const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
auditAssert(indexHtml.includes('id="reactor-hydrothermal-panel"'), "index.html must contain #reactor-hydrothermal-panel");
auditAssert(indexHtml.includes('id="reactor-pressure-val"'), "index.html must contain #reactor-pressure-val");
auditAssert(indexHtml.includes('id="reactor-pressure-status"'), "index.html must contain #reactor-pressure-status");
auditAssert(indexHtml.includes('id="reactor-pressure-bar"'), "index.html must contain #reactor-pressure-bar");
auditAssert(indexHtml.includes('id="reactor-overclock-badge"'), "index.html must contain #reactor-overclock-badge");
auditAssert(indexHtml.includes('id="reactor-overclock-text"'), "index.html must contain #reactor-overclock-text");
auditAssert(indexHtml.includes('id="reactor-vent-btn"'), "index.html must contain #reactor-vent-btn");
auditAssert(indexHtml.includes('id="reactor-vent-label"'), "index.html must contain #reactor-vent-label");
auditAssert(indexHtml.includes('id="reactor-steam-boost-badge"'), "index.html must contain #reactor-steam-boost-badge");
auditAssert(indexHtml.includes('id="reactor-steam-boost-timer"'), "index.html must contain #reactor-steam-boost-timer");
console.log("  ✓ index.html verified: all Step 3 DOM elements present.");

// 6.2: CSS Touch Target & Style Inspection
const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
auditAssert(styleCss.includes('.pressure-gauge-track'), "style.css must define .pressure-gauge-track");
auditAssert(styleCss.includes('.pressure-gauge-fill'), "style.css must define .pressure-gauge-fill");
auditAssert(styleCss.includes('.overclock-status-badge'), "style.css must define .overclock-status-badge");
auditAssert(styleCss.includes('.vent-btn'), "style.css must define .vent-btn");
auditAssert(styleCss.includes('min-height: 44px;') || indexHtml.includes('style="min-height: 44px;'),
    "Vent button must satisfy 44px min-height touch target requirement");
console.log("  ✓ style.css verified: mobile touch target (44px) and visual themes defined.");

// 6.3: Live ui_crystallization.updateReactorUI() Test
loadScript('../ui/ui_crystallization.js');
const mockUi = window.uiManager;
mockUi.elements = {
    reactorPressureVal: getOrCreateMockElement('reactor-pressure-val'),
    reactorPressureStatus: getOrCreateMockElement('reactor-pressure-status'),
    reactorPressureBar: getOrCreateMockElement('reactor-pressure-bar'),
    reactorOverclockBadge: getOrCreateMockElement('reactor-overclock-badge'),
    reactorOverclockText: getOrCreateMockElement('reactor-overclock-text'),
    reactorVentBtn: getOrCreateMockElement('reactor-vent-btn'),
    reactorVentLabel: getOrCreateMockElement('reactor-vent-label'),
    reactorSteamBoostBadge: getOrCreateMockElement('reactor-steam-boost-badge'),
    reactorSteamBoostTimer: getOrCreateMockElement('reactor-steam-boost-timer'),
    ternaryCanvas: null,
    reactorLiquidTank: getOrCreateMockElement('reactor-liquid-tank'),
    reactorRawCrystallon: getOrCreateMockElement('reactor-raw-crystallon')
};

state.reactorSettings = { temperature: 30, humidity: 50, ph: 7.0, aeration: 0 };
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };

const uiTestPressureStates = [
    { p: 0.0, penalty: 0, cd: 0, sb: 0, statusExpect: "安全 (SAFE)", badgeClass: "normal", btnDisabled: true },
    { p: 40.0, penalty: 0, cd: 0, sb: 0, statusExpect: "安全 (SAFE)", badgeClass: "normal", btnDisabled: false },
    { p: 70.0, penalty: 0, cd: 0, sb: 0, statusExpect: "内圧警戒 (WARNING)", badgeClass: "warning", btnDisabled: false },
    { p: 90.0, penalty: 0, cd: 0, sb: 5.0, statusExpect: "超臨界 (OVERCLOCK)", badgeClass: "critical", btnDisabled: false },
    { p: 99.0, penalty: 0, cd: 0, sb: 0, statusExpect: "吹鳴直前 (CRITICAL)", badgeClass: "critical", btnDisabled: false },
    { p: 0.0, penalty: 10.0, cd: 0, sb: 0, statusExpect: "急冷中 (BLOWOUT)", badgeClass: "blowout", btnDisabled: true },
    { p: 30.0, penalty: 0, cd: 1.0, sb: 0, statusExpect: "安全 (SAFE)", badgeClass: "normal", btnDisabled: true }
];

for (const uits of uiTestPressureStates) {
    state.reactorPressure = uits.p;
    state.reactorBlowoutPenalty = uits.penalty;
    state.reactorVentCooldown = uits.cd;
    state.reactorSteamBoostTimer = uits.sb;

    mockUi.updateReactorUI();

    const pValEl = mockUi.elements.reactorPressureVal;
    const pStatEl = mockUi.elements.reactorPressureStatus;
    const ocBadgeEl = mockUi.elements.reactorOverclockBadge;
    const ventBtn = mockUi.elements.reactorVentBtn;
    const sbBadge = mockUi.elements.reactorSteamBoostBadge;

    auditAssert(pValEl.textContent === uits.p.toFixed(1) + '%', `UI Pressure text must match ${uits.p.toFixed(1)}%`);
    auditAssert(pStatEl.textContent.includes(uits.statusExpect), `UI Status must include "${uits.statusExpect}", got "${pStatEl.textContent}"`);
    auditAssert(ocBadgeEl.classList.contains(uits.badgeClass), `Overclock badge must have class "${uits.badgeClass}"`);
    auditAssert(ventBtn.disabled === uits.btnDisabled, `Vent button disabled must be ${uits.btnDisabled} for state: ${JSON.stringify(uits)}`);
    if (uits.sb > 0) {
        auditAssert(sbBadge.style.display === 'inline-block', "Steam boost badge should be visible when timer > 0");
    } else {
        auditAssert(sbBadge.style.display === 'none', "Steam boost badge should be hidden when timer == 0");
    }
}
console.log("  ✓ ui_crystallization.updateReactorUI() fully tested across all pressure/overclock/blowout states.\n");

// ============================================================================
// AUDIT SUMMARY
// ============================================================================
console.log("=======================================================================");
console.log(`🎯 DOUBLE-AUDIT COMPLETE: All ${assertionCount} assertions PASSED!`);
console.log("=======================================================================");
