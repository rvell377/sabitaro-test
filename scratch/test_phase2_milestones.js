const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

global.window = global;
global.localStorage = { setItem: () => {}, getItem: () => null, removeItem: () => {} };
global.document = {
    getElementById: (id) => ({
        id: id,
        textContent: '',
        innerHTML: '',
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
        setAttribute: () => {},
        removeAttribute: () => {},
        addEventListener: () => {}
    }),
    querySelectorAll: () => [],
    createElement: () => ({
        style: {},
        classList: { add: () => {}, remove: () => {} },
        setAttribute: () => {},
        innerHTML: ''
    })
};
global.document.body = {
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {},
    removeAttribute: () => {}
};
global.Decimal = require('../break_eternity.js');
global.saveGame = () => {};

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('../core/math_utils.js');
loadScript('../core/security_utils.js');
loadScript('../core/state_migrations.js');
loadScript('../data/database.js');
loadScript('../core/state_manager.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/challenge_logic.js');
loadScript('../logic/autobuyer_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../logic/crystallization_logic.js');
loadScript('../ui/ui_templates.js');

console.log("=== 🔮 Testing Phase 2: Crystallization Milestones (CM 1〜10) & Automation Integration ===");

// TEST 1: Initial State & Migration
console.log("\n[TEST 1] Initial State & State Migration...");
const freshState = window.createInitialState();
assert(Array.isArray(freshState.crystalMilestones), "state.crystalMilestones should be initialized as an Array");
assert.strictEqual(freshState.crystalMilestones.length, 0, "freshState.crystalMilestones should be empty");

const legacyState = {
    version: '0.1.7.00',
    crystallizationCount: 2
};
window.stateMigrations.migrate(legacyState, freshState);
assert(Array.isArray(legacyState.crystalMilestones), "Migration should initialize crystalMilestones as Array");
assert.strictEqual(legacyState.crystalMilestones.length, 0);

const existingState = {
    version: '0.1.7.00',
    crystalMilestones: ['cryst_mile_1', 'cryst_mile_2']
};
window.stateMigrations.migrate(existingState, freshState);
assert.strictEqual(existingState.crystalMilestones.length, 2, "Existing crystalMilestones should be preserved");
console.log("  ✅ Test 1 Passed: Initial state & migrations verified.");

// TEST 2: Database Integrity
console.log("\n[TEST 2] Database Integrity (GAME_DATA.crystalMilestones)...");
assert(Array.isArray(GAME_DATA.crystalMilestones), "GAME_DATA.crystalMilestones should exist as an Array");
assert.strictEqual(GAME_DATA.crystalMilestones.length, 10, "Should have exactly 10 milestones (CM1〜CM10)");
for (let i = 1; i <= 10; i++) {
    const m = GAME_DATA.crystalMilestones.find(x => x.id === `cryst_mile_${i}`);
    assert(m, `CM${i} (cryst_mile_${i}) should be defined in database`);
    assert(typeof m.name === 'string' && m.name.length > 0, `CM${i} should have a name`);
    assert(typeof m.desc === 'string' && m.desc.length > 0, `CM${i} should have a desc`);
    assert(m.goalCrystCount !== undefined || m.goalMass !== undefined, `CM${i} should have a goal`);
}
console.log("  ✅ Test 2 Passed: Database definitions CM1〜CM10 verified.");

// TEST 3: Pre-BC Clean Separation Guard
console.log("\n[TEST 3] Pre-BC Clean Separation Guard...");
window.state = window.createInitialState();
window.state.crystallizationCount = 0;
window.state.pointsLog = new Decimal(50);
window.state.rawCrystallon = 0;
window.state.crystalMass = { goethite: 999999, hematite: 999999, magnetite: 999999, akaganeite: 0 };
Challenge.checkCrystalMilestones();
assert.strictEqual(window.state.crystalMilestones.length, 0, "Pre-BC player must NOT unlock any crystal milestones");
console.log("  ✅ Test 3 Passed: Clean Separation Guard strictly blocks un-crystallized players.");

// TEST 4: Milestone Unlock Progression by Crystallization Count
console.log("\n[TEST 4] Milestone Unlock Progression by Crystallization Count...");
window.state = window.createInitialState();
window.state.crystallizationCount = 1;
Challenge.checkCrystalMilestones();
assert(window.state.crystalMilestones.includes('cryst_mile_1'), "CM1 should unlock at 1st Crystallization");
assert(!window.state.crystalMilestones.includes('cryst_mile_2'), "CM2 should NOT unlock at 1st Crystallization");

window.state.crystallizationCount = 2;
Challenge.checkCrystalMilestones();
assert(window.state.crystalMilestones.includes('cryst_mile_2'), "CM2 should unlock at 2nd Crystallization");

