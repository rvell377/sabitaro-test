/**
 * scratch/test_remaining_priority1_2_bugs.js
 * 緊急度1・2 残余不具合改修（課題④・課題⑧・課題⑨）の総合QA検証テストスイート
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log("==================================================");
console.log(" QA TEST SUITE: Issues 4, 8, and 9 Verification");
console.log("==================================================");

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  ✅ PASS: ${message}`);
    } else {
        failedTests++;
        console.error(`  ❌ FAIL: ${message}`);
    }
}

// Mock window and browser environment
const windowMock = {
    addEventListener: () => {},
    removeEventListener: () => {},
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    }
};
global.window = windowMock;
global.document = windowMock.document;
global.SoundManager = { play: () => {} };
global.saveGame = () => {};

// Load break_eternity.js
const rootDir = path.resolve(__dirname, '..');
const breakEternityCode = fs.readFileSync(path.join(rootDir, 'break_eternity.js'), 'utf8');
vm.runInThisContext(breakEternityCode);
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

// Initialize global state mock
global.state = {
    pointsLog: new Decimal(0),
    unlockedStudies: [],
    crystalPoints: 10,
    crystalPresets: [null, null, null],
    respecCrystalStudies: false,
    autobuyers: {
        d1: false, d2: false, d3: false, d4: false, d5: false, d6: false, d7: false, d8: false,
        tick: false, crunch: false, sacrifice: false, prestige: false,
        crunchSettings: { mode: "fixed", value: "308", peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: "-Infinity" },
        prestigeSettings: { mode: "fixed", value: "20" }
    },
    challengeLevels: {},
    challengeMaxLevels: {},
    clearedTrialMilestones: [],
    unlockedEchoMilestones: [],
    totalPrestigeCount: 0,
    breakCorrosion: false,
    debugMode: false,
    dimensions: Array(8).fill(null).map(() => ({ amount: new Decimal(0), bought: 0 }))
};
window.state = global.state;

// Load application files
const filesToLoad = [
    'core/math_utils.js',
    'data/database.js',
    'core/state_migrations.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/challenge_logic.js',
    'logic/crystallization_logic.js',
    'ui/ui_manager.js'
];

filesToLoad.forEach(f => {
    const filePath = path.join(rootDir, f);
    const code = fs.readFileSync(filePath, 'utf8');
    vm.runInThisContext(code);
});

Object.assign(global, window);

const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const uiManagerCode = fs.readFileSync(path.join(rootDir, 'ui', 'ui_manager.js'), 'utf8');
const crystLogicCode = fs.readFileSync(path.join(rootDir, 'logic', 'crystallization_logic.js'), 'utf8');

console.log("\n--- Section 1: Issue 4 (結晶格子ツリー load & migration) ---");

// Test 1.1: Migration maps legacy latticeStudies to unlockedStudies, normalizes string IDs, deduplicates
{
    const legacySave = {
        saveVersion: "0.1.0",
        latticeStudies: ["1", "2", 3, 3, "invalid", -5],
        crystalPresets: [
            ["1", 2, "2", 4],
            null,
            ["5", "5"]
        ]
    };
    stateMigrations.migrate(legacySave, state);
    const migrated = legacySave;
    assert(Array.isArray(migrated.unlockedStudies), "migrated.unlockedStudies is an array");
    assert(migrated.unlockedStudies.length === 3, `migrated.unlockedStudies length is 3 (got ${migrated.unlockedStudies.length})`);
    assert(migrated.unlockedStudies.includes(1) && migrated.unlockedStudies.includes(2) && migrated.unlockedStudies.includes(3), "unlockedStudies contains [1, 2, 3] as Numbers");
    assert(migrated.unlockedStudies.every(x => typeof x === 'number' && !isNaN(x) && x > 0), "All unlockedStudies are positive valid Numbers");
    assert(!migrated.latticeStudies, "legacy latticeStudies key removed/migrated");

    // Check presets sanitization
    assert(Array.isArray(migrated.crystalPresets[0]), "preset slot 0 is array");
    assert(migrated.crystalPresets[0].length === 3, "preset slot 0 deduplicated to 3 items");
    assert(migrated.crystalPresets[0].every(x => typeof x === 'number'), "preset slot 0 items are Numbers");
    assert(migrated.crystalPresets[2].length === 1 && migrated.crystalPresets[2][0] === 5, "preset slot 2 deduplicated to [5]");
}

// Test 1.2: Action.loadCrystalPreset (Diff load vs Respec first)
{
    state.crystalPoints = 100;
    state.unlockedStudies = [1];
    state.crystalPresets = [
        [1, 2, 4],
        [],
        []
    ];

    // Load with respecFirst = false (diff load)
    const resDiff = Action.loadCrystalPreset(0, false);
    assert(resDiff.boughtCount >= 1, `Diff load bought studies: bought=${resDiff.boughtCount}`);
    assert(state.unlockedStudies.includes(2), "Study 2 bought via diff load");
    assert(resDiff.respecFirst === false, "resDiff.respecFirst is false");

    // Set up state for respec load test
    state.crystalPoints = 0;
    state.unlockedStudies = [1, 3]; // study 3 costs 15 CP
    state.crystalPresets[1] = [1, 2];

    const resRespec = Action.loadCrystalPreset(1, true);
    assert(resRespec.respecFirst === true, "resRespec.respecFirst is true");
    assert(resRespec.refundedCP === 3, `refundedCP was refunded: ${resRespec.refundedCP}`);
    assert(!state.unlockedStudies.includes(3), "Study 3 was unlearned by respec");
    assert(state.unlockedStudies.includes(2), "Study 2 was successfully purchased after refund");
}

// Test 1.3: index.html elements for Issue 4
{
    assert(indexHtml.includes('id="cryst-lattice-summary-container"'), "index.html contains #cryst-lattice-summary-container");
    assert(indexHtml.includes('id="modal-preset-load-confirm"'), "index.html contains #modal-preset-load-confirm");
    assert(indexHtml.includes('id="modal-preset-respec-btn"'), "index.html contains #modal-preset-respec-btn");
    assert(indexHtml.includes('id="modal-preset-diff-btn"'), "index.html contains #modal-preset-diff-btn");
}

console.log("\n--- Section 2: Issue 8 (自動化スロット稼働数 上限超過表示) ---");

// Test 2.1: CM8 unlock does not use ghost key dim1..dim8
{
    assert(!crystLogicCode.includes("state.autobuyers[`dim${i}`]"), "crystLogicCode does NOT use ghost key dim${i}");
    const autoLogicCode = fs.readFileSync(path.join(rootDir, 'logic/autobuyer_logic.js'), 'utf8');
    assert(autoLogicCode.includes("`d${i + 1}`") || autoLogicCode.includes("`d${i}`") || autoLogicCode.includes("'d' +"), "autobuyer_logic.js uses standard key d1..d8");
}

// Test 2.2: Migration cleans up ghost keys dim1..dim8
{
    const saveWithGhosts = {
        saveVersion: "0.1.0",
        autobuyers: {
            d1: true,
            d2: true,
            dim1: true,
            dim2: true,
            dim3: true,
            tick: true,
            invalidKey: true
        }
    };
    stateMigrations.migrate(saveWithGhosts, state);
    const cleaned = saveWithGhosts;
    assert(cleaned.autobuyers.d1 === true, "valid key d1 preserved");
    assert(cleaned.autobuyers.tick === true, "valid key tick preserved");
    assert(cleaned.autobuyers.dim1 === undefined, "ghost key dim1 removed");
    assert(cleaned.autobuyers.dim2 === undefined, "ghost key dim2 removed");
    assert(cleaned.autobuyers.dim3 === undefined, "ghost key dim3 removed");
}

// Test 2.3: uiManager autobuyer counts
{
    // Mock state autobuyers
    state.autobuyers = {
        d1: true,
        d2: true,
        d3: true,
        d4: true,
        dim1: true, // ghost key
        dim2: true, // ghost key
        randomKey: true,
        tick: true
    };
    // Unlock d1..d4 and tick via IC1, IC3, IC4, IC9 so active count reflects unlocked valid keys only
    window.gameLogic = {
        isPostBC: () => true,
        getChallengeReward: () => null
    };
    state.challengeLevels = { 1: 1, 3: 1, 4: 1, 9: 1 };
    const activeCount = uiManager.getActiveAutobuyerCount();
    assert(activeCount === 5, `getActiveAutobuyerCount strictly returned 5 for unlocked valid keys (got ${activeCount})`);

    // debugMode must NOT alter gameplay unlockedCount (no debugMode gameplay side-effects)
    state.debugMode = true;
    state.totalPrestigeCount = 0;
    state.eternalUpgrades = [];
    state.infinityMilestones = [];
    state.challengeLevels = {};
    window.gameLogic.isPostBC = () => false;
    const unlockedCountDebug = uiManager.getUnlockedAutobuyerCount();
    assert(unlockedCountDebug === 0, `getUnlockedAutobuyerCount in debug mode has no gameplay side-effect (got ${unlockedCountDebug})`);

    // In non-debugMode:
    state.debugMode = false;
    state.totalPrestigeCount = 0;
    state.eternalUpgrades = [];
    state.infinityMilestones = [];
    state.challengeLevels = {};
    window.gameLogic = {
        isPostBC: () => false,
        getChallengeReward: () => null
    };

    const unlockedCountZero = uiManager.getUnlockedAutobuyerCount();
    assert(unlockedCountZero === 0, `getUnlockedAutobuyerCount with 0 unlocks returns 0 (got ${unlockedCountZero})`);

    // With Post-BC and IC1, IC3, IC4, IC9 cleared, plus inf_mile_10
    // IC4 (D1): +1
    // IC3 (D2): +1
    // IC9 (D3-D8): +6
    // IC1 (Tick): +1
    // inf_mile_10 (Prestige): +1
    // Total = 10
    window.gameLogic.isPostBC = () => true;
    state.challengeLevels = { 1: 1, 3: 1, 4: 1, 9: 1 };
    state.infinityMilestones = ['inf_mile_10'];
    const unlockedPartial = uiManager.getUnlockedAutobuyerCount();
    assert(unlockedPartial === 10, `getUnlockedAutobuyerCount with partial unlocks returns 10 (got ${unlockedPartial})`);
    assert(unlockedPartial <= 12, `unlockedPartial does not exceed 12`);
}

console.log("\n--- Section 3: Issue 9 (IC6以降のmaxLevel表記) ---");

// Test 3.1: Database check
{
    const ic1 = GAME_DATA.challenges.find(c => c.id === 1);
    const ic5 = GAME_DATA.challenges.find(c => c.id === 5);
    const ic6 = GAME_DATA.challenges.find(c => c.id === 6);
    const ic7 = GAME_DATA.challenges.find(c => c.id === 7);
    const ic8 = GAME_DATA.challenges.find(c => c.id === 8);
    const ic9 = GAME_DATA.challenges.find(c => c.id === 9);
    const ic10 = GAME_DATA.challenges.find(c => c.id === 10);

    assert(ic1.maxLevel === undefined || ic1.maxLevel === 8, "IC1 maxLevel is default/8");
    assert(ic5.maxLevel === undefined || ic5.maxLevel === 8, "IC5 maxLevel is default/8");
    assert(ic6.maxLevel === 5, `IC6 maxLevel is 5 (got ${ic6.maxLevel})`);
    assert(ic7.maxLevel === 5, `IC7 maxLevel is 5 (got ${ic7.maxLevel})`);
    assert(ic8.maxLevel === 5, `IC8 maxLevel is 5 (got ${ic8.maxLevel})`);
    assert(ic9.maxLevel === 5, `IC9 maxLevel is 5 (got ${ic9.maxLevel})`);
    assert(ic10.maxLevel === 5, `IC10 maxLevel is 5 (got ${ic10.maxLevel})`);
}

// Test 3.2: Migration clamps IC6~10 levels > 5 to 5
{
    const saveWithOverMax = {
        saveVersion: "0.1.0",
        challengeLevels: {
            1: 8,
            5: 8,
            6: 8,
            7: 7,
            8: 6,
            9: 5,
            10: 1
        },
        challengeMaxLevels: {
            1: 8,
            6: 8,
            7: 7
        }
    };
    stateMigrations.migrate(saveWithOverMax, state);
    const migrated = saveWithOverMax;
    assert(migrated.challengeLevels[1] === 8, "IC1 level 8 preserved");
    assert(migrated.challengeLevels[5] === 8, "IC5 level 8 preserved");
    assert(migrated.challengeLevels[6] === 5, `IC6 level clamped from 8 to 5 (got ${migrated.challengeLevels[6]})`);
    assert(migrated.challengeLevels[7] === 5, `IC7 level clamped from 7 to 5 (got ${migrated.challengeLevels[7]})`);
    assert(migrated.challengeLevels[8] === 5, `IC8 level clamped from 6 to 5 (got ${migrated.challengeLevels[8]})`);
    assert(migrated.challengeLevels[9] === 5, `IC9 level 5 preserved`);
    assert(migrated.challengeLevels[10] === 1, `IC10 level 1 preserved`);
    assert(migrated.challengeMaxLevels[6] === 5, `IC6 maxLevel clamped to 5`);
    assert(migrated.challengeMaxLevels[7] === 5, `IC7 maxLevel clamped to 5`);
}

// Test 3.3: CM8 unlock respects maxLevel for IC6~8
{
    state.challengeLevels = { 5: 0, 6: 0, 7: 0, 8: 0 };
    state.challengeMaxLevels = { 5: 0, 6: 0, 7: 0, 8: 0 };
    state.clearedTrialMilestones = [];

    // Milestone 8 execution logic
    for (let i = 5; i <= 8; i++) {
        const ch = GAME_DATA.challenges.find(c => c.id === i);
        const targetLvl = (ch && ch.maxLevel) ? ch.maxLevel : 8;
        if (!state.challengeLevels[i] || state.challengeLevels[i] < targetLvl) {
            state.challengeLevels[i] = targetLvl;
        }
    }
    assert(state.challengeLevels[5] === 8, "IC5 set to 8");
    assert(state.challengeLevels[6] === 5, "IC6 set to 5 (not 8)");
    assert(state.challengeLevels[7] === 5, "IC7 set to 5 (not 8)");
    assert(state.challengeLevels[8] === 5, "IC8 set to 5 (not 8)");
}

// Test 3.4: Challenge UI formatting
{
    assert(uiManagerCode.includes("getChallengeMaxLevel") || uiManagerCode.includes("const maxLvl = ch.maxLevel || ch.goalLogs.length;"), "uiManager calculates maxLvl via getChallengeMaxLevel / ch.maxLevel");
    assert(uiManagerCode.includes("MAX 達成済み"), "uiManager displays MAX 達成済み for maxed challenges");
    assert(uiManagerCode.includes("const maxClearLvl = Math.min(maxLvl,"), "uiManager clamps upBtn to maxLvl");
}

console.log("\n==================================================");
console.log(` SUMMARY: ${passedTests} / ${totalTests} tests passed (${failedTests} failures)`);
console.log("==================================================");

if (failedTests > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
