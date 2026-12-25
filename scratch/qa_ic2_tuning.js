/**
 * QA IC 2 Tuning and Parameter Sweep
 * File: scratch/qa_ic2_tuning.js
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

// Setup a realistic Pre-Break Infinity state for testing Lv. 5
function setupPreBIState() {
    state.version = "0.1.6.00";
    state.pointsLog = new Decimal(1);
    state.prestigePointsLog = new Decimal(-Infinity); // Starts at -Infinity inside challenge
    state.infinityPointsLog = new Decimal(1.5); // ~30 IP
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = false; // Important: BI is locked!
    state.isEternityBroken = false;
    state.totalClicks = 20000;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 50;
    state.infinityCount = 5;
    state.eternalCount = 0;
    state.activeChallenge = 2;
    state.challengesCompleted = [];
    state.challengeLevels = { 1: 0, 2: 4 }; // Setting Lv. 5 challenge entry (levels cleared is 4)
    
    // Normal upgrades bought up to e30 Rust
    state.upgrades = GAME_DATA.upgrades
        .filter(u => u.cost <= 1e30)
        .map(u => u.id);
    
    // Infinity upgrades up to cost 10 IP
    state.infinityUpgrades = GAME_DATA.infinityUpgrades
        .filter(u => u.cost <= 10)
        .map(u => u.id);
        
    state.achievements = GAME_DATA.achievements
        .filter(a => !a.id.startsWith('et_') && !a.id.startsWith('ach_10') && !a.id.includes('break') && !a.id.includes('reach_308'))
        .slice(0, 15) // ~15 achievements
        .map(a => a.id);
        
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.filter(m => m.goalRust <= 150 || m.goal <= 50).map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.filter(m => m.goal <= 5).map(m => m.id);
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
        crunchSettings: { mode: "fixed", value: "308" },
        prestigeSettings: {
            mode: "time",
            value: "15", // Prestige every 15s to build PP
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

// Setup max pre-crystallization state for testing Lv. 6 (Goal: 924)
function setupMaxPreCrystState() {
    state.version = "0.1.6.00";
    state.pointsLog = new Decimal(1);
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(12); // e12 IP
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = true; // BI is unlocked!
    state.isEternityBroken = false;
    state.totalClicks = 100000;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 10000;
    state.infinityCount = 500;
    state.eternalCount = 0;
    state.activeChallenge = 2;
    state.challengesCompleted = [];
    state.challengeLevels = { 1: 5, 2: 5 }; // Running Lv. 6 (levels cleared is 5)
    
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
        crunchSettings: { mode: "fixed", value: "308" },
        prestigeSettings: {
            mode: "time",
            value: "15",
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

// Custom calc logic for IC 2 during sweep
function patchCalcLogic(decayType, decayCoeff, floorOffsetType, floorOffsetParam) {
    // Override getDimMultLog in game logic
    const originalGetDimMultLog = Calc.getDimMultLog;
    
    Calc.getDimMultLog = function(id) {
        if (!state.dimensions[id] || state.activeChallenge === 10) return new Decimal(0);
        let l = originalGetDimMultLog.call(this, id); // Get basic mult
        
        // Remove old IC 2 decay and gravity adjustments from original, and apply our custom ones
        // Old IC 2 decay in original: l = l.sub((Date.now() - challengeStartTime) / 200000);
        // Let's strip the original IC 2 decay by adding it back and applying our custom one
        if (state.activeChallenge === 2) {
            const T_ms = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
            const oldDecay = T_ms / 200000;
            l = l.add(oldDecay); // Cancel out original decay
            
            // Apply custom decay
            const T_sec = T_ms / 1000;
            let customDecay = 0;
            if (decayType === 'linear') {
                customDecay = T_sec * decayCoeff;
            } else if (decayType === 'quadratic') {
                customDecay = Math.pow(T_sec, 2) * decayCoeff;
            }
            l = l.sub(customDecay);
        }
        
        // Apply custom minimum production floor for IC 2
        if (state.activeChallenge === 2 && decGt(state.dimensions[id].countLog, -Infinity)) {
            // Find current level being run
            const level = (state.challengeLevels && state.challengeLevels[2]) || 0;
            
            // Compute offset based on type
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
    
    // Update gameLogic references
    gameLogic.getDimMultLog = Calc.getDimMultLog;
}

function runSim(setupFn, goalLog, maxSimHours = 1) {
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
        state.infinityRealTime += dt;
        state.infinityGameTime += dt;
        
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
        
        // If we reach the goal and BI is locked, pointsLog is capped, so check if we are at the cap
        if (!state.isInfinityBroken && state.pointsLog.gte(goalLog - 1e-5)) {
            return { cleared: true, maxRust: state.pointsLog.toNumber(), time: simTime };
        }
        // For Post-BI goals (where we want it to NOT reach goalLog)
        if (state.isInfinityBroken && state.pointsLog.gte(goalLog)) {
            return { cleared: true, maxRust: state.pointsLog.toNumber(), time: simTime };
        }
    }
    
    return { cleared: false, maxRust: maxRust.toNumber(), time: maxGameSeconds };
}

// Run the sweep
console.log("Sweep Configurations: Testing Decay and Floor parameters...");
const decayConfigs = [
    { type: 'quadratic', coeff: 0.005 },
    { type: 'quadratic', coeff: 0.01 },
    { type: 'quadratic', coeff: 0.02 },
    { type: 'linear', coeff: 0.5 },
    { type: 'linear', coeff: 1.0 }
];

const floorConfigs = [
    { type: 'fixed', param: 20 },
    { type: 'fixed', param: 24 },
    { type: 'scaling', param: 2 }, // 12 + lvl * 2 => Lv 5 offset = 22, Lv 6 offset = 24
    { type: 'scaling', param: 3 }, // 12 + lvl * 3 => Lv 5 offset = 27, Lv 6 offset = 30
    { type: 'scaling', param: 4 }  // 12 + lvl * 4 => Lv 5 offset = 32, Lv 6 offset = 36
];

const results = [];

for (const dec of decayConfigs) {
    for (const flr of floorConfigs) {
        patchCalcLogic(dec.type, dec.coeff, flr.type, flr.param);
        
        // 1. Test Lv. 5 clearability under Pre-BI
        const res5 = runSim(setupPreBIState, 308.25, 1.0); // Max 1 hour
        
        // 2. Test Lv. 6 reachability under Max Pre-Cryst
        const res6 = runSim(setupMaxPreCrystState, 924.0, 1.0); // Max 1 hour
        
        results.push({
            decay: `${dec.type} C=${dec.coeff}`,
            floor: `${flr.type} P=${flr.param}`,
            lv5: res5.cleared ? `Cleared in ${res5.time.toFixed(1)}s` : `Failed (Max: e${res5.maxRust.toFixed(2)})`,
            lv5_ok: res5.cleared,
            lv6: res6.cleared ? `Cleared in ${res6.time.toFixed(1)}s` : `Stalled (Max: e${res6.maxRust.toFixed(2)})`,
            lv6_ok: !res6.cleared // We want it to FAIL to clear Lv. 6!
        });
        
        console.log(`Config: Decay=${dec.type}(${dec.coeff}), Floor=${flr.type}(${flr.param})`);
        console.log(`  Lv. 5 -> ${results[results.length-1].lv5}`);
        console.log(`  Lv. 6 -> ${results[results.length-1].lv6}`);
    }
}

console.log("\n--- OPTIMAL CONFIGURATIONS SUMMARY ---");
const optimal = results.filter(r => r.lv5_ok && r.lv6_ok);
if (optimal.length > 0) {
    console.log("Found optimal configurations where Lv. 5 is cleared and Lv. 6 stalls below e924:");
    console.log(JSON.stringify(optimal, null, 2));
} else {
    console.log("No configuration satisfied both conditions perfectly. Printing all results:");
    console.log(JSON.stringify(results, null, 2));
}
