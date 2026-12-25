/**
 * test_phase_a_tiered_softcap.js
 * Comprehensive unit test suite for Phase A:
 * 1. Healthy Rust Softcap (RPS damping and asymptotic cap at L_cap, no balance reduction)
 * 2. Progressive Click Power Unlocking (Atmospheric drag bypass and progressive Brake B easing)
 * 3. 4-Tiered Reset Architecture (Tier 0-2 reset vs Tier 3 absolute preservation)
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
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (!condition) {
        console.error(`FAIL: ${message}`);
        failCount++;
        throw new Error(message);
    } else {
        console.log(`PASS: ${message}`);
        passCount++;
    }
}

console.log("==================================================");
console.log("PHASE A TEST SUITE: HEALTHY SOFTCAP AND 4-TIER RESET");
console.log("==================================================\n");

// ----------------------------------------------------
// Section 1: Rust Softcap Limit and Factor Formulation
// ----------------------------------------------------
console.log("--- Section 1: Softcap Limit and Scaling ---");

state.crystallizationCount = 0;
assert(Calc.getRustSoftcapLimit() === 10000.0, "Pre-BC limit must be 10000.0");

state.crystallizationCount = 1;
assert(Calc.getRustSoftcapLimit() === 12500.0, "Cryst 1 limit must be 12500.0 (10000 + 1 * 2500)");

state.crystallizationCount = 2;
assert(Calc.getRustSoftcapLimit() === 15000.0, "Cryst 2 limit must be 15000.0 (10000 + 2 * 2500)");

state.crystallizationCount = 4;
assert(Calc.getRustSoftcapLimit() === 20000.0, "Cryst 4 limit must be 20000.0 (10000 + 4 * 2500)");

state.crystallizationCount = 16;
assert(Calc.getRustSoftcapLimit() === 50000.0, "Cryst 16 limit must be 50000.0 (10000 + 40000 max)");

state.crystallizationCount = 30;
assert(Calc.getRustSoftcapLimit() === 50000.0, "Cryst 30 limit must cap at 50000.0");

// Factor checks
state.crystallizationCount = 0;
assert(Calc.getRustSoftcapFactor(new Decimal(5000)) === 1.0, "Factor below limit is 1.0");
assert(Calc.getRustSoftcapFactor(new Decimal(10000)) === 1.0, "Factor at limit is 1.0");

const factor10100 = Calc.getRustSoftcapFactor(new Decimal(10100));
const expected10100 = 1.0 / (1.0 + 100 * 100.0);
assert(Math.abs(factor10100 - expected10100) < 1e-9, `Factor at 10100 should be ~${expected10100}`);

const factor11000 = Calc.getRustSoftcapFactor(new Decimal(11000));
const expected11000 = 1.0 / (1.0 + 1000 * 100.0);
assert(Math.abs(factor11000 - expected11000) < 1e-9, `Factor at 11000 should be ~${expected11000}`);

// ----------------------------------------------------
// Section 2: Healthy Production Softcap and Balance Safety
// ----------------------------------------------------
console.log("\n--- Section 2: Production Softcap Simulation ---");

// Test that produce never compresses/reduces existing balance
state.crystallizationCount = 0;
state.isInfinityBroken = true;
state.pointsLog = new Decimal(11000);
state.pendingPointsLog = new Decimal(-Infinity);
state.dimensions.forEach(d => { d.countLog = new Decimal(-Infinity); d.bought = 0; });

gameLogic.produce(0.05);
assert(state.pointsLog.gte(11000), `Balance must never be crushed: pointsLog was 11000, now ${state.pointsLog.toString()}`);

// Test asymptotic halt near 10,000 for Pre-BC with extreme un-softcapped RPS = e40000
state.crystallizationCount = 0;
state.pointsLog = new Decimal(9990);
state.pendingPointsLog = new Decimal(-Infinity);
// Setup Dim 1 so base raw RPS is 40,000
state.dimensions[0].countLog = new Decimal(40000);
state.dimensions[0].baseProduction = 1;
state.isInfinityBroken = true;

// Run 2000 ticks (100 seconds of dt=0.05)
for (let t = 0; t < 2000; t++) {
    gameLogic.produce(0.05);
}
const finalP = state.pointsLog.toNumber();
console.log(`Pre-BC pointsLog after 100s of e40000 RPS: ${finalP.toFixed(4)}`);
assert(finalP >= 10000.0, "pointsLog should reach at least 10000.0");
assert(finalP <= 10020.0, `pointsLog should smoothly asymptote near 10000, got ${finalP.toFixed(4)} (NOT e40000!)`);

// Test asymptotic halt near 12,500 for Cryst 1
state.crystallizationCount = 1;
state.pointsLog = new Decimal(12490);
state.pendingPointsLog = new Decimal(-Infinity);
for (let t = 0; t < 2000; t++) {
    gameLogic.produce(0.05);
}
const cryst1P = state.pointsLog.toNumber();
console.log(`Cryst 1 pointsLog after 100s of e40000 RPS: ${cryst1P.toFixed(4)}`);
assert(cryst1P >= 12500.0, "Cryst 1 pointsLog should reach at least 12500.0");
assert(cryst1P <= 12520.0, `Cryst 1 pointsLog should smoothly asymptote near 12500, got ${cryst1P.toFixed(4)}`);

// ----------------------------------------------------
// Section 3: Click Power Progressive Unlocking
// ----------------------------------------------------
console.log("\n--- Section 3: Click Power Drag and Brake B ---");

// Pre-BC Click Power (crystallizationCount === 0):
// Test atmospheric drag at pointsLog = 300 (> 240, < 308.25)
state.crystallizationCount = 0;
state.prestigeMilestones = [];
state.achievements = [];
state.infinityUpgrades = [];
state.dimensions[0].countLog = new Decimal(500); // would make base click power huge
state.dimensions[0].bought = 0;
state.pointsLog = new Decimal(300);

const preBCClickPower = Calc.getClickPowerLog();
// With drag, power is compressed from 500 down to ~300.02 (dragCapL = 298 + 202 * 0.01)
assert(preBCClickPower.lt(310), `Pre-BC click power must be restricted by atmospheric drag (expected ~300, got ${preBCClickPower.toString()})`);

// Post-BC Click Power (crystallizationCount === 1):
// Atmospheric drag is completely bypassed! Base power ~500 is fully retained!
state.crystallizationCount = 1;
const postBCClickPower = Calc.getClickPowerLog();
assert(postBCClickPower.gte(490), `Post-BC click power must bypass atmospheric drag (expected ~500, got ${postBCClickPower.toString()})`);

// Progressive Brake B easing at pointsLog = 600,000 (where un-mitigated B is 0.01)
state.pointsLog = new Decimal(600000);
const rawB = Calc.getBrakeFactorB(state.pointsLog).toNumber();
assert(Math.abs(rawB - 0.01) < 0.005, `Raw Brake B at 600,000 should be 0.01, got ${rawB}`);

// Cryst 0: Brake B lower bound is standard (~0.01)
state.crystallizationCount = 0;
const clickCryst0 = Calc.getClickPowerLog();

// Cryst 1: Brake B lower bound is 0.1 (10x higher than 0.01)
state.crystallizationCount = 1;
const clickCryst1 = Calc.getClickPowerLog();
assert(clickCryst1.gt(clickCryst0), `Cryst 1 click power (${clickCryst1.toString()}) must exceed Cryst 0 (${clickCryst0.toString()})`);

// Cryst 3: Brake B lower bound is 0.5 (50x higher than 0.01)
state.crystallizationCount = 3;
const clickCryst3 = Calc.getClickPowerLog();
assert(clickCryst3.gt(clickCryst1), `Cryst 3 click power (${clickCryst3.toString()}) must exceed Cryst 1 (${clickCryst3.toString()})`);

// Cryst 5: Brake B is 1.0 (no braking at all!)
state.crystallizationCount = 5;
const clickCryst5 = Calc.getClickPowerLog();
assert(clickCryst5.gt(clickCryst3), `Cryst 5 click power (${clickCryst5.toString()}) must exceed Cryst 3 (${clickCryst3.toString()})`);

// ----------------------------------------------------
// Section 4: 4-Tiered Reset Architecture and Tier 3 Protection
// ----------------------------------------------------
console.log("\n--- Section 4: 4-Tiered Reset Architecture ---");

// Setup state with comprehensive data across all 4 tiers
// Tier 0 (Normal)
state.pointsLog = new Decimal(1000);
state.dimensions[0].countLog = new Decimal(50);
state.dimensions[0].bought = 100;
state.tickCostLog = new Decimal(50);
state.tickReductionCount = 1200;
state.sacrificeMultiplierLog = new Decimal(15);
state.upgrades = ['upg_1', 'upg_2'];

// Tier 1 (Infinity / Prestige)
state.prestigePointsLog = new Decimal(300);
state.prestigeCount = 450;
state.prestigeMilestones = ['pre_pp_4', 'pre_20', 'pre_rust_240'];

// Tier 2 (Crystallization / Break Infinity)
state.infinityPointsLog = new Decimal(800);
state.infinityCount = 35;
state.isInfinityBroken = true;
state.isEternityBroken = true;
state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 2 };
state.topotaxySteam = 50;
state.reactorSupersaturation = 120.0;
state.reactorDissolvedSolute = 45.0;
state.reactorPressure = 80.0;
state.reactorBlowoutPenalty = 10.0;
state.reactorSteamBoostTimer = 15.0;
state.reactorVentCooldown = 5.0;
state.reactorRipeningActive = true;

// Tier 3 (Permanent - NEVER wiped on ANY reset)
state.totalPrestigeCount = 12345;
state.totalInfinityCount = 6789;
state.crystallizationCount = 3;
state.crystalPoints = 42;
state.rawCrystallon = 100000;
state.crystalPolishingPowder = 75;
state.reactorSeedBedrock = { goethite: 50.0, hematite: 30.0, magnetite: 20.0 };
state.unlockedStudies = ['rs_1'];
state.achievements = ['ach_1', 'ach_2', 'inf_5'];
state.totalClicks = 99999;
state.realTimePlayed = 500000;

// Execute Crystallization Reset via Action.applyCrystallizationReset
Action.applyCrystallizationReset(1000);

// Verify Tier 0 is reset
assert(state.pointsLog.eq(1), "Tier 0: pointsLog reset to 1");
assert(state.dimensions[0].bought === 0, "Tier 0: dimensions bought reset to 0");
assert(state.tickReductionCount === 0, "Tier 0: tickReductionCount reset to 0");
assert(state.sacrificeMultiplierLog.eq(0), "Tier 0: sacrificeMultiplierLog reset to 0");
assert(state.upgrades.length === 0, "Tier 0: upgrades reset to empty");

// Verify Tier 1 is reset
assert(state.prestigePointsLog.eq(-Infinity), "Tier 1: prestigePointsLog reset to -Infinity");
assert(state.prestigeCount === 0, "Tier 1: prestigeCount reset to 0");
assert(state.prestigeMilestones.includes('pre_20') && !state.prestigeMilestones.includes('pre_rust_240'), "Tier 1: prestigeMilestones filtered to keep list");

// Verify Tier 2 is reset
assert(state.infinityPointsLog.eq(-Infinity), "Tier 2: infinityPointsLog reset to -Infinity");
assert(state.infinityCount === 0, "Tier 2: this-cycle infinityCount reset to 0");
assert(state.isInfinityBroken === false, "Tier 2: isInfinityBroken reset to false");
assert(state.reactorSupersaturation === 0.0, "Tier 2: reactorSupersaturation reset to 0.0");
assert(state.reactorDissolvedSolute === 0.0, "Tier 2: reactorDissolvedSolute reset to 0.0");
assert(state.reactorPressure === 0.0, "Tier 2: reactorPressure reset to 0.0");
assert(state.reactorRipeningActive === false, "Tier 2: reactorRipeningActive reset to false");

// Verify Tier 3 is 100% PRESERVED
assert(state.totalPrestigeCount === 12345, `Tier 3 CRITICAL: totalPrestigeCount must be preserved (got ${state.totalPrestigeCount}, expected 12345)`);
assert(state.totalInfinityCount === 6789, `Tier 3 CRITICAL: totalInfinityCount must be preserved (got ${state.totalInfinityCount}, expected 6789)`);
assert(state.crystallizationCount === 4, `Tier 3: crystallizationCount must increment to 4 (got ${state.crystallizationCount})`);
assert(state.crystalPoints >= 42, `Tier 3: crystalPoints preserved and earned (got ${state.crystalPoints})`);
assert(state.rawCrystallon > 0, `Tier 3: rawCrystallon earned on reset (got ${state.rawCrystallon})`);
assert(state.crystalPolishingPowder === 75, `Tier 3: crystalPolishingPowder preserved (got ${state.crystalPolishingPowder})`);
assert(state.reactorSeedBedrock.goethite === 50.0 && state.reactorSeedBedrock.hematite === 30.0, "Tier 3: reactorSeedBedrock preserved");
assert(state.unlockedStudies.length === 1 && state.unlockedStudies[0] === 'rs_1', "Tier 3: unlockedStudies preserved");
assert(state.achievements.includes('inf_5'), "Tier 3: achievements preserved");
assert(state.totalClicks === 99999, "Tier 3: totalClicks preserved");
assert(state.realTimePlayed === 500000, "Tier 3: realTimePlayed preserved");

console.log("\n==================================================");
console.log(`TEST SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
console.log("==================================================");

if (failCount > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
