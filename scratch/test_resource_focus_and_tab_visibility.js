/**
 * scratch/test_resource_focus_and_tab_visibility.js
 * Independent QA Verification Suite for Sabitaro
 *
 * Verifies:
 * 1. Resource focus rotation via #resource-focus-container (0: Rust -> 1: IP -> 2: CP -> 0: Rust)
 *    and proper skipping of locked layers.
 * 2. Visual header & theme updates when uiFocusLayer === 2 (CP), uiFocusLayer === 0 (Rust), uiFocusLayer === 1 (IP).
 * 3. Tab visibility preservation post-crystallization reset:
 *    (crystallizationCount: 1, prestigeCount: 0, totalPrestigeCount: 0, infinityCount: 0, infinityPointsLog: -Infinity)
 *    - #tab-btn-milestones === 'inline-block'
 *    - #tab-btn-infinity === 'inline-block'
 *    - #tab-btn-challenges === 'inline-block'
 *    - #tab-btn-automation === 'inline-block'
 *    - #infinity-area === 'block'
 *    - Infinity Milestones rendered and visible in #milestones-tab.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    if (!condition) {
        console.error(`  ❌ ASSERTION FAILED: ${message}`);
        failedTests++;
        throw new Error(message);
    }
}

function testCase(name, fn) {
    console.log(`\n▶ [TEST] ${name}`);
    try {
        fn();
        console.log(`  ✅ PASSED: ${name}`);
        passedTests++;
    } catch (e) {
        console.error(`  💥 FAILED: ${name}`);
        console.error(`     Error details:`, e.message);
    }
}

// ============================================================================
// 1. MOCK BROWSER ENVIRONMENT
// ============================================================================

const cssVariables = {};
const domElements = new Map();

function createMockElement(id = '', tag = 'div') {
    const styleMap = {};
    const el = {
        id,
        tagName: tag.toUpperCase(),
        textContent: '',
        innerHTML: '',
        children: [],
        attributes: {},
        style: new Proxy(styleMap, {
            get(target, prop) {
                if (prop === 'setProperty') {
                    return (k, v) => { target[k] = String(v); };
                }
                if (prop === 'getPropertyValue') {
                    return (k) => target[k] || '';
                }
                return target[prop] !== undefined ? target[prop] : '';
            },
            set(target, prop, val) {
                target[prop] = String(val);
                return true;
            }
        }),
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
        setAttribute: function(k, v) { this.attributes[k] = String(v); },
        getAttribute: function(k) { return this.attributes[k] || null; },
        removeAttribute: function(k) { delete this.attributes[k]; },
        appendChild: function(child) {
            this.children.push(child);
            return child;
        },
        closest: function(sel) { return null; },
        querySelector: function(sel) { return null; },
        querySelectorAll: function(sel) { return []; },
        addEventListener: function(event, handler) {},
        removeEventListener: function(event, handler) {},
        click: function() {
            if (this.onclick) this.onclick({ stopPropagation: () => {} });
        }
    };
    return el;
}

global.window = global;
global.window.resetOccurredThisTick = false;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.SoundManager = {
    plays: [],
    play: function(sound) { this.plays.push(sound); },
    startBGM: () => {},
    updateBGMState: () => {},
    setBGMVolume: () => {}
};

global.localStorage = {
    store: {},
    setItem: (k, v) => { global.localStorage.store[k] = String(v); },
    getItem: (k) => global.localStorage.store[k] || null,
    removeItem: (k) => { delete global.localStorage.store[k]; }
};

global.document = {
    documentElement: {
        style: {
            setProperty: (k, v) => { cssVariables[k] = String(v); },
            getPropertyValue: (k) => cssVariables[k] || ''
        }
    },
    body: createMockElement('body', 'body'),
    getElementById: (id) => {
        if (!domElements.has(id)) {
            domElements.set(id, createMockElement(id));
        }
        return domElements.get(id);
    },
    createElement: (tag) => createMockElement('', tag),
    getElementsByName: () => [],
    querySelectorAll: (sel) => {
        const results = [];
        for (const el of domElements.values()) {
            if (sel.startsWith('.') && el.classList.contains(sel.slice(1))) {
                results.push(el);
            }
        }
        return results;
    },
    querySelector: (sel) => null,
    addEventListener: () => {},
    removeEventListener: () => {}
};

// ============================================================================
// 2. LOAD APPLICATION MODULES
// ============================================================================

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
loadScript('../ui/ui_formatter.js');
loadScript('../ui/ui_templates.js');
loadScript('../ui/ui_mobile.js');
loadScript('../ui/ui_crystallization.js');
loadScript('../ui/ui_manager.js');

// Initialize dimensions in state
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    name: ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'][i],
    bought: 0,
    countLog: new Decimal(-Infinity),
    costLog: new Decimal([1, 2, 4, 6, 9, 13, 18, 24][i]),
    baseProduction: 1
}));

// Initialize UI
uiManager.init();

console.log("================================================================================");
console.log("SUITE 1: Resource Focus Container (#resource-focus-container) Rotation & Layer Skipping");
console.log("================================================================================");

testCase("Focus Rotation: Full 3-layer cycle when Infinity & Crystallization both unlocked", () => {
    // Unlocked infinity and crystallization
    state.infinityCount = 1;
    state.infinityPointsLog = new Decimal(5);
    state.crystallizationCount = 1;
    state.crystalPoints = 100;
    state.pointsLog = new Decimal(1000);
    state.uiFocusLayer = 0; // Starts at 0 (Rust)

    const container = document.getElementById('resource-focus-container');
    assert(container, "#resource-focus-container must exist");

    // Click 1: 0 -> 1 (Infinity / IP)
    container.click();
    assert(state.uiFocusLayer === 1, `Click 1 should move to layer 1 (IP), got ${state.uiFocusLayer}`);
    assert(cssVariables['--theme-color'] === '#00d2ff', `Layer 1 theme color should be #00d2ff, got ${cssVariables['--theme-color']}`);

    // Click 2: 1 -> 2 (Crystallization / CP)
    container.click();
    assert(state.uiFocusLayer === 2, `Click 2 should move to layer 2 (CP), got ${state.uiFocusLayer}`);
    assert(cssVariables['--theme-color'] === '#a26bfd', `Layer 2 theme color should be #a26bfd, got ${cssVariables['--theme-color']}`);

    // Click 3: 2 -> 0 (Rust)
    container.click();
    assert(state.uiFocusLayer === 0, `Click 3 should return to layer 0 (Rust), got ${state.uiFocusLayer}`);
    assert(cssVariables['--theme-color'] === '#f1c40f', `Layer 0 theme color should be #f1c40f, got ${cssVariables['--theme-color']}`);

    // Click 4: 0 -> 1 (IP) again to verify repeatable cycle
    container.click();
    assert(state.uiFocusLayer === 1, `Click 4 should rotate to layer 1 (IP), got ${state.uiFocusLayer}`);
});

testCase("Focus Rotation: Stays on Rust (0) when neither Infinity nor Crystallization is unlocked", () => {
    state.infinityCount = 0;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.crystallizationCount = 0;
    state.crystalPoints = 0;
    state.pointsLog = new Decimal(50); // < 924.75
    state.uiFocusLayer = 0;

    const container = document.getElementById('resource-focus-container');
    container.click();
    assert(state.uiFocusLayer === 0, `Click should keep focus at 0 when layers 1 & 2 are locked, got ${state.uiFocusLayer}`);
    assert(cssVariables['--theme-color'] === '#f1c40f', `Theme color should remain #f1c40f`);

    container.click();
    assert(state.uiFocusLayer === 0, `Second click should still keep focus at 0, got ${state.uiFocusLayer}`);
});

testCase("Focus Rotation: Skips Crystallization (2) when only Infinity is unlocked", () => {
    state.infinityCount = 1;
    state.infinityPointsLog = new Decimal(2);
    state.crystallizationCount = 0;
    state.crystalPoints = 0;
    state.pointsLog = new Decimal(300); // < 924.75
    state.uiFocusLayer = 0;

    const container = document.getElementById('resource-focus-container');

    // Click 1: 0 -> 1 (IP)
    container.click();
    assert(state.uiFocusLayer === 1, `Click 1 should move to layer 1 (IP), got ${state.uiFocusLayer}`);

    // Click 2: 1 -> skips 2 -> 0 (Rust)
    container.click();
    assert(state.uiFocusLayer === 0, `Click 2 should skip locked layer 2 and return to 0 (Rust), got ${state.uiFocusLayer}`);

    // Click 3: 0 -> 1 (IP)
    container.click();
    assert(state.uiFocusLayer === 1, `Click 3 should rotate to layer 1 (IP), got ${state.uiFocusLayer}`);
});

testCase("Focus Rotation: Skips Infinity (1) when only Crystallization is unlocked", () => {
    // Crystallization unlocked via pointsLog >= 924.75 or crystallizationCount > 0
    state.infinityCount = 0;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.crystallizationCount = 0;
    state.crystalPoints = 0;
    state.pointsLog = new Decimal(925); // >= 924.75 unlocks Cryst
    state.uiFocusLayer = 0;

    const container = document.getElementById('resource-focus-container');

    // Click 1: 0 -> skips 1 -> 2 (CP)
    container.click();
    assert(state.uiFocusLayer === 2, `Click 1 should skip locked layer 1 and move to layer 2 (CP), got ${state.uiFocusLayer}`);
    assert(cssVariables['--theme-color'] === '#a26bfd', `Theme color should be #a26bfd, got ${cssVariables['--theme-color']}`);

    // Click 2: 2 -> 0 (Rust)
    container.click();
    assert(state.uiFocusLayer === 0, `Click 2 should return to layer 0 (Rust), got ${state.uiFocusLayer}`);

    // Click 3: 0 -> skips 1 -> 2 (CP)
    container.click();
    assert(state.uiFocusLayer === 2, `Click 3 should rotate back to layer 2 (CP), got ${state.uiFocusLayer}`);
});

console.log("\n================================================================================");
console.log("SUITE 2: Visual Header & Theme Display per Focus Layer");
console.log("================================================================================");

testCase("Visual Verification: uiFocusLayer === 2 (CP - Crystallization)", () => {
    state.uiFocusLayer = 2;
    state.crystalPoints = 12345;
    state.rawCrystallon = 67890;
    state.pointsLog = new Decimal(950);
    state.infinityCount = 1;
    state.infinityPointsLog = new Decimal(10);
    state.crystallizationCount = 1;

    uiManager.applyThemeColor();
    uiManager.updateUIHeader("Scientific");

    // 1. Theme colors
    assert(cssVariables['--theme-color'] === '#a26bfd', `Theme main color should be #a26bfd, got ${cssVariables['--theme-color']}`);
    assert(cssVariables['--theme-bg'] === 'rgba(162, 107, 253, 0.08)', `Theme bg should be rgba(162, 107, 253, 0.08), got ${cssVariables['--theme-bg']}`);
    assert(cssVariables['--theme-glow'] === 'rgba(162, 107, 253, 0.3)', `Theme glow should be rgba(162, 107, 253, 0.3), got ${cssVariables['--theme-glow']}`);

    // 2. Main point display
    const pointDisplay = document.getElementById('point-count');
    assert(pointDisplay.textContent === (12345).toLocaleString(), `Point display should show formatted CP '12,345', got '${pointDisplay.textContent}'`);

    // 3. Resource unit
    const resourceUnit = document.getElementById('resource-unit');
    assert(resourceUnit.textContent === 'CP', `Resource unit should be 'CP', got '${resourceUnit.textContent}'`);

    // 4. Dynamic status line
    const statusLine = document.getElementById('dynamic-status-line');
    assert(statusLine.textContent.includes('粗結晶: 67,890'), `Dynamic status line should display Raw Crystallon '粗結晶: 67,890', got '${statusLine.textContent}'`);
    assert(statusLine.textContent.includes('次回: +') && statusLine.textContent.includes('CP'), `Dynamic status line should show next CP gain info, got '${statusLine.textContent}'`);

    // 5. Tiny displays
    const cpTiny = document.getElementById('crystal-points-tiny');
    const rustTiny = document.getElementById('rust-points-tiny');
    const infTiny = document.getElementById('infinity-points-tiny');

    assert(cpTiny.style.display === 'none', `#crystal-points-tiny must be hidden ('none') when uiFocusLayer === 2, got '${cpTiny.style.display}'`);
    assert(rustTiny.style.display === 'inline-block', `#rust-points-tiny must be visible ('inline-block') when uiFocusLayer === 2, got '${rustTiny.style.display}'`);
    assert(rustTiny.textContent.includes('錆:'), `#rust-points-tiny text should start with '錆:', got '${rustTiny.textContent}'`);
    assert(infTiny.style.display === 'inline-block', `#infinity-points-tiny must be visible ('inline-block') when uiFocusLayer === 2 and infinity unlocked, got '${infTiny.style.display}'`);
    assert(infTiny.textContent.includes('IP:'), `#infinity-points-tiny text should contain 'IP:', got '${infTiny.textContent}'`);
});

testCase("Visual Verification: uiFocusLayer === 0 (Rust) with Crystallization Unlocked", () => {
    state.uiFocusLayer = 0;
    state.pointsLog = new Decimal(950);
    state.crystalPoints = 9876;
    state.rawCrystallon = 1000;
    state.crystallizationCount = 1;

    uiManager.applyThemeColor();
    uiManager.updateUIHeader("Scientific");

    // 1. Theme color
    assert(cssVariables['--theme-color'] === '#f1c40f', `Theme main color should be #f1c40f for Rust, got ${cssVariables['--theme-color']}`);

    // 2. Resource unit
    const resourceUnit = document.getElementById('resource-unit');
    assert(resourceUnit.textContent === '錆', `Resource unit should be '錆', got '${resourceUnit.textContent}'`);

    // 3. Tiny displays
    const cpTiny = document.getElementById('crystal-points-tiny');
    const rustTiny = document.getElementById('rust-points-tiny');

    assert(cpTiny.style.display === 'inline-block', `#crystal-points-tiny should be visible ('inline-block') when uiFocusLayer === 0 and crystallization is unlocked, got '${cpTiny.style.display}'`);
    assert(cpTiny.textContent === `CP: ${(9876).toLocaleString()}`, `#crystal-points-tiny should display 'CP: 9,876', got '${cpTiny.textContent}'`);
    assert(rustTiny.style.display === 'none', `#rust-points-tiny should be hidden ('none') when uiFocusLayer === 0, got '${rustTiny.style.display}'`);
});

testCase("Visual Verification: uiFocusLayer === 1 (IP - Infinity)", () => {
    state.uiFocusLayer = 1;
    state.pointsLog = new Decimal(500);
    state.infinityPointsLog = new Decimal(8);
    state.crystalPoints = 250;
    state.crystallizationCount = 1;

    uiManager.applyThemeColor();
    uiManager.updateUIHeader("Scientific");

    // 1. Theme color
    assert(cssVariables['--theme-color'] === '#00d2ff', `Theme main color should be #00d2ff for Infinity, got ${cssVariables['--theme-color']}`);

    // 2. Resource unit
    const resourceUnit = document.getElementById('resource-unit');
    assert(resourceUnit.textContent === '∞錆', `Resource unit should be '∞錆', got '${resourceUnit.textContent}'`);

    // 3. Tiny displays
    const infTiny = document.getElementById('infinity-points-tiny');
    const rustTiny = document.getElementById('rust-points-tiny');
    const cpTiny = document.getElementById('crystal-points-tiny');

    assert(infTiny.style.display === 'none', `#infinity-points-tiny should be hidden ('none') when uiFocusLayer === 1, got '${infTiny.style.display}'`);
    assert(rustTiny.style.display === 'inline-block', `#rust-points-tiny should be visible ('inline-block') when uiFocusLayer === 1, got '${rustTiny.style.display}'`);
    assert(cpTiny.style.display === 'inline-block', `#crystal-points-tiny should be visible ('inline-block') when uiFocusLayer === 1 and crystallization unlocked, got '${cpTiny.style.display}'`);
    assert(cpTiny.textContent === `CP: ${(250).toLocaleString()}`, `#crystal-points-tiny should display 'CP: 250', got '${cpTiny.textContent}'`);
});

console.log("\n================================================================================");
console.log("SUITE 3: Tab Visibility & Milestone Persistence after Crystallization Reset");
console.log("================================================================================");

testCase("Clean Separation Baseline: Tabs hidden for brand-new pre-BC player", () => {
    // Completely fresh player before any prestige or BC
    state.crystallizationCount = 0;
    state.crystalPoints = 0;
    state.rawCrystallon = 0;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 0;
    state.infinityCount = 0;
    state.pointsLog = new Decimal(5);
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(-Infinity);
    state.challengeLevels = {};

    uiManager.updateUIResetButtons("Scientific");

    const tabMilestones = document.getElementById('tab-btn-milestones');
    const tabInfinity = document.getElementById('tab-btn-infinity');
    const tabChallenges = document.getElementById('tab-btn-challenges');
    const tabAutomation = document.getElementById('tab-btn-automation');
    const infArea = document.getElementById('infinity-area');

    assert(tabMilestones.style.display === 'none', `#tab-btn-milestones should be 'none' for pre-BC fresh player, got '${tabMilestones.style.display}'`);
    assert(tabInfinity.style.display === 'none', `#tab-btn-infinity should be 'none' for pre-BC fresh player, got '${tabInfinity.style.display}'`);
    assert(tabChallenges.style.display === 'none', `#tab-btn-challenges should be 'none' for pre-BC fresh player, got '${tabChallenges.style.display}'`);
    assert(tabAutomation.style.display === 'none', `#tab-btn-automation should be 'none' for pre-BC fresh player, got '${tabAutomation.style.display}'`);
    assert(infArea.style.display === 'none', `#infinity-area should be 'none' for pre-BC fresh player, got '${infArea.style.display}'`);
});

testCase("Crystallization Reset State: All pre-crystallization tabs remain visible", () => {
    // Exact post-crystallization reset state specified by user request
    state.crystallizationCount = 1;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 0;
    state.infinityCount = 0;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.prestigePointsLog = new Decimal(-Infinity);
    state.pointsLog = new Decimal(1);
    state.crystalPoints = 1;
    state.rawCrystallon = 7;
    state.challengeLevels = {};

    uiManager.updateUIResetButtons("Scientific");

    const tabMilestones = document.getElementById('tab-btn-milestones');
    const tabInfinity = document.getElementById('tab-btn-infinity');
    const tabChallenges = document.getElementById('tab-btn-challenges');
    const tabAutomation = document.getElementById('tab-btn-automation');
    const infArea = document.getElementById('infinity-area');
    const prestigeArea = document.getElementById('prestige-area');

    console.log("  Evaluated display styles post-crystallization reset:");
    console.log("    #tab-btn-milestones:", tabMilestones.style.display);
    console.log("    #tab-btn-infinity:", tabInfinity.style.display);
    console.log("    #tab-btn-challenges:", tabChallenges.style.display);
    console.log("    #tab-btn-automation:", tabAutomation.style.display);
    console.log("    #infinity-area:", infArea.style.display);
    console.log("    #prestige-area:", prestigeArea.style.display);

    assert(tabMilestones.style.display === 'inline-block', `#tab-btn-milestones MUST remain 'inline-block' after crystallization reset, got '${tabMilestones.style.display}'`);
    assert(tabInfinity.style.display === 'inline-block', `#tab-btn-infinity MUST remain 'inline-block' after crystallization reset, got '${tabInfinity.style.display}'`);
    assert(tabChallenges.style.display === 'inline-block', `#tab-btn-challenges MUST remain 'inline-block' after crystallization reset, got '${tabChallenges.style.display}'`);
    assert(tabAutomation.style.display === 'inline-block', `#tab-btn-automation MUST remain 'inline-block' after crystallization reset, got '${tabAutomation.style.display}'`);
    assert(infArea.style.display === 'block', `#infinity-area MUST remain 'block' after crystallization reset, got '${infArea.style.display}'`);
});

testCase("Milestone Tab Rendering: Infinity Milestones are rendered and visible post-crystallization reset", () => {
    // Reset state with kept infinity milestones
    state.crystallizationCount = 1;
    state.infinityCount = 0;
    state.totalPrestigeCount = 0;
    state.infinityMilestones = ['inf_mile_1', 'inf_mile_3', 'inf_mile_4'];
    state.prestigeMilestones = ['pre_pp_4'];

    const milestoneList = document.getElementById('milestone-list');
    assert(milestoneList, "#milestone-list element must exist");

    uiManager.updateMilestoneUI();

    const html = milestoneList.innerHTML;
    assert(html.length > 0, "#milestone-list innerHTML must not be empty");
    assert(html.includes('♾️ 無限マイルストーン'), "Milestone UI must include '♾️ 無限マイルストーン' section post-crystallization");
    assert(html.includes('🚩 転生マイルストーン'), "Milestone UI must include '🚩 転生マイルストーン' section post-crystallization");
    assert(html.includes('upgrade-card'), "Milestone cards must be generated in innerHTML");

    // Check that achieved milestones are marked as bought
    assert(html.includes('✅ 達成済み'), "Achieved milestones should be rendered with '✅ 達成済み'");
});

testCase("Post-Crystallization Focus Interactivity: Rotation fully accessible even with 0 IP/Infinity", () => {
    // In reset state with 0 IP and 0 infinity count, but crystallizationCount = 1:
    state.crystallizationCount = 1;
    state.infinityCount = 0;
    state.infinityPointsLog = new Decimal(-Infinity);
    state.crystalPoints = 1;
    state.pointsLog = new Decimal(1);
    state.uiFocusLayer = 0;

    const container = document.getElementById('resource-focus-container');

    // Click 1: should rotate to 1 (IP) because crystallizationCount > 0 unlocks experience
    container.click();
    assert(state.uiFocusLayer === 1, `Click 1 post-reset should rotate to layer 1 (IP), got ${state.uiFocusLayer}`);

    // Click 2: should rotate to 2 (CP)
    container.click();
    assert(state.uiFocusLayer === 2, `Click 2 post-reset should rotate to layer 2 (CP), got ${state.uiFocusLayer}`);

    // Click 3: should rotate back to 0 (Rust)
    container.click();
    assert(state.uiFocusLayer === 0, `Click 3 post-reset should return to layer 0 (Rust), got ${state.uiFocusLayer}`);
});

console.log("\n================================================================================");
console.log("FINAL AUDIT SUMMARY");
console.log("================================================================================");
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);

if (failedTests > 0) {
    console.error(`\n❌ AUDIT FAILED: ${failedTests} test(s) failed.`);
    process.exit(1);
} else {
    console.log(`\n🎉 ALL RESOURCE FOCUS & TAB VISIBILITY AUDIT TESTS PASSED!`);
    process.exit(0);
}
