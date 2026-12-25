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

const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function initGame() {
    window.state = stateManager.createInitialState();
    state.autobuyers = {
        d1: true, d2: true, d3: true, d4: true,
        d5: true, d6: true, d7: true, d8: true,
        tick: true, crunch: true, prestige: true,
        crunchSettings: { mode: 'fixed', value: '308.25', peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) }
    };
    
    // Dimension initialization
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i,
            countLog: new Decimal(-Infinity),
            bought: 0,
            baseProduction: i === 0 ? 1.0 : 0.05,
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i]))
        });
    }
}

initGame();

let elapsedGameTime = 0;
let dt = 0.1;
let steps = 0;
const maxSteps = 5000000;

console.log("Starting quick progression simulation...");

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
    
    // Click simulation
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
    
    // Produce
    gameLogic.produce(dt);
    gameLogic.checkMilestones();
    
    // Buy dimensions
    for (let i = 0; i < 8; i++) {
        Shop.buyDimension(i, 'max');
    }
    Shop.buyTick('max');
    
    // Buy upgrades
    GAME_DATA.upgrades.forEach(u => {
        if (!state.upgrades.includes(u.id)) {
            Shop.buyUpgrade(u, 'upg', 'pointsLog');
        }
    });
    
    // Buy infinity upgrades
    if (state.infinityCount > 0) {
        GAME_DATA.infinityUpgrades.forEach(u => {
            if (!state.infinityUpgrades.includes(u.id)) {
                Shop.buyUpgrade(u, 'inf_upg', 'infinityPointsLog');
            }
        });
        Action.breakInfinity();
    }
    
    // Prestige decision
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
            Action.applyReset('prestige', false, false, Date.now());
        }
    }
    
    // Crunch decision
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
                Action.applyReset('infinity', false, false, Date.now());
            }
        }
    }
    
    // Adjust step size
    if (state.infinityCount > 0) {
        dt = 1.0;
    }
    
    // Print diagnostic every 10,000 steps
    if (steps % 10000 === 0) {
        const currentIPGain = Calc.getInfGainLog();
        const formattedIP = state.infinityPointsLog.toString() === "-Infinity" ? "0.00" : state.infinityPointsLog.toFixed(2);
        const formattedPendingIP = currentIPGain.toString() === "-Infinity" ? "0.00" : currentIPGain.toFixed(2);
        const formattedPP = state.prestigePointsLog.toString() === "-Infinity" ? "0.00" : state.prestigePointsLog.toFixed(2);
        const t1Count = state.dimensions[0] ? state.dimensions[0].countLog.toFixed(2) : "-Infinity";
        const t8Count = state.dimensions[7] ? state.dimensions[7].countLog.toFixed(2) : "-Infinity";
        const t8Mult = state.dimensions[7] ? Calc.getDimMultLog(7).toFixed(2) : "0.00";
        console.log(`Step: ${steps} | GameTime: ${(elapsedGameTime/3600).toFixed(2)}h | Points: ${state.pointsLog.toFixed(2)} | IP: ${formattedIP} | Gain: ${formattedPendingIP} | PP: ${formattedPP} | T1: ${t1Count} | T8: ${t8Count} | T8MultLog: ${t8Mult} | InfUpgrades: [${state.infinityUpgrades.join(',')}]`);
    }
}

console.log("Quick progression check finished.");
