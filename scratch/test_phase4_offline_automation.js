/**
 * test_phase4_offline_automation.js
 * Comprehensive unit test suite for Phase 4:
 * 1. Offline Prestige Points (PP) gain:
 *    - Pre-BC: no PP gain without auto-prestige or CM1
 *    - Post-BC: auto-prestige calculation (fixed, time, relative modes) with cycle counts
 *    - Post-Cryst: CM1 (cryst_mile_1) 100% PP/s gain
 * 2. Sculpture Polish XP offline grant (+1.0 XP/s) for exhibited sculptures
 * 3. Reactor crystal growth & Ostwald warm-bath ripening offline catch-up
 * 4. Automation Tab Display Control (Clean Separation & persistence across resets)
 * 5. Offline Modal copy separation (Pre-BC vs Post-BC)
 * 6. Mathematical integrity (no NaN or unexpected Infinity)
 */

const fs = require('fs');
const vm = require('vm');
const Decimal = require('../break_eternity.js');

// Mock DOM and global environment
global.window = global;
global.Decimal = Decimal;
global.NUMBER_LIMIT_LOG = 308.25471555991675;

global.decGt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gt(db);
};
global.decGte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gte(db);
};
global.decLt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lt(db);
};
global.decLte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lte(db);
};

const mockLocalStorage = {};
global.localStorage = {
    getItem: (k) => mockLocalStorage[k] || null,
    setItem: (k, v) => { mockLocalStorage[k] = String(v); },
    removeItem: (k) => { delete mockLocalStorage[k]; }
};

const mockElements = {};
global.document = {
    getElementById: (id) => {
        if (!mockElements[id]) {
            mockElements[id] = {
                style: {},
                classList: {
                    add: () => {},
                    remove: () => {},
                    contains: () => false,
                    toggle: () => {}
                },
                innerText: '',
                innerHTML: '',
                textContent: '',
                setAttribute: () => {},
                getAttribute: () => null
            };
        }
        return mockElements[id];
    },
    querySelectorAll: () => [],
    addEventListener: () => {}
};

