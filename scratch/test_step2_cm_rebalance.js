/**
 * scratch/test_step2_cm_rebalance.js
 * 難易度調整 Step 2：CM（結晶化マイルストーン）新定義の実装 ＆ リセット・自動化連動 検証テスト
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock window and browser environment
const windowMock = {
    addEventListener: () => {},
    removeEventListener: () => {},
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    },
    uiManager: {
        showToast: () => {},
        update: () => {}
    }
};
global.window = windowMock;
global.document = windowMock.document;

// Load break_eternity.js
const breakEternityPath = path.join(__dirname, '..', 'break_eternity.js');
const breakEternityCode = fs.readFileSync(breakEternityPath, 'utf8');
vm.runInThisContext(breakEternityCode);
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

// Load files
const filesToLoad = [
    'core/math_utils.js',
    'core/state_manager.js',
    'data/database.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/challenge_logic.js',
    'logic/crystallization_logic.js',
    'logic/autobuyer_logic.js'
];

for (const f of filesToLoad) {
    const filePath = path.join(__dirname, '..', f);
    const code = fs.readFileSync(filePath, 'utf8');
    vm.runInThisContext(code);
}

Object.assign(global, window);

function initTestState() {
    const state = window.createInitialState();
    state.dimensions = Array(8).fill(null).map((_, i) => ({
        amount: new Decimal(0),
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(i + 1),
        baseProduction: 1
    }));
    state.infinityCount = 1; // Allow autobuyers
    window.state = state;
    global.state = state;
    return state;
}

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  ✅ PASS: ${message}`);
    } else {
        console.error(`  ❌ FAIL: ${message}`);
    }
}

console.log('====================================================');
console.log('🧪 STEP 2 CM REBALANCE VERIFICATION SUITE');
console.log('====================================================\n');

// ----------------------------------------------------
// [Test Group 1] Database Definition Verification
// ----------------------------------------------------
console.log('--- [Test Group 1] Database Definition Verification ---');
const cms = GAME_DATA.crystalMilestones;
assert(Array.isArray(cms) && cms.length === 10, `GAME_DATA.crystalMilestones has exactly 10 milestones (got ${cms?.length})`);

const expectedCMs = [
    { id: 'cryst_mile_1', count: 1, mass: 10, name: '初晶の記憶', trialReq: undefined },
    { id: 'cryst_mile_2', count: 2, mass: 50, name: '極限加速機', trialReq: undefined },
    { id: 'cryst_mile_3', count: 3, mass: 150, name: '記憶の恒久定着 I', trialReq: undefined },
    { id: 'cryst_mile_4', count: 5, mass: 500, name: '零秒同期機構', trialReq: undefined },
    { id: 'cryst_mile_5', count: 8, mass: 1500, name: '無限試練の自動突破 I', trialReq: 1 },
    { id: 'cryst_mile_6', count: 12, mass: 3000, name: '展示間の拡張 I', trialReq: undefined },
    { id: 'cryst_mile_7', count: 16, mass: 6000, name: '記憶の恒久定着 II', trialReq: undefined },
    { id: 'cryst_mile_8', count: 20, mass: 12000, name: '無限試練の自動突破 II', trialReq: 2 },
    { id: 'cryst_mile_9', count: 25, mass: 25000, name: '全自動環境調圧', trialReq: undefined },
    { id: 'cryst_mile_10', count: 35, mass: 50000, name: '超次元回廊の完成', trialReq: 3 }
];

expectedCMs.forEach((exp, idx) => {
    const actual = cms[idx];
    assert(actual && actual.id === exp.id, `CM${idx + 1} ID is ${exp.id} (got ${actual?.id})`);
    assert(actual && actual.goalCrystCount === exp.count, `CM${idx + 1} goalCrystCount is ${exp.count} (got ${actual?.goalCrystCount})`);
    assert(actual && actual.goalMass === exp.mass, `CM${idx + 1} goalMass is ${exp.mass} (got ${actual?.goalMass})`);
    assert(actual && actual.name === exp.name, `CM${idx + 1} name is ${exp.name} (got ${actual?.name})`);
    assert(actual && actual.trialReq === exp.trialReq, `CM${idx + 1} trialReq is ${exp.trialReq} (got ${actual?.trialReq})`);
});

// ----------------------------------------------------
// [Test Group 2] Milestone Achievement & trialReq Guard
// ----------------------------------------------------
console.log('\n--- [Test Group 2] Milestone Achievement & trialReq Guard ---');
{
    const state = initTestState();
    state.crystallizationCount = 1;
    state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.crystalMilestones = [];

    // CM1 check
    Challenge.checkCrystalMilestones();
    assert(state.crystalMilestones.includes('cryst_mile_1'), 'CM1 achieved with 1 crystallization');
    assert(!state.crystalMilestones.includes('cryst_mile_2'), 'CM2 not achieved with count 1 / mass 0');

    // CM5 with count 8 but NO CT1 cleared -> blocked
    state.crystallizationCount = 8;
    state.trialLevels = { 1: 0 };
    state.trialsCompleted = {};
    Challenge.checkCrystalMilestones();
    assert(!state.crystalMilestones.includes('cryst_mile_5'), 'CM5 BLOCKED without CT1 clear even with 8 crystallizations');

    // Now clear CT1 -> CM5 unlocked
    state.trialLevels = { 1: 1 };
    Challenge.checkCrystalMilestones();
    assert(state.crystalMilestones.includes('cryst_mile_5'), 'CM5 UNLOCKED when CT1 is cleared');
    assert(state.challengeLevels[1] >= 5 && state.challengeLevels[4] >= 5, 'CM5 unlock sets IC 1〜4 to Lv.5');
    assert(state.challengeLevels[5] === undefined || state.challengeLevels[5] < 8, 'CM5 unlock does NOT set IC 5〜8 to Lv.8');

    // CM8 with count 20 but NO CT2 cleared -> blocked
    state.crystallizationCount = 20;
    state.trialLevels = { 1: 1, 2: 0 };
    state.trialsCompleted = [1];
    Challenge.checkCrystalMilestones();
    assert(!state.crystalMilestones.includes('cryst_mile_8'), 'CM8 BLOCKED without CT2 clear even with 20 crystallizations');

    // Now clear CT2 via trialsCompleted array -> CM8 unlocked
    state.trialsCompleted = [1, 2];
    Challenge.checkCrystalMilestones();
    assert(state.crystalMilestones.includes('cryst_mile_8'), 'CM8 UNLOCKED when CT2 is cleared (array format)');
    assert(state.challengeLevels[5] >= 8 && state.challengeLevels[8] >= 5, 'CM8 unlock sets IC 5〜8 to maxLevel (IC5: Lv.8, IC6〜8: Lv.5)');
    assert(state.exhibitionSlots && state.exhibitionSlots.length >= 3, 'CM8 unlock syncs exhibition slots to at least 3');

    // CM10 with count 35 but NO CT3 cleared -> blocked
    state.crystallizationCount = 35;
    state.trialLevels = { 1: 1, 2: 1, 3: 0 };
    state.trialsCompleted = { 1: true, 2: true, 3: false };
    Challenge.checkCrystalMilestones();
    assert(!state.crystalMilestones.includes('cryst_mile_10'), 'CM10 BLOCKED without CT3 clear even with 35 crystallizations');

    // Clear CT3 via trialLevels -> CM10 unlocked
    state.trialLevels[3] = 1;
    Challenge.checkCrystalMilestones();
    assert(state.crystalMilestones.includes('cryst_mile_10'), 'CM10 UNLOCKED when CT3 is cleared');
    assert(state.exhibitionSlots && state.exhibitionSlots.length === 4, 'CM10 unlock syncs exhibition slots to 4');
}

// ----------------------------------------------------
// [Test Group 3] Crystallization Reset Retention & Grants
// ----------------------------------------------------
console.log('\n--- [Test Group 3] Crystallization Reset Retention & Grants ---');
{
    // Subtest 3.1: Run 2 Scenario (No CM3, CM5, CM7, CM8)
    const state = initTestState();
    state.pointsLog = new Decimal(950);
    state.crystallizationCount = 1;
    state.crystalMilestones = ['cryst_mile_1']; // Only CM1
    state.upgrades = ['upg_1', 'upg_2'];
    state.infinityUpgrades = ['inf_dim_1', 'inf_mult'];
    state.rawCrystallon = 100;
    state.challengeLevels = { 1: 5, 2: 5, 5: 8 };

    Action.applyCrystallizationReset(950);

    assert(state.upgrades.length === 0, 'Run 2 (No CM3): state.upgrades is reset to empty array');
    assert(state.infinityUpgrades.length === 0, 'Run 2 (No CM7): state.infinityUpgrades is reset to empty array');
    assert(state.challengeLevels[1] === undefined || state.challengeLevels[1] === 0, 'Run 2 (No CM5): IC 1 is reset');
    assert(state.challengeLevels[5] === undefined || state.challengeLevels[5] === 0, 'Run 2 (No CM8): IC 5 is reset');
    assert(state.rawCrystallon === 15, 'Run 2 (No Monument): rawCrystallon retained is 0% + gain (15), old CM7 10% not added');
}

{
    // Subtest 3.2: With CM3, but without CM7
    const state = initTestState();
    state.pointsLog = new Decimal(950);
    state.crystallizationCount = 3;
    state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3'];
    state.upgrades = ['upg_1', 'upg_2'];
    state.infinityUpgrades = ['inf_dim_1'];

    Action.applyCrystallizationReset(950);

    assert(state.upgrades.length === 2 && state.upgrades.includes('upg_1'), 'CM3 held: state.upgrades is 100% retained');
    assert(state.infinityUpgrades.length === 0, 'No CM7: state.infinityUpgrades is reset');
}

{
    // Subtest 3.3: With CM7
    const state = initTestState();
    state.pointsLog = new Decimal(950);
    state.crystallizationCount = 16;
    state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_7'];
    state.upgrades = ['upg_1'];
    state.infinityUpgrades = ['inf_dim_1', 'inf_mult'];

    Action.applyCrystallizationReset(950);

    assert(state.upgrades.length === 1, 'CM3 held: state.upgrades retained');
    assert(state.infinityUpgrades.length === 2 && state.infinityUpgrades.includes('inf_dim_1'), 'CM7 held: state.infinityUpgrades is 100% retained');
}

{
    // Subtest 3.4: With CM5 and CM8 IC clears upon reset
    const state = initTestState();
    state.pointsLog = new Decimal(950);
    state.crystallizationCount = 20;
    state.crystalMilestones = ['cryst_mile_5', 'cryst_mile_8'];

    Action.applyCrystallizationReset(950);

    assert(state.challengeLevels[1] === 5 && state.challengeLevels[4] === 5, 'CM5: IC 1〜4 set to Lv.5 upon reset');
    assert(state.challengesCompleted[1] === true && state.challengesCompleted[4] === true, 'CM5: IC 1〜4 marked completed');
    assert(state.challengeLevels[5] === 8 && state.challengeLevels[8] === 8, 'CM8: IC 5〜8 set to postCrystMaxLevel upon reset (IC5: Lv.8, IC8: Lv.8)');
    assert(state.challengesCompleted[5] === true && state.challengesCompleted[8] === true, 'CM8: IC 5〜8 marked completed');
}

{
    // Subtest 3.5: Exhibition slots calculation
    const state = initTestState();
    state.crystalMilestones = [];

    assert(Calc.getMaxExhibitionSlots() === 1, 'Base exhibition slots without CMs is 1');

    state.crystalMilestones = ['cryst_mile_6'];
    assert(Calc.getMaxExhibitionSlots() === 2, 'CM6 expands exhibition slots to 2');

    state.crystalMilestones = ['cryst_mile_6', 'cryst_mile_8'];
    assert(Calc.getMaxExhibitionSlots() === 3, 'CM8 expands exhibition slots to 3');

    state.crystalMilestones = ['cryst_mile_6', 'cryst_mile_8', 'cryst_mile_10'];
    assert(Calc.getMaxExhibitionSlots() === 4, 'CM10 expands exhibition slots to 4');
}

// ----------------------------------------------------
// [Test Group 4] Autobuyer 0ms Association (CM4 vs CM3)
// ----------------------------------------------------
console.log('\n--- [Test Group 4] Autobuyer 0ms Association (CM4 vs CM3) ---');
{
    const state = initTestState();
    state.debugMode = false;
    state.crystalMilestones = ['cryst_mile_3']; // CM3 only (NOT 0ms anymore)
    state.challengeLevels = { 4: 1 }; // IC4 Lv 1: reward is 0.5s interval (500ms)
    state.autobuyers = { d1: true, tick: true, crunch: true };
    state.dimensions[0].costLog = new Decimal(0);
    state.pointsLog = new Decimal(100);

    const now = Date.now();
    Auto.autobuyerLastRuns = { d1: now };

    // With CM3 only, buying at now + 50ms should NOT trigger (interval = 500ms > 50ms)
    let bought = false;
    const origBuy = Shop.buyDimension;
    Shop.buyDimension = () => { bought = true; };
    Auto.runAutobuyers('1', now + 50);
    assert(!bought, 'CM3 alone does NOT cause 0ms autobuyer (upgrade retention only)');

    // Now give CM4 -> interval becomes 0, so should trigger instant purchase
    state.crystalMilestones.push('cryst_mile_4');
    Auto.autobuyerLastRuns = { d1: now };
    Auto.runAutobuyers('1', now + 1);
    Shop.buyDimension = origBuy;
    assert(bought, 'CM4 causes 0ms instant autobuyer (purchased at now + 1ms)');
}

// ----------------------------------------------------
// [Test Group 5] CM1 Passive PP Gain & Calc Reward
// ----------------------------------------------------
console.log('\n--- [Test Group 5] CM1 Passive PP Gain & Calc Reward ---');
{
    const state = initTestState();
    state.crystalMilestones = ['cryst_mile_1'];
    state.pointsLog = new Decimal(100);
    state.prestigePointsLog = new Decimal(-Infinity);

    // Mock getPrestigeGainLog returning 10.0 (1e10 PP)
    gameLogic.getPrestigeGainLog = () => new Decimal(10.0);

    // Run produce with dt = 1.0s
    // 10% of 1e10 is 1e9 PP, i.e. prestigePointsLog should be ~9.0
    gameLogic.produce(1.0);

    const resultingPPLog = state.prestigePointsLog.toNumber();
    assert(Math.abs(resultingPPLog - 9.0) < 0.05, `CM1 real-time PP gain is 10%/sec (expected ~9.0, got ${resultingPPLog.toFixed(4)})`);

    // Offline CM1 calculation
    state.prestigePointsLog = new Decimal(-Infinity);
    Calc.getPrestigeGainLog = () => new Decimal(10.0);
    const summary = Calc.calculateOfflineProgress(10); // 10 seconds offline
    // 1e10 * 0.1 * 10s = 1e10 PP => log 10.0
    const offlinePPLog = state.prestigePointsLog.toNumber();
    assert(Math.abs(offlinePPLog - 10.0) < 0.05, `CM1 offline PP gain is 10%/sec * 10s = 100% of base gain (expected 10.0, got ${offlinePPLog.toFixed(4)})`);

    // Challenge reward checks
    state.crystalMilestones = ['cryst_mile_5'];
    state.challengeLevels = {};
    assert(Calc.getChallengeReward(1) === 'max', 'CM5 makes IC1 reward Lv.5 (max)');
    assert(Calc.getChallengeReward(4) === 'max', 'CM5 makes IC4 reward Lv.5 (max)');
    assert(Calc.getChallengeReward(6) === null, 'CM5 does NOT make IC6 reward Lv.8 (remains null/locked)');

    state.crystalMilestones = ['cryst_mile_5', 'cryst_mile_8'];
    assert(Calc.getChallengeReward(6) === 'precision', 'CM8 makes IC6 reward Lv.8 (precision)');
}

console.log('\n====================================================');
console.log(`RESULTS: ${passedTests} / ${totalTests} PASSED (${((passedTests / totalTests) * 100).toFixed(1)}%)`);
console.log('====================================================\n');

if (passedTests === totalTests) {
    process.exit(0);
} else {
    process.exit(1);
}

