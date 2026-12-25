/**
 * Search for IC 2 Parameters
 * File: scratch/qa_ic2_find_params.js
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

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
            domElements[id] = {
                textContent: '',
                style: {},
                classList: { add: () => {}, remove: () => {}, toggle: () => {} },
                setAttribute: () => {},
                removeAttribute: () => {}
            };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = {
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {},
    removeAttribute: () => {}
};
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
    vm.runInThisContext(code);
};

loadScript('../core/math_utils.js');
loadScript('../core/security_utils.js');
loadScript('../core/state_migrations.js');
loadScript('../data/database.js');
loadScript('../core/state_manager.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../logic/challenge_logic.js');
loadScript('../logic/autobuyer_logic.js');

global.uiManager = {
    elements: {}, applyUIMode: () => {}, updateDebugVisibility: () => {}, updateModeContext: () => {}, updateAutobuyerUI: () => {}, updateAchievementUI: () => {}, updateStatUI: () => {}, updateHistoryUI: () => {}, updateMilestoneUI: () => {}, updateChallengeUI: () => {}, updateDashboardSlot: () => {}, updatePermanentSidebar: () => {}, updateMobileSubNav: () => {}, update: () => {}, showToast: () => {}
};

const originalDateNow = Date.now;
let currentSimTime = originalDateNow();
Date.now = () => currentSimTime;

const originalRunAutobuyers = gameLogic.runAutobuyers;
gameLogic.runAutobuyers = function(buyQuantity, currentTime) {
    if (currentTime) {
        currentSimTime = currentTime;
    }
    return originalRunAutobuyers.apply(this, arguments);
};

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

// Setup a near-limit Pre-BI state (IP = e6, prestige disabled to prevent decay accumulation from resets)
function setupMaxPreBIState() {
    state.version = "0.1.6.00";
    state.pointsLog = new Decimal(1);
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(6.0); // 1e6 IP
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = false;
    state.isEternityBroken = false;
    state.totalClicks = 50000;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 200;
    state.infinityCount = 100;
    state.eternalCount = 0;
    state.activeChallenge = 2;
    state.challengesCompleted = [];
    state.challengeLevels = { 1: 5, 2: 4 }; // Lv 5
    
    state.upgrades = GAME_DATA.upgrades.filter(u => u.cost <= 1e100).map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.filter(u => u.cost <= 1e6).map(u => u.id);
    state.achievements = GAME_DATA.achievements.filter(a => !a.id.startsWith('et_') && !a.id.startsWith('ach_10') && !a.id.includes('break')).slice(0, 25).map(a => a.id);
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.filter(m => m.goal <= 100).map(m => m.id);
    state.tickCostLog = new Decimal(3);
    state.tickReductionCount = 0;
    state.sacrificeMultiplierLog = new Decimal(0);
    
    state.totalRealTime = 0;
    state.totalGameTime = 0;
    state.prestigeRealTime = 0;
    state.prestigeGameTime = 0;
    state.infinityRealTime = 0;
    state.infinityGameTime = 0;
    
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

    state.autobuyers = {
        d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true,
        tick: true, crunch: false, sacrifice: true, prestige: false
    };
    
    currentSimTime = Date.now();
    state.lastUpdate = currentSimTime;
    state.startTime = currentSimTime;
    state.lastPrestigeTime = currentSimTime;
    state.lastCrunchTime = currentSimTime;
    state.challengeStartTime = currentSimTime;
}

// Setup max pre-crystallization state (IP = e12)
function setupMaxPreCrystState() {
    state.version = "0.1.6.00";
    state.pointsLog = new Decimal(1);
    state.prestigePointsLog = new Decimal(150);
    state.infinityPointsLog = new Decimal(12); // e12 IP
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = true;
    state.isEternityBroken = false;
    state.totalClicks = 100000;
    state.prestigeCount = 10000;
    state.totalPrestigeCount = 10000;
    state.infinityCount = 500;
    state.eternalCount = 0;
    state.activeChallenge = 2;
    state.challengesCompleted = [];
    state.challengeLevels = { 1: 5, 2: 5 }; // Lv 6
    
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    state.achievements = GAME_DATA.achievements.filter(a => !a.id.startsWith('et_') && !a.id.startsWith('ach_10')).map(a => a.id);
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.filter(m => m.goal <= 500).map(m => m.id);
    state.tickCostLog = new Decimal(3);
    state.tickReductionCount = 0;
    state.sacrificeMultiplierLog = new Decimal(0);
    
    state.totalRealTime = 0;
    state.totalGameTime = 0;
    state.prestigeRealTime = 0;
    state.prestigeGameTime = 0;
    state.infinityRealTime = 0;
    state.infinityGameTime = 0;
    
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

    state.autobuyers = {
        d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true,
        tick: true, crunch: false, sacrifice: true, prestige: false
    };
    
    currentSimTime = Date.now();
    state.lastUpdate = currentSimTime;
    state.startTime = currentSimTime;
    state.lastPrestigeTime = currentSimTime;
    state.lastCrunchTime = currentSimTime;
    state.challengeStartTime = currentSimTime;
}

function patchCalcLogic(decayType, decayCoeff, floorOffsetType, floorOffsetParam) {
    const originalGetDimMultLog = Calc.getDimMultLog;
    Calc.getDimMultLog = function(id) {
        if (!state.dimensions[id] || state.activeChallenge === 10) return new Decimal(0);
        let l = originalGetDimMultLog.call(this, id);
        
        if (state.activeChallenge === 2) {
            const T_ms = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
            l = l.add(T_ms / 200000); // cancel original decay
            
            const T_sec = T_ms / 1000;
            let customDecay = 0;
            if (decayType === 'linear') {
                customDecay = T_sec * decayCoeff;
            } else if (decayType === 'quadratic') {
                customDecay = Math.pow(T_sec, 2) * decayCoeff;
            }
            l = l.sub(customDecay);
        }
        
        if (state.activeChallenge === 2 && decGt(state.dimensions[id].countLog, -Infinity)) {
            const level = (state.challengeLevels && state.challengeLevels[2]) || 0;
            let offset = 12;
            if (floorOffsetType === 'fixed') {
                offset = floorOffsetParam;
            } else if (floorOffsetType === 'scaling') {
                offset = 12 + level * floorOffsetParam;
            }
            
            const safePointsLog = Decimal.max(state.pointsLog, 0);
            const minRPSLog = Decimal.sub(safePointsLog, offset);
            const currentBaseProdLog = Decimal.add(state.dimensions[id].countLog, Math.log10(state.dimensions[id].baseProduction));
            const minL = minRPSLog.sub(currentBaseProdLog);
            if (decLt(l, minL)) l = minL;
        }
        return l;
    };
    gameLogic.getDimMultLog = Calc.getDimMultLog;
}

function runSim(setupFn, goalLog, maxSimHours = 2) {
    setupFn();
    const maxGameSeconds = maxSimHours * 3600;
    const dt = 0.5;
    let maxRust = new Decimal(0);
    
    for (let simTime = 0; simTime < maxGameSeconds; simTime += dt) {
        currentSimTime += dt * 1000;
        state.totalRealTime += dt;
        state.totalGameTime += dt;
        state.prestigeRealTime += dt;
        state.prestigeGameTime += dt;
        
        gameLogic.runAutobuyers('max', currentSimTime);
        
        for (let i = 7; i >= 0; i--) {
            Shop.buyDimension(i, 'max');
        }
        Shop.buyTick('max');
        
        gameLogic.produce(dt);
        gameLogic.checkMilestones();
        
        if (state.pointsLog.gt(maxRust)) {
            maxRust = state.pointsLog;
        }
        
        if (!state.isInfinityBroken && state.pointsLog.gte(goalLog - 1e-5)) {
            return { cleared: true, maxRust: state.pointsLog.toNumber(), time: simTime };
        }
        if (state.isInfinityBroken && state.pointsLog.gte(goalLog)) {
            return { cleared: true, maxRust: state.pointsLog.toNumber(), time: simTime };
        }
    }
    
    return { cleared: false, maxRust: maxRust.toNumber(), time: maxGameSeconds };
}

// We want to test linear and quadratic decay with higher coefficients to see if we can get Lv 6 to stall below e924
const searchSpace = [
    // Testing Linear Decays
    { decayType: 'linear', decayCoeff: 0.1, floorType: 'scaling', floorParam: 3 },
    { decayType: 'linear', decayCoeff: 0.15, floorType: 'scaling', floorParam: 3 },
    { decayType: 'linear', decayCoeff: 0.2, floorType: 'scaling', floorParam: 3 },
    { decayType: 'linear', decayCoeff: 0.25, floorType: 'scaling', floorParam: 3 },
    { decayType: 'linear', decayCoeff: 0.3, floorType: 'scaling', floorParam: 3 },
    { decayType: 'linear', decayCoeff: 0.2, floorType: 'scaling', floorParam: 4 },
    { decayType: 'linear', decayCoeff: 0.25, floorType: 'scaling', floorParam: 4 },
    
    // Testing Quadratic Decays with larger coefficients
    { decayType: 'quadratic', decayCoeff: 0.02, floorType: 'scaling', floorParam: 3 },
    { decayType: 'quadratic', decayCoeff: 0.05, floorType: 'scaling', floorParam: 3 },
    { decayType: 'quadratic', decayCoeff: 0.1, floorType: 'scaling', floorParam: 3 },
    { decayType: 'quadratic', decayCoeff: 0.2, floorType: 'scaling', floorParam: 3 }
];

console.log("Searching for optimal parameters...");
const results = [];

for (const conf of searchSpace) {
    patchCalcLogic(conf.decayType, conf.decayCoeff, conf.floorType, conf.floorParam);
    
    // 1. Run Lv 5 under Max Pre-BI state
    const res5 = runSim(setupMaxPreBIState, 308.25, 1.5);
    
    // 2. Run Lv 6 under Max Pre-Cryst state
    const res6 = runSim(setupMaxPreCrystState, 924.0, 1.5);
    
    results.push({
        decay: `${conf.decayType} C=${conf.decayCoeff}`,
        floor: `${conf.floorType} P=${conf.floorParam}`,
        lv5: res5.cleared ? `Cleared in ${res5.time.toFixed(1)}s` : `Failed (Max: e${res5.maxRust.toFixed(2)})`,
        lv5_ok: res5.cleared,
        lv6: res6.cleared ? `Cleared in ${res6.time.toFixed(1)}s` : `Stalled (Max: e${res6.maxRust.toFixed(2)})`,
        lv6_ok: !res6.cleared
    });
    
    console.log(`Config: Decay=${conf.decayType}(${conf.decayCoeff}), Floor=${conf.floorType}(${conf.floorParam})`);
    console.log(`  Lv. 5 -> ${results[results.length-1].lv5}`);
    console.log(`  Lv. 6 -> ${results[results.length-1].lv6}`);
}

const optimal = results.filter(r => r.lv5_ok && r.lv6_ok);
console.log("\n--- OPTIMAL CONFIGURATIONS ---");
console.log(JSON.stringify(optimal, null, 2));