window.state.crystallizationCount = 5;
Challenge.checkCrystalMilestones();
assert(window.state.crystalMilestones.includes('cryst_mile_3'), "CM3 should unlock at 5th Crystallization");
assert(window.state.crystalMilestones.includes('cryst_mile_4'), "CM4 should unlock at 5th Crystallization");
assert(window.state.crystalMilestones.includes('cryst_mile_5'), "CM5 should unlock at 5th Crystallization");
assert(!window.state.crystalMilestones.includes('cryst_mile_6'), "CM6 should NOT unlock at 5th Crystallization");

window.state.crystallizationCount = 20;
Challenge.checkCrystalMilestones();
assert(window.state.crystalMilestones.includes('cryst_mile_6'), "CM6 should unlock at 20th Crystallization");
assert(window.state.crystalMilestones.includes('cryst_mile_7'), "CM7 should unlock at 20th Crystallization");
assert(window.state.crystalMilestones.includes('cryst_mile_8'), "CM8 should unlock at 20th Crystallization");
assert(window.state.crystalMilestones.includes('cryst_mile_9'), "CM9 should unlock at 20th Crystallization");
assert(window.state.crystalMilestones.includes('cryst_mile_10'), "CM10 should unlock at 20th Crystallization");
assert.strictEqual(window.state.crystalMilestones.length, 10, "All 10 milestones should be unlocked");
console.log("  ✅ Test 4 Passed: Milestone unlock progression by count verified.");

// TEST 5: Milestone Unlock by Mass Thresholds
console.log("\n[TEST 5] Milestone Unlock by Mass Thresholds...");
window.state = window.createInitialState();
window.state.crystallizationCount = 0;
window.state.pointsLog = new Decimal(1000); // Post-BC player
window.state.crystalMilestones = [];
window.state.crystalMass = { goethite: 50, hematite: 50, magnetite: 0, akaganeite: 0 }; // 100g total
Challenge.checkCrystalMilestones();
assert(window.state.crystalMilestones.includes('cryst_mile_1'), "100g should unlock CM1 (goal: 10g)");
assert(window.state.crystalMilestones.includes('cryst_mile_2'), "100g should unlock CM2 (goal: 50g)");
assert(window.state.crystalMilestones.includes('cryst_mile_3'), "100g should unlock CM3 (goal: 100g)");
assert(!window.state.crystalMilestones.includes('cryst_mile_4'), "100g should NOT unlock CM4 (goal: 300g)");

window.state.crystalMass = { goethite: 25000, hematite: 25000, magnetite: 0, akaganeite: 0 }; // 50,000g total
Challenge.checkCrystalMilestones();
assert.strictEqual(window.state.crystalMilestones.length, 10, "50,000g should unlock all 10 milestones");
console.log("  ✅ Test 5 Passed: Milestone unlock by mass thresholds verified.");

// TEST 6: CM1 Passive PP Gain
console.log("\n[TEST 6] CM1 Passive PP Gain...");
window.state = window.createInitialState();
window.state.crystallizationCount = 1;
window.state.prestigePointsLog = new Decimal(0);
window.state.pointsLog = new Decimal(20);
window.state.crystalMilestones = ['cryst_mile_1'];

window.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    countLog: new Decimal(-Infinity),
    bought: 0,
    costLog: new Decimal(1)
}));

const initialPP = window.state.prestigePointsLog;
gameLogic.produce(1.0);
assert(window.state.prestigePointsLog.gt(initialPP), "CM1 should generate PP during online tick");

const offlineResult = Calc.calculateOfflineProgress(10);
assert(offlineResult.ppGainedLog && offlineResult.ppGainedLog.gt(0), "CM1 should generate PP during offline progress");
console.log("  ✅ Test 6 Passed: CM1 passive PP generation online and offline verified.");

// TEST 7: CM2 & CM3 Autobuyers
console.log("\n[TEST 7] CM2 & CM3 Autobuyers...");
window.state = window.createInitialState();
window.state.infinityCount = 1;
window.state.pointsLog = new Decimal(100);
window.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    countLog: new Decimal(0),
    bought: 0,
    costLog: new Decimal(1)
}));
window.state.autobuyers = { d1: true };
window.state.challengeLevels = { 4: 3 }; // Level 3 reward is 0.1s (100ms)

const mockBuys = [];
global.Shop = {
    buyDimension: (id, qty) => {
        mockBuys.push({ id, qty });
    }
};

// 1. Without CM2: Base interval is 100ms
window.Auto.autobuyerLastRuns = { d1: 0 };
mockBuys.length = 0;
window.Auto.runAutobuyers('1', 50); // t = 50ms (interval is 100ms, should not trigger)
assert.strictEqual(mockBuys.length, 0, "Without CM2, 50ms should not trigger 100ms autobuyer");

