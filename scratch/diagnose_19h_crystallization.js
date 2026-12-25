/**
 * scratch/diagnose_19h_crystallization.js
 *
 * Phase 3a: Quantitative Diagnosis of the 19-Hour Crystallization Pacing Issue
 * - Part 1: Full fresh-start progression (t=0 -> e25 -> e308.25 -> BI 1e6 IP -> e500 -> e700 -> e924.75)
 * - Part 2: Post-BI Microscopic Dissection across IP levels (e6.58, e10, e15, e20, e25) & IC configurations
 * - Part 3: Quantitative Sensitivity Check for Pre-Crystallization Brake B (crystCount === 0, R > 308.25)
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
global.domElements = domElements;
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
    applyUIMode: () => {},
    updateDebugVisibility: () => {},
    updateModeContext: () => {},
    updateAutobuyerUI: () => {},
    updateAchievementUI: () => {},
    updateStatUI: () => {},
    updateHistoryUI: () => {},
    updateMilestoneUI: () => {},
    updateChallengeUI: () => {},
    updateDashboardSlot: () => {},
    updatePermanentSidebar: () => {},
    updateMobileSubNav: () => {},
    update: () => {},
    showToast: () => {},
    flashScreen: () => {}
};

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function formatTime(sec) {
    if (sec === null || sec === undefined) return 'UNREACHED';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return `${h}h ${m}m ${s}s (${(sec / 3600).toFixed(2)}h)`;
}

function initFreshState() {
    const s = stateManager.createInitialState();
    window.state = s;
    global.state = s;
    state = s;
    state.version = "0.1.6.09";
    state.pointsLog = new Decimal(1);
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(-Infinity);
    state.eternityPointsLog = new Decimal(-Infinity);
    state.pendingPointsLog = new Decimal(-Infinity);
    state.dimensions = [];
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i,
            name: DIMENSION_NAMES[i],
            bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
    state.startTime = currentSimTime;
    state.lastUpdate = currentSimTime;
    state.lastPrestigeTime = currentSimTime;
    state.lastCrunchTime = currentSimTime;
    state.lastEternityTime = currentSimTime;
    state.challengeStartTime = currentSimTime;
    if (gameLogic.autobuyerLastRuns) gameLogic.autobuyerLastRuns = {};
}

// ============================================================================
// PART 1: Full Fresh Start Simulation (Active + Idle, matches real player)
// ============================================================================
function runFreshStartSim(maxHours = 30) {
    currentSimTime = 1700000000000;
    initFreshState();

    const maxSec = maxHours * 3600;
    const milestones = { e25: null, e308: null, bi: null, e400: null, e500: null, e700: null, e924: null };
    let nanDetected = false;
    let t = 0;
    let chTimer = 0;
    const icLastFail = {};
    const icQueue = [];
    for (let lvl = 1; lvl <= 5; lvl++) {
        for (let ch = 1; ch <= 8; ch++) icQueue.push({ ch, lvl });
    }

    console.log(`\n================================================================`);
    console.log(`PART 1: Fresh Start (t=0) -> e25 -> e308 -> BI -> e924.75`);
    console.log(`================================================================`);

    let step = 0;
    while (t < maxSec) {
        let dt = 2.0;
        if (t < 300) dt = 0.5;
        else if (state.activeChallenge) dt = 1.0;
        else if (state.isInfinityBroken) dt = 1.0;
        else if (state.infinityCount >= 1) dt = 5.0;

        t += dt;
        currentSimTime += dt * 1000;
        state.totalRealTime += dt;
        state.totalGameTime += dt;
        state.prestigeRealTime += dt;
        state.prestigeGameTime += dt;
        state.infinityRealTime += dt;
        state.infinityGameTime += dt;
        step++;

        // Active clicking before first BC (10 clicks/s, matching progression_benchmark_fast.js)
        if (state.infinityCount === 0 || state.activeChallenge) {
            const clickPow = Calc.getClickPowerLog().add(Math.log10(10 * dt));
            if (decGt(Decimal.sub(state.pointsLog, clickPow), 14)) {
                state.pendingPointsLog = addLog(state.pendingPointsLog, clickPow);
            } else {
                state.pointsLog = addLog(state.pointsLog, clickPow);
            }
            state.totalClicks += Math.floor(10 * dt);
        }

        gameLogic.produce(dt);
        if (step % 5 === 0) gameLogic.checkMilestones();

        const pVal = state.pointsLog.toNumber();
        const ipVal = state.infinityPointsLog.toNumber();
        if (isNaN(pVal) || isNaN(ipVal)) {
            nanDetected = true;
            break;
        }

        if (milestones.e25 === null && pVal >= 25) {
            milestones.e25 = t;
            console.log(`  [Milestone] e25 (First Prestige): ${formatTime(t)} | Pre=${state.prestigeCount}`);
        }
        if (milestones.e308 === null && pVal >= 308.25) {
            milestones.e308 = t;
            console.log(`  [Milestone] e308.25 (First BC):   ${formatTime(t)} | Pre=${state.prestigeCount} | Ach=${state.achievements.length}`);
        }
        if (milestones.bi === null && state.isInfinityBroken) {
            milestones.bi = t;
            console.log(`  [Milestone] Break Infinity:       ${formatTime(t)} | BC=${state.infinityCount} | IP=e${ipVal.toFixed(2)} | ICs=${JSON.stringify(state.challengeLevels)}`);
        }
        if (state.isInfinityBroken) {
            if (milestones.e400 === null && pVal >= 400) { milestones.e400 = t; console.log(`  [Milestone] e400 Rust:            ${formatTime(t)} (+${(t - milestones.bi).toFixed(0)}s post-BI)`); }
            if (milestones.e500 === null && pVal >= 500) { milestones.e500 = t; console.log(`  [Milestone] e500 Rust:            ${formatTime(t)} (+${(t - milestones.bi).toFixed(0)}s post-BI)`); }
            if (milestones.e700 === null && pVal >= 700) { milestones.e700 = t; console.log(`  [Milestone] e700 Rust:            ${formatTime(t)} (+${(t - milestones.bi).toFixed(0)}s post-BI)`); }
            if (milestones.e924 === null && pVal >= 924.75) {
                milestones.e924 = t;
                console.log(`  [Milestone] e924.75 (1st Cryst):  ${formatTime(t)} (+${(t - milestones.bi).toFixed(0)}s post-BI) | IP=e${ipVal.toFixed(2)} | Dims=[${state.dimensions.map(d=>d.bought).join(',')}]`);
                break;
            }
        }

        // Challenge completion
        if (state.activeChallenge) {
            chTimer += dt;
            const chId = state.activeChallenge;
            const curLvl = state.challengeLevels[chId] || 0;
            const goal = gameLogic.getChallengeGoalLog(chId);
            if (pVal >= goal - 1e-12) {
                state.challengeLevels[chId] = curLvl + 1;
                state.activeChallenge = null;
                gameLogic.applyReset('infinity', true, false);
                chTimer = 0;
            } else if (chTimer > 120) {
                icLastFail[`${chId}_${curLvl + 1}`] = t;
                state.activeChallenge = null;
                gameLogic.applyReset('infinity', true, false);
                chTimer = 0;
            }
        }

        // Buy dims, tick, upgrades
        for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
        Shop.buyTick('max');
        GAME_DATA.upgrades.forEach(u => Shop.buyUpgrade(u, 'upg', 'pointsLog'));

        if (state.infinityCount >= 1) {
            for (let i = 1; i <= 8; i++) state.autobuyers[`d${i}`] = true;
            state.autobuyers.tick = true;
            GAME_DATA.infinityUpgrades.forEach(u => Shop.buyUpgrade(u, 'inf', 'infinityPointsLog'));
            if (!state.isInfinityBroken && decGte(state.infinityPointsLog, Action.getBreakInfinityCostLog())) {
                Action.breakInfinity();
            }
        }

        // Prestige (pre-BI)
        if (!state.isInfinityBroken && pVal >= 20 && !state.activeChallenge) {
            const gain = gameLogic.getPrestigeGainLog();
            let doPre = false;
            if (state.prestigePointsLog.toNumber() === -Infinity && decGte(gain, 0.5)) doPre = true;
            else if (state.prestigeCount < 20 && decGte(gain, 0) && (currentSimTime - state.lastPrestigeTime >= 30000)) doPre = true;
            else if (decGt(gain, state.prestigePointsLog.add(1.0))) doPre = true;
            if (doPre) {
                state.prestigePointsLog = addLog(state.prestigePointsLog, gain);
                gameLogic.applyReset('prestige', false, false);
            }
        }

        // Sacrifice
        if (decGt(state.dimensions[0].countLog, -Infinity) && state.dimensions[7].bought >= 1) {
            const fac = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
            const nextSac = Decimal.mul(state.dimensions[0].countLog, fac);
            if (decGt(nextSac, state.sacrificeMultiplierLog.add(2.0)) && (currentSimTime - state.lastPrestigeTime >= 15000)) {
                Action.sacrifice();
            }
        }

        // Crunch pre-BI
        if (!state.isInfinityBroken && pVal >= 308.25 && !state.activeChallenge) {
            const gain = gameLogic.getInfGainLog();
            state.infinityPointsLog = addLog(state.infinityPointsLog, gain);
            gameLogic.applyReset('infinity', false, false);
        }

        // Enter pre-BI ICs (Lv.1-5)
        if (state.infinityCount >= 5 && !state.activeChallenge && !state.isInfinityBroken && step % 5 === 0) {
            for (const item of icQueue) {
                const curLvl = state.challengeLevels[item.ch] || 0;
                if (curLvl >= item.lvl) continue;
                const key = `${item.ch}_${item.lvl}`;
                if (icLastFail[key] && (t - icLastFail[key] < 1200)) continue;
                const goal = gameLogic.getChallengeGoalLog(item.ch);
                if (goal > 308.25) continue;
                if (item.lvl >= 2 && ipVal < item.lvl * 0.8) continue;
                state.activeChallenge = item.ch;
                gameLogic.applyReset('infinity', true, false);
                chTimer = 0;
                break;
            }
        }
    }

    console.log(`  --- End State: t=${formatTime(t)} | Rust=e${state.pointsLog.toNumber().toFixed(2)} | IP=e${state.infinityPointsLog.toNumber().toFixed(2)} | BC=${state.infinityCount} | NaN=${nanDetected}`);
    return milestones;
}

// ============================================================================
// PART 2 & 3: Equilibrium Rust across IP levels (Current vs Candidate Brake B)
// ============================================================================
function measureEquilibriumRust(ipLog, challengeLevels, customBrakeFn = null) {
    const origCalcBrake = Calc.getBrakeFactorB;
    const origGLBrake = gameLogic.getBrakeFactorB;
    if (customBrakeFn) {
        Calc.getBrakeFactorB = customBrakeFn;
        gameLogic.getBrakeFactorB = customBrakeFn;
    }

    currentSimTime = 1700000000000;
    initFreshState();
    state.isInfinityBroken = true;
    state.infinityCount = Math.max(50, Math.floor(ipLog * 15));
    state.totalInfinityCount = state.infinityCount;
    state.prestigeCount = 200;
    state.totalPrestigeCount = 200;
    state.prestigePointsLog = new Decimal(25);
    state.infinityPointsLog = new Decimal(ipLog);
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.filter(m => m.goal <= state.infinityCount).map(m => m.id);
    state.achievements = GAME_DATA.achievements.slice(0, 55).map(a => a.id);
    state.challengeLevels = challengeLevels;
    state.upgrades = GAME_DATA.upgrades.filter(u => !u.id.startsWith('bi_rust_upg')).map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.filter(u => Math.log10(u.cost) <= ipLog).map(u => u.id);
    state.pointsLog = new Decimal(10);
    Shop.buyDimension(0, 'max');

    // Run 10 minutes (600s) to reach steady-state equilibrium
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
    }

    const res = {
        rust: state.pointsLog.toNumber(),
        infGain: Calc.getInfGainLog().toNumber(),
        tick: state.tickReductionCount,
        sac: state.sacrificeMultiplierLog.toNumber(),
        B: Calc.getBrakeFactorB(state.pointsLog).toNumber()
    };

    Calc.getBrakeFactorB = origCalcBrake;
    gameLogic.getBrakeFactorB = origGLBrake;
    return res;
}

// Run Part 2 & Part 3 (fast sweep)

console.log(`\n================================================================`);
console.log(`PART 2: Equilibrium Rust (10 min push) vs IP Level (CURRENT CODE)`);
console.log(`================================================================`);
const icMid = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 3, 8: 2, 9: 0, 10: 0 };
const icHigh = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5, 9: 3, 10: 2 };
const ipLevels = [6.5, 10, 15, 20, 25];

console.log(`| IP (log10) | Mid ICs (IC5=3,IC7=3) | High ICs (IC5=5,IC7=5) | Spec Target Rust |`);
console.log(`| :---: | :---: | :---: | :---: |`);
for (const ip of ipLevels) {
    const rMid = measureEquilibriumRust(ip, icMid);
    const rHigh = measureEquilibriumRust(ip, icHigh);
    const target = ip <= 7 ? 'e308 - e400' : (ip <= 15 ? 'e400 - e700' : 'e700 - e925');
    console.log(`| e${ip.toFixed(1).padEnd(4)} | e${rMid.rust.toFixed(1).padEnd(6)} (gain:e${rMid.infGain.toFixed(1)}) | e${rHigh.rust.toFixed(1).padEnd(6)} (gain:e${rHigh.infGain.toFixed(1)}) | ${target} |`);
}

console.log(`\n================================================================`);
console.log(`PART 3: Candidate Pre-Crystallization Brake B Sweep (crystCount===0)`);
console.log(`================================================================`);
// Test candidate: for crystCount === 0 and R > 308.25, B = max(minB, 1.0 - (R - 308.25) * slope)
// Note: when crystCount >= 1, original getBrakeFactorB is used -> Post-Crystallization 100% intact!
const candidates = [
    { name: 'Slope 0.00050 (min 0.40)', fn: (logR) => { const R = typeof logR === 'object' ? logR.toNumber() : Number(logR); if (R <= 308.25) return new Decimal(1); return new Decimal(Math.max(0.40, 1.0 - (R - 308.25) * 0.00050)); } },
    { name: 'Slope 0.00080 (min 0.30)', fn: (logR) => { const R = typeof logR === 'object' ? logR.toNumber() : Number(logR); if (R <= 308.25) return new Decimal(1); return new Decimal(Math.max(0.30, 1.0 - (R - 308.25) * 0.00080)); } },
    { name: 'Slope 0.00120 (min 0.25)', fn: (logR) => { const R = typeof logR === 'object' ? logR.toNumber() : Number(logR); if (R <= 308.25) return new Decimal(1); return new Decimal(Math.max(0.25, 1.0 - (R - 308.25) * 0.00120)); } },
    { name: 'Power Brake: 1/(1+((R-308)/250)^1.2)', fn: (logR) => { const R = typeof logR === 'object' ? logR.toNumber() : Number(logR); if (R <= 308.25) return new Decimal(1); return new Decimal(1.0 / (1.0 + Math.pow((R - 308.25) / 250, 1.2))); } },
];

for (const cand of candidates) {
    console.log(`\nCandidate: ${cand.name}`);
    for (const ip of ipLevels) {
        const rHigh = measureEquilibriumRust(ip, icHigh, cand.fn);
        console.log(`  IP=e${ip.toFixed(1).padEnd(4)} -> Rust=e${rHigh.rust.toFixed(1).padEnd(6)} | B=${rHigh.B.toFixed(3)} | IPGain=e${rHigh.infGain.toFixed(1)}`);
    }
}
