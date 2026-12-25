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
const maxSteps = 300000; // 300k steps

while (steps < maxSteps) {
    steps++;
    elapsedGameTime += dt;
    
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
            if (diff.gte(0.4) || (state.prestigeRealTime >= 45 && diff.gte(0.1))) {
                shouldPrestige = true;
            }
            // 追加：80回未満でスタックしている場合は、PP増加が少なくても強制的に転生して回数を稼ぐ
            if (!shouldPrestige && state.prestigeCount < 80 && state.prestigeRealTime >= 30) {
                shouldPrestige = true;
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
                const diff = iGain.sub(state.infinityPointsLog);
                if (diff.gte(0.4) || (state.infinityRealTime >= 45 && diff.gte(0.1))) {
                    shouldCrunch = true;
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
    
    // Print diagnostic every 25,000 steps after first infinity
    if (state.infinityCount > 0 && steps % 5000 === 0) {
        console.log(`Step: ${steps} | GameTime: ${(elapsedGameTime/3600).toFixed(2)}h | PointsLog: ${state.pointsLog.toFixed(2)} | IP: ${state.infinityPointsLog.toFixed(2)} | InfinityCount: ${state.infinityCount} | PrestigeCount: ${state.prestigeCount}`);
    }
}
