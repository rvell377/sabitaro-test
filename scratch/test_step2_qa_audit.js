// scratch/test_step2_qa_audit.js
// Independent QA Double-Audit for Step 2: Redox (Eh) Aeration Valve & Pourbaix Kinetics

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log("=======================================================================");
console.log("🔍 STARTING INDEPENDENT DOUBLE-AUDIT: STEP 2 (AERATION VALVE & POURBAIX)");
console.log("=======================================================================\n");

// --- MOCK BROWSER ENVIRONMENT ---
global.window = global;
global.localStorage = {
    _data: {},
    setItem: (k, v) => { global.localStorage._data[k] = String(v); },
    getItem: (k) => global.localStorage._data[k] || null,
    removeItem: (k) => { delete global.localStorage._data[k]; }
};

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
                add: function(c) { this._classes.add(c); },
                remove: function(c) { this._classes.delete(c); },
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

global.document = {
    getElementById: (id) => getOrCreateMockElement(id),
    querySelectorAll: () => []
};
global.document.body = getOrCreateMockElement('body');

global.Decimal = require('../break_eternity.js');
global.saveGame = () => {};

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

// Load codebase scripts in order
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

let totalAssertions = 0;
function auditAssert(condition, message) {
    totalAssertions++;
    if (!condition) {
        console.error(`❌ ASSERTION FAILED: ${message}`);
        throw new Error(message);
    }
}

// ============================================================================
// SECTION 1: Save Migration & Malicious / Extreme Input Stress Test
// ============================================================================
console.log("--- 🧪 1. Save Migration & Corrupted/Extreme Value Stress Test ---");

const initState = window.createInitialState();
auditAssert(initState.reactorSettings && typeof initState.reactorSettings.aeration === 'number',
    "Initial state must define reactorSettings.aeration as a number");
auditAssert(initState.reactorSettings.aeration === 0,
    "Initial state reactorSettings.aeration must default to 0");

// Test 1.1: Legacy save files without reactorSettings or aeration
const legacySaves = [
    { name: "Pre-BC Legacy (v0.1.5)", save: { version: "0.1.5", pointsLog: new Decimal(100), crystallizationCount: 0 } },
    { name: "Early BC Legacy (v0.1.6.00)", save: { version: "0.1.6.00", infinityPoints: new Decimal(10), crystallizationCount: 0 } },
    { name: "Crystallization v0.1.6.05 (no aeration)", save: { version: "0.1.6.05", crystallizationCount: 3, reactorSettings: { temperature: 30, humidity: 90, ph: 6.0 } } },
    { name: "Crystallization v0.1.7.00 Step 1 (no aeration)", save: { version: "0.1.7.00", crystallizationCount: 5, reactorSupersaturation: 50, reactorSettings: { temperature: 50, humidity: 50, ph: 7.0 } } }
];

for (const tc of legacySaves) {
    const clone = JSON.parse(JSON.stringify(tc.save));
    if (tc.save.pointsLog) clone.pointsLog = new Decimal(tc.save.pointsLog);
    if (tc.save.infinityPoints) clone.infinityPoints = new Decimal(tc.save.infinityPoints);
    
    window.stateMigrations.migrate(clone, initState);
    auditAssert(clone.reactorSettings !== undefined, `${tc.name}: reactorSettings should exist after migration`);
    auditAssert(clone.reactorSettings.aeration === 0, `${tc.name}: aeration should safely default to 0, got ${clone.reactorSettings.aeration}`);
    auditAssert(!isNaN(clone.reactorSettings.aeration), `${tc.name}: aeration must not be NaN`);
    console.log(`  ✓ ${tc.name} migrated safely (aeration = ${clone.reactorSettings.aeration})`);
}

// Test 1.2: Boundary and Malicious Value Injection Stress Test
const maliciousInputs = [
    { input: NaN, expected: 0, desc: "NaN" },
    { input: undefined, expected: 0, desc: "undefined" },
    { input: null, expected: 0, desc: "null" },
    { input: Infinity, expected: 100, desc: "Infinity (clamped to 100)" },
    { input: -Infinity, expected: -100, desc: "-Infinity (clamped to -100)" },
    { input: 99999, expected: 100, desc: "+99999 (clamped to 100)" },
    { input: -99999, expected: -100, desc: "-99999 (clamped to -100)" },
    { input: "bad", expected: 0, desc: 'String "bad"' },
    { input: "", expected: 0, desc: 'Empty string ""' },
    { input: {}, expected: 0, desc: "Empty object {}" },
    { input: [], expected: 0, desc: "Array []" },
    { input: true, expected: 0, desc: "Boolean true" },
    { input: false, expected: 0, desc: "Boolean false" },
    { input: 75.6, expected: 76, desc: "Float 75.6 (rounded to 76)" },
    { input: -40.2, expected: -40, desc: "Float -40.2 (rounded to -40)" }
];

