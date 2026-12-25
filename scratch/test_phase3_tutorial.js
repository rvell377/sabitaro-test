const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

global.window = global;
global.localStorage = { setItem: () => {}, getItem: () => null, removeItem: () => {} };

// Comprehensive mock DOM
const mockElements = {};
const createMockElement = (id) => {
    const el = {
        id: id,
        textContent: '',
        innerHTML: '',
        style: { display: '' },
        classList: {
            _classes: new Set(),
            add: function(c) { this._classes.add(c); },
            remove: function(c) { this._classes.delete(c); },
            toggle: function(c, v) { if (v !== undefined) { if (v) this._classes.add(c); else this._classes.delete(c); } else { if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c); } },
            contains: function(c) { return this._classes.has(c); }
        },
        attributes: {},
        setAttribute: function(k, v) { this.attributes[k] = v; },
        getAttribute: function(k) { return this.attributes[k]; },
        removeAttribute: function(k) { delete this.attributes[k]; },
        listeners: {},
        addEventListener: function(type, fn) {
            if (!this.listeners[type]) this.listeners[type] = [];
            this.listeners[type].push(fn);
        },
        dispatchEvent: function(type, eventObj = {}) {
            if (this.listeners[type]) {
                this.listeners[type].forEach(fn => fn({ target: this, ...eventObj }));
            }
        },
        appendChild: function() {},
        offsetHeight: 100
    };
    mockElements[id] = el;
    return el;
};