// Load core files
const loadScript = (relativePath) => {
    const code = fs.readFileSync(relativePath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
global.addLog = mathUtils.addLog;
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
global.state = createInitialState();

const DIMENSION_NAMES = ['scraper', 'steel_wool', 'wire_brush', 'sandpaper', 'grinder', 'sandblaster', 'acid_bath', 'laser_cleaner'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
for (let i = 0; i < 8; i++) {
    state.dimensions.push({
        id: i,
        name: DIMENSION_NAMES[i],
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
        baseProduction: (i === 0 ? 1 : 0.1)
    });
}

loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (!condition) {
        failCount++;
        console.error(`❌ FAIL: ${message}`);
        throw new Error(message);
    } else {
        passCount++;
        console.log(`✅ PASS: ${message}`);
    }
}

function approxEqual(a, b, epsilon = 1e-4) {
    return Math.abs(a - b) < epsilon;
}

console.log("\n=======================================================");
console.log("🚀 STARTING PHASE 4 UNIT TESTS: OFFLINE & AUTOMATION");
console.log("=======================================================\n");

// ---------------------------------------------------------------------------
// TEST 1: Pre-BC Offline Progress & Clean Separation
// ---------------------------------------------------------------------------
console.log("--- TEST 1: Pre-BC Offline Progress & Clean Separation ---");
state.crystallizationCount = 0;
state.infinityCount = 0;
state.totalPrestigeCount = 0;
state.prestigeCount = 0;
state.prestigePointsLog = new Decimal(-Infinity);
state.infinityMilestones = [];
state.crystalMilestones = [];
state.autobuyers = {};
state.hasUnlockedAutomation = false;

// Give some points & dimensions
state.pointsLog = new Decimal(5);
state.dimensions[0].countLog = new Decimal(1);

const preBcSummary = Calc.calculateOfflineProgress(3600);

assert(decGt(preBcSummary.rustGainedLog, -Infinity), "Pre-BC gains rust offline");
assert(preBcSummary.ppGainedLog.toNumber() === -Infinity, "Pre-BC does NOT gain PP offline without auto-prestige or CM1");
assert(preBcSummary.ipGainedLog.toNumber() === -Infinity, "Pre-BC does NOT gain IP offline");
assert(preBcSummary.sculptureXpGained === 0, "Pre-BC gains 0 sculpture XP offline");
assert(preBcSummary.massGained === 0, "Pre-BC gains 0 crystal mass offline");
assert(preBcSummary.heGained === 0, "Pre-BC gains 0 harmonic energy offline");
assert(state.hasUnlockedAutomation === false, "Pre-BC hasUnlockedAutomation remains false initially");

// ---------------------------------------------------------------------------
// TEST 2: Post-BC Offline Auto-Prestige (Modes: fixed, time, relative)
// ---------------------------------------------------------------------------
console.log("\n--- TEST 2: Post-BC Offline Auto-Prestige ---");
state.infinityCount = 1;
state.totalPrestigeCount = 5;
state.prestigeCount = 5;
state.prestigePointsLog = new Decimal(10);
state.infinityMilestones = ['inf_mile_10'];
state.crystalMilestones = []; // No CM1

// 2a. Fixed mode: target = 20 log
state.autobuyers = {
    prestige: true,
    prestigeSettings: {
        mode: "fixed",
        value: "20",
        lastPrestigeGainLog: "20"
    }
};

const fixedSummary = Calc.calculateOfflineProgress(100); // 100 sec, cycleInterval = 2.0 -> 50 cycles
const expectedFixedPPLog = new Decimal(20).add(Math.log10(50)); // 20 + 1.69897 = 21.69897
assert(approxEqual(fixedSummary.ppGainedLog.toNumber(), expectedFixedPPLog.toNumber()), 
    `Fixed mode PP gain matches: expected ${expectedFixedPPLog.toNumber()}, got ${fixedSummary.ppGainedLog.toNumber()}`);
assert(state.prestigeCount === 55, `Prestige count incremented by 50 (got ${state.prestigeCount})`);
assert(state.totalPrestigeCount === 55, `Total prestige count incremented by 50 (got ${state.totalPrestigeCount})`);
assert(fixedSummary.sculptureXpGained === 0, "Post-BC (crystallizationCount === 0) has 0 sculpture XP");

// 2b. Time mode: interval = 10 sec, no ach_101
state.autobuyers.prestigeSettings = {
    mode: "time",
    value: "10",
    lastPrestigeGainLog: "15"
};
const prevPPLog = state.prestigePointsLog;
const prevCount = state.prestigeCount;
const timeSummary = Calc.calculateOfflineProgress(60); // 60 sec, interval = 10 -> 6 cycles
const expectedTimePPLog = new Decimal(15).add(Math.log10(6));
assert(approxEqual(timeSummary.ppGainedLog.toNumber(), expectedTimePPLog.toNumber()),
    `Time mode PP gain matches: expected ${expectedTimePPLog.toNumber()}, got ${timeSummary.ppGainedLog.toNumber()}`);
assert(state.prestigeCount === prevCount + 6, `Prestige count incremented by 6 (got ${state.prestigeCount})`);

// 2c. Relative mode: 10x (+1 log) over lastGain = 15 -> target = 16
state.pointsLog = new Decimal(200);
state.prestigeMilestones = ['pre_180']; // Removes prestige divisor penalty so currentGain > 16
state.autobuyers.prestigeSettings = {
    mode: "relative",
    value: "10",
    lastPrestigeGainLog: "15"
};
const relSummary = Calc.calculateOfflineProgress(40); // 40 sec, 2.0s interval -> 20 cycles
const expectedRelPPLog = new Decimal(16).add(Math.log10(20));
assert(approxEqual(relSummary.ppGainedLog.toNumber(), expectedRelPPLog.toNumber()),
    `Relative mode PP gain matches: expected ${expectedRelPPLog.toNumber()}, got ${relSummary.ppGainedLog.toNumber()}`);


// ---------------------------------------------------------------------------
// TEST 3: Post-Crystallization Offline (CM1, Sculpture Polish XP, Warm-Bath Ripening, Crystal Growth)
// ---------------------------------------------------------------------------
console.log("\n--- TEST 3: Post-Crystallization Offline ---");
state.crystallizationCount = 1;
state.crystalMilestones = ['cryst_mile_1']; // CM1 active: 100% PP/s
state.pointsLog = new Decimal(200);

// Setup sculptures and sculpturePolish
state.sculpturePolish = {
    sc_test_1: { level: 0, xp: 10 },
    sc_test_2: { level: 0, xp: 50 }
};
state.exhibitionSlots = ['sc_test_1', null, 'sc_test_2'];

// Setup reactor with akaganeite for ripening & raw crystallon
state.crystalMass = {
    goethite: 10.0,
    hematite: 5.0,
    magnetite: 5.0,
    akaganeite: 20.0
};
state.crystalMassCap = 500.0;
state.reactorRipeningActive = true;
state.reactorSettings = {
    temperature: 70, // Inside 60-80°C warm-bath window
    humidity: 50,
    ph: 7.0,
    aeration: 0
};
state.rawCrystallon = 100.0;
state.reactorDissolvedSolute = 5.0;

const crystSummary = Calc.calculateOfflineProgress(60); // 60 seconds offline

// 3a. CM1 PP Gain (100% PP/sec)
assert(decGt(crystSummary.ppGainedLog, 0), "CM1 grants offline PP at 100% rate");

// 3b. Sculpture Polish XP
assert(crystSummary.sculptureXpGained === 60.0, `Sculpture XP gained should be 60.0, got ${crystSummary.sculptureXpGained}`);
const p1 = state.sculpturePolish['sc_test_1'];
const p2 = state.sculpturePolish['sc_test_2'];
// Level 0 requires 100 XP (or check level up)
assert(p1.xp > 10 || p1.level > 0, `sc_test_1 gained XP or leveled up: level ${p1.level}, xp ${p1.xp}`);
assert(p2.xp > 50 || p2.level > 0, `sc_test_2 gained XP or leveled up: level ${p2.level}, xp ${p2.xp}`);


// 3c. Warm-Bath Ripening (Ostwald Ripening)
// Over 60 seconds at 0.05 decay: akaganeite decays by 20 * (1 - e^(-3)) = 20 * (1 - 0.049787) = 19.0042g
// Remaining akaganeite should be ~0.9957g
assert(state.crystalMass.akaganeite < 2.0, `Akaganeite decayed significantly, remaining: ${state.crystalMass.akaganeite}`);
assert(crystSummary.massGained > 0, `Mass gained recorded from ripening and crystal growth: ${crystSummary.massGained}`);

// 3d. Raw crystallon consumption
assert(state.rawCrystallon < 100.0, `Raw crystallon was consumed, remaining: ${state.rawCrystallon}`);

// ---------------------------------------------------------------------------
// TEST 4: Automation Category Display Control & Persistence Across Resets
// ---------------------------------------------------------------------------
console.log("\n--- TEST 4: Automation Tab Display Control & Persistence ---");

// Initial state hasUnlockedAutomation is false
const freshState = createInitialState();
assert(freshState.hasUnlockedAutomation === false, "Fresh state hasUnlockedAutomation is false");

// Unlock via challenge clear or infinity reset
state.hasUnlockedAutomation = false;
assert(state.hasUnlockedAutomation === false, "Initial state.hasUnlockedAutomation is false");

// Simulate Infinity Reset
Action.applyReset('infinity');
assert(state.hasUnlockedAutomation === true, "Infinity reset unlocks hasUnlockedAutomation = true");

// Simulate Crystallization Reset
Action.applyReset('crystallization');
assert(state.hasUnlockedAutomation === true, "Crystallization reset PRESERVES hasUnlockedAutomation = true (never resets)");

// Verify state migration
const legacyStatePreBC = { infinityCount: 0, totalPrestigeCount: 0, challengeLevels: {} };
stateMigrations.migrate(legacyStatePreBC, createInitialState());
assert(legacyStatePreBC.hasUnlockedAutomation === false, "Migration leaves pre-BC save hasUnlockedAutomation as false");

const legacyStatePostBC = { infinityCount: 1, totalPrestigeCount: 10, challengeLevels: {} };
stateMigrations.migrate(legacyStatePostBC, createInitialState());
assert(legacyStatePostBC.hasUnlockedAutomation === true, "Migration upgrades post-BC save hasUnlockedAutomation to true");

// ---------------------------------------------------------------------------
// TEST 5: No NaN or unexpected Infinity
// ---------------------------------------------------------------------------
console.log("\n--- TEST 5: Math Integrity (No NaN / Unexpected Infinity) ---");
assert(!isNaN(state.reactorDissolvedSolute), "state.reactorDissolvedSolute is not NaN");
assert(!isNaN(state.reactorSupersaturation), "state.reactorSupersaturation is not NaN");
assert(!isNaN(state.crystalMass.goethite), "state.crystalMass.goethite is not NaN");
assert(!isNaN(state.crystalMass.hematite), "state.crystalMass.hematite is not NaN");
assert(!isNaN(state.crystalMass.magnetite), "state.crystalMass.magnetite is not NaN");
assert(!isNaN(state.crystalMass.akaganeite), "state.crystalMass.akaganeite is not NaN");
assert(!isNaN(crystSummary.massGained), "crystSummary.massGained is not NaN");
assert(!isNaN(crystSummary.sculptureXpGained), "crystSummary.sculptureXpGained is not NaN");
assert(!isNaN(crystSummary.heGained), "crystSummary.heGained is not NaN");
assert(!isNaN(crystSummary.ppGainedLog.toNumber()), "crystSummary.ppGainedLog is not NaN");

// ---------------------------------------------------------------------------
// TEST 6: UI Display & Clean Separation Verification
// ---------------------------------------------------------------------------
console.log("\n--- TEST 6: UI Display & Clean Separation Verification ---");

loadScript('ui/ui_formatter.js');
global.formatLog = global.window.formatLog;
global.formatTime = global.window.formatTime;
loadScript('ui/ui_templates.js');
loadScript('ui/ui_manager.js');

// 6a. UI Navigation Display Control
const uiElements = {
    tabGroupAutomation: { style: { display: 'none' } },
    mobileNavBtnAutomation: { style: { display: 'none' } },
    tabBtnAutomation: { style: { display: 'none' } },
    offlineModal: { style: { display: 'none' }, classList: { add: () => {}, remove: () => {} } },
    offlineTimeText: { textContent: '' },
    offlineSummaryContainer: { style: { display: 'none' }, innerHTML: '' },
    offlinePointsText: { textContent: '' },
    offlineNoteText: { textContent: '' }
};

uiManager.elements = uiElements;

// Test Pre-BC: hasUnlockedAutomation is false
state.hasUnlockedAutomation = false;
state.challengeLevels = {};
state.infinityCount = 0;
state.totalInfinityCount = 0;
state.crystallizationCount = 0;
state.totalCrystallizationCount = 0;

UITemplates.updateUIResetButtons.call({ elements: uiElements }, 'scientific');
assert(uiElements.tabGroupAutomation.style.display === 'none', "UI: tabGroupAutomation is hidden when hasUnlockedAutomation is false");
assert(uiElements.mobileNavBtnAutomation.style.display === 'none', "UI: mobileNavBtnAutomation is hidden when hasUnlockedAutomation is false");

// Test Unlocked: hasUnlockedAutomation is true
state.hasUnlockedAutomation = true;
UITemplates.updateUIResetButtons.call({ elements: uiElements }, 'scientific');
assert(uiElements.tabGroupAutomation.style.display === '', "UI: tabGroupAutomation is visible when hasUnlockedAutomation is true");
assert(uiElements.mobileNavBtnAutomation.style.display === 'flex', "UI: mobileNavBtnAutomation is visible when hasUnlockedAutomation is true");

// 6b. UI Offline Modal Pre-BC
state.infinityCount = 0;
state.totalInfinityCount = 0;
state.crystallizationCount = 0;
state.totalPrestigeCount = 0;
state.hasOfflineTime = true;
state.storedOfflineTime = 1200;
state.lastOfflineSummary = {
    rustGainedLog: new Decimal(10),
    ppGainedLog: new Decimal(-Infinity),
    ipGainedLog: new Decimal(-Infinity),
    massGained: 0,
    heGained: 0,
    sculptureXpGained: 0
};

uiManager.showOfflineReport();
assert(uiElements.offlineNoteText.textContent.includes("ゲーム内の自動機能"), 
    `UI: Pre-BC note text contains safe wording: got "${uiElements.offlineNoteText.textContent}"`);
assert(!uiElements.offlineNoteText.textContent.includes("自動クランチ"), 
    "UI: Pre-BC note text does NOT leak Post-BC terms like 自動クランチ");
assert(!uiElements.offlineSummaryContainer.innerHTML.includes("記憶獲得 (PP)"), 
    "UI: Pre-BC summary does NOT show PP gain line");
assert(!uiElements.offlineSummaryContainer.innerHTML.includes("超次元彫刻の研磨"), 
    "UI: Pre-BC summary does NOT show sculpture XP line");

// 6c. UI Offline Modal Post-BC (with PP gain)
state.infinityCount = 1;
state.totalPrestigeCount = 10;
state.hasOfflineTime = true;
state.storedOfflineTime = 1200;
state.lastOfflineSummary = {
    rustGainedLog: new Decimal(25),
    ppGainedLog: new Decimal(15),
    ipGainedLog: new Decimal(5),
    massGained: 0,
    heGained: 0,
    sculptureXpGained: 0
};

uiManager.showOfflineReport();
assert(uiElements.offlineNoteText.textContent.includes("自動転生や自動BC"), 
    `UI: Post-BC note text displays advanced wording: got "${uiElements.offlineNoteText.textContent}"`);
assert(uiElements.offlineSummaryContainer.innerHTML.includes("記憶獲得 (PP):"), 
    "UI: Post-BC summary displays PP gain line");
assert(uiElements.offlineSummaryContainer.innerHTML.includes("無限ポイント (IP):"), 
    "UI: Post-BC summary displays IP gain line");
assert(!uiElements.offlineSummaryContainer.innerHTML.includes("展示彫刻研磨XP"), 
    "UI: Post-BC summary does NOT show sculpture XP line");

// 6d. UI Offline Modal Post-Crystallization (with Sculpture XP)
state.crystallizationCount = 1;
state.hasOfflineTime = true;
state.storedOfflineTime = 1200;
state.lastOfflineSummary = {
    rustGainedLog: new Decimal(50),
    ppGainedLog: new Decimal(30),
    ipGainedLog: new Decimal(15),
    massGained: 25.5,
    heGained: 10.0,
    sculptureXpGained: 120.0
};

uiManager.showOfflineReport();
assert(uiElements.offlineSummaryContainer.innerHTML.includes("展示彫刻研磨XP:"), 
    "UI: Post-Cryst summary displays sculpture polish XP line");
assert(uiElements.offlineSummaryContainer.innerHTML.includes("+120 XP"), 
    "UI: Post-Cryst summary shows formatted XP gain");

console.log("\n=======================================================");
console.log(`🎉 ALL PHASE 4 UNIT TESTS PASSED! (${passCount} passed, ${failCount} failed)`);
console.log("=======================================================\n");