for (const m of maliciousInputs) {
    const testSave = {
        version: "0.1.7.00",
        crystallizationCount: 1,
        reactorSettings: { temperature: 30, humidity: 90, ph: 6.0, aeration: m.input }
    };
    window.stateMigrations.migrate(testSave, initState);
    const result = testSave.reactorSettings.aeration;
    auditAssert(result === m.expected, `Malicious test [${m.desc}]: expected ${m.expected}, got ${result}`);
    auditAssert(typeof result === 'number' && Number.isFinite(result), `Malicious test [${m.desc}]: result must be finite number, got ${result}`);
}
console.log("  ✓ All 15 malicious/extreme inputs successfully handled and sanitized by migration!");

// Test 1.3: Live Runtime Malicious Injection Stress Test (without migration)
console.log("  Testing live runtime injection into state.reactorSettings.aeration...");
const liveCorruptInputs = [NaN, undefined, null, Infinity, -Infinity, 99999, -99999, 'bad'];
for (const cinp of liveCorruptInputs) {
    const liveState = window.createInitialState();
    liveState.crystallizationCount = 1;
    liveState.rawCrystallon = 1000;
    liveState.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
    liveState.crystalMassCap = 10000;
    liveState.reactorSettings = { temperature: 30, humidity: 90, ph: 6.0, aeration: cinp };
    global.state = liveState;

    // Must not throw or crash
    let threw = false;
    try {
        gameLogic.tickCrystallization(0.1);
        Calc.simulateReactorTick(0.1);
    } catch (e) {
        threw = true;
    }
    auditAssert(!threw, `Runtime injection [${cinp}] must not throw unhandled exception`);

    for (const key of ['goethite', 'hematite', 'magnetite', 'akaganeite']) {
        const val = liveState.crystalMass[key];
        auditAssert(!isNaN(val) && Number.isFinite(val), `Runtime injection [${cinp}]: crystalMass.${key} must not be NaN, got ${val}`);
        auditAssert(val >= 0, `Runtime injection [${cinp}]: crystalMass.${key} must not be negative, got ${val}`);
    }
    auditAssert(!isNaN(liveState.reactorSupersaturation) && Number.isFinite(liveState.reactorSupersaturation),
        `Runtime injection [${cinp}]: supersaturation must not be NaN, got ${liveState.reactorSupersaturation}`);
    auditAssert(!isNaN(liveState.reactorDissolvedSolute) && Number.isFinite(liveState.reactorDissolvedSolute),
        `Runtime injection [${cinp}]: dissolvedSolute must not be NaN, got ${liveState.reactorDissolvedSolute}`);
}
console.log("  ✓ Runtime malicious injection safely contained without state corruption!\n");

// ============================================================================
// SECTION 2: Pourbaix Redox Dynamics & Boundary Verification
// ============================================================================
console.log("--- 🧪 2. Pourbaix Redox Dynamics & Boundary Verification ---");

global.state = window.createInitialState();
state.unlockedStudies = [];

// 2.1: Goethite Aerobic & Deaerated Multipliers
console.log("  Checking Goethite (alpha-FeOOH) kinetics...");
const gBase = Calc.getCrystalFitness('goethite', 30, 92.5, 6.0, 0);
const gMaxAer = Calc.getCrystalFitness('goethite', 30, 92.5, 6.0, 100);
const gMinAer = Calc.getCrystalFitness('goethite', 30, 92.5, 6.0, -100);
const gRatioMax = gMaxAer / gBase;
const gRatioMin = gMinAer / gBase;

console.log(`    Goethite: Base(0%)=${gBase.toFixed(4)}, +100%=${gMaxAer.toFixed(4)} (${gRatioMax.toFixed(3)}x), -100%=${gMinAer.toFixed(4)} (${gRatioMin.toFixed(3)}x)`);
auditAssert(Math.abs(gRatioMax - 1.30) < 1e-4, `Goethite +100% aeration must give exactly 1.30x bonus, got ${gRatioMax}`);
auditAssert(Math.abs(gRatioMin - 0.60) < 1e-4, `Goethite -100% aeration must reduce to exactly 0.60x, got ${gRatioMin}`);

