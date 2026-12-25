/**
 * 🛡️ INDEPENDENT ACCEPTANCE AUDIT SUITE: PHASE 2 DYNAMIC APPRENTICESHIP GUIDE TUTORIAL
 * 【超次元・錆び落とし職人・錆太郎 v0.1.6.09 QA Code Integrity Audit】
 * 
 * Objective:
 * Complete, double-blind verification of Phase 2 Dynamic Apprenticeship Guide Tutorial (見習い職人動的チュートリアル),
 * internal version correction to "0.1.6.09", state migrations, DOM/CSS markup, step progression (0 to 5),
 * user controls, edge cases, crystallization lock removal, and Clean Separation preservation.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execSync } = require('child_process');

console.log("=========================================================================");
console.log("🔍 STARTING INDEPENDENT QA ACCEPTANCE AUDIT: PHASE 2 DYNAMIC TUTORIAL");
console.log("=========================================================================\n");

let passedAssertions = 0;
let failedAssertions = 0;
const failureMessages = [];

function assert(cond, desc) {
    if (cond) {
        passedAssertions++;
        console.log(`  ✅ PASS: ${desc}`);
    } else {
        failedAssertions++;
        console.error(`  ❌ FAIL: ${desc}`);
        failureMessages.push(desc);
    }
}

const ROOT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// PART 1: Syntax Check of all Core, Logic, UI, and Data Scripts
// ============================================================================
console.log("--- [PART 1] Syntax Checks on System Scripts ---");

const scriptFiles = [
    'core/state_manager.js',
    'core/state_migrations.js',
    'core/debug_manager.js',
    'core/math_utils.js',
    'core/security_utils.js',
    'core/sound_manager.js',
    'core/report_manager.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/autobuyer_logic.js',
    'logic/challenge_logic.js',
    'logic/crystallization_logic.js',
    'ui/ui_manager.js',
    'ui/ui_templates.js',
    'ui/ui_crystallization.js',
    'ui/ui_mobile.js',
    'ui/ui_formatter.js',
    'data/database.js'
];

scriptFiles.forEach(file => {
    try {
        execSync(`node -c "${path.join(ROOT_DIR, file)}"`);
        assert(true, `Syntax check clean: ${file}`);
    } catch (e) {
        assert(false, `Syntax check failed: ${file} - ${e.message}`);
    }
});

// ============================================================================
// PART 2: Internal Version & State Management Integrity
// ============================================================================
console.log("\n--- [PART 2] Internal Version & State Management Integrity ---");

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
    requestAnimationFrame: (cb) => { if (cb) cb(); },
    cancelAnimationFrame: () => {},
    SoundManager: { play: () => {} }
};
env.window = env;
env.global = env;

const Decimal = require('../break_eternity.js');
env.Decimal = Decimal;

vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/math_utils.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/security_utils.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/state_migrations.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'data/database.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/state_manager.js'), 'utf8'), env);

const { stateManager, stateMigrations, state } = env;

// 1. Version conversions
assert(stateManager.toInternalVersion() === "0.1.6.09", `stateManager.toInternalVersion() defaults to "0.1.6.09"`);
assert(stateManager.toInternalVersion("0.1.6.09") === "0.1.6.09", `toInternalVersion("0.1.6.09") preserves "0.1.6.09"`);
assert(stateManager.toInternalVersion("v0.1.6") === "0.1.6.00", `toInternalVersion("v0.1.6") converts to "0.1.6.00"`);
assert(stateManager.toInternalVersion("0.1.6") === "0.1.6.00", `toInternalVersion("0.1.6") converts to "0.1.6.00"`);
assert(stateManager.toPublicVersion("0.1.6.09") === "v0.1.6", `toPublicVersion("0.1.6.09") returns "v0.1.6"`);
assert(stateManager.toPublicVersion("v0.1.6.09") === "v0.1.6", `toPublicVersion("v0.1.6.09") returns "v0.1.6"`);
assert(stateManager.toPublicVersion() === "v0.1.6", `toPublicVersion() defaults to "v0.1.6"`);

// 2. Initial state configuration
const initialState = env.createInitialState();
assert(initialState.version === "0.1.6.09", `createInitialState().version is "0.1.6.09"`);
assert(initialState.tutorialGuide !== undefined, `initialState contains tutorialGuide`);
assert(initialState.tutorialGuide.step === 0, `initial tutorialGuide.step is 0`);
assert(initialState.tutorialGuide.completed === false, `initial tutorialGuide.completed is false`);
assert(initialState.tutorialGuide.enabled === true, `initial tutorialGuide.enabled is true`);
assert(initialState.tutorialGuide.dismissed === false, `initial tutorialGuide.dismissed is false`);

// 3. Verify test_phase1_qa_audit.js version assertions
const phase1AuditContent = fs.readFileSync(path.join(ROOT_DIR, 'scratch/test_phase1_qa_audit.js'), 'utf8');
assert(phase1AuditContent.includes('internalVer === "0.1.6.09"'), "test_phase1_qa_audit.js checks internalVer === '0.1.6.09'");
assert(phase1AuditContent.includes('toPublicVersion(state.version) === "v0.1.6"'), "test_phase1_qa_audit.js checks public version === 'v0.1.6'");
assert(phase1AuditContent.includes('state.version === "0.1.6.09"'), "test_phase1_qa_audit.js checks initial state.version === '0.1.6.09'");

// ============================================================================
// PART 3: State Migration Rigor & Veteran Auto-Graduation
// ============================================================================
console.log("\n--- [PART 3] State Migration Rigor & Veteran Auto-Graduation ---");

// Case 3.1: Fresh player
const freshSave = { version: "0.1.5.00", pointsLog: 0, totalPrestigeCount: 0, prestigeCount: 0, infinityCount: 0, crystallizationCount: 0 };
stateMigrations.migrate(freshSave, env.createInitialState());
assert(freshSave.tutorialGuide.step === 0, "Fresh save migrated to step: 0");
assert(freshSave.tutorialGuide.completed === false, "Fresh save migrated to completed: false");
assert(freshSave.tutorialGuide.enabled === true, "Fresh save migrated to enabled: true");
assert(freshSave.tutorialGuide.dismissed === false, "Fresh save migrated to dismissed: false");

// Case 3.2: Veteran with totalPrestigeCount > 0
const vet1 = { version: "0.1.5.00", totalPrestigeCount: 1, prestigeCount: 0, infinityCount: 0, crystallizationCount: 0 };
stateMigrations.migrate(vet1, env.createInitialState());
assert(vet1.tutorialGuide.step === 5 && vet1.tutorialGuide.completed === true, "Veteran (totalPrestigeCount: 1) auto-graduated to step 5, completed: true");

// Case 3.3: Veteran with prestigeCount > 0
const vet2 = { version: "0.1.5.00", totalPrestigeCount: 0, prestigeCount: 1, infinityCount: 0, crystallizationCount: 0 };
stateMigrations.migrate(vet2, env.createInitialState());
assert(vet2.tutorialGuide.step === 5 && vet2.tutorialGuide.completed === true, "Veteran (prestigeCount: 1) auto-graduated to step 5, completed: true");

// Case 3.4: Veteran with infinityCount > 0
const vet3 = { version: "0.1.5.00", totalPrestigeCount: 0, prestigeCount: 0, infinityCount: 1, crystallizationCount: 0 };
stateMigrations.migrate(vet3, env.createInitialState());
assert(vet3.tutorialGuide.step === 5 && vet3.tutorialGuide.completed === true, "Veteran (infinityCount: 1) auto-graduated to step 5, completed: true");

// Case 3.5: Veteran with totalInfinityCount > 0
const vet4 = { version: "0.1.5.00", totalPrestigeCount: 0, prestigeCount: 0, infinityCount: 0, totalInfinityCount: 2, crystallizationCount: 0 };
stateMigrations.migrate(vet4, env.createInitialState());
assert(vet4.tutorialGuide.step === 5 && vet4.tutorialGuide.completed === true, "Veteran (totalInfinityCount: 2) auto-graduated to step 5, completed: true");

// Case 3.6: Veteran with crystallizationCount > 0
const vet5 = { version: "0.1.5.00", totalPrestigeCount: 0, prestigeCount: 0, infinityCount: 0, crystallizationCount: 1 };
stateMigrations.migrate(vet5, env.createInitialState());
assert(vet5.tutorialGuide.step === 5 && vet5.tutorialGuide.completed === true, "Veteran (crystallizationCount: 1) auto-graduated to step 5, completed: true");

// Case 3.7: Veteran with totalCrystallizationCount > 0
const vet6 = { version: "0.1.5.00", totalPrestigeCount: 0, prestigeCount: 0, infinityCount: 0, totalCrystallizationCount: 1 };
stateMigrations.migrate(vet6, env.createInitialState());
assert(vet6.tutorialGuide.step === 5 && vet6.tutorialGuide.completed === true, "Veteran (totalCrystallizationCount: 1) auto-graduated to step 5, completed: true");

// Case 3.8: Malformed / Out-of-bounds Step sanitization
const malformed1 = { version: "0.1.6.00", tutorialGuide: { step: 999, completed: "yes", enabled: 1, dismissed: 0 } };
stateMigrations.migrate(malformed1, env.createInitialState());
assert(malformed1.tutorialGuide.step === 5, "Step 999 clamped to 5");
assert(malformed1.tutorialGuide.completed === true, "Completed truthy string sanitized to true");
assert(malformed1.tutorialGuide.enabled === true, "Enabled number 1 sanitized to true");
assert(malformed1.tutorialGuide.dismissed === false, "Dismissed number 0 sanitized to false");

const malformed2 = { version: "0.1.6.00", tutorialGuide: { step: -10, completed: false, enabled: false, dismissed: true } };
stateMigrations.migrate(malformed2, env.createInitialState());
assert(malformed2.tutorialGuide.step === 0, "Negative step clamped to 0");

const malformed3 = { version: "0.1.6.00", tutorialGuide: { step: 3.7, completed: false } };
stateMigrations.migrate(malformed3, env.createInitialState());
assert(malformed3.tutorialGuide.step === 3, "Float step 3.7 floored to 3");

const malformed4 = { version: "0.1.6.00", tutorialGuide: { step: NaN, completed: false } };
stateMigrations.migrate(malformed4, env.createInitialState());
assert(malformed4.tutorialGuide.step === 0, "NaN step sanitized to 0");

// ============================================================================
// PART 4: DOM Markup & CSS Styling Verification
// ============================================================================
console.log("\n--- [PART 4] DOM Markup & CSS Styling Verification ---");

const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
const styleCss = fs.readFileSync(path.join(ROOT_DIR, 'style.css'), 'utf8');

// HTML Markup elements
assert(indexHtml.includes('id="rust-click-btn"'), "index.html defines id='rust-click-btn'");
assert(indexHtml.includes('id="tab-btn-dimensions"'), "index.html defines id='tab-btn-dimensions'");
assert(indexHtml.includes('id="tab-btn-upgrades"'), "index.html defines id='tab-btn-upgrades'");
assert(indexHtml.includes('id="toggle-tutorial-guide-btn"'), "index.html defines id='toggle-tutorial-guide-btn'");
assert(indexHtml.includes('id="restart-tutorial-guide-btn"'), "index.html defines id='restart-tutorial-guide-btn'");
assert(indexHtml.includes('id="tutorial-guide-container"'), "index.html defines id='tutorial-guide-container'");
assert(indexHtml.includes('id="tutorial-guide-bubble"'), "index.html defines id='tutorial-guide-bubble'");
assert(indexHtml.includes('id="tutorial-guide-title"'), "index.html defines id='tutorial-guide-title'");
assert(indexHtml.includes('id="tutorial-guide-text"'), "index.html defines id='tutorial-guide-text'");
assert(indexHtml.includes('id="tutorial-guide-step-indicator"'), "index.html defines id='tutorial-guide-step-indicator'");
assert(indexHtml.includes('id="tutorial-skip-btn"'), "index.html defines id='tutorial-skip-btn'");
assert(indexHtml.includes('id="tutorial-action-btn"'), "index.html defines id='tutorial-action-btn'");

// CSS Animations and click-through protection
assert(styleCss.includes('@keyframes tutorialPulseCyan'), "style.css defines @keyframes tutorialPulseCyan");
assert(styleCss.includes('@keyframes tutorialPulseAmber'), "style.css defines @keyframes tutorialPulseAmber");
assert(styleCss.includes('.tutorial-highlight-pulse'), "style.css defines .tutorial-highlight-pulse");
assert(styleCss.includes('.tutorial-highlight-pulse-amber'), "style.css defines .tutorial-highlight-pulse-amber");
assert(styleCss.includes('pointer-events: auto !important;'), "style.css ensures pulse highlights have pointer-events: auto !important");
assert(styleCss.includes('#tutorial-guide-bubble'), "style.css defines #tutorial-guide-bubble");
assert(styleCss.includes('z-index: 10002;'), "style.css sets high z-index (10002) for guide bubble overlay");
assert(styleCss.includes('@media (max-width: 600px)'), "style.css defines mobile responsive styling for bubble");

// ============================================================================
// PART 5: Dynamic Apprenticeship Step Progression (Steps 0 to 5)
// ============================================================================
console.log("\n--- [PART 5] Dynamic Apprenticeship Step Progression (Steps 0 to 5) ---");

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
    querySelector(sel) {
        return new MockElement('', 'div');
    }
    querySelectorAll(sel) {
        return [];
    }
    closest(sel) {
        return null;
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
    createElement: (tag) => new MockElement('', tag),
    createElementNS: (ns, tag) => new MockElement('', tag),
    addEventListener: () => {},
    removeEventListener: () => {}
};

env.document = documentMock;
env.innerWidth = 1024;
env.innerHeight = 768;
env.addEventListener = () => {};
env.removeEventListener = () => {};

// Elements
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

if (!env.GAME_DATA) {
    env.GAME_DATA = {
        upgrades: [{ id: 'click1', name: '強靭な腕', desc: 'クリック獲得量UP', costLog: 0 }],
        infinityUpgrades: [],
        eternityUpgrades: [],
        challenges: [],
        changelog: []
    };
}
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

const toasts = [];
uiManager.showToast = (toast) => toasts.push(toast);

// --- Step 0: Rust Polishing (錆研磨) ---
uiManager.updateTutorialGuide();
assert(tutContainer.style.display === 'block', "Step 0: Tutorial container is displayed");
assert(tutIndicator.textContent === '1/5', "Step 0: Step indicator displays '1/5'");
assert(rustBtn.classList['tutorial-highlight-pulse'] === true, "Step 0: Highlights #rust-click-btn with cyan pulse");
assert(!rustBtn.classList['tutorial-highlight-pulse-amber'], "Step 0: #rust-click-btn does NOT have amber pulse");

// Clicking rust -> auto-advances to Step 1
env.state.pointsLog = 1;
env.state.totalClicks = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 1, "Advancement: Step auto-advances to 1 upon clicking rust");
assert(tutIndicator.textContent === '2/5', "Step 1: Step indicator displays '2/5'");
assert(buyDim0.classList['tutorial-highlight-pulse'] === true, "Step 1: Highlights #buy-dim-0 in dimensions tab");
assert(!rustBtn.classList['tutorial-highlight-pulse'], "Step 1: Previous highlight removed from #rust-click-btn");

// Tab guidance in Step 1
env.currentTab = 'upgrades';
uiManager.updateTutorialGuide();
assert(tabBtnDims.classList['tutorial-highlight-pulse'] === true, "Step 1: Highlights #tab-btn-dimensions when on wrong tab");
env.currentTab = 'dimensions';

// Buying T1 Dimension -> auto-advances to Step 2
env.state.dimensions[0].bought = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 2, "Advancement: Step auto-advances to 2 upon buying T1");
assert(tutIndicator.textContent === '3/5', "Step 2: Step indicator displays '3/5'");
assert(tabBtnUpgs.classList['tutorial-highlight-pulse'] === true, "Step 2: Highlights #tab-btn-upgrades when on dimensions tab");

env.currentTab = 'upgrades';
uiManager.updateTutorialGuide();
assert(upgBtn0.classList['tutorial-highlight-pulse'] === true, "Step 2: Highlights #upgrade-btn-0 when on upgrades tab");

// Buying Normal Upgrade -> auto-advances to Step 3
env.state.upgrades.push('click1');
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 3, "Advancement: Step auto-advances to 3 upon buying normal upgrade");
assert(tutIndicator.textContent === '4/5', "Step 3: Step indicator displays '4/5'");
assert(tabBtnDims.classList['tutorial-highlight-pulse'] === true, "Step 3: Highlights #tab-btn-dimensions to guide player back to dimensions");

env.currentTab = 'dimensions';
uiManager.updateTutorialGuide();
assert(buyDim1.classList['tutorial-highlight-pulse'] === true, "Step 3: Highlights #buy-dim-1 for T2 purchase");

// Buying T2 Dimension -> auto-advances to Step 4
env.state.dimensions[1].bought = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 4, "Advancement: Step auto-advances to 4 upon buying T2");
assert(tutIndicator.textContent === '5/5', "Step 4: Step indicator displays '5/5'");

// In Step 4, when pointsLog < 12
env.state.pointsLog = 6;
uiManager.updateTutorialGuide();
assert(tutTitle.textContent.includes('転生への道'), "Step 4 (points < 1e12): Explains path to prestige");
assert(!prestigeBtn.classList['tutorial-highlight-pulse-amber'], "Step 4 (points < 1e12): Prestige button does not pulse amber");

// When pointsLog >= 12
env.state.pointsLog = 12.0;
uiManager.updateTutorialGuide();
assert(prestigeBtn.classList['tutorial-highlight-pulse-amber'] === true, "Step 4 (points >= 1e12): Prestige button receives amber pulse (.tutorial-highlight-pulse-amber)");
assert(tutTitle.textContent.includes('転生準備完了'), "Step 4 (points >= 1e12): Title updates to indicate prestige is ready");

// Triggering Prestige -> auto-advances to Step 5 (Graduation)
env.state.totalPrestigeCount = 1;
env.state.prestigeCount = 1;
uiManager.updateTutorialGuide();
assert(env.state.tutorialGuide.step === 5, "Advancement: Step advances to 5 upon Prestige");
assert(env.state.tutorialGuide.completed === true, "Step 5: tutorialGuide.completed is marked true");
assert(tutContainer.style.display === 'none', "Step 5: Tutorial container is hidden");
assert(!prestigeBtn.classList['tutorial-highlight-pulse-amber'], "Step 5: All highlights cleared upon graduation");
assert(toasts.some(t => t.name && t.name.includes('卒業')), "Step 5: Graduation toast triggered");

// ============================================================================
// PART 6: User Controls & Edge Cases (Skip, Toggle, Restart, Dismiss)
// ============================================================================
console.log("\n--- [PART 6] User Controls & Edge Cases ---");

// 1. Restart Tutorial Guide (Review Mode)
uiManager.restartTutorialGuide();
assert(env.state.tutorialGuide.step === 0, "restartTutorialGuide() resets step to 0");
assert(env.state.tutorialGuide.completed === false, "restartTutorialGuide() sets completed to false");
assert(env.state.tutorialGuide.dismissed === false, "restartTutorialGuide() sets dismissed to false");
assert(env.state.tutorialGuide.enabled === true, "restartTutorialGuide() sets enabled to true");
assert(env.state.tutorialGuide.isReviewing === true, "restartTutorialGuide() sets isReviewing to true");
assert(tutActionBtn.textContent === '次へ', "Action button shows '次へ' during review mode");

// 2. Step through review mode with advanceOrDismissTutorialGuide()
for (let expectedStep = 1; expectedStep <= 4; expectedStep++) {
    uiManager.advanceOrDismissTutorialGuide();
    assert(env.state.tutorialGuide.step === expectedStep, `Review mode: advanceOrDismissTutorialGuide() advanced to step ${expectedStep}`);
}
// Final step in review mode completes graduation
uiManager.advanceOrDismissTutorialGuide();
assert(env.state.tutorialGuide.step === 5, "Review mode: final advance completes step 5");
assert(env.state.tutorialGuide.completed === true, "Review mode: final advance sets completed to true");
assert(env.state.tutorialGuide.isReviewing === false, "Review mode: isReviewing cleared on completion");
assert(tutContainer.style.display === 'none', "Review mode: container hidden on completion");

// 3. Dismissal behavior (when isReviewing is false, close button dismisses)
// Prepare fresh state for step 2 without pre-completed upgrades
env.state.upgrades = [];
env.state.dimensions[0].bought = 1;
env.state.dimensions[1].bought = 0;
env.state.totalPrestigeCount = 0;
env.state.prestigeCount = 0;
env.state.tutorialGuide.step = 2;
env.state.tutorialGuide.completed = false;
env.state.tutorialGuide.dismissed = false;
env.state.tutorialGuide.isReviewing = false;
uiManager.updateTutorialGuide();
assert(tutContainer.style.display === 'block', "Step 2 displayed before dismiss");

uiManager.advanceOrDismissTutorialGuide();
assert(env.state.tutorialGuide.dismissed === true, "advanceOrDismissTutorialGuide() sets dismissed === true");
assert(tutContainer.style.display === 'none', "Container hidden after dismiss");

// Further updates respect dismissed flag
uiManager.updateTutorialGuide();
assert(tutContainer.style.display === 'none', "Container stays hidden while dismissed === true");

// 4. Toggle behavior
uiManager.toggleTutorialGuide(false);
assert(env.state.tutorialGuide.enabled === false, "toggleTutorialGuide(false) disables tutorial");
assert(toggleTutBtn.textContent.includes('OFF'), "Toggle button text shows OFF");

uiManager.toggleTutorialGuide(true);
assert(env.state.tutorialGuide.enabled === true, "toggleTutorialGuide(true) enables tutorial");
assert(env.state.tutorialGuide.dismissed === false, "Enabling tutorial resets dismissed flag");
assert(toggleTutBtn.textContent.includes('ON'), "Toggle button text shows ON");

// 5. Skip behavior
uiManager.skipTutorialGuide();
assert(env.state.tutorialGuide.step === 5, "skipTutorialGuide() sets step to 5");
assert(env.state.tutorialGuide.completed === true, "skipTutorialGuide() sets completed to true");
assert(tutContainer.style.display === 'none', "Container hidden after skip");

// ============================================================================
// PART 7: Crystallization Preparation Lock Removal & Subtabs Navigation
// ============================================================================
console.log("\n--- [PART 7] Crystallization Preparation Lock Removal & Subtabs Navigation ---");

// Load calc_logic, crystallization_logic, game_logic, ui_crystallization into env
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'logic/calc_logic.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'logic/crystallization_logic.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'logic/game_logic.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'ui/ui_crystallization.js'), 'utf8'), env);

assert(typeof uiManager.switchCrystSubTab === 'function', "uiManager.switchCrystSubTab is defined");
assert(typeof uiManager.updateReactorUI === 'function', "uiManager.updateReactorUI is defined");
assert(typeof uiManager.updateGalleryUI === 'function', "uiManager.updateGalleryUI is defined");
assert(typeof uiManager.updateLatticeUI === 'function', "uiManager.updateLatticeUI is defined");
assert(typeof uiManager.updateTrialsUI === 'function', "uiManager.updateTrialsUI is defined");

const crystSubTabs = ['reactor', 'gallery', 'lattice', 'trials'];
crystSubTabs.forEach(subTab => {
    try {
        uiManager.switchCrystSubTab(subTab);
        assert(env.state.crystallizationSubTab === subTab, `Successfully switched to subtab: ${subTab}`);
    } catch (e) {
        assert(false, `Error switching to subtab ${subTab}: ${e.message}`);
    }
});

// Verify no preparation lock prevents navigation or rendering
let renderClean = true;
try {
    uiManager.updateReactorUI();
    uiManager.updateGalleryUI();
    uiManager.updateLatticeUI();
    uiManager.updateTrialsUI();
    uiManager.updateTrialProgressOnly();
} catch (e) {
    renderClean = false;
    console.error("Crystallization UI render threw error:", e);
}
assert(renderClean, "All crystallization subtabs render cleanly without preparation lock exceptions");

// ============================================================================
// PART 8: Clean Separation & Pre-BC Gameplay Immunity
// ============================================================================
console.log("\n--- [PART 8] Clean Separation & Pre-BC Gameplay Immunity ---");

const preBCState = env.createInitialState();
assert((preBCState.infinityCount || 0) === 0, "Pre-BC: infinityCount is 0");
assert((preBCState.crystallizationCount || 0) === 0, "Pre-BC: crystallizationCount is 0");
assert((preBCState.rawCrystallon || 0) === 0, "Pre-BC: rawCrystallon is 0");
assert((preBCState.crystalPoints || 0) === 0, "Pre-BC: crystalPoints is 0");
assert((preBCState.polishingPowder || 0) === 0, "Pre-BC: polishingPowder is 0");
assert((preBCState.harmonicEnergy || 0) === 0, "Pre-BC: harmonicEnergy is 0");

// Verify that save export/import preserves tutorialGuide accurately
const exported = stateManager.exportSave();
const imported = stateManager.importSave(exported);
assert(imported === true, "Save export and import succeed cleanly");
assert(env.state.tutorialGuide !== undefined, "tutorialGuide retained in imported save");
assert(env.state.tutorialGuide.completed === true, "tutorialGuide.completed retained in imported save");

// ============================================================================
// Acceptance Summary & Verdict
// ============================================================================
console.log("\n=========================================================================");
console.log(`🎯 PHASE 2 ACCEPTANCE AUDIT SUMMARY: ${passedAssertions} / ${passedAssertions + failedAssertions} PASSED`);
console.log("=========================================================================");

if (failedAssertions === 0) {
    console.log("🏆 AUDIT VERDICT: >> PASS << (100% Acceptance Criteria Satisfied)");
    process.exit(0);
} else {
    console.error(`💥 AUDIT VERDICT: >> FAIL << (${failedAssertions} assertions failed)`);
    failureMessages.forEach(msg => console.error(`  - ${msg}`));
    process.exit(1);
}
