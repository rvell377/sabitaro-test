/**
 * 超次元・錆び落とし職人・錆太郎 (Sabitaro)
 * Phase 2: Dynamic Apprenticeship Guide Tutorial (見習い職人動的チュートリアル) QA Audit Suite
 * 
 * Verifies:
 * 1. Internal Version ("0.1.6.09") & Public Version ("v0.1.6")
 * 2. Initial State & State Migrations (Fresh vs Veteran players, sanitization)
 * 3. HTML Markup & CSS Pulse / Glassmorphism Styles
 * 4. Step 0 -> Step 5 Dynamic Progression & Reactive Highlights
 * 5. Button Actions: Skip, Restart, Toggle, Dismiss
 * 6. Responsive Mobile Docking & Desktop Positioning
 * 7. Clean Separation & Pre-BC Immunity
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '..');
let totalPassed = 0;
let totalFailed = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`  ✅ PASS: ${message}`);
        totalPassed++;
    } else {
        console.error(`  ❌ FAIL: ${message}`);
        totalFailed++;
    }
}

console.log("=========================================================================");
console.log("🧪 STARTING PHASE 2 DYNAMIC APPRENTICESHIP GUIDE TUTORIAL AUDIT");
console.log("=========================================================================\n");

// --- PART 1: Internal Version & State Management ---
console.log("--- [PART 1] Internal Version & State Configuration ---");

const Decimal = require('../break_eternity.js');
const mockStorage = {};
const env = {
    window: null,
    document: null,
    localStorage: {
        getItem: (k) => mockStorage[k] || null,
        setItem: (k, v) => { mockStorage[k] = String(v); },
        removeItem: (k) => { delete mockStorage[k]; },
        clear: () => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]); }
    },
    LZString: {
        compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
        decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
    },
    console: console,
    alert: () => {},
    confirm: () => true,
    SoundManager: { play: () => {} },
    Decimal: Decimal
};
env.window = env;
env.global = env;

vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/math_utils.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/security_utils.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/state_migrations.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/state_manager.js'), 'utf8'), env);

const { stateManager, stateMigrations } = env;
const internalVer = stateManager.toInternalVersion();
assert(internalVer === "0.1.6.09", `stateManager.toInternalVersion() is "0.1.6.09" (actual: ${internalVer})`);

const pubVer = stateManager.toPublicVersion(internalVer);
assert(pubVer === "v0.1.6", `stateManager.toPublicVersion('0.1.6.09') returns 'v0.1.6' (got '${pubVer}')`);

const initialState = env.createInitialState();
assert(initialState.tutorialGuide !== undefined, "createInitialState() includes tutorialGuide object");
assert(initialState.tutorialGuide.step === 0, "Initial tutorialGuide.step is 0 (Click rust)");
assert(initialState.tutorialGuide.completed === false, "Initial tutorialGuide.completed is false");
assert(initialState.tutorialGuide.enabled === true, "Initial tutorialGuide.enabled is true");
assert(initialState.tutorialGuide.dismissed === false, "Initial tutorialGuide.dismissed is false");

// --- PART 2: State Migrations (Fresh vs Veteran Players) ---
console.log("\n--- [PART 2] State Migration & Veteran Auto-Graduation ---");

// Case 2.1: Fresh player save (no previous prestige, no tutorialGuide)
const freshSave = {
    version: "0.1.5.00",
    pointsLog: 0,
    totalPrestigeCount: 0,
    prestigeCount: 0,
    infinityCount: 0,
    crystallizationCount: 0
};
stateMigrations.migrate(freshSave, env.createInitialState());
assert(freshSave.tutorialGuide !== undefined, "Fresh save gets tutorialGuide object after migration");
assert(freshSave.tutorialGuide.step === 0, "Fresh save gets tutorialGuide.step === 0");
assert(freshSave.tutorialGuide.completed === false, "Fresh save gets tutorialGuide.completed === false");
assert(freshSave.tutorialGuide.enabled === true, "Fresh save gets tutorialGuide.enabled === true");
assert(freshSave.tutorialGuide.dismissed === false, "Fresh save gets tutorialGuide.dismissed === false");

// Case 2.2: Veteran player save (totalPrestigeCount > 0)
const veteranSave1 = {
    version: "0.1.5.00",
    pointsLog: 100,
    totalPrestigeCount: 5,
    prestigeCount: 1,
    infinityCount: 0,
    crystallizationCount: 0
};
stateMigrations.migrate(veteranSave1, env.createInitialState());
assert(veteranSave1.tutorialGuide.completed === true, "Veteran player (totalPrestigeCount > 0) has tutorialGuide.completed === true");
assert(veteranSave1.tutorialGuide.step === 5, "Veteran player (totalPrestigeCount > 0) has tutorialGuide.step === 5");

// Case 2.3: Veteran player save (infinityCount > 0)
const veteranSave2 = {
    version: "0.1.5.00",
    pointsLog: 500,
    totalPrestigeCount: 0,
    infinityCount: 2,
    crystallizationCount: 0
};
stateMigrations.migrate(veteranSave2, env.createInitialState());
assert(veteranSave2.tutorialGuide.completed === true, "Veteran player (infinityCount > 0) has tutorialGuide.completed === true");
assert(veteranSave2.tutorialGuide.step === 5, "Veteran player (infinityCount > 0) has tutorialGuide.step === 5");

// Case 2.4: Veteran player save (crystallizationCount > 0)
const veteranSave3 = {
    version: "0.1.5.00",
    pointsLog: 1000,
    totalPrestigeCount: 0,
    infinityCount: 0,
    crystallizationCount: 1
};
stateMigrations.migrate(veteranSave3, env.createInitialState());
assert(veteranSave3.tutorialGuide.completed === true, "Veteran player (crystallizationCount > 0) has tutorialGuide.completed === true");
assert(veteranSave3.tutorialGuide.step === 5, "Veteran player (crystallizationCount > 0) has tutorialGuide.step === 5");

// Case 2.5: Sanitization of corrupted step or non-boolean flags
const corruptedSave = {
    version: "0.1.6.00",
    tutorialGuide: {
        step: 99,
        completed: "yes",
        enabled: 1,
        dismissed: 0
    }
};
stateMigrations.migrate(corruptedSave, env.createInitialState());
assert(corruptedSave.tutorialGuide.step === 5, "Out of bounds step (99) clamped to 5");
assert(corruptedSave.tutorialGuide.completed === true, "String 'yes' sanitized to boolean true");
assert(corruptedSave.tutorialGuide.enabled === true, "Number 1 sanitized to boolean true");
assert(corruptedSave.tutorialGuide.dismissed === false, "Number 0 sanitized to boolean false");

// --- PART 3: HTML Markup & CSS Validation ---
console.log("\n--- [PART 3] HTML Markup & CSS Validation ---");

const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
const styleCss = fs.readFileSync(path.join(ROOT_DIR, 'style.css'), 'utf8');

// Target IDs in index.html
assert(indexHtml.includes('id="rust-click-btn"'), "index.html defines id='rust-click-btn' for primary rust click target");
assert(indexHtml.includes('id="tab-btn-dimensions"'), "index.html defines id='tab-btn-dimensions' for dimensions tab button");
assert(indexHtml.includes('id="tab-btn-upgrades"'), "index.html defines id='tab-btn-upgrades' for upgrades tab button");

// Tutorial Bubble Container in index.html
assert(indexHtml.includes('id="tutorial-guide-container"'), "index.html defines #tutorial-guide-container");
assert(indexHtml.includes('id="tutorial-guide-bubble"'), "index.html defines #tutorial-guide-bubble");
assert(indexHtml.includes('id="tutorial-guide-title"'), "index.html defines #tutorial-guide-title");
assert(indexHtml.includes('id="tutorial-guide-text"'), "index.html defines #tutorial-guide-text");
assert(indexHtml.includes('id="tutorial-guide-step-indicator"'), "index.html defines #tutorial-guide-step-indicator");
assert(indexHtml.includes('id="tutorial-skip-btn"'), "index.html defines #tutorial-skip-btn");
assert(indexHtml.includes('id="tutorial-action-btn"'), "index.html defines #tutorial-action-btn");

// Options Tab Controls in index.html
assert(indexHtml.includes('id="toggle-tutorial-guide-btn"'), "index.html defines #toggle-tutorial-guide-btn in options-tab");
assert(indexHtml.includes('id="restart-tutorial-guide-btn"'), "index.html defines #restart-tutorial-guide-btn in options-tab");

// CSS Animations and Styles
assert(styleCss.includes('@keyframes tutorialPulseCyan'), "style.css defines @keyframes tutorialPulseCyan");
assert(styleCss.includes('@keyframes tutorialPulseAmber'), "style.css defines @keyframes tutorialPulseAmber");
assert(styleCss.includes('.tutorial-highlight-pulse'), "style.css defines .tutorial-highlight-pulse");
assert(styleCss.includes('.tutorial-highlight-pulse-amber'), "style.css defines .tutorial-highlight-pulse-amber");
assert(styleCss.includes('pointer-events: auto !important;'), "style.css ensures pulse highlights remain clickable (pointer-events: auto !important)");
assert(styleCss.includes('#tutorial-guide-bubble'), "style.css defines #tutorial-guide-bubble styling");
assert(styleCss.includes('z-index: 10002;'), "style.css sets high z-index (10002) for guide bubble overlay");
assert(styleCss.includes('@media (max-width: 600px)'), "style.css defines responsive rules for mobile viewports");

// --- PART 4: DOM Mock & Interactive Logic Audit ---
console.log("\n--- [PART 4] Interactive Logic & Step Progression Audit ---");

class MockElement {
    constructor(id = '', tag = 'div') {
        this.id = id;
        this.tagName = tag.toUpperCase();
        this.style = {};
        this.classList = new Set();
        this.classList.add = (c) => this.classList[c] = true;
        this.classList.remove = (...cs) => cs.forEach(c => delete this.classList[c]);
        this.classList.contains = (c) => !!this.classList[c];
        this.classList.toggle = (c, val) => {
            if (val === undefined) {
                if (this.classList[c]) { delete this.classList[c]; return false; }
                else { this.classList[c] = true; return true; }
            } else {
                if (val) this.classList[c] = true;
                else delete this.classList[c];
                return val;
            }
        };
        this.children = [];
        this.textContent = '';
        this.innerHTML = '';
        this.attributes = {};
        this.onclick = null;
        this.eventListeners = {};
    }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    getAttribute(k) { return this.attributes[k] !== undefined ? this.attributes[k] : null; }
    appendChild(child) { this.children.push(child); }
    addEventListener(ev, fn) {
        if (!this.eventListeners[ev]) this.eventListeners[ev] = [];
        this.eventListeners[ev].push(fn);
    }
    click() {
        if (this.onclick) this.onclick({ stopPropagation: () => {} });
        if (this.eventListeners['click']) {
            this.eventListeners['click'].forEach(fn => fn({ stopPropagation: () => {} }));
        }
    }
    getBoundingClientRect() {
        return { top: 100, bottom: 140, left: 50, right: 150, width: 100, height: 40 };
    }
}

const domElements = {};
function getOrCreateMock(id) {
    if (!domElements[id]) domElements[id] = new MockElement(id);
    return domElements[id];
}

const documentMock = {
    getElementById: (id) => getOrCreateMock(id),
    querySelector: (sel) => {
        if (sel.startsWith('#')) return getOrCreateMock(sel.substring(1));
        if (sel === '[data-tab="dimensions"]') return getOrCreateMock('tab-btn-dimensions');
        if (sel === '[data-tab="upgrades"]') return getOrCreateMock('tab-btn-upgrades');
        return new MockElement('', 'div');
    },
    querySelectorAll: (sel) => {
        const matches = [];
        Object.keys(domElements).forEach(k => {
            const el = domElements[k];
            if (sel.includes('.tutorial-highlight-pulse') && (el.classList['tutorial-highlight-pulse'] || el.classList['tutorial-highlight-pulse-amber'])) {
                matches.push(el);
            }
        });
        return matches;
    },
    documentElement: { style: { setProperty: () => {} } },
    body: new MockElement('body'),
    addEventListener: () => {},
    removeEventListener: () => {}
};

env.document = documentMock;
env.innerWidth = 1024;
env.innerHeight = 768;
env.addEventListener = () => {};
env.removeEventListener = () => {};

// Create the essential DOM elements
const rustBtn = getOrCreateMock('rust-click-btn');
const buyDim0 = getOrCreateMock('buy-dim-0');
const buyDim1 = getOrCreateMock('buy-dim-1');
const upgBtn0 = getOrCreateMock('upgrade-btn-0');
const prestigeBtn = getOrCreateMock('prestige-btn');
const tabBtnDims = getOrCreateMock('tab-btn-dimensions');
const tabBtnUpgs = getOrCreateMock('tab-btn-upgrades');

const tutContainer = getOrCreateMock('tutorial-guide-container');
const tutBubble = getOrCreateMock('tutorial-guide-bubble');
const tutTitle = getOrCreateMock('tutorial-guide-title');
const tutText = getOrCreateMock('tutorial-guide-text');
const tutIndicator = getOrCreateMock('tutorial-guide-step-indicator');
const tutSkipBtn = getOrCreateMock('tutorial-skip-btn');
const tutActionBtn = getOrCreateMock('tutorial-action-btn');
const toggleTutBtn = getOrCreateMock('toggle-tutorial-guide-btn');
const restartTutBtn = getOrCreateMock('restart-tutorial-guide-btn');

env.GAME_DATA = {
    upgrades: [{ id: 'click1', name: '強靭な腕', desc: 'クリック獲得量UP', costLog: 0 }],
    infinityUpgrades: [],
    eternityUpgrades: [],
    challenges: [],
    changelog: []
};
env.gameLogic = {
    getUpgradeCostLog: () => 0,
    buyUpgrade: () => true
};
env.currentTab = 'dimensions';
env.state = env.createInitialState();
const DIM_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIM_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
env.state.dimensions = [];
for (let i = 0; i < 8; i++) {
    env.state.dimensions.push({
        id: i,
        name: DIM_NAMES[i],
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10(DIM_BASE_COSTS[i])),
        baseProduction: (i === 0 ? 1 : 0.01)
    });
}

vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'ui/ui_templates.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'ui/ui_manager.js'), 'utf8'), env);

const { uiManager } = env;

uiManager.elements = {
    tutorialGuideContainer: tutContainer,
    tutorialGuideBubble: tutBubble,
    tutorialGuideTitle: tutTitle,
    tutorialGuideText: tutText,
    tutorialGuideStepIndicator: tutIndicator,
    tutorialSkipBtn: tutSkipBtn,
    tutorialActionBtn: tutActionBtn,
    toggleTutorialGuideBtn: toggleTutBtn,
    restartTutorialGuideBtn: restartTutBtn,
    pointDisplay: new MockElement('pointDisplay')
};

// Initialize toasts
const toasts = [];
uiManager.showToast = (toast) => toasts.push(toast);

// Test 4.1: Initial Step 0 (Click Rust)
uiManager.updateTutorialGuide();
assert(tutContainer.style.display === 'block', "Tutorial container is displayed on Step 0");
assert(tutIndicator.textContent === '1/5', "Step indicator displays '1/5'");
assert(rustBtn.classList['tutorial-highlight-pulse'] === true, "#rust-click-btn has .tutorial-highlight-pulse");
assert(!rustBtn.classList['tutorial-highlight-pulse-amber'], "#rust-click-btn does NOT have amber pulse");

// Test 4.2: Step 0 -> Step 1 (Player clicked rust)
env.state.pointsLog = 1;
env.state.totalClicks = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 1, "Tutorial auto-advances to step 1 after rust points / clicks gained");
assert(tutIndicator.textContent === '2/5', "Step indicator displays '2/5'");
assert(buyDim0.classList['tutorial-highlight-pulse'] === true, "#buy-dim-0 highlighted for Step 1");
assert(!rustBtn.classList['tutorial-highlight-pulse'], "Previous highlight cleared from #rust-click-btn");

// Test 4.3: Step 1 tab guidance (If player is on another tab)
env.currentTab = 'upgrades';
uiManager.updateTutorialGuide();
assert(tabBtnDims.classList['tutorial-highlight-pulse'] === true, "Highlights #tab-btn-dimensions when player is on wrong tab during Step 1");
env.currentTab = 'dimensions';

// Test 4.4: Step 1 -> Step 2 (Player bought T1 Dimension)
env.state.dimensions[0].bought = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 2, "Tutorial auto-advances to step 2 after buying T1 Dimension");
assert(tutIndicator.textContent === '3/5', "Step indicator displays '3/5'");

// In Step 2, player is on 'dimensions' tab, should guide them to 'upgrades' tab
assert(tabBtnUpgs.classList['tutorial-highlight-pulse'] === true, "Highlights #tab-btn-upgrades when on dimensions tab during Step 2");

// Player switches to 'upgrades' tab
env.currentTab = 'upgrades';
uiManager.updateTutorialGuide();
assert(upgBtn0.classList['tutorial-highlight-pulse'] === true, "Highlights #upgrade-btn-0 when on upgrades tab during Step 2");

// Test 4.5: Step 2 -> Step 3 (Player bought Normal Upgrade)
env.state.upgrades.push('click1');
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 3, "Tutorial auto-advances to step 3 after buying normal upgrade");
assert(tutIndicator.textContent === '4/5', "Step indicator displays '4/5'");

// In Step 3, guides player back to 'dimensions' tab to buy T2
assert(tabBtnDims.classList['tutorial-highlight-pulse'] === true, "Highlights #tab-btn-dimensions to guide player back to dimensions in Step 3");

env.currentTab = 'dimensions';
uiManager.updateTutorialGuide();
assert(buyDim1.classList['tutorial-highlight-pulse'] === true, "Highlights #buy-dim-1 for Step 3");

// Test 4.6: Step 3 -> Step 4 (Player bought T2 Dimension)
env.state.dimensions[1].bought = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 4, "Tutorial auto-advances to step 4 after buying T2 Dimension");
assert(tutIndicator.textContent === '5/5', "Step indicator displays '5/5'");

// Test 4.7: Step 4 Amber Pulse when Prestige is ready (pointsLog >= 12)
env.state.pointsLog = 12.5;
uiManager.updateTutorialGuide();
assert(prestigeBtn.classList['tutorial-highlight-pulse-amber'] === true, "Prestige button receives amber pulse (.tutorial-highlight-pulse-amber) when pointsLog >= 12");
assert(tutTitle.textContent.includes('転生準備完了'), "Title updates to indicate prestige is ready");

// Test 4.8: Step 4 -> Step 5 Graduation (Player performs Prestige)
env.state.totalPrestigeCount = 1;
env.state.prestigeCount = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 5, "Step advances to 5 after prestige");
assert(env.state.tutorialGuide.completed === true, "tutorialGuide.completed is marked true");
assert(tutContainer.style.display === 'none', "Tutorial container is hidden on graduation");
assert(!prestigeBtn.classList['tutorial-highlight-pulse-amber'], "Highlights cleared on graduation");
assert(toasts.some(t => t.name && t.name.includes('卒業')), "Graduation congratulations toast triggered");

// --- PART 5: User Actions (Skip, Restart, Toggle, Dismiss) ---
console.log("\n--- [PART 5] User Actions (Skip, Restart, Toggle, Dismiss) ---");

// Test 5.1: Restart Tutorial Guide (initiates manual review mode)
uiManager.restartTutorialGuide();
assert(env.state.tutorialGuide.step === 0, "restartTutorialGuide() resets step to 0");
assert(env.state.tutorialGuide.completed === false, "restartTutorialGuide() sets completed to false");
assert(env.state.tutorialGuide.dismissed === false, "restartTutorialGuide() sets dismissed to false");
assert(env.state.tutorialGuide.enabled === true, "restartTutorialGuide() sets enabled to true");
assert(env.state.tutorialGuide.isReviewing === true, "restartTutorialGuide() enters isReviewing manual review mode");
assert(tutActionBtn.textContent === '次へ', "Action button shows '次へ' in review mode");

// Test 5.2: Advance in review mode (Next button)
uiManager.advanceOrDismissTutorialGuide();
assert(env.state.tutorialGuide.step === 1, "advanceOrDismissTutorialGuide() in review mode advances step to 1");

// Test 5.3: Dismissal mode (when isReviewing is false, close button dismisses)
env.state.tutorialGuide.isReviewing = false;
uiManager.advanceOrDismissTutorialGuide();
assert(env.state.tutorialGuide.dismissed === true, "advanceOrDismissTutorialGuide() marks dismissed === true when not in review mode");
assert(tutContainer.style.display === 'none', "Bubble container is hidden when dismissed");

// Calling updateTutorialGuide while dismissed should remain hidden
uiManager.updateTutorialGuide();
assert(tutContainer.style.display === 'none', "Tutorial remains hidden while dismissed");

// Test 5.4: Toggle Tutorial Guide OFF and ON
uiManager.toggleTutorialGuide(false);
assert(env.state.tutorialGuide.enabled === false, "toggleTutorialGuide(false) disables tutorial");
assert(toggleTutBtn.textContent.includes('OFF'), "Toggle button text reflects OFF state");

uiManager.toggleTutorialGuide(true);
assert(env.state.tutorialGuide.enabled === true, "toggleTutorialGuide(true) enables tutorial");
assert(env.state.tutorialGuide.dismissed === false, "Enabling tutorial resets dismissed flag");
assert(toggleTutBtn.textContent.includes('ON'), "Toggle button text reflects ON state");

// Test 5.5: Skip Tutorial Guide
uiManager.skipTutorialGuide();
assert(env.state.tutorialGuide.completed === true, "skipTutorialGuide() marks completed === true");
assert(env.state.tutorialGuide.step === 5, "skipTutorialGuide() sets step === 5");
assert(tutContainer.style.display === 'none', "Tutorial container is hidden after skip");

// --- PART 6: Clean Separation & Pre-BC Immunity ---
console.log("\n--- [PART 6] Clean Separation & Pre-BC Immunity ---");

const savedJson = stateManager.exportSave();
const loadedSuccess = stateManager.importSave(savedJson);
assert(loadedSuccess === true, "Save export and import succeed");
assert(env.state.tutorialGuide.completed === true, "tutorialGuide state persists through export/import");

assert((env.state.infinityCount || 0) === 0, "Infinity count remains 0 during tutorial interactions");
assert((env.state.crystallizationCount || 0) === 0, "Crystallization count remains 0 during tutorial interactions");
assert((env.state.rawCrystallon || 0) === 0, "Raw crystallon remains 0 during tutorial interactions");

console.log("\n=========================================================================");
console.log(`🎯 PHASE 2 DYNAMIC APPRENTICESHIP GUIDE QA SUMMARY: ${totalPassed} / ${totalPassed + totalFailed} PASSED`);
console.log("=========================================================================");

if (totalFailed === 0) {
    console.log("🏆 AUDIT VERDICT: >> PASS << (100% Code Integrity Verified)");
} else {
    console.error(`💥 AUDIT VERDICT: >> FAIL << (${totalFailed} assertions failed)`);
    process.exit(1);
}
