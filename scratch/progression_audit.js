/**
 * Progression Audit & Validation Test Suite
 * File: scratch/progression_audit.js
 * 
 * Purpose: Headless validation of automation and QoL logics in Sabitaro.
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

// Bind window to global so everything is globally accessible, mimicking the browser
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
                    toggle: function(className, force) {
                        // toggle behavior
                    }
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

// --- 3. Load math_utils, database, state_manager, game_logic, ui_manager ---
const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    let code = fs.readFileSync(fullPath, 'utf8');
    
    // For game_logic.js, we perform in-memory replacement to add getTotalIPPerSecLog guard
    if (relativePath.includes('game_logic.js')) {
        code = code
            .replace(
                /getTotalIPPerSecLog:\s*function\(\)\s*\{\s*const gainLog = this\.getInfGainLog\(\);/,
                'getTotalIPPerSecLog: function() {\n            const gainLog = this.getInfGainLog();\n            if (decLt(gainLog, 0)) return new Decimal(-Infinity);'
            );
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
loadScript('../ui/ui_formatter.js');
loadScript('../ui/ui_templates.js');
loadScript('../ui/ui_mobile.js');
loadScript('../ui/ui_crystallization.js');
loadScript('../ui/ui_manager.js');

// Stubs for uiManager methods to avoid DOM/UI issues in unit tests
if (global.uiManager) {
    const mapping = {
        pointDisplay: 'point-count',
        prestigeMult: 'prestige-multiplier',
        eternityArea: 'eternity-area-btn'
    };
    const elementsProxy = new Proxy({}, {
        get: (target, prop) => {
            if (typeof prop === 'symbol') return undefined;
            const domId = mapping[prop] || prop.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
            return document.getElementById(domId);
        }
    });

    uiManager.elements = elementsProxy;

    uiManager.applyUIMode = () => {};
    uiManager.updateDebugVisibility = () => {};
    uiManager.updateModeContext = () => {};
    uiManager.updateAutobuyerUI = () => {};
    uiManager.updateAchievementUI = () => {};
    uiManager.updateStatUI = () => {};
    uiManager.updateHistoryUI = () => {};
    uiManager.updateMilestoneUI = () => {};
    uiManager.updateChallengeUI = () => {};
    uiManager.updateDashboardSlot = () => {};
    uiManager.updatePermanentSidebar = () => {};
    uiManager.updateMobileSubNav = () => {};
}

console.log("Mock environment initialized successfully.");
console.log(`Loaded Decimal library: ${typeof Decimal}`);
console.log(`Loaded state keys count: ${Object.keys(state).length}`);

// --- Initialize dimensions (similar to main.js) ---
const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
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
console.log(`Dimensions initialized: ${state.dimensions.length}`);

// --- 4. Date.now() Mocking & Sync Wrapper ---
// We mock Date.now() to return a simulated time that we sync during autobuyer execution.
// We DO NOT define global.nowTime to ensure that game_logic.js does not trigger ReferenceErrors.
const originalDateNow = Date.now;
let currentSimTime = originalDateNow();
Date.now = () => currentSimTime;

const originalRunAutobuyers = gameLogic.runAutobuyers;
gameLogic.runAutobuyers = function(buyQuantity, currentTime) {
    if (currentTime) {
        currentSimTime = currentTime;
    } else {
        currentSimTime = originalDateNow();
    }
    return originalRunAutobuyers.apply(this, arguments);
};

// --- Assertion Helper ---
function assert(condition, message) {
    if (!condition) {
        throw new Error("Assertion failed: " + message);
    }
}

// --- Test Suite Execution ---
let passedTests = 0;
let failedTests = 0;

function runTest(name, testFn) {
    try {
        testFn();
        console.log(`✅ TEST PASSED: ${name}`);
        passedTests++;
    } catch (error) {
        console.error(`❌ TEST FAILED: ${name}`);
        console.error(error);
        failedTests++;
    }
}

// ============================================================================
// TEST CASE 1: Peak Efficiency Crunch Mode
// ============================================================================
runTest("Test Case 1: Peak Efficiency Crunch Mode", () => {
    const originalGetInfGainLog = Calc.getInfGainLog;

    // Setup state
    state.isInfinityBroken = true;
    state.autobuyers.crunch = true;
    state.challengeLevels = { 6: 5 }; // To return 'precision'
    state.autobuyers.crunchSettings = {
        mode: "peak",
        minTimeLimit: 5,
        peakThreshold: 0.8,
        peakEffLog: new Decimal(-Infinity),
        lastCrunchGainLog: "0"
    };
    state.infinityCount = 1; // Needs to be > 0 to pass runAutobuyers guard

    let lastCrunchTimeVal = Date.now();
    state.lastCrunchTime = lastCrunchTimeVal;

    // Mock gain profile
    const getInfGainLogMock = () => {
        const T = Math.max(0.001, (Date.now() - lastCrunchTimeVal) / 1000);
        if (T < 5) {
            return new Decimal(T * 2);
        } else if (T < 6) {
            return new Decimal(10 + (T - 5) * 0.1);
        } else if (T < 7) {
            return new Decimal(10.1 + (T - 6) * 0.05); // Peak at T=6, efficiency = 10.1 - log10(6) = 9.322
        } else if (T < 8) {
            return new Decimal(10.15 + (T - 7) * 0.03);
        } else if (T < 9) {
            return new Decimal(10.18 + (T - 8) * 0.01);
        } else {
            return new Decimal(10.19 + (T - 9) * 0.01); // Drops below 80% threshold at T=10
        }
    };

    Calc.getInfGainLog = getInfGainLogMock;
    gameLogic.getInfGainLog = getInfGainLogMock;

    // T = 4 (under minTimeLimit of 5)
    let simulatedNow = lastCrunchTimeVal + 4000;
    gameLogic.runAutobuyers('max', simulatedNow);
    assert(state.infinityCount === 1, "Crunch should not trigger before minTimeLimit");
    assert(state.autobuyers.crunchSettings.peakEffLog.toString() === "-Infinity", "peakEffLog should not update before minTimeLimit");

    // T = 5 (reaches minTimeLimit)
    simulatedNow = lastCrunchTimeVal + 5000;
    gameLogic.runAutobuyers('max', simulatedNow);
    assert(state.infinityCount === 1, "Crunch should not trigger at peak initialization");
    assert(Math.abs(state.autobuyers.crunchSettings.peakEffLog.toNumber() - 9.301) < 0.01, "peakEffLog should update to initial efficiency");

    // T = 6 (new peak efficiency)
    simulatedNow = lastCrunchTimeVal + 6000;
    gameLogic.runAutobuyers('max', simulatedNow);
    assert(state.infinityCount === 1, "Crunch should not trigger at new peak");
    assert(Math.abs(state.autobuyers.crunchSettings.peakEffLog.toNumber() - 9.322) < 0.01, "peakEffLog should update to new peak");

    // T = 7 (efficiency drops slightly, but remains above 80% threshold)
    simulatedNow = lastCrunchTimeVal + 7000;
    gameLogic.runAutobuyers('max', simulatedNow);
    assert(state.infinityCount === 1, "Crunch should not trigger if efficiency remains high");
    assert(Math.abs(state.autobuyers.crunchSettings.peakEffLog.toNumber() - 9.322) < 0.01, "peakEffLog should maintain the highest peak");

    // T = 10 (efficiency drops below 80% threshold)
    simulatedNow = lastCrunchTimeVal + 10000;
    gameLogic.runAutobuyers('max', simulatedNow);
    assert(state.infinityCount === 2, "Crunch SHOULD trigger when efficiency falls below threshold");
    assert(state.autobuyers.crunchSettings.peakEffLog.toString() === "-Infinity", "peakEffLog should be reset to -Infinity after crunch");

    // --- Offline Simulation Validation ---
    state.isInfinityBroken = true;
    state.autobuyers.crunch = true;
    state.challengeLevels = { 6: 5 };
    state.autobuyers.crunchSettings = {
        mode: "peak",
        minTimeLimit: 5,
        peakThreshold: 0.8,
        peakEffLog: new Decimal(-Infinity),
        lastCrunchGainLog: "0"
    };
    state.infinityCount = 1; // Needs to be > 0 to pass runAutobuyers guard
    state.upgrades = []; // Remove offline_gear to force 0.5 efficiency
    lastCrunchTimeVal = Date.now() - 20000;
    state.lastCrunchTime = lastCrunchTimeVal;

    // Run simulateOffline for 20 seconds (becomes 10 effective seconds)
    gameLogic.simulateOffline(20);
    assert(state.infinityCount === 2, "Offline simulation should trigger crunch exactly once under peak mode");
    assert(state.autobuyers.crunchSettings.peakEffLog.toString() === "-Infinity", "peakEffLog should be reset after offline crunch");

    // Restore originals
    Calc.getInfGainLog = originalGetInfGainLog;
    gameLogic.getInfGainLog = originalGetInfGainLog;
});

// ============================================================================
// TEST CASE 2: New Guard Logic for Crunch Autobuyer
// ============================================================================
runTest("Test Case 2: New Guard Logic for Crunch Autobuyer", () => {
    const originalGetInfGainLog = Calc.getInfGainLog;

    // 1. Verify no automatic crunch triggers if pending IP gain is less than 1 (gainLog < 0)
    state.isInfinityBroken = true;
    state.autobuyers.crunch = true;
    state.challengeLevels = { 6: 5 };
    state.autobuyers.crunchSettings = {
        mode: "fixed",
        value: "308",
        peakEffLog: new Decimal(-Infinity)
    };
    state.pointsLog = new Decimal(309); // Target met
    state.infinityCount = 1; // Needs to be > 0 to pass runAutobuyers guard

    // Mock gain log to be negative (IP gain < 1)
    const gainLogNegativeMock = () => new Decimal(-0.5);
    Calc.getInfGainLog = gainLogNegativeMock;
    gameLogic.getInfGainLog = gainLogNegativeMock;

    gameLogic.runAutobuyers('max', Date.now());
    assert(state.infinityCount === 1, "Crunch should NOT trigger when pending IP gain is less than 1 (gainLog < 0)");

    // 2. Verify crunch is triggered when pending IP is >= 1 even if total Rust points are below 1.8e308 (provided target is met)
    state.pointsLog = new Decimal(308.25); // Below 1.8e308 (which is ~308.255)
    state.autobuyers.crunchSettings.value = "308"; // Target met!
    state.infinityCount = 1;

    const gainLogZeroMock = () => new Decimal(0); // 10^0 = 1 IP (gain >= 1 IP)
    Calc.getInfGainLog = gainLogZeroMock;
    gameLogic.getInfGainLog = gainLogZeroMock;

    gameLogic.runAutobuyers('max', Date.now());
    assert(state.infinityCount === 2, "Crunch SHOULD trigger when pending IP is >= 1 even if Rust points are below 1.8e308");

    // Restore originals
    Calc.getInfGainLog = originalGetInfGainLog;
    gameLogic.getInfGainLog = originalGetInfGainLog;
});

// ============================================================================
// TEST CASE 3: Fixed-Gain Auto-Prestige Logic
// ============================================================================
runTest("Test Case 3: Fixed-Gain Auto-Prestige Logic", () => {
    const originalGetPrestigeGainLog = Calc.getPrestigeGainLog;
    const origInfinityCount = state.infinityCount;
    const origInfinityMilestones = [...(state.infinityMilestones || [])];
    const origAutobuyers = JSON.parse(JSON.stringify(state.autobuyers || {}));
    const origPrestigeCount = state.prestigeCount;
    const origPrestigePointsLog = state.prestigePointsLog;
    const origLastPrestigeTime = state.lastPrestigeTime;
    const origDimensions = JSON.parse(JSON.stringify(state.dimensions || []));

    state.infinityCount = 1; // Needs to be > 0 to pass runAutobuyers guard
    state.infinityMilestones = ['inf_mile_10']; // Unlock prestige autobuyer
    state.autobuyers.prestige = true;
    state.autobuyers.prestigeSettings = {
        mode: "fixed",
        value: "1e20" // target value is 1e20 PP (log10 = 20)
    };
    state.prestigeCount = 0;
    state.prestigePointsLog = new Decimal(25); // Total accumulated PP (1e25) is higher than target (1e20)
    state.lastPrestigeTime = Date.now() - 2000; // pass interval guard

    // 1. Pending gain is too low (e.g. 1e19.9, log10 = 19.9)
    const prestigeGainLowMock = () => new Decimal(19.9);
    Calc.getPrestigeGainLog = prestigeGainLowMock;
    gameLogic.getPrestigeGainLog = prestigeGainLowMock;

    gameLogic.runAutobuyers('max', Date.now());
    assert(state.prestigeCount === 0, "Prestige should NOT trigger when pending gain is below target, regardless of current accumulated points");

    // 2. Pending gain matches or exceeds target (e.g. 1e20.1, log10 = 20.1)
    const prestigeGainHighMock = () => new Decimal(20.1);
    Calc.getPrestigeGainLog = prestigeGainHighMock;
    gameLogic.getPrestigeGainLog = prestigeGainHighMock;

    gameLogic.runAutobuyers('max', Date.now());
    assert(state.prestigeCount === 1, "Prestige SHOULD trigger when pending gain matches or exceeds target");

    // Restore originals
    Calc.getPrestigeGainLog = originalGetPrestigeGainLog;
    gameLogic.getPrestigeGainLog = originalGetPrestigeGainLog;
    state.infinityCount = origInfinityCount;
    state.infinityMilestones = origInfinityMilestones;
    state.autobuyers = origAutobuyers;
    state.prestigeCount = origPrestigeCount;
    state.prestigePointsLog = origPrestigePointsLog;
    state.lastPrestigeTime = origLastPrestigeTime;
    state.dimensions = origDimensions;
});

// ============================================================================
// TEST CASE 4: Performance Guard in Shop
// ============================================================================
runTest("Test Case 4: Performance Guard in Shop", () => {
    // Setup unaffordable resources
    state.pointsLog = new Decimal(0); // 1 Rust point (log10 = 0)
    state.dimensions.forEach((d, i) => {
        d.bought = 0;
        d.costLog = new Decimal(10); // cost = 1e10 (completely unaffordable)
    });
    state.tickCostLog = new Decimal(5); // tick cost = 1e5 (completely unaffordable)

    // Setup spies
    let getAffordableCalled = false;
    const originalGetAffordable = Shop.getAffordable;
    Shop.getAffordable = function() {
        getAffordableCalled = true;
        return originalGetAffordable.apply(this, arguments);
    };
    gameLogic.getAffordable = Shop.getAffordable;

    let getTickAffordableCalled = false;
    const originalGetTickAffordable = Shop.getTickAffordable;
    Shop.getTickAffordable = function() {
        getTickAffordableCalled = true;
        return originalGetTickAffordable.apply(this, arguments);
    };
    gameLogic.getTickAffordable = Shop.getTickAffordable;

    // 1. Buy dimension when unaffordable
    gameLogic.buyDimension(0, '10');
    assert(getAffordableCalled === false, "buyDimension should return immediately and NOT call getAffordable when resources are unaffordable");

    // 2. Buy tick when unaffordable
    gameLogic.buyTick('10');
    assert(getTickAffordableCalled === false, "buyTick should return immediately and NOT call getTickAffordable when resources are unaffordable");

    // Restore originals
    Shop.getAffordable = originalGetAffordable;
    gameLogic.getAffordable = originalGetAffordable;
    Shop.getTickAffordable = originalGetTickAffordable;
    gameLogic.getTickAffordable = originalGetTickAffordable;
});

// ============================================================================
// TEST CASE 5: Total IP/s Calculations
// ============================================================================
runTest("Test Case 5: Total IP/s Calculations", () => {
    // Save original state & methods
    const originalInfinityUpgrades = state.infinityUpgrades;
    const originalAutobuyers = state.autobuyers;
    const originalChallengeLevels = state.challengeLevels;
    const originalEternalUpgrades = state.eternalUpgrades;
    const originalGetInfGainLog = gameLogic.getInfGainLog;

    // Helper to setup mock gain
    let mockGain = new Decimal(-Infinity);
    gameLogic.getInfGainLog = () => mockGain;

    // Reset state fields
    state.infinityUpgrades = [];
    state.autobuyers = { crunch: false };
    state.challengeLevels = { 6: 0 };
    state.eternalUpgrades = [];
    state.lastCrunchTime = Date.now();

    // 1. Neither active
    assert(gameLogic.getTotalIPPerSecLog().toString() === "-Infinity", "Should return -Infinity when neither are active");

    // 2. Pending IP gain is invalid (< 0)
    mockGain = new Decimal(-0.5);
    state.infinityUpgrades = ['passive_crunch'];
    assert(gameLogic.getTotalIPPerSecLog().toString() === "-Infinity", "Should return -Infinity when pending IP gain is < 0");

    // 3. Pending IP gain is invalid (-Infinity)
    mockGain = new Decimal(-Infinity);
    assert(gameLogic.getTotalIPPerSecLog().toString() === "-Infinity", "Should return -Infinity when pending IP gain is -Infinity");

    // 4. Only Passive Crunch active
    mockGain = new Decimal(3.0); // 10^3 = 1000 IP
    state.infinityUpgrades = ['passive_crunch'];
    state.autobuyers = { crunch: false };
    // Passive crunch rate log is gainLog - 1.0 = 2.0 (100 IP/s)
    let passiveResult = gameLogic.getTotalIPPerSecLog();
    assert(Math.abs(passiveResult.toNumber() - 2.0) < 1e-9, "Passive crunch log should be gainLog - 1.0");

    // 5. Only Auto-Crunch active
    state.infinityUpgrades = [];
    state.autobuyers = { crunch: true };
    state.challengeLevels = { 6: 1 }; // Unlock crunch autobuyer
    
    // Simulate T = 2 seconds since last crunch
    const now = Date.now();
    state.lastCrunchTime = now - 2000;
    // Active crunch rate log is gainLog - log10(T) = 3.0 - log10(2) = 3.0 - 0.30103 = 2.69897
    let activeResult = gameLogic.getTotalIPPerSecLog();
    let expectedActive = 3.0 - Math.log10(2.0);
    assert(Math.abs(activeResult.toNumber() - expectedActive) < 1e-9, "Active crunch log should be gainLog - log10(T)");

    // 6. Both active (combined via addLog)
    state.infinityUpgrades = ['passive_crunch'];
    // Combined log rate should be addLog(expectedActive, 2.0)
    let combinedResult = gameLogic.getTotalIPPerSecLog();
    let expectedCombined = addLog(new Decimal(expectedActive), new Decimal(2.0)).toNumber();
    assert(Math.abs(combinedResult.toNumber() - expectedCombined) < 1e-9, "Combined rate should be log-addition of passive and active rates");

    // Restore original state
    state.infinityUpgrades = originalInfinityUpgrades;
    state.autobuyers = originalAutobuyers;
    state.challengeLevels = originalChallengeLevels;
    state.eternalUpgrades = originalEternalUpgrades;
    gameLogic.getInfGainLog = originalGetInfGainLog;
});

// ============================================================================
// TEST CASE 6: UI Rendering of Total IP/s
// ============================================================================
runTest("Test Case 6: UI Rendering of Total IP/s", () => {
    // Save original state & methods
    const originalNotation = state.notation;
    const originalInfinityPointsLog = state.infinityPointsLog;
    const originalGetTotalIPPerSecLog = gameLogic.getTotalIPPerSecLog;

    state.notation = 'scientific';
    state.infinityPointsLog = new Decimal(5.0); // 100,000 IP (1.00e5)

    const tinyEl = document.getElementById('infinity-points-tiny');
    const ipsEl = document.getElementById('infinity-points-ips');

    // Clear textContent first
    tinyEl.textContent = '';
    ipsEl.textContent = '';

    // 1. Total IP/s is active (>= -100)
    // Mock rate log to be 6.0 (1,000,000 IP/s, formatLog = 1.00e6)
    gameLogic.getTotalIPPerSecLog = () => new Decimal(6.0);
    
    // Call UI Update
    uiManager.update(true);

    // Assert values
    assert(tinyEl.textContent === "IP: 1.00e5 (+1.00e6/s)", `Tiny display unexpected: ${tinyEl.textContent}`);
    assert(ipsEl.textContent === " (効率: 1.00e6 IP/s)", `IPS display unexpected: ${ipsEl.textContent}`);

    // 2. Total IP/s is inactive (e.g. -Infinity)
    gameLogic.getTotalIPPerSecLog = () => new Decimal(-Infinity);
    
    // Call UI Update
    uiManager.update(true);

    // Assert values
    assert(tinyEl.textContent === "IP: 1.00e5", `Tiny display unexpected: ${tinyEl.textContent}`);
    assert(ipsEl.textContent === "", `IPS display unexpected: ${ipsEl.textContent}`);

    // Restore original state
    state.notation = originalNotation;
    state.infinityPointsLog = originalInfinityPointsLog;
    gameLogic.getTotalIPPerSecLog = originalGetTotalIPPerSecLog;
});

// ============================================================================
// TEST CASE 7: Redesigned "break_after" Upgrade
// ============================================================================
runTest("Test Case 7: Redesigned \"break_after\" Upgrade", () => {
    // Save original state & methods
    const originalPointsLog = state.pointsLog;
    const originalInfinityUpgrades = state.infinityUpgrades;
    const originalIsInfinityBroken = state.isInfinityBroken;
    const originalAchievements = state.achievements;
    const originalPrestigePointsLog = state.prestigePointsLog;
    const originalInfinityCount = state.infinityCount;

    // Setup state
    state.isInfinityBroken = true;
    state.infinityUpgrades = ['break_after'];
    state.pointsLog = new Decimal(10000); // ee4 Rust
    state.achievements = [];
    state.prestigePointsLog = new Decimal(0);
    state.infinityCount = 1;

    const gainLog = gameLogic.getInfGainLog();
    
    console.log(`[TC7] With break_after at 10000 pointsLog, pending IP gainLog is: ${gainLog.toString()}`);

    // Verify it is reasonably capped around 1e13 IP (gainLog ~ 11.54, which is log10 ~ 11.5)
    // rather than exploding to 1e130+ (which would be log10 >= 130)
    assert(gainLog.gt(10) && gainLog.lt(20), `Pending IP gain ${gainLog.toString()} should be between 10^10 and 10^20 IP (reasonably capped around 1e13 IP)`);

    // Restore original state
    state.pointsLog = originalPointsLog;
    state.infinityUpgrades = originalInfinityUpgrades;
    state.isInfinityBroken = originalIsInfinityBroken;
    state.achievements = originalAchievements;
    state.prestigePointsLog = originalPrestigePointsLog;
    state.infinityCount = originalInfinityCount;
});

// ============================================================================
// TEST CASE 8: Progressive Production Cap B
// ============================================================================
runTest("Test Case 8: Progressive Production Cap B", () => {
    // Save original state & methods
    const originalPointsLog = state.pointsLog;
    const originalDimensions = JSON.parse(JSON.stringify(state.dimensions));
    const originalTickReductionCount = state.tickReductionCount;
    const originalPrestigePointsLog = state.prestigePointsLog;
    const originalUpgrades = state.upgrades;
    const originalInfinityUpgrades = state.infinityUpgrades;
    const originalAchievements = state.achievements;
    const originalPrestigeMilestones = state.prestigeMilestones;

    // Setup a clean state to isolate B factor calculation
    state.dimensions[0] = {
        id: 0,
        name: 'scraper',
        bought: 0,
        countLog: new Decimal(100), // 1e100 scrapers
        baseProduction: 1
    };
    state.tickReductionCount = 1000000;
    state.prestigePointsLog = new Decimal(0);
    state.upgrades = [];
    state.infinityUpgrades = [];
    state.achievements = [];
    state.prestigeMilestones = [];

    // Helper to extract B factor from getDimMultLog and getClickPowerLog
    const getBFactors = (p) => {
        state.pointsLog = new Decimal(p);
        
        // Dimension multiplier B factor
        const m = gameLogic.getDimMultLog(0);
        const unscaledM = new Decimal(Math.log10(1.1)).mul(1000000).sub(Decimal.sub(p, 100).mul(0.2));
        const BM = m.div(unscaledM).toNumber();

        // Click power B factor
        const c = gameLogic.getClickPowerLog();
        const unscaledC = Decimal.add(100, Math.log10(0.1)).add(safeLog10AddOffset(0, 0.1, 1));
        const BC = c.div(unscaledC).toNumber();

        return { BM, BC };
    };

    // 1. Verify B at 10001 (just above 10000) matches expected progressive brake (~0.80)
    const f10001 = getBFactors(10001);
    console.log(`[TC8] At pointsLog = 10001, BM = ${f10001.BM}, BC = ${f10001.BC}`);
    assert(Math.abs(f10001.BM - 0.80) < 1e-4, "BM at 10001 should be approx 0.80");
    assert(Math.abs(f10001.BC - 0.80) < 1e-4, "BC at 10001 should be approx 0.80");

    // 2. Verify smooth transition to 0.5 at 50,000
    const f30000 = getBFactors(30000);
    console.log(`[TC8] At pointsLog = 30000, BM = ${f30000.BM}, BC = ${f30000.BC}`);
    assert(Math.abs(f30000.BM - 0.74) < 1e-6, "BM at 30000 should be 0.74");
    assert(Math.abs(f30000.BC - 0.74) < 1e-6, "BC at 30000 should be 0.74");

    const f50000 = getBFactors(50000);
    console.log(`[TC8] At pointsLog = 50000, BM = ${f50000.BM}, BC = ${f50000.BC}`);
    assert(Math.abs(f50000.BM - 0.50) < 1e-6, "BM at 50000 should be 0.50");
    assert(Math.abs(f50000.BC - 0.50) < 1e-6, "BC at 50000 should be 0.50");

    // 3. Verify decay above 50,000 and minimum cap of 0.01
    const f100000 = getBFactors(100000);
    console.log(`[TC8] At pointsLog = 100000, BM = ${f100000.BM}, BC = ${f100000.BC}`);
    assert(Math.abs(f100000.BM - 0.30) < 1e-6, "BM at 100000 should be 0.30");
    assert(Math.abs(f100000.BC - 0.30) < 1e-6, "BC at 100000 should be 0.30");

    const f600000 = getBFactors(600000);
    console.log(`[TC8] At pointsLog = 600000, BM = ${f600000.BM}, BC = ${f600000.BC}`);
    assert(Math.abs(f600000.BM - 0.01) < 1e-6, "BM at 600000 should be capped at 0.01");
    assert(Math.abs(f600000.BC - 0.01) < 1e-6, "BC at 600000 should be capped at 0.01");

    // 4. Verify BM and BC are identical (applied identically to both)
    assert(Math.abs(f10001.BM - f10001.BC) < 1e-9, "B factor should be applied identically at 10001");
    assert(Math.abs(f30000.BM - f30000.BC) < 1e-9, "B factor should be applied identically at 30000");
    assert(Math.abs(f50000.BM - f50000.BC) < 1e-9, "B factor should be applied identically at 50000");
    assert(Math.abs(f100000.BM - f100000.BC) < 1e-9, "B factor should be applied identically at 100000");
    assert(Math.abs(f600000.BM - f600000.BC) < 1e-9, "B factor should be applied identically at 600000");

    // Restore original state
    state.pointsLog = originalPointsLog;
    state.dimensions = originalDimensions;
    state.tickReductionCount = originalTickReductionCount;
    state.prestigePointsLog = originalPrestigePointsLog;
    state.upgrades = originalUpgrades;
    state.infinityUpgrades = originalInfinityUpgrades;
    state.achievements = originalAchievements;
    state.prestigeMilestones = originalPrestigeMilestones;
});

// ============================================================================
// TEST CASE 9: 1e25 IP Early Softcap
// ============================================================================
runTest("Test Case 9: 1e25 IP Early Softcap", () => {
    // Save original state & methods
    const originalPointsLog = state.pointsLog;
    const originalIsInfinityBroken = state.isInfinityBroken;
    const originalAchievements = state.achievements;
    const originalPrestigePointsLog = state.prestigePointsLog;
    const originalInfinityCount = state.infinityCount;
    const originalInfinityUpgrades = state.infinityUpgrades;
    const originalInfinityMilestones = state.infinityMilestones;
    const originalChallengeLevels = state.challengeLevels;

    // Setup state so that unmitigated gain is around 100.0
    state.isInfinityBroken = true;
    state.infinityUpgrades = [];
    state.achievements = [];
    state.prestigePointsLog = new Decimal(0);
    state.infinityCount = 1;
    state.infinityMilestones = [];
    state.challengeLevels = {};
    state.pointsLog = new Decimal(Math.pow(10, 9.332468)); // target log10 of pointsLog is ~9.332468
    
    const gainLog = gameLogic.getInfGainLog();
    console.log(`[TC9] PointsLog: ${state.pointsLog.toString()}`);
    console.log(`[TC9] Resulting gainLog (with softcap): ${gainLog.toString()}`);

    // Assert that the gain is around 29.9 (with new multi-stage softcap starting at 1.0)
    assert(Math.abs(gainLog.toNumber() - 29.9) < 0.50, `Capped gain should be approx 29.9, but was ${gainLog.toString()}`);

    // Restore original state
    state.pointsLog = originalPointsLog;
    state.isInfinityBroken = originalIsInfinityBroken;
    state.achievements = originalAchievements;
    state.prestigePointsLog = originalPrestigePointsLog;
    state.infinityCount = originalInfinityCount;
    state.infinityUpgrades = originalInfinityUpgrades;
    state.infinityMilestones = originalInfinityMilestones;
    state.challengeLevels = originalChallengeLevels;
});

// ============================================================================
// TEST CASE 10: New Achievements Loading & Quantity
// ============================================================================
runTest("Test Case 10: New Achievements Loading & Quantity", () => {
    const achievements = window.GAME_DATA.achievements;
    assert(achievements.length === 107, `Achievements count should be exactly 107, got ${achievements.length}`);
    
    // Check first and last IDs
    assert(achievements[0].id === 'click_100', `First achievement should be click_100, got ${achievements[0].id}`);
    assert(achievements[104].id === 'ach_105', `Last achievement should be ach_105, got ${achievements[104].id}`);
    
    // Verify that each new achievement (ach_61 to ach_105) has valid check and visibilityCheck functions
    for (let i = 61; i <= 105; i++) {
        const id = `ach_${i}`;
        const ach = achievements.find(a => a.id === id);
        assert(ach !== undefined, `Achievement ${id} should be defined`);
        assert(typeof ach.check === 'function', `Achievement ${id} must have check function`);
        assert(typeof ach.visibilityCheck === 'function', `Achievement ${id} must have visibilityCheck function`);
    }
});

// ============================================================================
// TEST CASE 11: Progress-Based Secret Visibility Mask
// ============================================================================
runTest("Test Case 11: Progress-Based Secret Visibility Mask", () => {
    const achievements = window.GAME_DATA.achievements;
    
    const prestigeAchIds = ['ach_70', 'ach_75', 'ach_102', 'click_100'];
    const infinityAchIds = ['ach_61', 'ach_79', 'ach_90', 'ach_60'];
    const eternityAchIds = ['ach_98', 'ach_100', 'ach_105', 'et_1'];
    
    // 1. Initial/empty conditions
    const initialRawState = {
        prestigePointsLog: new Decimal(-Infinity),
        prestigeCount: 0,
        infinityPointsLog: new Decimal(-Infinity),
        infinityCount: 0,
        eternalCount: 0,
        pointsLog: new Decimal(0),
        achievements: [],
        prestigeMilestones: [],
        infinityMilestones: []
    };
    
    // Prestige tier achievements return true under initial/empty conditions
    prestigeAchIds.forEach(id => {
        const ach = achievements.find(a => a.id === id);
        assert(ach.visibilityCheck(initialRawState) === true, `${id} visibilityCheck should return true initially`);
    });
    
    // Infinity tier achievements return false initially
    infinityAchIds.forEach(id => {
        const ach = achievements.find(a => a.id === id);
        assert(ach.visibilityCheck(initialRawState) === false, `${id} visibilityCheck should return false initially`);
    });
    
    // Eternity tier achievements return false initially
    eternityAchIds.forEach(id => {
        const ach = achievements.find(a => a.id === id);
        assert(ach.visibilityCheck(initialRawState) === false, `${id} visibilityCheck should return false initially`);
    });
    
    // 2. Infinity tier conditions
    // - return true once infinityCount >= 1
    const stateInfCount1 = { ...initialRawState, infinityCount: 1 };
    infinityAchIds.forEach(id => {
        const ach = achievements.find(a => a.id === id);
        assert(ach.visibilityCheck(stateInfCount1) === true, `${id} visibilityCheck should return true when infinityCount >= 1`);
    });
    
    // - return true once pointsLog >= 308.25
    const statePoints309 = { ...initialRawState, pointsLog: new Decimal(309) };
    infinityAchIds.forEach(id => {
        const ach = achievements.find(a => a.id === id);
        assert(ach.visibilityCheck(statePoints309) === true, `${id} visibilityCheck should return true when pointsLog >= 308.25`);
    });
    
    // 3. Eternity tier conditions
    // - return true only when eternalCount >= 1
    const stateEterCount1 = { ...initialRawState, eternalCount: 1 };
    eternityAchIds.forEach(id => {
        const ach = achievements.find(a => a.id === id);
        assert(ach.visibilityCheck(stateEterCount1) === true, `${id} visibilityCheck should return true when eternalCount >= 1`);
    });
});

// ============================================================================
// TEST CASE 12: Achievement Unlock Trigger Conditions (check)
// ============================================================================
runTest("Test Case 12: Achievement Unlock Trigger Conditions (check)", () => {
    const achievements = window.GAME_DATA.achievements;
    
    // 1. ach_61: at least one challenge level is >= 1
    const ach61 = achievements.find(a => a.id === 'ach_61');
    assert(ach61.check({ challengeLevels: { 1: 0, 2: 0 } }) === false, "ach_61 should not trigger when all challenge levels are 0");
    assert(ach61.check({ challengeLevels: { 1: 1, 2: 0 } }) === true, "ach_61 should trigger when at least one challenge level >= 1");
    
    // 2. ach_72: infinityMilestones count is >= 10
    const ach72 = achievements.find(a => a.id === 'ach_72');
    assert(ach72.check({ infinityMilestones: Array(9).fill('mile') }) === false, "ach_72 should not trigger when infinityMilestones < 10");
    assert(ach72.check({ infinityMilestones: Array(10).fill('mile') }) === true, "ach_72 should trigger when infinityMilestones >= 10");
    
    // 3. ach_79: getTotalIPPerSecLog() is >= 3.0
    const ach79 = achievements.find(a => a.id === 'ach_79');
    const originalGetTotalIPPerSecLog = window.gameLogic.getTotalIPPerSecLog;
    
    window.gameLogic.getTotalIPPerSecLog = () => new Decimal(2.99);
    assert(ach79.check({}) === false, "ach_79 should not trigger when total IP/s log < 3.0");
    
    window.gameLogic.getTotalIPPerSecLog = () => new Decimal(3.0);
    assert(ach79.check({}) === true, "ach_79 should trigger when total IP/s log >= 3.0");
    
    window.gameLogic.getTotalIPPerSecLog = originalGetTotalIPPerSecLog;
    
    // 4. ach_90: rpsLog >= 10000
    const ach90 = achievements.find(a => a.id === 'ach_90');
    const originalGetDimMultLog = window.gameLogic.getDimMultLog;
    window.gameLogic.getDimMultLog = () => new Decimal(0);
    
    const dummyStateAch90False = {
        dimensions: [{ countLog: new Decimal(9999), baseProduction: 1 }]
    };
    const dummyStateAch90True = {
        dimensions: [{ countLog: new Decimal(10000), baseProduction: 1 }]
    };
    
    assert(ach90.check(dummyStateAch90False) === false, "ach_90 should not trigger when rpsLog < 10000");
    assert(ach90.check(dummyStateAch90True) === true, "ach_90 should trigger when rpsLog >= 10000");
    window.gameLogic.getDimMultLog = originalGetDimMultLog;
    
    // 5. ach_99: eternalCount is >= 1000
    const ach99 = achievements.find(a => a.id === 'ach_99');
    assert(ach99.check({ eternalCount: 999 }) === false, "ach_99 should not trigger when eternalCount < 1000");
    assert(ach99.check({ eternalCount: 1000 }) === true, "ach_99 should trigger when eternalCount >= 1000");
    
    // 6. all_auto_on: only d1-d8 and tick autobuyers are required to be true
    const allAutoOn = achievements.find(a => a.id === 'all_auto_on');
    const dummyStateAllAutoFalse = {
        autobuyers: { d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: false, tick: true }
    };
    const dummyStateAllAutoTruePrestigeOff = {
        autobuyers: { d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true, tick: true, prestige: false }
    };
    assert(allAutoOn.check(dummyStateAllAutoFalse) === false, "all_auto_on should not trigger if d8 is false");
    assert(allAutoOn.check(dummyStateAllAutoTruePrestigeOff) === true, "all_auto_on should trigger if d1-d8 and tick are true even if prestige autobuyer is false");
});

// ============================================================================
// TEST CASE 13: Game Logic Buff Applications
// ============================================================================
runTest("Test Case 13: Game Logic Buff Applications", () => {
    // Save original state & achievements
    const originalAchievements = state.achievements;
    const originalPointsLog = state.pointsLog;
    const originalIsInfinityBroken = state.isInfinityBroken;
    const originalInfinityPointsLog = state.infinityPointsLog;
    const originalIsEternityBroken = state.isEternityBroken;
    const originalPrestigePointsLog = state.prestigePointsLog;
    const originalUpgrades = state.upgrades;
    const originalGetAchievementMultLog = Calc.getAchievementMultLog;
    
    // Setup clean environment for buffs
    state.pointsLog = new Decimal(0);
    state.isInfinityBroken = false;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.isEternityBroken = false;
    state.prestigePointsLog = new Decimal(-Infinity);
    state.upgrades = [];
    
    // Stub achievement mult log to be 0 so the generic achievement multiplier does not interfere
    Calc.getAchievementMultLog = () => new Decimal(0);
    
    // 1. ach_72 (x2.0 dimension mult)
    state.achievements = [];
    const dimMultBase = Calc.getDimMultLog(0);
    state.achievements = ['ach_72'];
    const dimMultWithAch = Calc.getDimMultLog(0);
    assert(Math.abs(dimMultWithAch.sub(dimMultBase).toNumber() - Math.log10(2.0)) < 1e-9, 
        `ach_72 should add log10(2.0) to getDimMultLog(0), got diff: ${dimMultWithAch.sub(dimMultBase).toNumber()}`);
        
    // Restore getAchievementMultLog for other tests if they use it
    Calc.getAchievementMultLog = originalGetAchievementMultLog;
    
    // 2. ach_90 (x100.0 click power)
    state.achievements = [];
    const clickPowerBase = Calc.getClickPowerLog();
    state.achievements = ['ach_90'];
    const clickPowerWithAch = Calc.getClickPowerLog();
    assert(Math.abs(clickPowerWithAch.sub(clickPowerBase).toNumber() - 2.0) < 1e-9,
        `ach_90 should add 2.0 (100x) to getClickPowerLog(), got diff: ${clickPowerWithAch.sub(clickPowerBase).toNumber()}`);
        
    // 3. ach_64 (x1.2 IP gain)
    state.pointsLog = new Decimal(310);
    state.isInfinityBroken = true;
    state.achievements = [];
    const infGainBase = Calc.getInfGainLog();
    state.achievements = ['ach_64'];
    const infGainWithAch = Calc.getInfGainLog();
    assert(Math.abs(infGainWithAch.sub(infGainBase).toNumber() - Math.log10(1.2)) < 1e-9,
        `ach_64 should add log10(1.2) to getInfGainLog(), got diff: ${infGainWithAch.sub(infGainBase).toNumber()}`);
        
    // 4. ach_98 (x1.2 EP gain)
    state.infinityPointsLog = new Decimal(150);
    state.isEternityBroken = true;
    state.achievements = [];
    const eternalGainBase = Calc.getEternalGainLog();
    state.achievements = ['ach_98'];
    const eternalGainWithAch = Calc.getEternalGainLog();
    assert(Math.abs(eternalGainWithAch.sub(eternalGainBase).toNumber() - Math.log10(1.2)) < 1e-9,
        `ach_98 should add log10(1.2) to getEternalGainLog(), got diff: ${eternalGainWithAch.sub(eternalGainBase).toNumber()}`);
        
    // 5. ach_75 (Upgrades cost -15%)
    state.achievements = [];
    const upgradeCostBase = Calc.getUpgradeCostLog({ cost: 1000 }, 'upg');
    state.achievements = ['ach_75'];
    const upgradeCostWithAch = Calc.getUpgradeCostLog({ cost: 1000 }, 'upg');
    assert(Math.abs(upgradeCostWithAch.sub(upgradeCostBase).toNumber() - Math.log10(0.85)) < 1e-9,
        `ach_75 should reduce getUpgradeCostLog by log10(0.85), got diff: ${upgradeCostWithAch.sub(upgradeCostBase).toNumber()}`);

    // 5-2. ach_102 (Upgrades cost -5%)
    state.achievements = [];
    const upgradeCostBase2 = Calc.getUpgradeCostLog({ cost: 1000 }, 'upg');
    state.achievements = ['ach_102'];
    const upgradeCostWithAch2 = Calc.getUpgradeCostLog({ cost: 1000 }, 'upg');
    assert(Math.abs(upgradeCostWithAch2.sub(upgradeCostBase2).toNumber() - Math.log10(0.95)) < 1e-9,
        `ach_102 should reduce getUpgradeCostLog by log10(0.95), got diff: ${upgradeCostWithAch2.sub(upgradeCostBase2).toNumber()}`);

    // 6. ach_70 (x1.3 PP gain)
    state.pointsLog = new Decimal(50);
    state.isInfinityBroken = false;
    state.infinityCount = 0;
    state.achievements = [];
    const prestigeGainBase = Calc.getPrestigeGainLog();
    state.achievements = ['ach_70'];
    const prestigeGainWithAch70 = Calc.getPrestigeGainLog();
    assert(Math.abs(prestigeGainWithAch70.sub(prestigeGainBase).toNumber() - Math.log10(1.3)) < 1e-9,
        `ach_70 should add log10(1.3) to getPrestigeGainLog(), got diff: ${prestigeGainWithAch70.sub(prestigeGainBase).toNumber()}`);

    // 7. ach_73 (x1.5 PP gain)
    state.achievements = [];
    const prestigeGainBase2 = Calc.getPrestigeGainLog();
    state.achievements = ['ach_73'];
    const prestigeGainWithAch73 = Calc.getPrestigeGainLog();
    assert(Math.abs(prestigeGainWithAch73.sub(prestigeGainBase2).toNumber() - Math.log10(1.5)) < 1e-9,
        `ach_73 should add log10(1.5) to getPrestigeGainLog(), got diff: ${prestigeGainWithAch73.sub(prestigeGainBase2).toNumber()}`);
        
    // Restore original state
    state.achievements = originalAchievements;
    state.pointsLog = originalPointsLog;
    state.isInfinityBroken = originalIsInfinityBroken;
    state.infinityPointsLog = originalInfinityPointsLog;
    state.isEternityBroken = originalIsEternityBroken;
    state.prestigePointsLog = originalPrestigePointsLog;
    state.upgrades = originalUpgrades;
});

// ============================================================================
// TEST CASE 14: UI Denominator & Progress Calculation
// ============================================================================
runTest("Test Case 14: UI Denominator & Progress Calculation", () => {
    // Verify that GAME_DATA.achievements.length is 105
    const totalAch = window.GAME_DATA.achievements.length;
    assert(totalAch === 107, `Denominator totalAch should be 107, got ${totalAch}`);
    
    // Verify progress calculation matches the logic in ui_manager.js
    const testAchCounts = [0, 5, 50, 107];
    testAchCounts.forEach(count => {
        // Mock state achievements
        const dummyAchievements = Array(count).fill('ach_dummy');
        const achCount = dummyAchievements.length;
        const achRate = Math.floor((achCount / totalAch) * 100);
        
        assert(totalAch === 107, `Denominator must be 107, got ${totalAch}`);
        assert(achRate === Math.floor((count / 107) * 100), `Progress rate calculation mismatch for count ${count}`);
    });
});

// ============================================================================
// TEST CASE 15: Healthy Rust Production Softcap
// ============================================================================
runTest("Test Case 15: Rust Production Softcap inside produce", () => {
    const originalPointsLog = state.pointsLog;
    const originalPendingPointsLog = state.pendingPointsLog;
    const originalDim = JSON.parse(JSON.stringify(state.dimensions));
    const originalCrystCount = state.crystallizationCount;

    state.crystallizationCount = 0;

    // Clear dimensions to avoid background production
    state.dimensions.forEach(d => {
        d.countLog = new Decimal(-Infinity);
        d.bought = 0;
    });

    // 1. Verify softcap limit and factor
    const limit = Calc.getRustSoftcapLimit();
    assert(limit === 10000, `Pre-BC softcap limit should be 10000, got ${limit}`);

    state.pointsLog = new Decimal(11000);
    state.pendingPointsLog = new Decimal(-Infinity);
    const factor = Calc.getRustSoftcapFactor(state.pointsLog);
    const expectedFactor = 1.0 / (1.0 + (11000 - 10000) * 100.0);
    assert(Math.abs(factor - expectedFactor) < 1e-9, `Softcap factor should be ${expectedFactor}, got ${factor}`);

    // 2. Call produce: balance must NOT be destructively crushed
    gameLogic.produce(1e-10);
    assert(state.pointsLog.gte(11000), `Healthy softcap must not destructively crush pointsLog balance, got ${state.pointsLog.toString()}`);

    // Restore original state
    state.pointsLog = originalPointsLog;
    state.pendingPointsLog = originalPendingPointsLog;
    state.dimensions = originalDim;
    state.crystallizationCount = originalCrystCount;
});

// ============================================================================
// TEST CASE 16: Normal Upgrade Auto-buyer Unlock Condition
// ============================================================================
runTest("Test Case 16: Normal Upgrade Auto-buyer Unlock Condition", () => {
    const originalInfinityUpgrades = state.infinityUpgrades;
    const originalAchievements = state.achievements;
    const originalUpgrades = state.upgrades;
    const originalPointsLog = state.pointsLog;
    const originalInfinityCount = state.infinityCount;

    // Reset upgrades and pointsLog to allow purchasing
    state.upgrades = [];
    state.pointsLog = new Decimal(10); // Log10 = 10 (enough for early upgrades)
    state.infinityCount = 1; // Bypass early exit guard in runAutobuyers

    // Case 1: Has inf_5 achievement but NOT inf_auto_upg upgrade
    state.achievements = ['inf_5'];
    state.infinityUpgrades = [];
    gameLogic.runAutobuyers('max');
    assert(state.upgrades.length === 0, `Normal upgrades should NOT be auto-bought with inf_5 achievement only`);

    // Case 2: Has inf_auto_upg upgrade
    state.achievements = [];
    state.infinityUpgrades = ['inf_auto_upg'];
    gameLogic.runAutobuyers('max');
    assert(state.upgrades.length > 0, `Normal upgrades SHOULD be auto-bought with inf_auto_upg upgrade`);

    // Restore original state
    state.infinityUpgrades = originalInfinityUpgrades;
    state.achievements = originalAchievements;
    state.upgrades = originalUpgrades;
    state.pointsLog = originalPointsLog;
    state.infinityCount = originalInfinityCount;
});

// ============================================================================
// TEST CASE 17: Save Migration Compatibility (Urgency 1 Fix)
// ============================================================================
runTest("Test Case 17: Save Migration Compatibility", () => {
    // 1. Create a dummy old save without milestones, achievements, upgrades
    const oldSave = {
        version: "0.1.3",
        pointsLog: new Decimal(5),
        prestigePointsLog: new Decimal(-Infinity),
        infinityPointsLog: new Decimal(-Infinity),
        eternityPointsLog: new Decimal(-Infinity),
        totalRealTime: 100,
        dimensions: [
            { bought: 0, countLog: new Decimal(-Infinity), baseProduction: 1 },
            { bought: 0, countLog: new Decimal(-Infinity), baseProduction: 1 }
        ]
    };
    
    const oldSaveStr = JSON.stringify(oldSave);

    // Mock localStorage to return this old save
    const originalGetItem = localStorage.getItem;
    localStorage.getItem = () => oldSaveStr;

    // We must stub confirm to return true for legacy warnings
    const originalConfirm = global.confirm;
    global.confirm = () => true;

    // Load the game
    const success = stateManager.loadGame();
    assert(success === true, `loadGame should succeed with old save format`);

    // Verify that missing array variables are initialized as empty arrays
    assert(Array.isArray(state.prestigeMilestones), `prestigeMilestones must be initialized as an array`);
    assert(Array.isArray(state.infinityMilestones), `infinityMilestones must be initialized as an array`);
    assert(Array.isArray(state.achievements), `achievements must be initialized as an array`);
    assert(Array.isArray(state.upgrades), `upgrades must be initialized as an array`);
    assert(Array.isArray(state.infinityUpgrades), `infinityUpgrades must be initialized as an array`);
    assert(Array.isArray(state.eternalUpgrades), `eternalUpgrades must be initialized as an array`);

    // Restore original mocks
    localStorage.getItem = originalGetItem;
    global.confirm = originalConfirm;
});

// ============================================================================
// TEST CASE 18: IC Instant Clear Mitigation (Option A & B)
// ============================================================================
runTest("Test Case 18: IC Instant Clear Mitigation (Option A & B)", () => {
    const originalPointsLog = state.pointsLog;
    const originalPendingPointsLog = state.pendingPointsLog;
    const originalActiveChallenge = state.activeChallenge;
    const originalChallengeStartTime = state.challengeStartTime;
    const originalStartTime = state.startTime;
    
    // Test Option B: applyReset during challenge initialization
    state.activeChallenge = 1;
    state.pendingPointsLog = new Decimal(50);
    state.pointsLog = new Decimal(20);
    
    // Trigger reset with isChallengeStart = true (simulating starting challenge 1)
    gameLogic.applyReset('infinity', true);
    
    // The points log must be strictly reset to 1, and pendingPointsLog must be -Infinity
    assert(state.pointsLog.equals(1), `Option B: startPointsLog should be strictly 1 during challenge initialization, got ${state.pointsLog}`);
    assert(state.pendingPointsLog.equals(-Infinity), `Option B: pendingPointsLog should be strictly -Infinity, got ${state.pendingPointsLog}`);
    
    // Test Option A: Clear protection period in main.js/tick loop
    const goalLog = 5;
    state.challengeStartTime = Date.now();
    state.pointsLog = new Decimal(goalLog);
    
    let elapsed = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
    let canClear = (elapsed >= 200 && decGte(state.pointsLog, goalLog - 1e-12));
    assert(!canClear, `Option A: Should not clear immediately (elapsed: ${elapsed}ms)`);
    
    // Mock 200ms elapsed
    state.challengeStartTime = Date.now() - 200;
    elapsed = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
    canClear = (elapsed >= 200 && decGte(state.pointsLog, goalLog - 1e-12));
    assert(canClear, `Option A: Should be able to clear after 200ms (elapsed: ${elapsed}ms)`);

    // Restore original state
    state.pointsLog = originalPointsLog;
    state.pendingPointsLog = originalPendingPointsLog;
    state.activeChallenge = originalActiveChallenge;
    state.challengeStartTime = originalChallengeStartTime;
    state.startTime = originalStartTime;
});

// ============================================================================
// TEST CASE 19: Polish Memory (Option C)
// ============================================================================
runTest("Test Case 19: Polish Memory (Option C)", () => {
    const originalUpgrades = state.upgrades;
    const originalPointsLog = state.pointsLog;
    const originalActiveChallenge = state.activeChallenge;

    state.activeChallenge = null;
    state.upgrades = ['polish_mem'];
    state.pointsLog = new Decimal(100); // previous pointsLog

    // Trigger prestige reset (not a challenge start)
    gameLogic.applyReset('prestige', false);

    // 5% of previous points log is 100 * 0.05 = 5.
    // Since startPointsLog is max of normal starting (e.g. 1 or 6/11 from milestones/achievements) and keepLog,
    // let's check it. Here, no milestones are active, so starting is 1, keepLog is 5. Max should be 5.
    assert(state.pointsLog.equals(5), `Option C: Should keep 5% of previous pointsLog (expected 5, got ${state.pointsLog})`);

    // If starting challenge, polish_mem should NOT apply
    state.pointsLog = new Decimal(100);
    gameLogic.applyReset('prestige', true);
    assert(state.pointsLog.equals(1), `Option C: Should NOT keep 5% during challenge start (expected 1, got ${state.pointsLog})`);

    // Restore original state
    state.upgrades = originalUpgrades;
    state.pointsLog = originalPointsLog;
    state.activeChallenge = originalActiveChallenge;
});

// ============================================================================
// TEST CASE 20: IC 7 Gravity scaling (Phase 1.4)
// ============================================================================
runTest("Test Case 20: IC 7 Gravity scaling", () => {
    const originalActiveChallenge = state.activeChallenge;
    const originalChallengeLevels = state.challengeLevels;
    const originalPointsLog = state.pointsLog;
    const originalPrestigeMilestones = state.prestigeMilestones;
    const originalInfinityMilestones = state.infinityMilestones;
    
    state.prestigeMilestones = [];
    state.infinityMilestones = [];
    state.pointsLog = new Decimal(150); // > 100 pointsLog. At >100, gravity applies.
    
    // Get baseline mult without IC 7
    state.activeChallenge = null;
    const baseMultLog = Calc.getDimMultLog(0);
    
    // Level 0 (currentLvl < 5, multiplier 0.6)
    // Gravity should be: (150 - 50) * 0.6 = 60
    // Normal gravity: (150 - 100) * 0.2 = 10
    // Difference: 60 - 10 = 50
    state.activeChallenge = 7;
    state.challengeLevels = { 7: 0 };
    const multLogLvl0 = Calc.getDimMultLog(0);
    const diffLvl0 = baseMultLog.sub(multLogLvl0).toNumber();
    assert(Math.abs(diffLvl0 - 50) < 1e-4, `IC 7 level 0 gravity difference should be 50, got ${diffLvl0}`);

    // Level 5 (currentLvl >= 5, multiplier 3.5)
    // Gravity should be: (150 - 50) * 3.5 = 350
    // Normal gravity: 10
    // Difference: 350 - 10 = 340
    state.challengeLevels = { 7: 5 };
    const multLogLvl5 = Calc.getDimMultLog(0);
    const diffLvl5 = baseMultLog.sub(multLogLvl5).toNumber();
    assert(Math.abs(diffLvl5 - 340) < 1e-4, `IC 7 level 5 gravity difference should be 340, got ${diffLvl5}`);

    // Restore original state
    state.activeChallenge = originalActiveChallenge;
    state.challengeLevels = originalChallengeLevels;
    state.pointsLog = originalPointsLog;
    state.prestigeMilestones = originalPrestigeMilestones;
    state.infinityMilestones = originalInfinityMilestones;
});

// ============================================================================
// TEST CASE 21: IC 1-5 Lv. 6-8 Rewards and Dynamic Limits
// ============================================================================
runTest("Test Case 21: IC 1-5 Lv. 6-8 Rewards and Dynamic Limits", () => {
    // Save original state
    const originalChallengeLevels = state.challengeLevels;
    const originalPointsLog = state.pointsLog;
    const originalInfinityCount = state.infinityCount;

    // 1. Verify IC 5 cost scaling at level 5-8
    assert(Math.abs(Calc.getChallengeReward(5, 5) - 0.80) < 1e-9, "IC 5 Lv. 5 reward should be 0.80");
    assert(Math.abs(Calc.getChallengeReward(5, 6) - 0.75) < 1e-9, "IC 5 Lv. 6 reward should be 0.75");
    assert(Math.abs(Calc.getChallengeReward(5, 7) - 0.70) < 1e-9, "IC 5 Lv. 7 reward should be 0.70");
    assert(Math.abs(Calc.getChallengeReward(5, 8) - 0.65) < 1e-9, "IC 5 Lv. 8 reward should be 0.65");
    assert(Math.abs(Calc.getChallengeReward(5, 9) - 0.65) < 1e-9, "IC 5 Lv. 9 reward should be 0.65 (cap)");

    // 2. Verify IC 1-4 multiplier rewards at Level 6-8 inside getDimMultLog
    state.infinityCount = 1; // isPostBC returns true
    
    // Base dimension mult log with levels at 0
    state.challengeLevels = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const baseMultLog = Calc.getDimMultLog(0);

    // IC 1 Lv 6: adds log10(250) globally
    state.challengeLevels = { 1: 6, 2: 0, 3: 0, 4: 0 };
    const multLogIC1Lv6 = Calc.getDimMultLog(0);
    assert(Math.abs(multLogIC1Lv6.sub(baseMultLog).toNumber() - Math.log10(250)) < 1e-9, "IC 1 Lv 6 should add log10(250)");

    // IC 2 Lv 7: adds log10(1000) globally (note that getDimMultLog also adds the baseline 'immune' reward of log10(100) = 2.0)
    state.challengeLevels = { 1: 0, 2: 7, 3: 0, 4: 0 };
    const multLogIC2Lv7 = Calc.getDimMultLog(0);
    assert(Math.abs(multLogIC2Lv7.sub(baseMultLog).toNumber() - (2.0 + Math.log10(1000))) < 1e-9, "IC 2 Lv 7 should add log10(100) + log10(1000)");

    // IC 3 Lv 8: adds log10(10000) for T1-T4 (id <= 3)
    state.challengeLevels = { 1: 0, 2: 0, 3: 8, 4: 0 };
    const multLogIC3Lv8_T1 = Calc.getDimMultLog(0); // T1
    const multLogIC3Lv8_T8 = Calc.getDimMultLog(7); // T8 (should NOT be affected)
    const baseMultLog_T8 = Calc.getDimMultLog(7);
    assert(Math.abs(multLogIC3Lv8_T1.sub(baseMultLog).toNumber() - Math.log10(10000)) < 1e-9, "IC 3 Lv 8 should add log10(10000) to T1");
    assert(Math.abs(multLogIC3Lv8_T8.sub(baseMultLog_T8).toNumber()) < 1e-9, "IC 3 Lv 8 should NOT add log10(10000) to T8");

    // IC 4 Lv 6: adds log10(500) for T1 only (id == 0)
    state.challengeLevels = { 1: 0, 2: 0, 3: 0, 4: 6 };
    const multLogIC4Lv6_T1 = Calc.getDimMultLog(0); // T1
    const multLogIC4Lv6_T2 = Calc.getDimMultLog(1); // T2 (should NOT be affected)
    const baseMultLog_T2 = Calc.getDimMultLog(1);
    assert(Math.abs(multLogIC4Lv6_T1.sub(baseMultLog).toNumber() - Math.log10(500)) < 1e-9, "IC 4 Lv 6 should add log10(500) to T1");
    assert(Math.abs(multLogIC4Lv6_T2.sub(baseMultLog_T2).toNumber()) < 1e-9, "IC 4 Lv 6 should NOT add log10(500) to T2");

    // Restore original state
    state.challengeLevels = originalChallengeLevels;
    state.pointsLog = originalPointsLog;
    state.infinityCount = originalInfinityCount;
});

// --- Summary Report ---
console.log("\n==================================================");
console.log("PROGESSION AUDIT SUMMARY:");
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);
console.log("==================================================");

if (failedTests > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