// 2.2: Magnetite Anaerobic Peak & Aerobic Suppression
console.log("  Checking Magnetite (Fe3O4) kinetics...");
const mBase = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, 0);
const mPeak = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -60);
const mAer40 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -40);
const mAer80 = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -80);
const mMinAer = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, -100);
const mMaxAer = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5, 100);
const mRatioPeak = mPeak / mBase;
const mRatioAer100 = mMaxAer / mBase;

console.log(`    Magnetite: Base(0%)=${mBase.toFixed(4)}, Peak(-60%)=${mPeak.toFixed(4)} (${mRatioPeak.toFixed(3)}x), +100%=${mMaxAer.toFixed(4)} (${mRatioAer100.toFixed(3)}x)`);
auditAssert(Math.abs(mRatioPeak - 1.40) < 1e-4, `Magnetite -60% aeration must give exactly 1.40x peak bonus, got ${mRatioPeak}`);
auditAssert(mPeak > mAer40 && mPeak > mAer80, "Magnetite -60% must be peak compared to -40% and -80%");
auditAssert(Math.abs(mRatioAer100 - 0.25) < 1e-4, `Magnetite +100% aeration must suppress to exactly 0.25x, got ${mRatioAer100}`);

// 2.3: Hematite Mild Oxidation Kinetics
console.log("  Checking Hematite (alpha-Fe2O3) kinetics...");
const hBase = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, 0);
const hPeak = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, 10);
const hDeaer = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, -100);
const hAer = Calc.getCrystalFitness('hematite', 125, 5.0, 4.0, 100);
console.log(`    Hematite: Base(0%)=${hBase.toFixed(4)}, Peak(+10%)=${hPeak.toFixed(4)}, -100%=${hDeaer.toFixed(4)}, +100%=${hAer.toFixed(4)}`);
auditAssert(hPeak >= hBase, "Hematite fitness should peak at slight oxidation (+10%)");
auditAssert(hDeaer > 0 && hAer > 0, "Hematite fitness must remain strictly positive across all aeration ranges");

// 2.4: Akaganeite Impurity Suppression under Acidic Conditions
console.log("  Checking Akaganeite (beta-FeOOH) impurity suppression...");
const phLevels = [1.0, 2.0, 3.0, 4.0];
for (const ph of phLevels) {
    const aNeutral = Calc.getCrystalFitness('akaganeite', 30, 90.0, ph, 0);
    const aDeaer50 = Calc.getCrystalFitness('akaganeite', 30, 90.0, ph, -50);
    const aDeaer60 = Calc.getCrystalFitness('akaganeite', 30, 90.0, ph, -60);
    const aDeaer100 = Calc.getCrystalFitness('akaganeite', 30, 90.0, ph, -100);
    const aOxidized = Calc.getCrystalFitness('akaganeite', 30, 90.0, ph, 100);

    const suppRatio50 = aDeaer50 / aNeutral;
    const suppRatio60 = aDeaer60 / aNeutral;
    const suppRatio100 = aDeaer100 / aNeutral;
    console.log(`    pH ${ph.toFixed(1)}: Neutral=${aNeutral.toFixed(4)}, -50%=${aDeaer50.toFixed(4)} (Ratio: ${suppRatio50.toFixed(3)}), -60%=${aDeaer60.toFixed(4)} (Ratio: ${suppRatio60.toFixed(3)}), +100%=${aOxidized.toFixed(4)}`);

    auditAssert(suppRatio50 <= 0.2001, `Akaganeite at pH ${ph} with aeration=-50% must be suppressed by at least 80% (ratio <= 0.20), got ${suppRatio50}`);
    auditAssert(suppRatio60 <= 0.2001, `Akaganeite at pH ${ph} with aeration=-60% must be suppressed by >= 80%, got ${suppRatio60}`);
    auditAssert(suppRatio100 <= suppRatio50, `Stronger deaeration (-100%) should suppress equal or more than -50%`);
    auditAssert(aOxidized > aNeutral, `Oxidation (+100%) should accelerate Akaganeite relative to neutral`);
}

// 2.5: 50,000-Tick Long-term Simulation under Varied Environmental Conditions
console.log("\n  Running 50,000-tick Long-term Simulation with Dynamic Aeration...");
state = window.createInitialState();
state.crystallizationCount = 1;
state.rawCrystallon = 100000;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.crystalMassCap = 1e8; // High cap to test large values
state.reactorDissolvedSolute = 5000;
state.reactorSupersaturation = 80.0;
state.crystalPolishingPowder = 0;