window.Auto.runAutobuyers('1', 100); // t = 100ms (should trigger)
assert.strictEqual(mockBuys.length, 1, "At 100ms, autobuyer should trigger");
assert.strictEqual(mockBuys[0].qty, '1', "Without CM3, should use passed buyQuantity");

// 2. With CM2: Interval halved to 50ms
window.state.crystalMilestones = ['cryst_mile_2'];
window.Auto.autobuyerLastRuns = { d1: 100 };
mockBuys.length = 0;
window.Auto.runAutobuyers('1', 140); // 40ms later -> not yet
assert.strictEqual(mockBuys.length, 0);

window.Auto.runAutobuyers('1', 150); // 50ms later -> triggers!
assert.strictEqual(mockBuys.length, 1, "With CM2, 50ms interval should trigger");

// 3. With CM3: Interval 0ms & buyQuantity 'max'
window.state.crystalMilestones = ['cryst_mile_2', 'cryst_mile_3'];
window.Auto.autobuyerLastRuns = { d1: 150 };
mockBuys.length = 0;
window.Auto.runAutobuyers('1', 150); // 0ms elapsed -> triggers immediately!
assert.strictEqual(mockBuys.length, 1, "With CM3, 0ms interval triggers every tick");
assert.strictEqual(mockBuys[0].qty, 'max', "With CM3, buyQuantity should be forced to 'max'");
console.log("  ✅ Test 7 Passed: CM2 50% interval and CM3 0ms instant 'max' autobuyer verified.");

// TEST 8: CM4 & CM7 Reset Effects
console.log("\n[TEST 8] CM4 & CM7 Reset Effects...");
window.state = window.createInitialState();
window.state.crystallizationCount = 1;
window.state.upgrades = [1, 2, 3];
window.state.infinityUpgrades = [1, 2];
window.state.rawCrystallon = 100;
window.state.crystalMilestones = ['cryst_mile_4', 'cryst_mile_7'];
window.state.pointsLog = new Decimal(1000);

Action.applyCrystallizationReset();
assert.deepStrictEqual(window.state.upgrades, [1, 2, 3], "CM4 should preserve normal upgrades on reset");
assert.deepStrictEqual(window.state.infinityUpgrades, [1, 2], "CM4 should preserve infinity upgrades on reset");
assert(window.state.rawCrystallon >= 25, `CM7 should preserve 10% raw crystallon (got ${window.state.rawCrystallon})`);
console.log("  ✅ Test 8 Passed: CM4 upgrade retention and CM7 10% crystallon retention verified.");

// TEST 9: CM5 IC 1〜8 Lv.8 Maxing
console.log("\n[TEST 9] CM5 IC 1〜8 Lv.8 Maxing...");
window.state = window.createInitialState();
window.state.crystallizationCount = 2;
window.state.crystalMilestones = ['cryst_mile_5'];
window.state.pointsLog = new Decimal(1000);

Action.applyCrystallizationReset();
for (let icId = 1; icId <= 8; icId++) {
    assert.strictEqual(window.state.challengeLevels[icId], 8, `CM5 should set IC${icId} level to 8`);
    assert.strictEqual(window.state.challengesCompleted[icId], true, `CM5 should mark IC${icId} completed`);
}
const ic1Reward = Calc.getChallengeReward(1);
assert.strictEqual(ic1Reward, 'max', "CM5 should grant 'max' IC1 reward at Lv.8");
const ic5Reward = Calc.getChallengeReward(5);
assert.strictEqual(ic5Reward, 0.65, "CM5 should grant 0.65 IC5 reward at Lv.8");
console.log("  ✅ Test 9 Passed: CM5 IC 1〜8 Lv.8 auto-clear verified.");

// TEST 10: CM6, CM8, CM10 Exhibition Slots
console.log("\n[TEST 10] CM6, CM8, CM10 Exhibition Slots...");
window.state = window.createInitialState();
window.state.crystalMilestones = [];
assert.strictEqual(Calc.getMaxExhibitionSlots(), 1, "Base exhibition slots should be 1");

window.state.crystalMilestones = ['cryst_mile_6'];
assert.strictEqual(Calc.getMaxExhibitionSlots(), 2, "CM6 should expand exhibition slots to 2");

window.state.crystalMilestones = ['cryst_mile_6', 'cryst_mile_8'];
assert.strictEqual(Calc.getMaxExhibitionSlots(), 3, "CM8 should expand exhibition slots to 3");