global.document = {
    getElementById: (id) => {
        if (!mockElements[id]) {
            mockElements[id] = createMockElement(id);
        }
        return mockElements[id];
    },
    querySelectorAll: (selector) => [],
    querySelector: (selector) => null,
    getElementsByName: (name) => [],
    createElement: (tag) => createMockElement('elem_' + Math.random().toString(36).substr(2, 9)),
    body: createMockElement('body')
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
loadScript('../ui/ui_crystallization.js');
loadScript('../ui/ui_manager.js');

console.log("=== 📘 Testing Phase 3: Crystallization Tutorial & Goal Engine Verification ===");

// ----------------------------------------------------
// TEST 1: Official Guide Items 10〜15 in GAME_DATA.help
// ----------------------------------------------------
console.log("\n[TEST 1] Official Guide (Help Modal) Items 10〜15 & Achievement Safety...");
assert(Array.isArray(GAME_DATA.help), "GAME_DATA.help must be an array");
assert.strictEqual(GAME_DATA.help.length, 15, `GAME_DATA.help should have 15 items (9 pre-existing + 6 cryst items), found: ${GAME_DATA.help.length}`);

const crystHelps = [
    { id: 'help_cryst_1', title: '10. 錆の結晶化 (Crystallization) の基礎' },
    { id: 'help_cryst_2', title: '11. 結晶育成リアクター (Reactor) の環境制御' },
    { id: 'help_cryst_3', title: '12. 過飽和度 (Supersaturation) と結晶サージ' },
    { id: 'help_cryst_4', title: '13. 水熱臨界過圧とオストワルド熟成' },
    { id: 'help_cryst_5', title: '14. 結晶調和共鳴 (Resonance) と超次元展示室 (Gallery)' },
    { id: 'help_cryst_6', title: '15. 結晶化マイルストーン (CM) と自動化の完成' }
];

crystHelps.forEach((expected, idx) => {
    const actual = GAME_DATA.help[9 + idx];
    assert(actual, `Help item at index ${9 + idx} must exist`);
    assert.strictEqual(actual.id, expected.id, `Item ${9 + idx} ID mismatch: ${actual.id} vs ${expected.id}`);
    assert(actual.title.includes(expected.title), `Item ${9 + idx} title mismatch: ${actual.title}`);
    assert(typeof actual.content === 'string' && actual.content.length > 50, `Item ${9 + idx} content should be non-empty description`);
});

// Test help_all achievement check safety
const helpAllAch = GAME_DATA.achievements.find(a => a.id === 'help_all');
assert(helpAllAch, "help_all achievement should exist");
const preBcState = { helpItemsViewed: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
assert(helpAllAch.check(preBcState), "Pre-BC player who viewed the original 9 items must unlock help_all");
const preBcStateIncomplete = { helpItemsViewed: [0, 1, 2, 3, 4, 5, 6, 7] };
assert(!helpAllAch.check(preBcStateIncomplete), "Player who viewed only 8 items should NOT unlock help_all");
console.log(" -> PASSED: Official guide items 10〜15 present, and help_all achievement pre-BC safety verified!");

// ----------------------------------------------------
// TEST 2: Priority Goal Engine (Calc.getNextGoalInfo)
// ----------------------------------------------------
console.log("\n[TEST 2] Priority Goal Engine (Calc.getNextGoalInfo) Crystallization Integration...");

// 2a. Pre-BC state: pointsLog < 800, crystallizationCount === 0
const statePreBc = window.createInitialState();
statePreBc.pointsLog = 10;
const goalPreBc = Calc.getNextGoalInfo(statePreBc);
assert(!goalPreBc.name.includes('結晶'), `Pre-BC player should not see crystallization goal. Got: ${goalPreBc.name}`);

// 2b. Approaching Crystallization: pointsLog = 850, crystallizationCount = 0
const stateApproach = window.createInitialState();
stateApproach.pointsLog = 850;
stateApproach.crystallizationCount = 0;
const goalApproach = Calc.getNextGoalInfo(stateApproach);
assert(goalApproach.name.includes('結晶化解放'), `Goal should target Crystallization unlock. Got: ${goalApproach.name}`);
const expectedProgress = Math.max(0, Math.min(100, ((850 - 800) / (924.75 - 800)) * 100));
assert(Math.abs(goalApproach.progress - expectedProgress) < 0.1, `Progress mismatch: got ${goalApproach.progress}, expected ${expectedProgress}`);

// 2c. Crystallization ready: pointsLog = 925, crystallizationCount = 0
const stateReady = window.createInitialState();
stateReady.pointsLog = 925;
stateReady.crystallizationCount = 0;
const goalReady = Calc.getNextGoalInfo(stateReady);
assert(goalReady.name.includes('初めての結晶化を実行せよ'), `Goal should prompt first crystallization. Got: ${goalReady.name}`);
assert.strictEqual(goalReady.progress, 100, "Progress should be 100% when ready to crystallize");

// 2d. Post-BC: crystallizationCount = 1, targeting next unachieved CM
const statePostBc = window.createInitialState();
statePostBc.crystallizationCount = 1;
statePostBc.crystalMilestones = ['cryst_mile_1'];
statePostBc.crystalMass = { goethite: 10, hematite: 10, magnetite: 5, akaganeite: 0 };
const goalPostBc = Calc.getNextGoalInfo(statePostBc);
assert(goalPostBc.name.includes('CM2'), `Goal should target CM2. Got: ${goalPostBc.name}`);
assert(goalPostBc.progress >= 0 && goalPostBc.progress <= 100, `Progress should be in [0, 100], got: ${goalPostBc.progress}`);

// 2e. All CMs achieved: targets sculptures or master goal
const stateAllCms = window.createInitialState();
stateAllCms.crystallizationCount = 15;
stateAllCms.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4', 'cryst_mile_5', 'cryst_mile_6', 'cryst_mile_7', 'cryst_mile_8', 'cryst_mile_9', 'cryst_mile_10'];
stateAllCms.craftedSculptures = ['sculpture_needle_monolith', 'sculpture_magnetic_core'];
const goalAllCms = Calc.getNextGoalInfo(stateAllCms);
assert(goalAllCms.name.includes('彫刻') || goalAllCms.name.includes('結晶'), `Goal should target remaining sculpture or mass. Got: ${goalAllCms.name}`);
console.log(" -> PASSED: Calc.getNextGoalInfo correctly gates and transitions all crystallization goals!");

// ----------------------------------------------------
// TEST 3: State Initialization & Migration
// ----------------------------------------------------
console.log("\n[TEST 3] State Initialization & Migration Logic...");
const freshState = window.createInitialState();
assert.strictEqual(freshState.hasSeenCrystallizationTutorial, false, "freshState.hasSeenCrystallizationTutorial must be false");

// Migration test: legacy save without tutorial flag, crystallizationCount === 0
const legacySave0 = { version: "0.1.7.05", crystallizationCount: 0 };
window.stateMigrations.migrate(legacySave0, freshState);
assert.strictEqual(legacySave0.hasSeenCrystallizationTutorial, false, "Legacy save with crystallizationCount = 0 should migrate to false");

// Migration test: legacy save without tutorial flag, crystallizationCount === 5 (veteran)
const legacySave5 = { version: "0.1.7.05", crystallizationCount: 5 };
window.stateMigrations.migrate(legacySave5, freshState);
assert.strictEqual(legacySave5.hasSeenCrystallizationTutorial, true, "Legacy save with crystallizationCount > 0 should migrate to true");

// Migration test: existing flag preserved
const saveSeenFalse = { version: "0.1.7.06", crystallizationCount: 2, hasSeenCrystallizationTutorial: false };
window.stateMigrations.migrate(saveSeenFalse, freshState);
assert.strictEqual(saveSeenFalse.hasSeenCrystallizationTutorial, false, "Explicit false flag should be preserved");
console.log(" -> PASSED: State initialization & migration behaves safely without disrupting saves!");

// ----------------------------------------------------
// TEST 4: index.html DOM Elements & 44px Touch Targets
// ----------------------------------------------------
console.log("\n[TEST 4] index.html DOM Elements & Touch-Target Compliance...");
const htmlContent = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

// Check manual reopen button
assert(htmlContent.includes('id="btn-open-cryst-tutorial"'), "#btn-open-cryst-tutorial must exist in index.html");
assert(htmlContent.includes('min-height: 44px;') && htmlContent.includes('btn-open-cryst-tutorial'), "#btn-open-cryst-tutorial must have min-height: 44px");

// Check inline guide accordions
assert(htmlContent.includes('class="guide-accordion"'), "guide-accordion must exist in index.html");
const accordionMatches = (htmlContent.match(/class="guide-accordion"/g) || []).length;
assert(accordionMatches >= 2, `Both Reactor and Gallery subtabs should have guide accordions, found: ${accordionMatches}`);
assert(htmlContent.includes('【簡易ガイド】結晶培養リアクターの運用指南'), "Reactor subtab guide accordion must exist");
assert(htmlContent.includes('【簡易ガイド】彫刻クラフト・展示・研磨の運用指南'), "Gallery subtab guide accordion must exist");

// Check modal and 3 pages
assert(htmlContent.includes('id="crystallization-tutorial-modal"'), "#crystallization-tutorial-modal must exist in index.html");
assert(htmlContent.includes('id="cryst-tutorial-page-1"'), "Tutorial page 1 must exist");
assert(htmlContent.includes('id="cryst-tutorial-page-2"'), "Tutorial page 2 must exist");
assert(htmlContent.includes('id="cryst-tutorial-page-3"'), "Tutorial page 3 must exist");
assert(htmlContent.includes('id="cryst-tutorial-page-indicator"'), "Page indicator must exist");
assert(htmlContent.includes('id="cryst-tutorial-prev-btn"'), "#cryst-tutorial-prev-btn must exist");
assert(htmlContent.includes('id="cryst-tutorial-next-btn"'), "#cryst-tutorial-next-btn must exist");
assert(htmlContent.includes('id="cryst-tutorial-finish-btn"'), "#cryst-tutorial-finish-btn must exist");
assert(htmlContent.includes('id="close-cryst-tutorial-btn"'), "#close-cryst-tutorial-btn must exist");

// Check 44px touch targets on all interactive modal buttons
const modalBtnRegex = /id="(cryst-tutorial-prev-btn|cryst-tutorial-next-btn|cryst-tutorial-finish-btn|close-cryst-tutorial-btn)"[^>]*style="[^"]*min-height:\s*44px/g;
const matchedModalBtns = htmlContent.match(modalBtnRegex) || [];
assert(matchedModalBtns.length >= 4, `All 4 tutorial modal buttons must have min-height: 44px. Found: ${matchedModalBtns.length}`);
console.log(" -> PASSED: index.html contains all required tutorial and accordion elements with 44px touch targets!");

// ----------------------------------------------------
// TEST 5: UI Manager Modal Logic & Pagination
// ----------------------------------------------------
console.log("\n[TEST 5] UI Manager Tutorial Modal Logic & Pagination...");

// Setup UI elements mock in global uiManager
window.state = window.createInitialState();
uiManager.elements = {
    crystallizationTutorialModal: document.getElementById('crystallization-tutorial-modal'),
    crystTutorialPrevBtn: document.getElementById('cryst-tutorial-prev-btn'),
    crystTutorialNextBtn: document.getElementById('cryst-tutorial-next-btn'),
    crystTutorialFinishBtn: document.getElementById('cryst-tutorial-finish-btn'),
    crystTutorialPageIndicator: document.getElementById('cryst-tutorial-page-indicator'),
    mainClickerContainer: document.getElementById('main-clicker-container')
};

// Check showCrystallizationTutorial initial invocation
assert.strictEqual(window.state.hasSeenCrystallizationTutorial, false);
uiManager.showCrystallizationTutorial(false);
assert.strictEqual(uiManager.elements.crystallizationTutorialModal.style.display, 'flex', "Modal should be displayed on first call");
assert.strictEqual(window.state.hasSeenCrystallizationTutorial, true, "state.hasSeenCrystallizationTutorial should be set to true");
assert.strictEqual(uiManager.crystTutorialPage, 1, "Tutorial page should reset to 1");

// Test pagination to Page 2
uiManager.setTutorialPage(2);
assert.strictEqual(uiManager.crystTutorialPage, 2);
assert.strictEqual(uiManager.elements.crystTutorialPageIndicator.textContent, '2 / 3');
assert.strictEqual(uiManager.elements.crystTutorialPrevBtn.style.display, 'inline-block', "Prev button should show on page 2");
assert.strictEqual(uiManager.elements.crystTutorialNextBtn.style.display, 'inline-block', "Next button should show on page 2");
assert.strictEqual(uiManager.elements.crystTutorialFinishBtn.style.display, 'none', "Finish button should not show on page 2");

// Test pagination to Page 3
uiManager.setTutorialPage(3);
assert.strictEqual(uiManager.crystTutorialPage, 3);
assert.strictEqual(uiManager.elements.crystTutorialPageIndicator.textContent, '3 / 3');
assert.strictEqual(uiManager.elements.crystTutorialPrevBtn.style.display, 'inline-block', "Prev button should show on page 3");
assert.strictEqual(uiManager.elements.crystTutorialNextBtn.style.display, 'none', "Next button should hide on page 3");
assert.strictEqual(uiManager.elements.crystTutorialFinishBtn.style.display, 'inline-block', "Finish button should show on page 3");

// Test closing modal
uiManager.closeCrystallizationTutorial();
assert.strictEqual(uiManager.elements.crystallizationTutorialModal.style.display, 'none', "Modal should hide on close");

// Test non-forced show when already seen: should NOT reopen
uiManager.showCrystallizationTutorial(false);
assert.strictEqual(uiManager.elements.crystallizationTutorialModal.style.display, 'none', "Modal should NOT reopen when already seen without force");

// Test forced show: SHOULD reopen
uiManager.showCrystallizationTutorial(true);
assert.strictEqual(uiManager.elements.crystallizationTutorialModal.style.display, 'flex', "Modal SHOULD reopen with force = true");
uiManager.closeCrystallizationTutorial();

// Test tab switch auto-trigger
window.state.hasSeenCrystallizationTutorial = false;
let autoShown = false;
const origShow = uiManager.showCrystallizationTutorial;
uiManager.showCrystallizationTutorial = function() {
    autoShown = true;
    origShow.apply(this, arguments);
};
uiManager.switchTab('crystallization-tab');
assert(autoShown, "Switching to crystallization-tab when tutorial not seen should auto-trigger showCrystallizationTutorial()");
uiManager.showCrystallizationTutorial = origShow;

console.log(" -> PASSED: UI Manager tutorial modal logic, pagination, and tab switch auto-trigger verified!");

console.log("\n=======================================================");
console.log("🎉 ALL PHASE 3 TUTORIAL & GOAL ENGINE TESTS PASSED! 🎉");
console.log("=======================================================\n");