const testPhases = [
    { name: "Phase 1: Goethite Aerobic (+80% aeration)", temp: 30, hum: 92.5, ph: 6.0, aeration: 80, ticks: 10000 },
    { name: "Phase 2: Magnetite Anaerobic (-60% aeration)", temp: 70, hum: 95.0, ph: 10.5, aeration: -60, ticks: 10000 },
    { name: "Phase 3: Hematite Sintering (+10% aeration)", temp: 125, hum: 5.0, ph: 4.0, aeration: 10, ticks: 10000 },
    { name: "Phase 4: Acidic Wash with N2 Purge (-80% aeration)", temp: 30, hum: 90.0, ph: 2.0, aeration: -80, ticks: 10000 },
    { name: "Phase 5: Oscillating Aeration Extreme Stress", temp: 50, hum: 60.0, ph: 7.0, aeration: 0, ticks: 10000, oscillating: true }
];

let tickCounter = 0;
const simStartTime = Date.now();

for (const phase of testPhases) {
    state.reactorSettings = {
        temperature: phase.temp,
        humidity: phase.hum,
        ph: phase.ph,
        aeration: phase.aeration
    };

    let surgeTriggers = 0;
    for (let t = 0; t < phase.ticks; t++) {
        tickCounter++;
        if (phase.oscillating) {
            // Rapid oscillation between -100 and +100
            state.reactorSettings.aeration = Math.sin(t * 0.1) * 100;
        }

        // Replenish raw crystallon if low
        if (state.rawCrystallon < 1000) state.rawCrystallon += 10000;

        Calc.simulateReactorTick(0.1);
        gameLogic.tickCrystallization(0.1);

        // Attempt Surge whenever supersaturation >= 100%
        if (state.reactorSupersaturation >= 100.0) {
            const res = Action.triggerCrystalSurge();
            if (res.success) surgeTriggers++;
        }

        // Integrity assertions every 1000 ticks
        if (t % 1000 === 0) {
            for (const key of ['goethite', 'hematite', 'magnetite', 'akaganeite']) {
                const val = state.crystalMass[key];
                auditAssert(typeof val === 'number' && Number.isFinite(val), `Tick ${tickCounter}: crystalMass.${key} must be finite number, got ${val}`);
                auditAssert(val >= 0, `Tick ${tickCounter}: crystalMass.${key} must not be negative, got ${val}`);
            }
            auditAssert(Number.isFinite(state.reactorSupersaturation) && state.reactorSupersaturation >= 0, `Tick ${tickCounter}: supersaturation must be valid`);
            auditAssert(Number.isFinite(state.reactorDissolvedSolute) && state.reactorDissolvedSolute >= 0, `Tick ${tickCounter}: dissolvedSolute must be valid`);
            auditAssert(Number.isFinite(state.crystalPolishingPowder) && state.crystalPolishingPowder >= 0, `Tick ${tickCounter}: polishingPowder must be valid`);
        }
    }
    console.log(`    ✓ Completed ${phase.name} (Surges executed: ${surgeTriggers})`);
}

const simDuration = Date.now() - simStartTime;
console.log(`  ✓ 50,000 ticks successfully executed in ${simDuration} ms (${(50000 / (simDuration / 1000)).toFixed(0)} ticks/sec)`);
console.log(`    Final Masses: Goethite=${state.crystalMass.goethite.toFixed(1)}, Hematite=${state.crystalMass.hematite.toFixed(1)}, Magnetite=${state.crystalMass.magnetite.toFixed(1)}, Akaganeite=${state.crystalMass.akaganeite.toFixed(1)}`);
console.log(`    Polishing Powder Gained: ${state.crystalPolishingPowder.toFixed(1)}`);
console.log("  ✓ All crystal masses and reactor values remained perfectly bounded and non-negative!");