window.state.crystalMilestones = ['cryst_mile_6', 'cryst_mile_8', 'cryst_mile_10'];
assert.strictEqual(Calc.getMaxExhibitionSlots(), 4, "CM10 should expand exhibition slots to 4");
console.log("  ✅ Test 10 Passed: Exhibition slots scaling (1 -> 2 -> 3 -> 4) verified.");

// TEST 11: CM9 Auto-Tune Reactor
console.log("\n[TEST 11] CM9 Auto-Tune Reactor...");
window.state = window.createInitialState();
window.state.reactorSettings = { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 };
window.state.crystalMilestones = [];

const failTune = Action.autoTuneReactor('goethite');
assert.strictEqual(failTune, false, "Auto-tuning should fail without CM9");
assert.strictEqual(window.state.reactorSettings.temperature, 20);

window.state.crystalMilestones = ['cryst_mile_9'];

Action.autoTuneReactor('goethite');
assert.strictEqual(window.state.reactorSettings.temperature, 30, "Goethite auto-tune T should be 30");
assert.strictEqual(window.state.reactorSettings.humidity, 93, "Goethite auto-tune H should be 93");
assert.strictEqual(window.state.reactorSettings.ph, 6.0, "Goethite auto-tune pH should be 6.0");
assert.strictEqual(window.state.reactorSettings.aeration, 100, "Goethite auto-tune Aeration should be 100");

Action.autoTuneReactor('hematite');
assert.strictEqual(window.state.reactorSettings.temperature, 125, "Hematite auto-tune T should be 125");
assert.strictEqual(window.state.reactorSettings.humidity, 5, "Hematite auto-tune H should be 5");
assert.strictEqual(window.state.reactorSettings.ph, 4.0, "Hematite auto-tune pH should be 4.0");
assert.strictEqual(window.state.reactorSettings.aeration, 10, "Hematite auto-tune Aeration should be 10");

Action.autoTuneReactor('magnetite');
assert.strictEqual(window.state.reactorSettings.temperature, 70, "Magnetite auto-tune T should be 70");
assert.strictEqual(window.state.reactorSettings.humidity, 95, "Magnetite auto-tune H should be 95");
assert.strictEqual(window.state.reactorSettings.ph, 10.5, "Magnetite auto-tune pH should be 10.5");
assert.strictEqual(window.state.reactorSettings.aeration, -60, "Magnetite auto-tune Aeration should be -60");
console.log("  ✅ Test 11 Passed: CM9 optimal auto-tune environment setting verified.");

// TEST 12: CM10 Growth Rate Multiplier
console.log("\n[TEST 12] CM10 Growth Rate Multiplier...");
window.state = window.createInitialState();
window.state.rawCrystallon = 100;
window.state.reactorSteamPressure = 0;
window.state.reactorSettings = { temperature: 30, humidity: 93, ph: 6.0, aeration: 100 };
window.state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
window.state.crystalMilestones = [];

gameLogic.tickCrystallization(1.0);
const massWithoutCM10 = window.state.crystalMass.goethite;

// Reset to identical state except CM10
window.state = window.createInitialState();
window.state.rawCrystallon = 100;
window.state.reactorSteamPressure = 0;
window.state.reactorSettings = { temperature: 30, humidity: 93, ph: 6.0, aeration: 100 };
window.state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
window.state.crystalMilestones = ['cryst_mile_10'];
gameLogic.tickCrystallization(1.0);
const massWithCM10 = window.state.crystalMass.goethite;

const growthRatio = massWithCM10 / massWithoutCM10;
assert(Math.abs(growthRatio - 2.0) < 0.05, `CM10 should double growth rate (ratio: ${growthRatio.toFixed(3)})`);
console.log("  ✅ Test 12 Passed: CM10 2.0x permanent crystal growth multiplier verified.");

// TEST 13: UI Templates Rendering
console.log("\n[TEST 13] UI Templates Rendering...");
const milestoneListEl = { innerHTML: '' };
UITemplates.elements = { milestoneList: milestoneListEl };
window.state = window.createInitialState();
window.state.crystallizationCount = 1;
window.state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2'];
UITemplates.updateMilestoneUI();

assert(milestoneListEl.innerHTML.includes('🔮 結晶化マイルストーン (CM)'), "Milestone UI should render CM section header");
assert(milestoneListEl.innerHTML.includes('初晶の記憶'), "Milestone UI should render CM1 card");
assert(milestoneListEl.innerHTML.includes('✅ 達成済み'), "Milestone UI should render unlocked status for achieved CMs");
console.log("  ✅ Test 13 Passed: UI Templates Milestone rendering verified.");

console.log("\n🎉 ALL PHASE 2 UNIT TESTS PASSED SUCCESSFULLY! (13/13)");
