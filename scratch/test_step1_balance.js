/**
 * scratch/test_step1_balance.js
 * 難易度調整 Step 1：暴走防止基盤の実装（クリック自己暴走ソフトキャップ ＆ ブレーキB下限再設定）検証テスト
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock window and browser environment
const windowMock = {
    addEventListener: () => {},
    removeEventListener: () => {},
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    }
};
global.window = windowMock;
global.document = windowMock.document;

// Load break_eternity.js
const breakEternityPath = path.join(__dirname, '..', 'break_eternity.js');
const breakEternityCode = fs.readFileSync(breakEternityPath, 'utf8');
vm.runInThisContext(breakEternityCode);
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

// Load core files
const filesToLoad = [
    'core/math_utils.js',
    'core/state_manager.js',
    'data/database.js',
    'logic/calc_logic.js'
];

for (const f of filesToLoad) {
    const filePath = path.join(__dirname, '..', f);
    const code = fs.readFileSync(filePath, 'utf8');
    vm.runInThisContext(code);
}

Object.assign(global, window);

const state = window.createInitialState();
state.dimensions = Array(8).fill(null).map(() => ({
    amount: new Decimal(0),
    bought: 0,
    countLog: new Decimal(-Infinity)
}));
global.state = state;
window.state = state;

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  ✅ PASS: ${message}`);
    } else {
        console.error(`  ❌ FAIL: ${message}`);
    }
}

console.log('====================================================');
console.log('🧪 STEP 1 BALANCE VERIFICATION SUITE');
console.log('====================================================\n');

// ----------------------------------------------------
// Test 1: D1 countLog Logarithmic Softcap in getClickPowerLog
// ----------------------------------------------------
console.log('--- [Test 1] D1 countLog Softcap Protection ---');

// Reset state
state.prestigeMilestones = [];
state.upgrades = [];
state.infinityUpgrades = [];
state.achievements = [];
state.exhibitionSlots = [];
state.crystallizationCount = 0;
state.crystalPolishingPowder = 0;
state.prestigePointsLog = new Decimal(-Infinity);
state.infinityPointsLog = new Decimal(-Infinity);
state.totalClicks = 0;

// Subtest 1.1: Sanctuary Check (d1CountLog <= 300 is completely linear)
state.dimensions[0].countLog = new Decimal(100);
let clickLog100 = Calc.getClickPowerLog().toNumber();
assert(Math.abs(clickLog100 - 99) < 1e-6, `D1 countLog = 100 gives linear click power log = 99 (got ${clickLog100})`);

state.dimensions[0].countLog = new Decimal(300);
let clickLog300 = Calc.getClickPowerLog().toNumber();
assert(Math.abs(clickLog300 - 299) < 1e-6, `D1 countLog = 300 gives linear click power log = 299 (got ${clickLog300})`);

// Subtest 1.2: Softcap kicks in above 300
// excess = 10000 - 300 = 9700. effD1Log = 300 + sqrt(9700)*5 = 300 + 492.44289... = 792.44289...
// clickPowerLog should be effD1Log - 1 = 791.44289...
state.dimensions[0].countLog = new Decimal(10000);
let clickLog10k = Calc.getClickPowerLog().toNumber();
let expectedEff10k = 300 + Math.pow(9700, 0.5) * 5;
let expectedClick10k = expectedEff10k - 1;
assert(Math.abs(clickLog10k - expectedClick10k) < 1e-4, `D1 countLog = 10,000 gives softcapped click log ~${expectedClick10k.toFixed(2)} (got ${clickLog10k.toFixed(2)})`);
assert(clickLog10k < 1000, `D1 countLog = 10,000 click log is strictly below 1000 (got ${clickLog10k})`);

// Subtest 1.3: Extreme D1 countLog = 100,000
// excess = 99700. effD1Log = 300 + sqrt(99700)*5 = 300 + 1578.765... = 1878.765...
state.dimensions[0].countLog = new Decimal(100000);
let clickLog100k = Calc.getClickPowerLog().toNumber();
let expectedEff100k = 300 + Math.pow(99700, 0.5) * 5;
let expectedClick100k = expectedEff100k - 1;
assert(Math.abs(clickLog100k - expectedClick100k) < 1e-4, `D1 countLog = 100,000 gives softcapped click log ~${expectedClick100k.toFixed(2)} (got ${clickLog100k.toFixed(2)})`);
assert(clickLog100k < 2000, `D1 countLog = 100,000 click log is strictly below 2000 (got ${clickLog100k})`);

// Subtest 1.4: Hard limit at 2000
// D1 countLog = 1,000,000. excess = 999700. sqrt * 5 > 4999. effD1Log capped at 2000. clickLog = 1999.
state.dimensions[0].countLog = new Decimal(1000000);
let clickLog1M = Calc.getClickPowerLog().toNumber();
assert(Math.abs(clickLog1M - 1999) < 1e-6, `D1 countLog = 1,000,000 hits hard cap of effD1Log 2000 (got ${clickLog1M})`);

// Subtest 1.5: Number type handling
state.dimensions[0].countLog = 500;
let clickLogNum = Calc.getClickPowerLog().toNumber();
let expectedNum = 300 + Math.pow(200, 0.5) * 5 - 1;
assert(Math.abs(clickLogNum - expectedNum) < 1e-4, `Number type countLog is properly softcapped (got ${clickLogNum.toFixed(2)})`);

console.log('\n--- [Test 2] Brake Factor B Tiered Mitigation (CT Clear Based) ---');

// Subtest 2.1: Pre-crystallization (crystCount = 0) has raw Brake B (0.01 at extreme pointsLog)
state.crystallizationCount = 0;
state.trialLevels = {};
state.dimensions[0].countLog = new Decimal(100); // base log = 99
state.pointsLog = new Decimal(500000); // raw B = 0.30 - (500000 - 100000)*0.000001 = -0.1 -> clamped to 0.01
let rawB = Calc.getBrakeFactorB(state.pointsLog).toNumber();
assert(Math.abs(rawB - 0.01) < 1e-6, `Raw Brake B at pointsLog 500,000 is 0.01 (got ${rawB})`);

let clickPreCryst = Calc.getClickPowerLog().toNumber();
// l = 99 * 0.01 = 0.99
assert(Math.abs(clickPreCryst - 0.99) < 1e-4, `Pre-crystallization applies raw Brake B 0.01 (clickLog: 99 * 0.01 = 0.99, got ${clickPreCryst.toFixed(4)})`);

// Subtest 2.2: Post-crystallization with 5+ crystallizations but NO CT clears
// Old code would set minB = 1.0 (complete removal of brake).
// New code MUST enforce minB = 0.10!
state.crystallizationCount = 5;
state.trialLevels = {};
let clickPostCrystNoCT = Calc.getClickPowerLog().toNumber();
// l = 99 * 0.10 = 9.9
assert(Math.abs(clickPostCrystNoCT - 9.9) < 1e-4, `Crystallization 5+ without CT clears enforces minB = 0.10, NOT 1.0 (got ${clickPostCrystNoCT.toFixed(4)})`);
assert(clickPostCrystNoCT < 99 * 0.5, `Brake B is strictly active and prevents runaway (clickPostCrystNoCT: ${clickPostCrystNoCT} < 49.5)`);

// Subtest 2.3: CT1 Cleared -> minB = 0.15
state.trialLevels = { 1: 1 };
let clickCT1 = Calc.getClickPowerLog().toNumber();
// l = 99 * 0.15 = 14.85
assert(Math.abs(clickCT1 - 14.85) < 1e-4, `CT1 cleared increases minB to 0.15 (clickLog: 99 * 0.15 = 14.85, got ${clickCT1.toFixed(4)})`);

// Subtest 2.4: CT2 Cleared -> minB = 0.20
state.trialLevels = { 1: 1, 2: 1 };
let clickCT2 = Calc.getClickPowerLog().toNumber();
// l = 99 * 0.20 = 19.80
assert(Math.abs(clickCT2 - 19.80) < 1e-4, `CT1+CT2 cleared increases minB to 0.20 (clickLog: 99 * 0.20 = 19.80, got ${clickCT2.toFixed(4)})`);

// Subtest 2.5: CT3 Cleared -> minB = 0.25
state.trialLevels = { 1: 1, 2: 1, 3: 1 };
let clickCT3 = Calc.getClickPowerLog().toNumber();
// l = 99 * 0.25 = 24.75
assert(Math.abs(clickCT3 - 24.75) < 1e-4, `CT1~CT3 cleared increases minB to 0.25 (clickLog: 99 * 0.25 = 24.75, got ${clickCT3.toFixed(4)})`);

// Subtest 2.6: CT4 Cleared -> minB = 0.30
state.trialLevels = { 1: 1, 2: 1, 3: 1, 4: 1 };
let clickCT4 = Calc.getClickPowerLog().toNumber();
// l = 99 * 0.30 = 29.70
assert(Math.abs(clickCT4 - 29.70) < 1e-4, `All CT1~CT4 cleared increases minB to 0.30 max (clickLog: 99 * 0.30 = 29.70, got ${clickCT4.toFixed(4)})`);

// Subtest 2.7: Cap at 0.30 even if more trials cleared
state.trialLevels = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
let clickCT5 = Calc.getClickPowerLog().toNumber();
assert(Math.abs(clickCT5 - 29.70) < 1e-4, `minB remains capped at 0.30 even with extra trials (got ${clickCT5.toFixed(4)})`);

// Subtest 2.8: trialsCompleted array fallback compatibility
state.trialLevels = null;
state.trialsCompleted = [1, 2];
let clickArrayCompat = Calc.getClickPowerLog().toNumber();
assert(Math.abs(clickArrayCompat - 19.80) < 1e-4, `trialsCompleted array fallback works (0.10 + 0.10 = 0.20, got ${clickArrayCompat.toFixed(4)})`);

console.log('\n--- [Test 3] Polishing Powder Softcap Protection ---');

state.trialLevels = {};
state.trialsCompleted = null;
state.crystallizationCount = 1;
state.dimensions[0].countLog = new Decimal(10); // base = 9
state.pointsLog = new Decimal(10); // inside atmosphere, no brake B

// Subtest 3.1: Normal powder (e.g. 1000) -> log10(1 + 100) ≈ 2.004
state.crystalPolishingPowder = 1000;
let normalPowderLog = Calc.getClickPowerLog().toNumber();
let expectedNormal = 9 + Math.log10(1 + 1000 / 10);
assert(Math.abs(normalPowderLog - expectedNormal) < 1e-4, `Normal powder 1000 gives ~${expectedNormal.toFixed(4)} (got ${normalPowderLog.toFixed(4)})`);

// Subtest 3.2: High powder (10^12) -> logPowder ≈ 11
state.crystalPolishingPowder = 1e12;
let highPowderLog = Calc.getClickPowerLog().toNumber();
let expectedHigh = 9 + Math.log10(1 + 1e12 / 10);
assert(Math.abs(highPowderLog - expectedHigh) < 1e-4, `High powder 1e12 gives ~${expectedHigh.toFixed(4)} (got ${highPowderLog.toFixed(4)})`);

// Subtest 3.3: Extreme powder triggering softcap (logPowder > 100)
// powder = 1e205 -> logPowder = 204. excess = 104 -> 100 + sqrt(104)*2 ≈ 120.396
state.crystalPolishingPowder = 1e205;
let extremePowderLog = Calc.getClickPowerLog().toNumber();
let expectedExtreme = 9 + (100 + Math.pow(204 - 100, 0.5) * 2);
assert(Math.abs(extremePowderLog - expectedExtreme) < 1e-2, `Extreme powder 1e205 is softcapped smoothly (got ${extremePowderLog.toFixed(2)}, expected ~${expectedExtreme.toFixed(2)})`);

// Subtest 3.4: Powder hard cap at 500 bonus
state.crystalPolishingPowder = Number.MAX_VALUE;
let maxPowderLog = Calc.getClickPowerLog().toNumber();
assert(maxPowderLog <= 9 + 500, `Powder bonus cannot exceed 500 even with Number.MAX_VALUE (got ${maxPowderLog})`);

console.log('\n--- [Test 4] Runaway Explosion Prevention Simulation ---');

// Simulate the scenario where autobuyers bought massive amounts of dimensions
// D1 countLog is 50,000, pointsLog is 10,000 (atmosphere broken), crystCount is 5, but CT is NOT cleared.
state.crystallizationCount = 5;
state.trialLevels = {};
state.dimensions[0].countLog = new Decimal(50000);
state.pointsLog = new Decimal(10000); // Brake B at 10000 is 0.80. minB is 0.10. Math.max(0.10, 0.80) = 0.80.

let clickPowerAt10k = Calc.getClickPowerLog();
assert(clickPowerAt10k.toNumber() < 2000, `Massive D1 (50,000 countLog) click power is strictly bounded below 2000 log (got ${clickPowerAt10k.toNumber().toFixed(2)})`);

// Extreme pointsLog = 500,000. Brake B raw is 0.01. minB = 0.10.
state.pointsLog = new Decimal(500000);
let clickPowerAt500k = Calc.getClickPowerLog();
assert(clickPowerAt500k.toNumber() < 300, `Click power under high pointsLog (500k) is strictly bounded below 300 log (got ${clickPowerAt500k.toNumber().toFixed(2)})`);

// Verify no NaN or Infinity is produced anywhere
assert(Number.isFinite(clickPowerAt500k.toNumber()), `Click power log is finite number`);
assert(!isNaN(clickPowerAt500k.toNumber()), `Click power log is not NaN`);

console.log('\n====================================================');
console.log(`RESULTS: ${passedTests} / ${totalTests} PASSED (${((passedTests / totalTests) * 100).toFixed(1)}%)`);
console.log('====================================================\n');

if (passedTests !== totalTests) {
    process.exit(1);
} else {
    process.exit(0);
}