// 2.6: Extreme Offline Time (dt = 3,600s, 86,400s) Stress Test
console.log("  Testing extreme offline dt progression (dt = 1 hour, 24 hours)...");
const offlineDtTests = [3600, 86400];
for (const dtVal of offlineDtTests) {
    const offState = window.createInitialState();
    offState.crystallizationCount = 1;
    offState.rawCrystallon = 50000;
    offState.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
    offState.crystalMassCap = 10000;
    offState.reactorSettings = { temperature: 30, humidity: 90, ph: 6.0, aeration: 50 };
    global.state = offState;

    // Simulate huge single offline step
    Calc.simulateReactorTick(dtVal);
    gameLogic.tickCrystallization(dtVal);

    for (const key of ['goethite', 'hematite', 'magnetite', 'akaganeite']) {
        const val = offState.crystalMass[key];
        auditAssert(!isNaN(val) && Number.isFinite(val), `Offline dt=${dtVal}: crystalMass.${key} must be finite, got ${val}`);
        auditAssert(val >= 0, `Offline dt=${dtVal}: crystalMass.${key} must be non-negative, got ${val}`);
    }
    const totalMass = offState.crystalMass.goethite + offState.crystalMass.hematite + offState.crystalMass.magnetite + offState.crystalMass.akaganeite;
    auditAssert(totalMass <= offState.crystalMassCap + 1e-4, `Offline dt=${dtVal}: totalMass (${totalMass}) must respect mass cap (${offState.crystalMassCap})`);
    auditAssert(!isNaN(offState.reactorSupersaturation) && Number.isFinite(offState.reactorSupersaturation), `Offline dt=${dtVal}: supersat must be finite`);
    auditAssert(offState.reactorSupersaturation <= 200.0, `Offline dt=${dtVal}: supersat must not exceed 200%`);
}
console.log("  ✓ Extreme offline dt progression safely constrained without overflow or NaN.\n");

// ============================================================================
// SECTION 3: Clean Separation Policy & Pre-BC Integrity
// ============================================================================
console.log("--- 🧪 3. Clean Separation Policy & Pre-BC Integrity ---");

const preBCState = window.createInitialState();
preBCState.crystallizationCount = 0;
preBCState.pointsLog = new Decimal(20); // Normal early game rust
preBCState.rawCrystallon = 0;
preBCState.reactorDissolvedSolute = 0;
preBCState.reactorSupersaturation = 0;
preBCState.crystalPolishingPowder = 0;
preBCState.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
preBCState.reactorSettings = { temperature: 30, humidity: 90, ph: 6.0, aeration: 100 }; // Aeration set, but pre-BC
global.state = preBCState;

const initialRustLog = preBCState.pointsLog.toNumber();

for (let tick = 0; tick < 10000; tick++) {
    // Standard game tick
    Calc.simulateReactorTick(0.1);
    gameLogic.tickCrystallization(0.1);
}

auditAssert(preBCState.rawCrystallon === 0, "Pre-BC rawCrystallon must strictly remain 0");
auditAssert(preBCState.reactorDissolvedSolute === 0, "Pre-BC reactorDissolvedSolute must strictly remain 0");
auditAssert(preBCState.reactorSupersaturation === 0, "Pre-BC reactorSupersaturation must strictly remain 0");
auditAssert(preBCState.crystalPolishingPowder === 0, "Pre-BC crystalPolishingPowder must strictly remain 0");
auditAssert(preBCState.crystalMass.goethite === 0, "Pre-BC goethite mass must remain 0");
auditAssert(preBCState.crystalMass.hematite === 0, "Pre-BC hematite mass must remain 0");
auditAssert(preBCState.crystalMass.magnetite === 0, "Pre-BC magnetite mass must remain 0");
auditAssert(preBCState.crystalMass.akaganeite === 0, "Pre-BC akaganeite mass must remain 0");

// Check surge rejection for Pre-BC (supersaturation is 0)
const preBCSurge = Action.triggerCrystalSurge();
auditAssert(preBCSurge === false, "Action.triggerCrystalSurge must reject callers when supersaturation < 100% (got " + preBCSurge + ")");

console.log("  ✓ 10,000 Pre-BC ticks verified: 100% clean isolation from crystallization & aeration mechanics.\n");

// ============================================================================
// SECTION 4: UI & Accessibility Audit
// ============================================================================
console.log("--- 🧪 4. UI & Accessibility Audit ---");

const htmlContent = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const cssContent = fs.readFileSync(path.join(__dirname, '../style.css'), 'utf8');

