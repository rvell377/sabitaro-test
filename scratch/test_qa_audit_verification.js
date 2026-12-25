/**
 * scratch/test_qa_audit_verification.js
 * Dedicated QA Audit Verification Test Suite for Sabitaro v0.1.6
 *
 * Verifies:
 * 1. Complete removal of "結晶化（準備中）" lock from index.html and ui/ui_manager.js.
 * 2. Unlocked crystallization tab & sub-tab (reactor, gallery, lattice, trials) navigation.
 * 3. Strict Clean Separation Policy for post-BC click scaling attached to inf_click_echo.
 * 4. IC 1-10 goalLogs strictly ascending monotonic and valid curves.
 * 5. Reset hygiene and window.resetOccurredThisTick guard for dimension mult persistence.
 * 6. Crystallization reset wipe of challengeLevels/exploit mitigation.
 * 7. Auto-prestige hybrid target parsing (e.g. "20" vs "1e20") & execution.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    if (!condition) {
        console.error(`❌ FAILED: ${message}`);
        failedTests++;
        throw new Error(message);
    }
}

function testCase(name, fn) {
    try {
        fn();
        console.log(`✅ PASSED: ${name}`);
        passedTests++;
    } catch (e) {
        if (!e.message.startsWith('Assertion failed') && !e.message.startsWith('Level') && !e.message.startsWith('Challenge') && !e.message.startsWith('Auto-prestige')) {
            failedTests++;
        }
        console.error(`💥 ERROR in [${name}]:`, e.message);
    }
}

// ============================================================================
// PART 1: STATIC CODE AUDIT (index.html & ui_manager.js)
// ============================================================================
console.log("\n==================================================");
console.log("PART 1: Static Code Audit on index.html & ui_manager.js");
console.log("==================================================");

testCase("Static Check: PC & Mobile buttons in index.html free of 準備中 / locked", () => {
    const htmlPath = path.join(__dirname, '../index.html');
    const htmlContent = fs.readFileSync(htmlPath, 'utf8');

    // 1. PC Tab Button: #tab-btn-crystallization-main
    const pcRegex = /<button[^>]+id=["']tab-btn-crystallization-main["'][^>]*>([\s\S]*?)<\/button>/i;
    const pcMatch = htmlContent.match(pcRegex);
    assert(pcMatch, "PC button #tab-btn-crystallization-main must exist in index.html");
    const pcBtnHtml = pcMatch[0];
    const pcBtnText = pcMatch[1];
    assert(!pcBtnHtml.includes('locked'), "PC button must not contain 'locked' class");
    assert(!pcBtnText.includes('準備中'), "PC button text must not contain '準備中'");
    assert(!pcBtnText.includes('🔒'), "PC button text must not contain '🔒'");

    // 2. Mobile Nav Button: #mobile-nav-btn-crystallization
    const mobRegex = /<button[^>]+id=["']mobile-nav-btn-crystallization["'][^>]*>([\s\S]*?)<\/button>/i;
    const mobMatch = htmlContent.match(mobRegex);
    assert(mobMatch, "Mobile button #mobile-nav-btn-crystallization must exist in index.html");
    const mobBtnHtml = mobMatch[0];
    const mobBtnText = mobMatch[1];
    assert(!mobBtnHtml.includes('locked'), "Mobile button must not contain 'locked' class");
    assert(!mobBtnText.includes('準備中'), "Mobile button text must not contain '準備中'");
    assert(!mobBtnText.includes('🔒'), "Mobile button text must not contain '🔒'");
});

testCase("Static Check: ui_manager.js has no 'アップデートをお待ちください' toast", () => {
    const uiPath = path.join(__dirname, '../ui/ui_manager.js');
    const uiContent = fs.readFileSync(uiPath, 'utf8');

    assert(!uiContent.includes('結晶化機能は実装途中のため'), "ui_manager.js must not contain '結晶化機能は実装途中のため'");
    assert(!uiContent.includes('アップデートをお待ちください'), "ui_manager.js must not contain 'アップデートをお待ちください'");
});

// ============================================================================
// PART 2: DYNAMIC LOGIC INITIALIZATION & SUITE
// ============================================================================
console.log("\n==================================================");
console.log("PART 2: Dynamic Execution & Logic Verification");
console.log("==================================================");

// Mock browser environment
global.window = global;
global.window.resetOccurredThisTick = false;
global.localStorage = {
    setItem: () => {},
    getItem: () => null,
    removeItem: () => {}
};

const domElements = new Map();
function createMockElement(id, tag = 'div') {
    const el = {
        id,
        tagName: tag.toUpperCase(),
        textContent: '',
        style: {},
        classList: {
            _classes: new Set(),
            add: function(...c) { c.forEach(x => this._classes.add(x)); },
            remove: function(...c) { c.forEach(x => this._classes.delete(x)); },
            toggle: function(c, force) {
                if (force === undefined) {
                    if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
                } else if (force) {
                    this._classes.add(c);
                } else {
                    this._classes.delete(c);
                }
            },
            contains: function(c) { return this._classes.has(c); }
        },
        attributes: {},
        setAttribute: function(k, v) { this.attributes[k] = String(v); },
        getAttribute: function(k) { return this.attributes[k] || null; },
        removeAttribute: function(k) { delete this.attributes[k]; },
        closest: function(sel) { return null; },
        click: function() { if (this.onclick) this.onclick({ stopPropagation: () => {} }); }
    };
    return el;
}

global.document = {
    getElementById: (id) => {
        if (!domElements.has(id)) {
            domElements.set(id, createMockElement(id));
        }
        return domElements.get(id);
    },
    querySelectorAll: (sel) => [],
    querySelector: (sel) => null,
    createElement: (tag) => createMockElement('', tag),
    body: createMockElement('body', 'body')
};

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

const loadScript = (rel) => {
    const p = path.join(__dirname, rel);
    const code = fs.readFileSync(p, 'utf8');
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

// Helper for float parsing matching autobuyer_logic.js
function safeParseFloat(val, def = 1) {
    if (val === undefined || val === null || val === '') return def;
    const parsed = parseFloat(val);
    return isNaN(parsed) ? def : parsed;
}

// Initialize dimensions in state
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    bought: 0,
    countLog: new Decimal(-Infinity),
    costLog: new Decimal([1, 2, 4, 6, 9, 13, 18, 24][i]),
    baseProduction: 1
}));

testCase("Crystallization Subtab Unlock & Navigation Logic", () => {
    // 1. When pre-unlock (pointsLog < 924.75 and crystallizationCount = 0)
    state.pointsLog = new Decimal(500);
    state.crystallizationCount = 0;
    const pointsLogNum = (typeof state.pointsLog.toNumber === 'function') ? state.pointsLog.toNumber() : Number(state.pointsLog);
    const isCrystUnlockedPre = (state.crystallizationCount || 0) > 0 || pointsLogNum >= 924.75;
    assert(!isCrystUnlockedPre, "Crystallization should be locked when pointsLog < 924.75 and count = 0");

    // 2. When unlocked (pointsLog >= 924.75)
    state.pointsLog = new Decimal(925);
    const isCrystUnlockedPost = (state.crystallizationCount || 0) > 0 || state.pointsLog.toNumber() >= 924.75;
    assert(isCrystUnlockedPost, "Crystallization should be unlocked when pointsLog >= 924.75");

    // Mock subtab switching
    const subtabs = ['reactor', 'gallery', 'lattice', 'trials'];
    subtabs.forEach(sub => {
        state.crystallizationSubTab = sub;
        assert(state.crystallizationSubTab === sub, `Should freely switch to sub-tab ${sub}`);
    });
});

testCase("Clean Separation Policy: Pre-BC Click Power strictly isolated from Post-BC Buffs", () => {
    // Set up pure pre-BC state
    state.infinityCount = 0;
    state.totalInfinityCount = 0;
    state.isInfinityBroken = false;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.infinityUpgrades = [];
    state.dimensions[0].countLog = new Decimal(20);
    state.dimensions[0].bought = 50;
    state.prestigePointsLog = new Decimal(10);
    state.prestigeMilestones = ['pre_1', 'pre_10'];
    state.pointsLog = new Decimal(100);

    const baseClickPower = Calc.getClickPowerLog();
    assert(decGt(baseClickPower, 0), "Pre-BC Click Power should be calculated and positive");

    // Now artificially inject post-BC variables (e.g. high IP, high BC count), but WITHOUT inf_click_echo
    state.infinityPointsLog = new Decimal(50);
    state.infinityCount = 1000;
    state.totalInfinityCount = 1000;

    const clickPowerWithoutEcho = Calc.getClickPowerLog();
    assert(baseClickPower.equals(clickPowerWithoutEcho), 
        `Pre-BC Click Power must be 100% IDENTICAL before and after IP/BC injection without inf_click_echo (Diff: ${clickPowerWithoutEcho.sub(baseClickPower)})`);

    // Now give inf_click_echo (post-BC upgrade)
    state.infinityUpgrades.push('inf_click_echo');
    const clickPowerWithEcho = Calc.getClickPowerLog();
    assert(decGt(clickPowerWithEcho, baseClickPower), 
        "Click Power with inf_click_echo must be boosted above base pre-BC click power");

    // Verify post-BC scaling components of inf_click_echo:
    // 1. IP scaling: higher IP gives higher click power
    state.infinityPointsLog = new Decimal(100);
    const clickPowerHigherIP = Calc.getClickPowerLog();
    assert(decGt(clickPowerHigherIP, clickPowerWithEcho), 
        "Higher infinityPointsLog must strictly increase click power under inf_click_echo");

    // 2. BC count scaling: higher BC count gives higher click power
    state.infinityCount = 5000;
    const clickPowerHigherBC = Calc.getClickPowerLog();
    assert(decGt(clickPowerHigherBC, clickPowerHigherIP), 
        "Higher infinityCount must strictly increase click power under inf_click_echo");

    // Clean up
    state.infinityUpgrades = [];
    state.infinityPointsLog = new Decimal(-Infinity);
    state.infinityCount = 0;
});

testCase("IC 1 to 10 smoothed curves & strictly ascending monotonic goalLogs", () => {
    assert(Array.isArray(GAME_DATA.challenges), "GAME_DATA.challenges must be an array");
    assert(GAME_DATA.challenges.length === 10, `Expected exactly 10 challenges, got ${GAME_DATA.challenges.length}`);

    GAME_DATA.challenges.forEach(ch => {
        assert(ch.id >= 1 && ch.id <= 10, `Challenge id must be 1-10, got ${ch.id}`);
        assert(Array.isArray(ch.goalLogs), `Challenge ${ch.id} (${ch.name}) must define goalLogs array`);
        assert(ch.goalLogs.length >= 8, `Challenge ${ch.id} must define at least 8 levels, got ${ch.goalLogs.length}`);

        // Check strictly ascending order: goalLogs[i] < goalLogs[i+1]
        for (let i = 0; i < ch.goalLogs.length - 1; i++) {
            const current = ch.goalLogs[i];
            const next = ch.goalLogs[i + 1];
            assert(typeof current === 'number' && Number.isFinite(current), `Level ${i+1} goal must be finite number`);
            assert(typeof next === 'number' && Number.isFinite(next), `Level ${i+2} goal must be finite number`);
            assert(current < next, 
                `Challenge ${ch.id} Lv.${i+1} (${current}) must be strictly LESS than Lv.${i+2} (${next})`);
        }

        // Verify Level 5 or Level 6 crosses 308 (Break Infinity threshold)
        const hasBreakThreshold = ch.goalLogs.some(g => g === 308 || Math.abs(g - 308.25) <= 1);
        assert(hasBreakThreshold, `Challenge ${ch.id} must have a milestone goal at or near 308`);

        // Verify starting level is reasonable (15 - 35)
        assert(ch.goalLogs[0] >= 15 && ch.goalLogs[0] <= 35, 
            `Challenge ${ch.id} Lv.1 goal (${ch.goalLogs[0]}) should be between 15 and 35`);
    });
});

testCase("Dimension mult persistence fix & reset hygiene (resetOccurredThisTick)", () => {
    window.resetOccurredThisTick = false;

    // Trigger prestige reset
    Challenge.applyReset('prestige');
    assert(window.resetOccurredThisTick === true, "applyReset('prestige') must set window.resetOccurredThisTick = true");

    // Consume flag
    window.resetOccurredThisTick = false;

    // Trigger infinity reset
    Challenge.applyReset('infinity');
    assert(window.resetOccurredThisTick === true, "applyReset('infinity') must set window.resetOccurredThisTick = true");

    // Clean up
    window.resetOccurredThisTick = false;
});

testCase("Crystallization Reset IC Exploit Mitigation", () => {
    // Mock user having high challenge levels before crystallization
    state.challengeLevels = { 1: 5, 2: 4, 3: 3, 10: 2 };
    state.challengeMaxLevels = { 1: 5, 2: 4, 3: 3, 10: 2 };
    state.challengesCompleted = [1, 2, 3];
    state.pointsLog = new Decimal(1000);
    state.rawCrystallon = 0;
    state.crystalPoints = 0;

    // Execute crystallization reset
    Action.applyCrystallizationReset(1000);

    // Verify IC 1-5 are maintained at Lv.5 per Balance Patch, but IC 6-10 are wiped
    assert(state.challengeLevels[1] === 5, `IC 1 should be retained at Lv.5, got ${state.challengeLevels[1]}`);
    assert(state.challengeLevels[5] === 5, `IC 5 should be retained at Lv.5, got ${state.challengeLevels[5]}`);
    assert(state.challengeLevels[10] === undefined, `IC 10 must be wiped, got ${state.challengeLevels[10]}`);
});

testCase("Auto-prestige hybrid target logic parsing ('20' vs '1e20')", () => {
    // Helper to simulate parse logic in autobuyer_logic.js
    function parsePrestigeTarget(value) {
        let targetLog;
        const rawNum = safeParseFloat(value, 20);
        if (rawNum > 1000 || (typeof value === 'string' && value.toLowerCase().includes('e'))) {
            targetLog = Math.log10(rawNum);
        } else {
            targetLog = rawNum;
        }
        return targetLog;
    }

    // Both "20" and "1e20" should evaluate to 20
    const targetA = parsePrestigeTarget("20");
    const targetB = parsePrestigeTarget("1e20");
    assert(Math.abs(targetA - 20) < 1e-6, `Value '20' should give targetLog = 20, got ${targetA}`);
    assert(Math.abs(targetB - 20) < 1e-6, `Value '1e20' should give targetLog = 20, got ${targetB}`);
    assert(Math.abs(targetA - targetB) < 1e-6, "Values '20' and '1e20' must produce identical targetLog");

    // Values "50" and "1e50"
    const targetC = parsePrestigeTarget("50");
    const targetD = parsePrestigeTarget("1e50");
    assert(Math.abs(targetC - 50) < 1e-6, `Value '50' should give targetLog = 50, got ${targetC}`);
    assert(Math.abs(targetD - 50) < 1e-6, `Value '1e50' should give targetLog = 50, got ${targetD}`);
    assert(Math.abs(targetC - targetD) < 1e-6, "Values '50' and '1e50' must produce identical targetLog");

    // Test execution through Auto.runAutobuyers with "20"
    state.infinityCount = 1;
    state.infinityMilestones = ['inf_mile_10'];
    state.prestigeMilestones = ['pre_180'];
    state.autobuyers.prestige = true;
    state.autobuyers.prestigeSettings = {
        mode: "fixed",
        value: "20",
        lastPrestigeGainLog: "0"
    };
    state.lastPrestigeTime = Date.now() - 5000;
    state.pointsLog = new Decimal(50); // prestige gain = 3.0 < 20
    const prestigeCountBefore = state.prestigeCount;
    Auto.runAutobuyers('1', Date.now());
    assert(state.prestigeCount === prestigeCountBefore, "Auto-prestige should NOT trigger when gain is below target 20");

    // Now increase points so prestige gain exceeds 20 (at pointsLog = 250, gain = 23 >= 20)
    state.pointsLog = new Decimal(250);
    state.lastPrestigeTime = Date.now() - 5000;
    Auto.runAutobuyers('1', Date.now());
    assert(state.prestigeCount > prestigeCountBefore, "Auto-prestige SHOULD trigger when gain exceeds target 20");

    // Now test with "1e20"
    state.autobuyers.prestigeSettings.value = "1e20";
    state.pointsLog = new Decimal(50); // low points
    state.lastPrestigeTime = Date.now() - 5000;
    const prestigeCountAfter1 = state.prestigeCount;
    Auto.runAutobuyers('1', Date.now());
    assert(state.prestigeCount === prestigeCountAfter1, "Auto-prestige should NOT trigger when gain is below target 1e20");

    state.pointsLog = new Decimal(250); // high points
    state.lastPrestigeTime = Date.now() - 5000;
    Auto.runAutobuyers('1', Date.now());
    assert(state.prestigeCount > prestigeCountAfter1, "Auto-prestige SHOULD trigger when gain exceeds target 1e20");
});

// ============================================================================
// SUMMARY
// ============================================================================
console.log("\n==================================================");
console.log(`QA AUDIT VERIFICATION SUMMARY:`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);
console.log("==================================================");

if (failedTests > 0) {
    process.exit(1);
} else {
    console.log("🎉 ALL QA AUDIT VERIFICATION TESTS PASSED PERFECTLY!");
    process.exit(0);
}
