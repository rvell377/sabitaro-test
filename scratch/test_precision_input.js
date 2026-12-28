/**
 * scratch/test_precision_input.js
 * Precision input parser & Auto-Crunch / Auto-Prestige integration test suite.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log('==================================================');
console.log(' QA TEST SUITE: Precision Input Parser & Auto');
console.log('==================================================');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  PASS: ${message}`);
    } else {
        failedTests++;
        console.error(`  FAIL: ${message}`);
    }
}

function approxEq(dec, expectedNum, eps = 1e-6) {
    if (!dec || typeof dec.toNumber !== 'function') return false;
    const v = dec.toNumber();
    if (!isFinite(v)) return false;
    return Math.abs(v - expectedNum) <= eps;
}

// Setup minimal browser sandbox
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
global.saveGame = () => {};

const rootDir = path.resolve(__dirname, '..');
vm.runInThisContext(fs.readFileSync(path.join(rootDir, 'break_eternity.js'), 'utf8'));
global.Decimal = window.Decimal || global.Decimal;

vm.runInThisContext(fs.readFileSync(path.join(rootDir, 'core/math_utils.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(rootDir, 'logic/autobuyer_logic.js'), 'utf8'));
Object.assign(global, window);

// ==================================================
// Section 1: Parser Unit Tests
// ==================================================
console.log('\n--- Section 1: Scientific, Double-Exp, Power-of-10 ---');

{
    const expected1370 = Math.log10(1370); // ~3.136720567
    const rFixed = validatePrecisionInput('1.37e3', 'fixed');
    assert(rFixed.valid && approxEq(rFixed.logDecimal, expected1370, 1e-6),
        `1.37e3 (fixed) -> log10(1370) ≈ 3.13672, got ${rFixed.logDecimal}`);
    assert(!approxEq(rFixed.logDecimal, 1370, 1),
        `1.37e3 (fixed) is NOT 1370`);
    assert(rFixed.previewText.includes('1.37e3') && rFixed.previewText.includes('3.14'),
        `1.37e3 previewText includes 1.37e3 and 3.14 (got "${rFixed.previewText}")`);

    const rRel = validatePrecisionInput('1.37e3', 'relative');
    assert(rRel.valid && approxEq(rRel.logDecimal, expected1370, 1e-6),
        `1.37e3 (relative) -> log10(1370) ≈ 3.13672, got ${rRel.logDecimal}`);

    const r500 = validatePrecisionInput('1e500', 'fixed');
    assert(r500.valid && approxEq(r500.logDecimal, 500, 1e-9),
        `1e500 -> 500 (never Infinity), got ${r500.logDecimal}`);

    const rE308 = validatePrecisionInput('e308', 'fixed');
    assert(rE308.valid && approxEq(rE308.logDecimal, 308, 1e-9),
        `e308 -> 308, got ${rE308.logDecimal}`);

    const r924 = validatePrecisionInput('2.5e924', 'fixed');
    assert(r924.valid && approxEq(r924.logDecimal, Math.log10(2.5) + 924, 1e-6),
        `2.5e924 -> log10(2.5)+924, got ${r924.logDecimal}`);

    const rEE5 = validatePrecisionInput('ee5', 'fixed');
    assert(rEE5.valid && Decimal.eq(rEE5.logDecimal, Decimal.fromString('1e5')),
        `ee5 -> 1e5, got ${rEE5.logDecimal}`);

    const r1e1e5 = validatePrecisionInput('1e1e5', 'fixed');
    assert(r1e1e5.valid && Decimal.eq(r1e1e5.logDecimal, Decimal.fromString('1e5')),
        `1e1e5 -> 1e5, got ${r1e1e5.logDecimal}`);

    const r1e25e4 = validatePrecisionInput('1e2.5e4', 'fixed');
    assert(r1e25e4.valid && Decimal.eq(r1e25e4.logDecimal, Decimal.fromString('2.5e4')),
        `1e2.5e4 -> 2.5e4, got ${r1e25e4.logDecimal}`);

    const rPow500 = validatePrecisionInput('10^500', 'fixed');
    assert(rPow500.valid && approxEq(rPow500.logDecimal, 500, 1e-9),
        `10^500 -> 500, got ${rPow500.logDecimal}`);

    const rMulPow = validatePrecisionInput('2.5*10^500', 'fixed');
    assert(rMulPow.valid && approxEq(rMulPow.logDecimal, Math.log10(2.5) + 500, 1e-6),
        `2.5*10^500 -> log10(2.5)+500, got ${rMulPow.logDecimal}`);
}

console.log('\n--- Section 2: Standard Suffixes & Japanese Units ---');

{
    const rK = validatePrecisionInput('1.37K', 'fixed');
    assert(rK.valid && approxEq(rK.logDecimal, Math.log10(1.37) + 3, 1e-6),
        `1.37K -> log10(1.37)+3, got ${rK.logDecimal}`);

    const rM = validatePrecisionInput('2.5M', 'fixed');
    assert(rM.valid && approxEq(rM.logDecimal, Math.log10(2.5) + 6, 1e-6),
        `2.5M -> log10(2.5)+6, got ${rM.logDecimal}`);

    const rQa = validatePrecisionInput('1.5Qa', 'fixed');
    assert(rQa.valid && approxEq(rQa.logDecimal, Math.log10(1.5) + 15, 1e-6),
        `1.5Qa -> log10(1.5)+15, got ${rQa.logDecimal}`);

    const rCe = validatePrecisionInput('1Ce', 'fixed');
    assert(rCe.valid && approxEq(rCe.logDecimal, 303, 1e-9),
        `1Ce -> 303, got ${rCe.logDecimal}`);

    const rMan = validatePrecisionInput('100万', 'fixed');
    assert(rMan.valid && approxEq(rMan.logDecimal, 6, 1e-9),
        `100万 -> 6, got ${rMan.logDecimal}`);

    const rOku = validatePrecisionInput('1.5億', 'fixed');
    assert(rOku.valid && approxEq(rOku.logDecimal, Math.log10(1.5) + 8, 1e-6),
        `1.5億 -> log10(1.5)+8, got ${rOku.logDecimal}`);

    const rMuryo = validatePrecisionInput('1無量大数', 'fixed');
    assert(rMuryo.valid && approxEq(rMuryo.logDecimal, 68, 1e-9),
        `1無量大数 -> 68, got ${rMuryo.logDecimal}`);
}

console.log('\n--- Section 3: Explicit Log10, Plain Numbers & Backwards Compat ---');

{
    for (const expr of ['log308', 'log(308)', 'log10(308)', 'log:308', 'LOG10(308)']) {
        const r = validatePrecisionInput(expr, 'fixed');
        assert(r.valid && approxEq(r.logDecimal, 308, 1e-9), `${expr} -> 308, got ${r.logDecimal}`);
    }

    const rPlainLarge = validatePrecisionInput('1370', 'fixed');
    assert(rPlainLarge.valid && approxEq(rPlainLarge.logDecimal, Math.log10(1370), 1e-6),
        `1370 (plain >1000) -> log10(1370), got ${rPlainLarge.logDecimal}`);

    const rComma = validatePrecisionInput('1,000,000', 'fixed');
    assert(rComma.valid && approxEq(rComma.logDecimal, 6, 1e-9),
        `1,000,000 -> 6, got ${rComma.logDecimal}`);

    // Backwards compatibility for <= 1000 in fixed mode
    assert(approxEq(parsePrecisionInputLog('308', 'fixed', 0), 308, 1e-9), `"308" (fixed) -> 308`);
    assert(approxEq(parsePrecisionInputLog('308.25', 'fixed', 0), 308.25, 1e-9), `"308.25" (fixed) -> 308.25`);
    assert(approxEq(parsePrecisionInputLog('20', 'fixed', 0), 20, 1e-9), `"20" (fixed) -> 20`);
    assert(approxEq(parsePrecisionInputLog('1', 'fixed', 0), 1, 1e-9), `"1" (fixed) -> 1`);

    // Relative mode plain numbers
    assert(approxEq(parsePrecisionInputLog('2', 'relative', 0), Math.log10(2), 1e-6), `"2" (relative) -> log10(2)`);
    assert(approxEq(parsePrecisionInputLog('10', 'relative', 0), 1, 1e-9), `"10" (relative) -> 1`);

    // Time mode
    const rTime = validatePrecisionInput('30', 'time');
    assert(rTime.valid && rTime.seconds === 30, `"30" (time) -> 30 seconds`);
}

console.log('\n--- Section 4: Invalid Input Rejection ---');

{
    const invalids = ['abc', '-5', '', '   ', 'NaN', 'Infinity', '123xyz', 'log(-5)', '1e-5', '0e5'];
    for (const bad of invalids) {
        const r = validatePrecisionInput(bad, 'fixed');
        assert(!r.valid, `Invalid fixed input rejected: "${bad}"`);
    }
    for (const badTime of ['abc', '-1', '', '1.5M', 'log10']) {
        const r = validatePrecisionInput(badTime, 'time');
        assert(!r.valid, `Invalid time input rejected: "${badTime}"`);
    }
    // Fallback check
    const fb = parsePrecisionInputLog('abc', 'fixed', 308);
    assert(approxEq(fb, 308, 1e-9), `parsePrecisionInputLog invalid falls back to 308`);
}

// ==================================================
// Section 5: End-to-End Auto.runAutobuyers() Tests
// ==================================================
console.log('\n--- Section 5: End-to-End Auto.runAutobuyers() ---');

let crunchCount = 0;
let prestigeCount = 0;
let mockInfGainLog = new Decimal(10);
let mockPrestigeGainLog = new Decimal(10);

global.Calc = {
    getChallengeReward: (id) => (id === 6 ? 'precision' : null),
    getInfGainLog: () => mockInfGainLog,
    getPrestigeGainLog: () => mockPrestigeGainLog,
    hasInfinityMilestone: (id) => id === 'inf_mile_10',
    getSculpturePolishMultiplier: () => 1.0,
    hasExhibitionSynergy: () => false
};
global.Shop = {
    buyDimension: () => {},
    buyTick: () => {},
    buyUpgrade: () => {}
};
global.Action = {
    applyReset: (type) => {
        if (type === 'infinity') crunchCount++;
        if (type === 'prestige') prestigeCount++;
    },
    sacrifice: () => {}
};

function makeState(overrides = {}) {
    return Object.assign({
        activeChallenge: 0,
        challengeLevels: { 6: 5 },
        infinityCount: 5,
        eternalCount: 0,
        eternalUpgrades: [],
        infinityUpgrades: [],
        upgrades: [],
        achievements: [],
        crystalMilestones: [],
        exhibitionSlots: [],
        pointsLog: new Decimal(0),
        infinityPointsLog: new Decimal(0),
        prestigePointsLog: new Decimal(0),
        tickCostLog: new Decimal(1e9),
        dimensions: Array(8).fill(null).map(() => ({ countLog: new Decimal(0), costLog: new Decimal(1e9) })),
        lastCrunchTime: 0,
        lastPrestigeTime: 0,
        autobuyers: {
            crunch: false,
            prestige: false,
            crunchSettings: { mode: 'fixed', value: '308', lastCrunchGainLog: '0' },
            prestigeSettings: { mode: 'fixed', value: '20', lastPrestigeGainLog: '0' }
        }
    }, overrides);
}

// 5.1 Crunch fixed "1.37e3"
{
    crunchCount = 0;
    mockInfGainLog = new Decimal(5);
    global.state = makeState({
        pointsLog: new Decimal(3.13), // < log10(1370) ≈ 3.13672
        autobuyers: {
            crunch: true,
            prestige: false,
            crunchSettings: { mode: 'fixed', value: '1.37e3', lastCrunchGainLog: '0' },
            prestigeSettings: { mode: 'fixed', value: '20' }
        }
    });
    Auto.runAutobuyers(1, 5000);
    assert(crunchCount === 0, 'Auto-Crunch fixed "1.37e3" does NOT trigger at pointsLog=3.13');

    global.state.pointsLog = new Decimal(3.14); // > log10(1370)
    Auto.runAutobuyers(1, 5000);
    assert(crunchCount === 1, 'Auto-Crunch fixed "1.37e3" DOES trigger at pointsLog=3.14 (NOT waiting for 1370!)');
}

// 5.2 Crunch fixed "1e500"
{
    crunchCount = 0;
    mockInfGainLog = new Decimal(50);
    global.state = makeState({
        pointsLog: new Decimal(499.9),
        autobuyers: {
            crunch: true,
            prestige: false,
            crunchSettings: { mode: 'fixed', value: '1e500', lastCrunchGainLog: '0' },
            prestigeSettings: { mode: 'fixed', value: '20' }
        }
    });
    Auto.runAutobuyers(1, 5000);
    assert(crunchCount === 0, 'Auto-Crunch fixed "1e500" does NOT trigger at pointsLog=499.9');

    global.state.pointsLog = new Decimal(500);
    Auto.runAutobuyers(1, 5000);
    assert(crunchCount === 1, 'Auto-Crunch fixed "1e500" DOES trigger at pointsLog=500');
}

// 5.3 Crunch fixed "1.5K"
{
    crunchCount = 0;
    mockInfGainLog = new Decimal(5);
    global.state = makeState({
        pointsLog: new Decimal(Math.log10(1500)),
        autobuyers: {
            crunch: true,
            prestige: false,
            crunchSettings: { mode: 'fixed', value: '1.5K', lastCrunchGainLog: '0' },
            prestigeSettings: { mode: 'fixed', value: '20' }
        }
    });
    Auto.runAutobuyers(1, 5000);
    assert(crunchCount === 1, 'Auto-Crunch fixed "1.5K" triggers at pointsLog=log10(1500)');
}

// 5.4 Prestige fixed "1.37e3", "1e500", "1.5K"
{
    prestigeCount = 0;
    mockPrestigeGainLog = new Decimal(3.13);
    global.state = makeState({
        lastPrestigeTime: 0,
        autobuyers: {
            crunch: false,
            prestige: true,
            crunchSettings: { mode: 'fixed', value: '308' },
            prestigeSettings: { mode: 'fixed', value: '1.37e3', lastPrestigeGainLog: '0' }
        }
    });
    Auto.runAutobuyers(1, 5000);
    assert(prestigeCount === 0, 'Auto-Prestige fixed "1.37e3" does NOT trigger at gain=3.13');

    mockPrestigeGainLog = new Decimal(3.14);
    Auto.runAutobuyers(1, 5000);
    assert(prestigeCount === 1, 'Auto-Prestige fixed "1.37e3" DOES trigger at gain=3.14');

    prestigeCount = 0;
    global.state.autobuyers.prestigeSettings.value = '1e500';
    mockPrestigeGainLog = new Decimal(499.9);
    Auto.runAutobuyers(1, 5000);
    assert(prestigeCount === 0, 'Auto-Prestige fixed "1e500" does NOT trigger at gain=499.9');

    mockPrestigeGainLog = new Decimal(500);
    Auto.runAutobuyers(1, 5000);
    assert(prestigeCount === 1, 'Auto-Prestige fixed "1e500" DOES trigger at gain=500');

    prestigeCount = 0;
    global.state.autobuyers.prestigeSettings.value = '1.5K';
    mockPrestigeGainLog = new Decimal(Math.log10(1500));
    Auto.runAutobuyers(1, 5000);
    assert(prestigeCount === 1, 'Auto-Prestige fixed "1.5K" DOES trigger at gain=log10(1500)');
}

console.log('\n==================================================');
console.log(` RESULTS: ${passedTests}/${totalTests} passed, ${failedTests} failed`);
console.log('==================================================');
process.exit(failedTests > 0 ? 1 : 0);