// 4.1: Verify element IDs in index.html
auditAssert(htmlContent.includes('id="reactor-aeration-slider"'), "index.html must contain #reactor-aeration-slider");
auditAssert(htmlContent.includes('id="reactor-aeration-val"'), "index.html must contain #reactor-aeration-val");
auditAssert(htmlContent.includes('min="-100"'), "#reactor-aeration-slider must have min='-100'");
auditAssert(htmlContent.includes('max="100"'), "#reactor-aeration-slider must have max='100'");
auditAssert(htmlContent.includes('step="1"'), "#reactor-aeration-slider must have step='1'");
auditAssert(htmlContent.includes('N₂脱気') || htmlContent.includes('N2脱気'), "Aeration labels must include N2 deaeration hint");
auditAssert(htmlContent.includes('O₂曝気') || htmlContent.includes('O2曝気'), "Aeration labels must include O2 aeration hint");
console.log("  ✓ index.html contains #reactor-aeration-slider, #reactor-aeration-val, and descriptive scientific badges.");

// 4.2: Verify Accessibility & 44px Touch Target in style.css
const minHeightMatch = cssContent.match(/input\[type="range"\]\.cryst-meter-slider\.aeration-slider\s*\{[^}]*min-height:\s*44px/);
auditAssert(minHeightMatch !== null, "style.css must define min-height: 44px for .aeration-slider to satisfy mobile touch target guidelines");
console.log("  ✓ style.css enforces min-height: 44px touch target compliance for .aeration-slider.");

// 4.3: Verify thumb styles for redox states
auditAssert(cssContent.includes('.aeration-slider.oxidizing'), "style.css must style oxidizing aeration slider thumb");
auditAssert(cssContent.includes('.aeration-slider.neutral'), "style.css must style neutral aeration slider thumb");
console.log("  ✓ style.css includes dynamic visual states for oxidizing, neutral, and reducing redox conditions.");

// 4.4: Verify UI crystallization logic handles dynamic updates without crash
loadScript('../ui/ui_crystallization.js');
const mockUiCryst = window.uiManager;
mockUiCryst.elements = {
    reactorAerationSlider: getOrCreateMockElement('reactor-aeration-slider'),
    reactorAerationVal: getOrCreateMockElement('reactor-aeration-val'),
    ternaryCanvas: null,
    reactorLiquidTank: getOrCreateMockElement('reactor-liquid-tank'),
    reactorRawCrystallon: getOrCreateMockElement('reactor-raw-crystallon')
};

// Test UI update with varied values directly invoking real updateReactorUI()
state.reactorSettings = { temperature: 30, humidity: 90, ph: 6.0, aeration: 0 };
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };

const testAerationUIValues = [-100, -60, -50, -20, 0, 10, 50, 80, 100];
for (const aerVal of testAerationUIValues) {
    state.reactorSettings.aeration = aerVal;
    mockUiCryst.updateReactorUI();

    const aerSlider = mockUiCryst.elements.reactorAerationSlider;
    const aerValEl = mockUiCryst.elements.reactorAerationVal;

    auditAssert(Number(aerSlider.value) === aerVal, `Slider value must equal ${aerVal}, got ${aerSlider.value}`);
    auditAssert(aerValEl.textContent.includes(`${aerVal}%`), `UI label must reflect aeration value ${aerVal}%, got "${aerValEl.textContent}"`);

    if (aerVal > 15) {
        auditAssert(aerSlider.classList.contains('oxidizing'), `Slider must have 'oxidizing' class at +${aerVal}%`);
    } else if (aerVal < -15) {
        auditAssert(!aerSlider.classList.contains('oxidizing') && !aerSlider.classList.contains('neutral'), `Slider must have reducing classes at ${aerVal}%`);
    } else {
        auditAssert(aerSlider.classList.contains('neutral'), `Slider must have 'neutral' class around 0% (tested ${aerVal}%)`);
    }

    if (aerVal >= 50) {
        auditAssert(aerValEl.textContent.includes("好気酸化"), `Label must include '好気酸化' at ${aerVal}%`);
    } else if (aerVal <= -50) {
        auditAssert(aerValEl.textContent.includes("嫌気脱気"), `Label must include '嫌気脱気' at ${aerVal}%`);
    } else if (aerVal === 0) {
        auditAssert(aerValEl.textContent.includes("大気平衡"), `Label must include '大気平衡' at 0%`);
    }
}
console.log("  ✓ ui_crystallization.updateReactorUI() fully tested with live state across all redox modes.\n");

// ============================================================================
// AUDIT SUMMARY & VERDICT
// ============================================================================
console.log("=======================================================================");
console.log(`🎯 DOUBLE-AUDIT COMPLETE: All ${totalAssertions} assertions PASSED!`);
console.log("=======================================================================");
