/**
 * scratch/test_phase3_pre_cryst_pacing.js
 *
 * Phase 3b Regression Test Suite: Pre-Crystallization Pacing & Invariance
 * Verifies:
 *   Group 1: Sanctuary invariance (R <= 308.25 & pre-BI untouched)
 *   Group 2: Equilibrium Rust curve across IP = e6.5, e10, e15, e20, e25 (Mid-IC & High-IC)
 *   Group 3: Full BI (1e6 IP) -> First Crystallization (e924.75) time simulation within [120h, 336h]
 *   Group 4: Post-Crystallization (crystCount >= 1) invariance (Run 2-6+ & CT1-4 unaffected)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
const windowMock = {
    location: { reload: () => {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    confirm: () => true,
    alert: () => {},
};
global.window = global;
const domElements = {};
global.document = {
    getElementById: (id) => {
        if (!domElements[id]) {
            domElements[id] = {
                textContent: '', innerHTML: '', value: '', style: {},
                classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
                setAttribute: () => {}, removeAttribute: () => {}
            };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = {
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {}, removeAttribute: () => {}
};
global.localStorage = windowMock.localStorage;
global.confirm = windowMock.confirm;
global.alert = windowMock.alert;
global.location = windowMock.location;

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

let currentSimTime = 1700000000000;
Date.now = () => currentSimTime;

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    let code = fs.readFileSync(fullPath, 'utf8');
    if (relativePath.includes('game_logic.js')) {
        code = code
            .replace('const Calc = {', 'global.Calc = {')
            .replace('const Action = {', 'global.Action = {')
            .replace('const Shop = {', 'global.Shop = {')
            .replace('const Auto = {', 'global.Auto = {');
    }
    if (relativePath.includes('state_manager.js')) {
        code = code
            .replace('const createInitialState = () => ({', 'global.createInitialState = () => ({')
            .replace('window.stateManager = stateManager;', 'stateManager.createInitialState = createInitialState; window.stateManager = stateManager;');
    }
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

global.uiManager = {
    elements: {},
    applyUIMode: () => {}, updateDebugVisibility: () => {}, updateModeContext: () => {},
    updateAutobuyerUI: () => {}, updateAchievementUI: () => {}, updateStatUI: () => {},
    updateHistoryUI: () => {}, updateMilestoneUI: () => {}, updateChallengeUI: () => {},
    updateDashboardSlot: () => {}, updatePermanentSidebar: () => {}, updateMobileSubNav: () => {},
    update: () => {}, showToast: () => {}, flashScreen: () => {}
};

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`  [PASS] ${message}`);
        passCount++;
    } else {
        console.error(`  [FAIL] ${message}`);
        failCount++;
    }
}

function initPostBIState(ipLog, challengeLevels, crystCount = 0) {
    currentSimTime = 1700000000000;
    const s = stateManager.createInitialState();
    window.state = s; global.state = s; state = s;
    state.version = "0.1.7.00";
    state.crystallizationCount = crystCount;
    state.isInfinityBroken = true;
    state.infinityCount = Math.max(50, Math.floor(ipLog * 15));
    state.totalInfinityCount = state.infinityCount;
    state.prestigeCount = 200;
    state.totalPrestigeCount = 200;
    state.prestigePointsLog = new Decimal(25);
    state.infinityPointsLog = new Decimal(ipLog);
    state.eternityPointsLog = new Decimal(-Infinity);
    state.pendingPointsLog = new Decimal(-Infinity);
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.filter(m => m.goal <= state.infinityCount).map(m => m.id);
    state.achievements = GAME_DATA.achievements.slice(0, 55).map(a => a.id);
    state.challengeLevels = Object.assign({}, challengeLevels);
    state.upgrades = GAME_DATA.upgrades.filter(u => !u.id.startsWith('bi_rust_upg')).map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.filter(u => Math.log10(u.cost) <= ipLog).map(u => u.id);
    state.dimensions = [];
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i, name: DIMENSION_NAMES[i], bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
    state.pointsLog = new Decimal(10);
    state.startTime = currentSimTime;
    state.lastUpdate = currentSimTime;
    state.lastPrestigeTime = currentSimTime;
    state.lastCrunchTime = currentSimTime;
    Shop.buyDimension(0, 'max');
}

function measureEquilibriumRust(ipLog, challengeLevels) {
    initPostBIState(ipLog, challengeLevels, 0);
    let nanFound = false;
    for (let t = 0; t < 600; t += 1.0) {
        currentSimTime += 1000;
        gameLogic.produce(1.0);
        for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
        Shop.buyTick('max');
        GAME_DATA.upgrades.forEach(u => Shop.buyUpgrade(u, 'upg', 'pointsLog'));
        if (decGt(state.dimensions[0].countLog, -Infinity) && state.dimensions[7].bought >= 1) {
            const fac = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
            const nextSac = Decimal.mul(state.dimensions[0].countLog, fac);
            if (decGt(nextSac, state.sacrificeMultiplierLog.add(1.0))) Action.sacrifice();
        }
        if (isNaN(state.pointsLog.toNumber()) || isNaN(state.infinityPointsLog.toNumber())) {
            nanFound = true;
            break;
        }
    }
    return {
        rust: state.pointsLog.toNumber(),
        gain: Calc.getInfGainLog().toNumber(),
        endIp: state.infinityPointsLog.toNumber(),
        nanFound
    };
}

console.log('========================================================================');
console.log('  Phase 3b: Pre-Crystallization Pacing & Invariance Verification Suite');
console.log('========================================================================\n');

// --- Group 1: Sanctuary Invariance (R <= 308.25 & Pre-BI) ---
console.log('--- [Group 1] Sanctuary Invariance (R <= 308.25 & Pre-BI) ---');
{
    initPostBIState(6.5, {}, 0);
    state.isInfinityBroken = false;
    state.pointsLog = new Decimal(250);

    assert(Calc.getBrakeFactorB(new Decimal(100)).toNumber() === 1.0, 'getBrakeFactorB(100) === 1.0');
    assert(Calc.getBrakeFactorB(new Decimal(308.25)).toNumber() === 1.0, 'getBrakeFactorB(308.25) === 1.0');
    assert(Calc.applyPreCrystRustRateSoftcap(250) === 250, 'applyPreCrystRustRateSoftcap(250) untouched');
    assert(Calc.applyPreCrystRustRateSoftcap(308.25) === 308.25, 'applyPreCrystRustRateSoftcap(308.25) untouched');
    assert(Calc.applyPreCrystRustRateSoftcap(500) === 500, 'applyPreCrystRustRateSoftcap(500) untouched when !isInfinityBroken');

    state.isInfinityBroken = true;
    assert(Calc.applyPreCrystRustRateSoftcap(308.25) === 308.25, 'applyPreCrystRustRateSoftcap(308.25) untouched even after BI');
    assert(Calc.applyPreCrystRustRateSoftcap(1500) < 500, `applyPreCrystRustRateSoftcap(1500) compresses post-BI pre-cryst rate (got ${Calc.applyPreCrystRustRateSoftcap(1500).toFixed(2)})`);
}

// --- Group 2: Pre-Crystallization Post-BI Equilibrium Rust Curve ---
console.log('\n--- [Group 2] Equilibrium Rust Curve (crystCount === 0, 10-min push) ---');
{
    const icMid = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 3, 8: 2, 9: 0, 10: 0 };
    const icHigh = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5, 9: 3, 10: 2 };

    const targets = [
        { ip: 6.5,  min: 340, max: 440,  label: 'Phase 3 (IP=e6.5)' },
        { ip: 10.0, min: 460, max: 580,  label: 'Phase 4a (IP=e10)' },
        { ip: 15.0, min: 600, max: 750,  label: 'Phase 4b (IP=e15)' },
        { ip: 20.0, min: 760, max: 890,  label: 'Phase 5a (IP=e20)' },
        { ip: 25.0, min: 925, max: 1050, label: 'Phase 5b (IP=e25, Cryst Unlock)' }
    ];

    let prevMid = 0;
    let prevHigh = 0;

    for (const t of targets) {
        const m = measureEquilibriumRust(t.ip, icMid);
        const h = measureEquilibriumRust(t.ip, icHigh);

        assert(!m.nanFound && !h.nanFound, `${t.label}: zero NaNs`);
        assert(m.rust >= t.min && m.rust <= t.max, `${t.label} Mid-IC Rust in [${t.min}, ${t.max}] (got e${m.rust.toFixed(1)})`);
        assert(h.rust >= t.min && h.rust <= t.max, `${t.label} High-IC Rust in [${t.min}, ${t.max}] (got e${h.rust.toFixed(1)})`);
        assert(h.rust > m.rust, `${t.label}: High-IC (e${h.rust.toFixed(1)}) > Mid-IC (e${m.rust.toFixed(1)})`);
        if (t.ip < 25.0) {
            assert(h.rust < 924.75, `${t.label}: High-IC cannot prematurely reach e924.75 (got e${h.rust.toFixed(1)})`);
        } else {
            assert(m.rust >= 924.75 && h.rust >= 924.75, `${t.label}: Both Mid-IC & High-IC unlock First Crystallization (>= e924.75)`);
        }
        assert(m.rust > prevMid && h.rust > prevHigh, `${t.label}: strictly monotonic growth with IP`);
        prevMid = m.rust;
        prevHigh = h.rust;
    }
}

// --- Group 3: Full BI (1e6 IP) -> First Crystallization (e924.75) Time Simulation ---
console.log('\n--- [Group 3] Full BI (1e6 IP) -> First Crystallization Time Simulation ---');
{
    const icMid = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 3, 8: 2, 9: 0, 10: 0 };
    const icHigh = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5, 9: 3, 10: 2 };

    let totalSec = 0;
    let totalSecFastPassive = 0;
    let reachedCryst = false;
    let unlockIp = null;
    let anyNaN = false;
    const dIp = 0.5;

    for (let ip = 6.0; ip < 26.5; ip += dIp) {
        const ic = ip < 8 ? icMid
            : ip < 12 ? { 1: 5, 2: 4, 3: 4, 4: 4, 5: 4, 6: 3, 7: 4, 8: 3, 9: 1, 10: 0 }
            : ip < 16 ? { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 4, 7: 5, 8: 4, 9: 2, 10: 1 }
            : icHigh;
        const eq = measureEquilibriumRust(ip, ic);
        if (eq.nanFound || !Number.isFinite(eq.rust) || !Number.isFinite(eq.gain)) {
            anyNaN = true;
            break;
        }
        if (eq.rust >= 924.75) {
            reachedCryst = true;
            unlockIp = ip;
            break;
        }
        // Pre-1e12 IP: periodic Big Crunch (~60s cycle); Post-1e12 IP: passive_crunch (0.1x/s base, 0.3x/s with ach_84)
        const ipsLogBase = ip < 12.0 ? (eq.gain - Math.log10(60)) : (eq.gain - 1.0);
        const ipsLogAch84 = ip < 12.0 ? (eq.gain - Math.log10(60)) : (eq.gain + Math.log10(0.3));
        totalSec += (Math.pow(10, dIp) - 1) * Math.pow(10, ip - ipsLogBase);
        totalSecFastPassive += (Math.pow(10, dIp) - 1) * Math.pow(10, ip - ipsLogAch84);
    }

    const totalHours = totalSec / 3600;
    const fastHours = totalSecFastPassive / 3600;

    assert(!anyNaN, 'Full BI -> First Crystallization simulation produced 0 NaNs');
    assert(reachedCryst, `First Crystallization (e924.75) reached at IP=e${unlockIp !== null ? unlockIp.toFixed(1) : 'N/A'}`);
    assert(totalHours >= 120 && totalHours <= 336, `Simulated BI -> First Crystallization time within [120h, 336h] (got ${totalHours.toFixed(2)}h = ${(totalHours / 24).toFixed(2)} days)`);
    assert(fastHours >= 120 && fastHours <= 336, `Simulated BI -> First Crystallization (with ach_84 0.3x passive IP) within [120h, 336h] (got ${fastHours.toFixed(2)}h = ${(fastHours / 24).toFixed(2)} days)`);
}

// --- Group 4: Post-Crystallization Invariance & Progressive Softcap Release ---
console.log('\n--- [Group 4] Post-Crystallization Invariance & Progressive Softcap Release ---');
{
    // Progressive relaxation: crystCount === 1 is strictly looser than crystCount === 0
    initPostBIState(15.0, { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 }, 0);
    const rateC0 = Calc.applyPreCrystRustRateSoftcap(1500);
    initPostBIState(15.0, { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 }, 1);
    const rateC1 = Calc.applyPreCrystRustRateSoftcap(1500);
    assert(rateC1 > rateC0, `Post-Crystallization (cryst=1) softcap is looser than cryst=0 (${rateC1.toFixed(1)} > ${rateC0.toFixed(1)})`);

    // Full release at crystCount >= 20
    initPostBIState(15.0, { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 }, 20);
    state.pointsLog = new Decimal(925);

    const bPost = Calc.getBrakeFactorB(state.pointsLog).toNumber();
    assert(Math.abs(bPost - (1.0 - (925 - 308.25) * 0.000036)) < 1e-6, `Post-Crystallization getBrakeFactorB(925) unchanged (got ${bPost.toFixed(6)})`);
    assert(Calc.applyPreCrystRustRateSoftcap(1500) === 1500, 'Post-Crystallization (cryst>=20) applyPreCrystRustRateSoftcap(1500) is a no-op (returns 1500)');
    assert(Calc.applyPreCrystRustRateSoftcap(50000) === 50000, 'Post-Crystallization (cryst>=20) applyPreCrystRustRateSoftcap(50000) is a no-op (returns 50000)');

    // Verify getInfGainLog at crystCount >= 1 uses original log-power scaling, not pre-cryst linear scaling
    const postGain = Calc.getInfGainLog().toNumber();
    assert(Number.isFinite(postGain) && postGain > 0 && postGain < 15, `Post-Crystallization getInfGainLog(R=925, no Hematite) uses original formula (got e${postGain.toFixed(2)})`);
}

console.log('\n========================================================================');
console.log(`RESULTS: ${passCount} / ${passCount + failCount} PASSED (${((passCount / (passCount + failCount)) * 100).toFixed(1)}%)`);
console.log('========================================================================');

if (failCount > 0) {
    process.exit(1);
}
