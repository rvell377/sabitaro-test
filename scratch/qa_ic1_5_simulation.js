/**
 * QA progression simulation for IC 1-5 - Corrected Sweep
 * File: scratch/qa_ic1_5_simulation.js
 */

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

// --- 2. Load break_eternity.js ---
const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

// --- 3. Load game core scripts ---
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

// Mock UI Manager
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

// Mock Date.now()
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
    state.prestigePointsLog = new Decimal(150); // 1e150 PP
    state.infinityPointsLog = new Decimal(ipLog); // Variable IP for testing
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = true;
    state.isEternityBroken = false;
    state.totalClicks = 100000;
    state.prestigeCount = 10000;
    state.totalPrestigeCount = 10000;
    state.infinityCount = 500;
    state.eternalCount = 0;
    state.activeChallenge = null;
    state.challengesCompleted = [];
    state.challengeLevels = {
        1: 5, 2: 5, 3: 5, 4: 2, 5: 2, 6: 2, 7: 1, 8: 1, 9: 3, 10: 2
    };
    
    // Add all Normal Upgrades including the 4 new BI upgrades
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    
    // Add Infinity Upgrades up to break_after
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
        
    state.achievements = GAME_DATA.achievements
        .filter(a => a.id !== 'et_1' && !a.id.startsWith('et_') && !a.id.startsWith('ach_10')) // No eternity achievements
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
        tick: true, crunch: true, sacrifice: true, prestige: true,
        crunchSettings: {
            mode: "fixed",
            value: "308",
            lastCrunchGainLog: "0",
            peakThreshold: 0.8,
            minTimeLimit: 5,
            peakEffLog: new Decimal(-Infinity)
        },
        prestigeSettings: {
            mode: "fixed",
            value: "20",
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

function runSimulationForChallenge(chId, ipLog, simHours = 2) {
    setupMaxPreCrystallizationState(ipLog);
    
    state.activeChallenge = chId;
    gameLogic.applyReset('infinity', true, false);
    
    const maxGameSeconds = simHours * 3600;
    const dt = 0.5; // 0.5 seconds tick
    let maxRust = new Decimal(0);
    
    state.autobuyers.crunch = false;
    state.autobuyers.prestige = false;
    
    for (let simTime = 0; simTime < maxGameSeconds; simTime += dt) {
        currentSimTime += dt * 1000;
        state.totalRealTime += dt;
        state.totalGameTime += dt;
        state.prestigeRealTime += dt;
        state.prestigeGameTime += dt;
        state.infinityRealTime += dt;
        state.infinityGameTime += dt;
        
        // Run autobuyers
        gameLogic.runAutobuyers('max', currentSimTime);
        
        // Manual purchase safety fallback
        for (let i = 7; i >= 0; i--) {
            Shop.buyDimension(i, 'max');
        }
        Shop.buyTick('max');
        
        // Sacrifice when beneficial
        const nextSac = (decGt(state.dimensions[0].countLog, -Infinity)) ? Decimal.mul(state.dimensions[0].countLog, 0.22) : new Decimal(0);
        if (decGt(nextSac, state.sacrificeMultiplierLog.add(1.0)) && (currentSimTime - state.lastPrestigeTime >= 5000)) {
            Action.sacrifice();
        }
        
        // Produce and progress
        gameLogic.produce(dt);
        gameLogic.checkMilestones();
        
        if (state.pointsLog.gt(maxRust)) {
            maxRust = state.pointsLog;
        }
    }
    
    return maxRust.toNumber();
}

console.log("Starting Corrected QA IC 1-5 Parameter Sweep...");
const ipLevels = [12, 20, 30, 100];
const results = {};

for (let chId = 1; chId <= 5; chId++) {
    results[chId] = {};
    for (const ip of ipLevels) {
        console.log(`Simulating IC ${chId} with IP = e${ip}...`);
        const maxRust = runSimulationForChallenge(chId, ip, 1.5);
        results[chId][ip] = maxRust;
        console.log(`  IP e${ip} -> Max Rust reached: e${maxRust.toFixed(2)}`);
    }
}

console.log("\n--- SIMULATION RESULTS SUMMARY ---");
console.log(JSON.stringify(results, null, 2));

fs.writeFileSync(path.join(__dirname, 'qa_ic1_5_sweep_results.json'), JSON.stringify(results, null, 2), 'utf8');
