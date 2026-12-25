/**
 * test_phase1_offline_and_click.js
 * Comprehensive unit test suite for Phase 1:
 * 1. Infinite Click Scaling with Polishing Powder (crystCount >= 1 only)
 * 2. Pre-BC Clean Separation (crystCount === 0 gains 0 click bonus, 0 crystal offline progress)
 * 3. Offline Progress Simulation Engine:
 *    - RPS & Rust gain with softcap damping
 *    - IP/s gain with passive_crunch / autobuyers
 *    - Reactor solute dissolution (1.0g/s) & spontaneous nucleation (sigma >= 150%)
 *    - Harmonic Energy (HE/s) offline accumulation
 * 4. State Migrations and default fields initialization
 */

const fs = require('fs');
const vm = require('vm');
const Decimal = require('../break_eternity.js');

// Mock DOM and global environment
global.window = global;
global.Decimal = Decimal;
global.decGt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gt(db);
};
global.decGte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gte(db);
};
global.decLt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lt(db);
};
global.decLte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lte(db);
};

const mockLocalStorage = {};
global.localStorage = {
    getItem: (k) => mockLocalStorage[k] || null,
    setItem: (k, v) => { mockLocalStorage[k] = String(v); },
    removeItem: (k) => { delete mockLocalStorage[k]; }
};
global.document = {
    getElementById: () => null,
    addEventListener: () => {}
};

