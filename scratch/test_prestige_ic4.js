/**
 * Test prestige inside IC 4
 * File: scratch/test_prestige_ic4.js
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- Mock Browser Environment ---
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
                classList: {
                    add: () => {},
                    remove: () => {},
                    toggle: () => {}
                },
                setAttribute: () => {},
                removeAttribute: () => {}
            };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = {
    classList: {
        add: () => {},
        remove: () => {},
        toggle: () => {},
        contains: () => false
    },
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
    showToast: () => {}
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

function setupMaxPreCrystallizationState(ipLog) {
    state.version = "0.1.6.00";
    state.pointsLog = new Decimal(1); // 10 rust
    state.prestigePointsLog = new Decimal(-Infinity); // Starts at -Infinity inside challenge
    state.infinityPointsLog = new Decimal(ipLog);
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = true;
    state.isEternityBroken = false;
    state.totalClicks = 100000;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 10000;
    state.infinityCount = 500;
    state.eternalCount = 0;
    state.activeChallenge = 4;
    state.challengesCompleted = [];
    state.challengeLevels = {
        1: 5, 2: 5, 3: 5, 4: 2, 5: 2, 6: 2, 7: 1, 8: 1, 9: 3, 10: 2
    };
    
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    state.achievements = GAME_DATA.achievements
        .filter(a => a.id !== 'et_1' && !a.id.startsWith('et_') && !a.id.startsWith('ach_10'))
        .map(a => a.id);
        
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
        tick: true, crunch: false, sacrifice: true, prestige: true,
        crunchSettings: {
            mode: "fixed",
            value: "308",
            lastCrunchGainLog: "0",
            peakThreshold: 0.8,
            minTimeLimit: 5,
            peakEffLog: new Decimal(-Infinity)
        },
        prestigeSettings: {
            mode: "time",
            value: "10", // Prestige every 10 simulated seconds
            lastPrestigeGainLog: "0"
        }
    };
    
    currentSimTime = Date.now();
    state.lastUpdate = currentSimTime;
    state.startTime = currentSimTime;
    state.lastPrestigeTime = currentSimTime;
    state.lastCrunchTime = currentSimTime;
    state.challengeStartTime = currentSimTime;
}

function runSimulationForIC4(ipLog, simHours = 2) {
    setupMaxPreCrystallizationState(ipLog);
    gameLogic.applyReset('infinity', true, false);
    
    // Enable prestige autobuyer inside the challenge
    state.autobuyers.prestige = true;
    
    const maxGameSeconds = simHours * 3600;
    const dt = 0.5;
    let maxRust = new Decimal(0);
    
    for (let simTime = 0; simTime < maxGameSeconds; simTime += dt) {
        currentSimTime += dt * 1000;
        state.totalRealTime += dt;
        state.totalGameTime += dt;
        state.prestigeRealTime += dt;
        state.prestigeGameTime += dt;
        state.infinityRealTime += dt;
        state.infinityGameTime += dt;
        
        // Run autobuyers (which will handle automatic prestige when beneficial)
        gameLogic.runAutobuyers('max', currentSimTime);
        
        // Manual buying for safety
        for (let i = 7; i >= 0; i--) {
            Shop.buyDimension(i, 'max');
        }
        Shop.buyTick('max');
        
        // Produce
        gameLogic.produce(dt);
        gameLogic.checkMilestones();
        
        if (state.pointsLog.gt(maxRust)) {
            maxRust = state.pointsLog;
        }
    }
    
    return {
        maxRust: maxRust.toNumber(),
        finalPP: state.prestigePointsLog.toNumber(),
        prestigeCount: state.prestigeCount
    };
}

console.log("Simulating IC 4 with Prestige Autobuyer ENABLED...");
const result12 = runSimulationForIC4(12, 1.5);
console.log(`IP e12 -> Max Rust reached: e${result12.maxRust.toFixed(2)} | Prestige Count: ${result12.prestigeCount} | Final PP: e${result12.finalPP.toFixed(2)}`);

const result100 = runSimulationForIC4(100, 1.5);
console.log(`IP e100 -> Max Rust reached: e${result100.maxRust.toFixed(2)} | Prestige Count: ${result100.prestigeCount} | Final PP: e${result100.finalPP.toFixed(2)}`);
