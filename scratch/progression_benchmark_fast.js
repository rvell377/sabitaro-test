const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
const windowMock = {
    location: { reload: () => {} },
    localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
    },
    confirm: () => true,
    alert: () => {},
};
global.window = global;
const domElements = {};
global.document = {
    getElementById: (id) => {
        if (!domElements[id]) {
            domElements[id] = { textContent: '', style: {}, classList: { add: () => {}, remove: () => {}, toggle: () => {} } };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = { classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false } };
global.domElements = domElements;
global.localStorage = windowMock.localStorage;
global.confirm = windowMock.confirm;
global.alert = windowMock.alert;
global.location = windowMock.location;

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

let virtualNow = Date.now();
Date.now = () => virtualNow;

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
loadScript('../data/database.js');
loadScript('../core/state_manager.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../logic/challenge_logic.js');

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function initGame() {
    window.state = stateManager.createInitialState();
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
    state.lastUpdate = Date.now();
    state.autobuyers = {
        d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true,
        tick: true, crunch: true, prestige: true,
        crunchSettings: { mode: 'fixed', value: '308.25', peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) }
    };
}

initGame();

global.uiManager = {
    showToast: () => {},
    flashScreen: () => {},
    updateAutobuyerUI: () => {},
    updateChallengeUI: () => {},
    update: () => {}
};

console.log("Starting progression simulation benchmark (Fast simulation, dt=10s post-Infinity)...");

let elapsedGameTime = 0; // seconds

// Trackers
let reachedM1 = false; // Prestige 1
let reachedM2 = false; // Infinity 1
let reachedM3 = false; // Rust ee4
let reachedM4 = false; // IP 1e25

// Simple print formatter
function formatTime(s) {
    if (s < 60) return `${s.toFixed(1)}秒`;
    if (s < 3600) return `${(s/60).toFixed(2)}分`;
    return `${(s/3600).toFixed(2)}時間`;
}

let dt = 0.1;
let steps = 0;
const maxSteps = 10000000;

while (steps < maxSteps) {
    steps++;
    elapsedGameTime += dt;
    virtualNow += dt * 1000;
    
    // update stats
    state.totalRealTime += dt;
    state.totalGameTime += dt;
    state.prestigeRealTime += dt;
    state.prestigeGameTime += dt;
    state.infinityRealTime += dt;
    state.infinityGameTime += dt;
    
    // 1. Simulate Active Clicking (10 clicks per second)
    const clicks = dt * 10;
    if (clicks > 0) {
        const clickPowerLog = Calc.getClickPowerLog().add(Math.log10(clicks));
        if (decGt(Decimal.sub(state.pointsLog, clickPowerLog), 14)) {
            state.pendingPointsLog = addLog(state.pendingPointsLog, clickPowerLog);
        } else {
            state.pointsLog = addLog(state.pointsLog, clickPowerLog);
        }
        state.clickCount += clicks;
    }
    
    // 2. Produce
    gameLogic.produce(dt);
    gameLogic.checkMilestones();
    
    // 3. Auto buy dimensions and Ticks
    for (let i = 0; i < 8; i++) {
        Shop.buyDimension(i, 'max');
    }
    Shop.buyTick('max');
    
    // 4. Auto buy upgrades
    GAME_DATA.upgrades.forEach(u => {
        if (!state.upgrades.includes(u.id)) {
            Shop.buyUpgrade(u, 'upg', 'pointsLog');
        }
    });
    
    // 5. Auto buy infinity upgrades
    if (state.infinityCount > 0) {
        GAME_DATA.infinityUpgrades.forEach(u => {
            if (!state.infinityUpgrades.includes(u.id)) {
                Shop.buyUpgrade(u, 'inf_upg', 'infinityPointsLog');
            }
        });
        Action.breakInfinity();
    }
    
    // 6. Sacrifice decision
    const nextSac = (decGt(state.dimensions[0].countLog, -Infinity)) ? Decimal.mul(state.dimensions[0].countLog, 0.2) : new Decimal(0);
    if (decGt(nextSac, state.sacrificeMultiplierLog.add(1.0))) {
        Action.sacrifice();
    }
    
    // 7. Prestige decision
    const pGain = Calc.getPrestigeGainLog();
    if (pGain.gt(0)) {
        let shouldPrestige = false;
        if (state.prestigePointsLog.toString() === "-Infinity" || decLt(state.prestigePointsLog, 0)) {
            shouldPrestige = true;
        } else {
            const diff = pGain.sub(state.prestigePointsLog);
            if (state.isInfinityBroken) {
                // Post-break infinity: only prestige if we get a significant gain to avoid resetting T5-T8 too often
                if (diff.gte(0.5)) {
                    shouldPrestige = true;
                }
            } else {
                // Pre-break infinity logic
                if (diff.gte(0.4) || (state.prestigeRealTime >= 45 && diff.gte(0.1))) {
                    shouldPrestige = true;
                }
                const targetPreCount = state.totalPrestigeCount < 80 ? 80 : 20;
                if (!shouldPrestige && state.prestigeCount < targetPreCount && state.prestigeRealTime >= 30) {
                    shouldPrestige = true;
                }
            }
        }
        if (shouldPrestige) {
            state.prestigePointsLog = addLog(state.prestigePointsLog, pGain);
            Action.applyReset('prestige', false, false, virtualNow);
        }
    }
    
    // 8. Crunch decision
    if (decGte(state.pointsLog, 308.25)) {
        const iGain = Calc.getInfGainLog();
        if (decGte(iGain, 0.0)) {
            let shouldCrunch = false;
            if (!state.isInfinityBroken) {
                shouldCrunch = true;
            } else {
                if (state.infinityPointsLog.toString() === "-Infinity" || decLt(state.infinityPointsLog, 0)) {
                    shouldCrunch = true;
                } else {
                    const diff = iGain.sub(state.infinityPointsLog);
                    // Smart Crunch: push deep to get 10x IP (diff >= 1.0)
                    if (diff.gte(1.0)) {
                        shouldCrunch = true;
                    }
                    // Fallback to prevent deadlock: crunch for at least 0.001% IP (diff >= -5.0) after 30s
                    if (!shouldCrunch && state.infinityRealTime >= 30 && diff.gte(-5.0)) {
                        shouldCrunch = true;
                    }
                }
            }
            if (shouldCrunch) {
                state.infinityPointsLog = addLog(state.infinityPointsLog, iGain);
                Action.applyReset('infinity', false, false, virtualNow);
            }
        }
    }
    
    // Dynamically adjust step size to speed up simulation after infinity
    if (state.infinityCount > 0) {
        dt = 10.0; // 10 seconds per step post-Infinity
    }
    
    // Milestone Check
    if (!reachedM1 && state.prestigeCount >= 1) {
        reachedM1 = true;
        console.log(`[M1] 初回プレステージ到達: ${formatTime(elapsedGameTime)} (PointsLog: ${state.pointsLog.toFixed(2)}, PP: ${state.prestigePointsLog.toFixed(2)})`);
    }
    if (!reachedM2 && state.infinityCount >= 1) {
        reachedM2 = true;
        console.log(`[M2] 初回インフィニティ到達: ${formatTime(elapsedGameTime)} (PointsLog: ${state.pointsLog.toFixed(2)}, IP: ${state.infinityPointsLog.toFixed(2)})`);
    }
    if (!reachedM3 && decGte(state.pointsLog, 10000)) {
        reachedM3 = true;
        console.log(`[M3] 錆 ee4（10,000桁）到達: ${formatTime(elapsedGameTime)} (IP: ${state.infinityPointsLog.toFixed(2)})`);
    }
    
    const currentIPGain = Calc.getInfGainLog();
    if (!reachedM4 && decGte(currentIPGain, 25.0)) {
        reachedM4 = true;
        console.log(`[M4] 獲得 IP 1e25 到達: ${formatTime(elapsedGameTime)} (PointsLog: ${state.pointsLog.toFixed(2)}, IP Gain: ${currentIPGain.toFixed(2)})`);
        break; 
    }
    
    if (steps % 10000 === 0) {
        const currentIPGain = Calc.getInfGainLog();
        const formattedIP = state.infinityPointsLog.toString() === "-Infinity" ? "0.00" : state.infinityPointsLog.toFixed(2);
        const formattedPendingIP = currentIPGain.toString() === "-Infinity" ? "0.00" : currentIPGain.toFixed(2);
        const formattedPP = state.prestigePointsLog.toString() === "-Infinity" ? "0.00" : state.prestigePointsLog.toFixed(2);
        console.log(`Step: ${steps} | GameTime: ${(elapsedGameTime/3600).toFixed(2)}h | Points: ${state.pointsLog.toFixed(2)} | IP: ${formattedIP} | Gain: ${formattedPendingIP} | PP: ${formattedPP}`);
    }
}

console.log("Benchmark complete.");