// Load core files
const loadScript = (relativePath) => {
    const code = fs.readFileSync(relativePath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
global.addLog = mathUtils.addLog;
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
global.state = createInitialState();
const DIMENSION_NAMES = ['scraper', 'steel_wool', 'wire_brush', 'sandpaper', 'grinder', 'sandblaster', 'acid_bath', 'laser_cleaner'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
for (let i = 0; i < 8; i++) {
    state.dimensions.push({
        id: i,
        name: DIMENSION_NAMES[i],
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
        baseProduction: (i === 0 ? 1 : 0.1)
    });
}
loadScript('logic/calc_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/game_logic.js');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (!condition) {
        failCount++;
        console.error(`❌ FAIL: ${message}`);
        throw new Error(message);
    } else {
        passCount++;
        console.log(`✅ PASS: ${message}`);
    }
}

function approxEqual(a, b, epsilon = 1e-4) {
    return Math.abs(a - b) < epsilon;
}

console.log("\n=======================================================");
console.log("🚀 STARTING PHASE 1 UNIT TESTS: OFFLINE & CLICK SCALING");
console.log("=======================================================\n");

// ---------------------------------------------------------------------------
// TEST SUITE 1: Polishing Powder Click Scaling & Pre-BC Clean Separation
// ---------------------------------------------------------------------------
console.log("--- TEST SUITE 1: Polishing Powder Click Scaling ---");

// Test 1.1: Pre-BC (crystallizationCount === 0) ignores powder completely
state.crystallizationCount = 0;
state.pointsLog = new Decimal(50);
state.crystalPolishingPowder = 5000; // Large powder
const clickLogPreBC_withPowder = Calc.getClickPowerLog();

state.crystalPolishingPowder = 0; // Zero powder
const clickLogPreBC_zeroPowder = Calc.getClickPowerLog();

assert(clickLogPreBC_withPowder.equals(clickLogPreBC_zeroPowder), 
    `Pre-BC (crystCount=0) must ignore powder bonus completely: ${clickLogPreBC_withPowder.toString()} === ${clickLogPreBC_zeroPowder.toString()}`);

// Test 1.2: Post-BC (crystallizationCount === 1) scales click power with powder
state.crystallizationCount = 1;
state.crystalPolishingPowder = 0;
const baseClickLogPostBC = Calc.getClickPowerLog();

state.crystalPolishingPowder = 10;
const clickLogPowder10 = Calc.getClickPowerLog();
const diff10 = clickLogPowder10.sub(baseClickLogPostBC).toNumber();
const expectedDiff10 = Math.log10(1 + 10 / 10); // log10(2) approx 0.30103
assert(approxEqual(diff10, expectedDiff10), 
    `Post-BC 10 powder gives exact log10(2) multiplier: diff=${diff10.toFixed(5)}, expected=${expectedDiff10.toFixed(5)}`);

state.crystalPolishingPowder = 90;
const clickLogPowder90 = Calc.getClickPowerLog();
const diff90 = clickLogPowder90.sub(baseClickLogPostBC).toNumber();
assert(approxEqual(diff90, 1.0), 
    `Post-BC 90 powder gives exact 10x multiplier (+1.0 log): diff=${diff90.toFixed(5)}`);

state.crystalPolishingPowder = 990;
const clickLogPowder990 = Calc.getClickPowerLog();
const diff990 = clickLogPowder990.sub(baseClickLogPostBC).toNumber();
assert(approxEqual(diff990, 2.0), 
    `Post-BC 990 powder gives exact 100x multiplier (+2.0 log): diff=${diff990.toFixed(5)}`);

// Test 1.3: Infinite scaling without upper bound
state.crystalPolishingPowder = 99990;
const clickLogPowderHuge = Calc.getClickPowerLog();
const diffHuge = clickLogPowderHuge.sub(baseClickLogPostBC).toNumber();
assert(approxEqual(diffHuge, 4.0), 
    `Post-BC 99990 powder gives exact 10,000x multiplier (+4.0 log): diff=${diffHuge.toFixed(5)}`);

// ---------------------------------------------------------------------------
// TEST SUITE 2: Offline Progress Engine - Base Guards
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 2: Offline Progress Engine - Base Guards ---");

const resZero = Calc.calculateOfflineProgress(0);
assert(resZero.rustGainedLog.toNumber() === -Infinity, "0 seconds offline yields -Infinity rust gain");
assert(resZero.ipGainedLog.toNumber() === -Infinity, "0 seconds offline yields -Infinity IP gain");
assert(resZero.massGained === 0, "0 seconds offline yields 0 mass");
assert(resZero.heGained === 0, "0 seconds offline yields 0 HE");

const resNeg = Calc.calculateOfflineProgress(-100);
assert(resNeg.rustGainedLog.toNumber() === -Infinity, "Negative seconds offline yields -Infinity rust gain");

// ---------------------------------------------------------------------------
// TEST SUITE 3: Offline Rust Production
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 3: Offline Rust Production ---");

state.crystallizationCount = 0;
state.pointsLog = new Decimal(10);
state.dimensions[0].countLog = new Decimal(5); // 10^5 count
state.dimensions[0].baseProduction = 1;

const initialPoints = state.pointsLog.toNumber();
const rustRes = Calc.calculateOfflineProgress(10);
assert(rustRes.rustGainedLog.gt(-Infinity), "Rust gained log is positive finite");
assert(state.pointsLog.gt(initialPoints), `Rust increased after offline simulation: from ${initialPoints} to ${state.pointsLog.toNumber()}`);

// ---------------------------------------------------------------------------
// TEST SUITE 4: Offline IP Production (passive_crunch)
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 4: Offline IP Production ---");

// Without passive_crunch or autobuyers
state.infinityUpgrades = [];
state.autobuyers.crunch = false;
state.infinityPointsLog = new Decimal(0);
const ipResNoPassive = Calc.calculateOfflineProgress(60);
assert(ipResNoPassive.ipGainedLog.toNumber() === -Infinity, "Without passive_crunch or autobuyer, offline IP gain is -Infinity");

// With passive_crunch
state.infinityUpgrades = ['passive_crunch'];
state.pointsLog = new Decimal(400); // Plenty to crunch
state.isInfinityBroken = true;
const initialIP = state.infinityPointsLog.toNumber();
const ipResPassive = Calc.calculateOfflineProgress(60);
assert(ipResPassive.ipGainedLog.gt(-Infinity), "With passive_crunch, offline IP gain is positive finite");
assert(state.infinityPointsLog.gt(initialIP), `IP increased after offline simulation: from ${initialIP} to ${state.infinityPointsLog.toNumber()}`);

// ---------------------------------------------------------------------------
// TEST SUITE 5: Pre-BC Clean Separation in Offline Engine
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 5: Pre-BC Clean Separation in Offline Engine ---");

state.crystallizationCount = 0;
state.rawCrystallon = 100.0;
state.reactorDissolvedSolute = 0.0;
state.reactorSupersaturation = 0.0;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };

const preBCOffline = Calc.calculateOfflineProgress(300);
assert(preBCOffline.massGained === 0, "Pre-BC offline must NOT gain crystal mass");
assert(preBCOffline.heGained === 0, "Pre-BC offline must NOT gain harmonic energy");
assert(state.rawCrystallon === 100.0, "Pre-BC offline must NOT consume raw crystallon");
assert(state.reactorDissolvedSolute === 0.0, "Pre-BC offline must NOT accumulate dissolved solute");

// ---------------------------------------------------------------------------
// TEST SUITE 6: Post-BC Reactor Catch-up & Spontaneous Nucleation
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 6: Post-BC Reactor Catch-up & Spontaneous Nucleation ---");

state.crystallizationCount = 1;
state.rawCrystallon = 10.0;
state.reactorDissolvedSolute = 0.0;
state.reactorSupersaturation = 0.0;
state.crystalMassCap = 500.0;
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.reactorSettings = { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 };

// 5 seconds at 1.0g/s dissolves 5.0g, and normal crystal growth consumes a fraction of remaining
const postBCOffline5s = Calc.calculateOfflineProgress(5);
assert(approxEqual(state.rawCrystallon, 5.0 * Math.exp(-0.01 * 5)), `5s offline dissolves and grows crystals (remaining: ${state.rawCrystallon.toFixed(3)})`);
assert(approxEqual(state.reactorDissolvedSolute, 5.0), `5s offline adds 5.0g dissolved solute (solute: ${state.reactorDissolvedSolute})`);
assert(approxEqual(state.reactorSupersaturation, 50.0), `Supersaturation sigma is 50.0% (sigma: ${state.reactorSupersaturation}%)`);
assert(approxEqual(postBCOffline5s.massGained, 5.0 * (1 - Math.exp(-0.01 * 5))), `Normal crystal growth deposited expected mass: ${postBCOffline5s.massGained.toFixed(3)}g`);

// Long offline (e.g. 100 seconds): dissolves remaining 5g (total solute 10g = 100%), add more raw to trigger >= 150%
state.rawCrystallon = 30.0; // dissolved solute will reach 10 + 30 = 40g (threshold 10g => 400% if not nucleated)
const postBCOfflineLong = Calc.calculateOfflineProgress(100);
assert(postBCOfflineLong.massGained > 0, `Spontaneous nucleation fired during offline! massGained = ${postBCOfflineLong.massGained.toFixed(2)}g`);
const totalCrystals = state.crystalMass.goethite + state.crystalMass.hematite + state.crystalMass.magnetite;
assert(totalCrystals > 0, `Crystal masses increased: goethite=${state.crystalMass.goethite.toFixed(2)}g, total=${totalCrystals.toFixed(2)}g`);
assert(state.reactorSupersaturation < 150.0, `Reactor supersaturation stabilized below 150%: ${state.reactorSupersaturation.toFixed(1)}%`);

// ---------------------------------------------------------------------------
// TEST SUITE 7: Post-BC Harmonic Energy Gain
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 7: Post-BC Harmonic Energy Gain ---");

// Balanced crystal masses for high harmony
state.crystallizationCount = 1;
state.crystalMass = { goethite: 30, hematite: 30, magnetite: 30, akaganeite: 0 };
state.crystalResonance = { harmonicEnergy: 10, activeMode: 'needle' };

const initialHE = state.crystalResonance.harmonicEnergy;
const heOffline = Calc.calculateOfflineProgress(120); // 2 minutes
assert(heOffline.heGained > 0, `HE gained during offline: ${heOffline.heGained.toFixed(2)}`);
assert(state.crystalResonance.harmonicEnergy > initialHE, 
    `Harmonic energy increased: from ${initialHE} to ${state.crystalResonance.harmonicEnergy.toFixed(2)}`);

// ---------------------------------------------------------------------------
// TEST SUITE 8: State Migrations & Initial State Fields
// ---------------------------------------------------------------------------
console.log("\n--- TEST SUITE 8: State Migrations & Initial State Fields ---");

const freshState = createInitialState();
assert(freshState.lastOfflineSummary !== undefined, "freshState has lastOfflineSummary property");
assert(freshState.lastOfflineSeconds !== undefined, "freshState has lastOfflineSeconds property");

const oldSave = {
    pointsLog: new Decimal(100),
    crystallizationCount: 1
    // Missing lastOfflineSummary, lastOfflineSeconds
};
stateMigrations.migrate(oldSave, createInitialState());
assert(oldSave.lastOfflineSummary === null, "Migration correctly initialized lastOfflineSummary to null");
assert(oldSave.lastOfflineSeconds === 0, "Migration correctly initialized lastOfflineSeconds to 0");

console.log("\n=======================================================");
console.log(`🎉 ALL PHASE 1 UNIT TESTS PASSED! (${passCount} passed, ${failCount} failed)`);
console.log("=======================================================\n");
