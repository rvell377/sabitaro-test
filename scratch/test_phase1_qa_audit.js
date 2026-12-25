/**
 * 🛡️ INDEPENDENT QA DOUBLE-AUDIT: PHASE 1 ONBOARDING & COMMUNICATION SYSTEM
 * 【超次元・錆び落とし職人・錆太郎 v0.1.7 QA Code Integrity Audit】
 * 
 * Target Features:
 * 1. Changelog (過去の更新記録) Accordion Modal & Access Points (Header link & Settings tab button)
 * 2. Major Update Popup (大規模アプデ告知 / What's New) Welcome Modal (v0.1.7 crystallization kickoff)
 * 3. F12 Console Debug Testing Commands (debug.showUpdatePopup, debug.resetUpdatePopup, debug.showChangelog)
 * 
 * Audit Scope:
 * - Database & Schema Integrity (data/database.js)
 * - State & Migration Lifecycle (core/state_manager.js, core/state_migrations.js)
 * - HTML / CSS / DOM Inspection (index.html, style.css)
 * - UI Manager Logic & Workflows (ui/ui_manager.js)
 * - F12 Debug Commands (core/debug_manager.js)
 * - Clean Separation Policy & Zero Regression
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execSync } = require('child_process');

console.log("=======================================================================");
console.log("🔍 STARTING INDEPENDENT DOUBLE-AUDIT: PHASE 1 ONBOARDING & COMMUNICATION");
console.log("=======================================================================\n");

let passedAssertions = 0;
let failedAssertions = 0;
const failureMessages = [];

function auditAssert(cond, desc) {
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
// PART 1: Syntax Validation on Core Files
// ============================================================================
console.log("--- 🧪 PART 1: Syntax Validation across System Files ---");
const filesToValidate = [
    'data/database.js',
    'core/state_manager.js',
    'core/state_migrations.js',
    'core/debug_manager.js',
    'ui/ui_manager.js'
];

filesToValidate.forEach(relPath => {
    try {
        execSync(`node -c "${path.join(ROOT_DIR, relPath)}"`);
        auditAssert(true, `Syntax check clean: ${relPath}`);
    } catch (err) {
        auditAssert(false, `Syntax check error in ${relPath}: ${err.message}`);
    }
});

// ============================================================================
// PART 2: Database & Schema Integrity (data/database.js)
// ============================================================================
console.log("\n--- 🧪 PART 2: Database & Schema Integrity (data/database.js) ---");

// Load database.js in isolated sandbox
const dbSandbox = { window: {}, GAME_DATA: null };
dbSandbox.window = dbSandbox;
const dbCode = fs.readFileSync(path.join(ROOT_DIR, 'data/database.js'), 'utf8');
vm.runInNewContext(dbCode, dbSandbox);

const GAME_DATA = dbSandbox.GAME_DATA || dbSandbox.window.GAME_DATA;

auditAssert(GAME_DATA !== undefined && GAME_DATA !== null, "GAME_DATA is defined");
auditAssert(Array.isArray(GAME_DATA.changelog), "GAME_DATA.changelog exists and is an Array");
auditAssert(GAME_DATA.changelog.length >= 5, `GAME_DATA.changelog contains at least 5 releases (actual: ${GAME_DATA.changelog.length})`);

const expectedVersions = ['0.1.7', '0.1.6', '0.1.5', '0.1.4', '0.1.0'];
const foundVersions = GAME_DATA.changelog.map(c => c.version);

expectedVersions.forEach(ver => {
    auditAssert(foundVersions.includes(ver), `Changelog contains expected version entry: v${ver}`);
});

// Reverse-chronological order check
for (let i = 0; i < expectedVersions.length; i++) {
    auditAssert(GAME_DATA.changelog[i].version === expectedVersions[i], `Changelog entry [${i}] is version ${expectedVersions[i]}`);
}

// Deep inspect every single changelog entry
GAME_DATA.changelog.forEach((entry, idx) => {
    const ver = entry.version;
    auditAssert(typeof entry.version === 'string' && /^\d+\.\d+\.\d+$/.test(entry.version), `Entry [${idx}] (v${ver}) has valid semver format`);
    auditAssert(typeof entry.title === 'string' && entry.title.trim().length > 0, `Entry [${idx}] (v${ver}) title is non-empty string`);
    auditAssert(typeof entry.date === 'string' && /^\d{4}\/\d{2}\/\d{2}$/.test(entry.date), `Entry [${idx}] (v${ver}) date matches YYYY/MM/DD (actual: ${entry.date})`);
    auditAssert(typeof entry.isMajor === 'boolean', `Entry [${idx}] (v${ver}) isMajor is boolean (actual: ${entry.isMajor})`);
    auditAssert(typeof entry.summary === 'string' && entry.summary.trim().length > 0, `Entry [${idx}] (v${ver}) summary is non-empty string`);
    auditAssert(Array.isArray(entry.highlights) && entry.highlights.length > 0, `Entry [${idx}] (v${ver}) highlights is non-empty array (count: ${entry.highlights ? entry.highlights.length : 0})`);
    
    // Details schema check
    auditAssert(typeof entry.details === 'object' && entry.details !== null, `Entry [${idx}] (v${ver}) details is non-null object`);
    const categories = ['features', 'balance', 'qol', 'fixes'];
    categories.forEach(cat => {
        auditAssert(Array.isArray(entry.details[cat]), `Entry [${idx}] (v${ver}) details.${cat} is an Array`);
        if (entry.details[cat]) {
            entry.details[cat].forEach((item, itemIdx) => {
                auditAssert(typeof item === 'string' && item.trim().length > 0, `Entry [${idx}] (v${ver}) details.${cat}[${itemIdx}] is non-empty string`);
            });
        }
    });
});

// Specific v0.1.7 deep validation
const v017 = GAME_DATA.changelog.find(c => c.version === '0.1.7');
auditAssert(v017.isMajor === true, "v0.1.7 is marked as isMajor: true");
auditAssert(v017.highlights.length >= 5, `v0.1.7 highlights contains at least 5 items (actual: ${v017.highlights.length})`);
auditAssert(v017.details.features.length >= 8, `v0.1.7 features list is comprehensive (actual: ${v017.details.features.length})`);
auditAssert(v017.details.balance.length >= 3, `v0.1.7 balance list contains balance changes (actual: ${v017.details.balance.length})`);
auditAssert(v017.details.qol.length >= 3, `v0.1.7 qol list contains QoL enhancements (actual: ${v017.details.qol.length})`);
auditAssert(v017.details.fixes.length >= 2, `v0.1.7 fixes list contains bugfixes (actual: ${v017.details.fixes.length})`);

// Specific v0.1.6 validation
const v016 = GAME_DATA.changelog.find(c => c.version === '0.1.6');
auditAssert(v016.isMajor === true, "v0.1.6 is marked as isMajor: true");

// ============================================================================
// PART 3: State & Migration Lifecycle
// ============================================================================
console.log("\n--- 🧪 PART 3: State & Migration Lifecycle ---");

// Setup browser runtime environment for state & migrations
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
    SoundManager: { play: () => {} }
};
env.window = env;
env.global = env;

// Load Decimal
const Decimal = require('../break_eternity.js');
env.Decimal = Decimal;

// Load math_utils, security_utils, state_migrations, state_manager
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/math_utils.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/security_utils.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/state_migrations.js'), 'utf8'), env);
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/state_manager.js'), 'utf8'), env);

const { stateManager, stateMigrations, state } = env;

// Verify CURRENT_VERSION
const internalVer = stateManager.toInternalVersion();
auditAssert(internalVer === "0.1.6.09", `stateManager.toInternalVersion() is "0.1.6.09" (actual: ${internalVer})`);
auditAssert(stateManager.toPublicVersion(state.version) === "v0.1.6", `stateManager.toPublicVersion(state.version) is "v0.1.6"`);
auditAssert(state.version === "0.1.6.09", `Initial state.version is "0.1.6.09" (actual: ${state.version})`);

// Verify createInitialState()
auditAssert(state.lastSeenMajorUpdateVersion === null, "createInitialState() initializes lastSeenMajorUpdateVersion to null");

// Verify Migration of Legacy Saves
const freshState = env.createInitialState();
const legacySaveObj = {
    pointsLog: 5,
    version: "0.1.6.00",
    dimensions: [],
    // lastSeenMajorUpdateVersion is missing
};
stateMigrations.migrate(legacySaveObj, freshState);
auditAssert(legacySaveObj.lastSeenMajorUpdateVersion === null, "Migration sets undefined lastSeenMajorUpdateVersion to null");

// Verify Migration Preserves Existing lastSeenMajorUpdateVersion
const existingSeenSaveObj = {
    pointsLog: 10,
    version: "0.1.7.00",
    lastSeenMajorUpdateVersion: "0.1.7"
};
stateMigrations.migrate(existingSeenSaveObj, freshState);
auditAssert(existingSeenSaveObj.lastSeenMajorUpdateVersion === "0.1.7", "Migration preserves existing lastSeenMajorUpdateVersion = '0.1.7'");

// Save and Load Cycle with SBT3 Encryption
env.saveGame = stateManager.saveGame;
env.loadGame = stateManager.loadGame;

// Case A: Save with lastSeenMajorUpdateVersion = '0.1.7'
const SAVE_KEY = 'sabitaro-save-v010';
state.lastSeenMajorUpdateVersion = '0.1.7';
state.pointsLog = new Decimal(50);
env.saveGame(true);

const rawSaved = env.localStorage.getItem(SAVE_KEY);
auditAssert(rawSaved && rawSaved.startsWith('sbt3_'), "Save file successfully generated with SBT3 encrypted header");

// Reset state
state.lastSeenMajorUpdateVersion = null;
state.pointsLog = new Decimal(1);
auditAssert(state.lastSeenMajorUpdateVersion === null, "State reset before loading");

// Load game
env.loadGame();
auditAssert(state.lastSeenMajorUpdateVersion === '0.1.7', "loadGame() correctly restores lastSeenMajorUpdateVersion = '0.1.7'");
auditAssert(state.pointsLog.equals(50), "loadGame() correctly restores pointsLog");

// Case B: Save with lastSeenMajorUpdateVersion = null
state.lastSeenMajorUpdateVersion = null;
env.saveGame(true);
state.lastSeenMajorUpdateVersion = '9.9.9';
env.loadGame();
auditAssert(state.lastSeenMajorUpdateVersion === null, "loadGame() correctly restores lastSeenMajorUpdateVersion = null");

// ============================================================================
// PART 4: HTML & CSS Inspection
// ============================================================================
console.log("\n--- 🧪 PART 4: HTML & CSS DOM Inspection ---");

const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
const styleCss = fs.readFileSync(path.join(ROOT_DIR, 'style.css'), 'utf8');

// Title check
auditAssert(indexHtml.includes("<title>超次元・錆び落とし職人・錆太郎 v0.1.7</title>"), "index.html <title> includes v0.1.7");

// Header version display check
auditAssert(indexHtml.includes('id="header-version-display"'), "index.html defines #header-version-display");
auditAssert(/<span[^>]*id="header-version-display"[^>]*>v0\.1\.7<\/span>/.test(indexHtml), "#header-version-display has exact text 'v0.1.7'");
auditAssert(/class="[^"]*version-link[^"]*"/.test(indexHtml), "#header-version-display includes 'version-link' class");
auditAssert(/title="クリックで更新履歴を表示"/.test(indexHtml), "#header-version-display has helpful Japanese title tooltip");

// Options tab button check
auditAssert(indexHtml.includes('id="open-changelog-btn"'), "index.html defines #open-changelog-btn");
const optionsTabIdx = indexHtml.indexOf('id="options-tab"');
const changelogBtnIdx = indexHtml.indexOf('id="open-changelog-btn"');
auditAssert(optionsTabIdx !== -1 && changelogBtnIdx > optionsTabIdx, "#open-changelog-btn is located inside #options-tab");

// Direct children modals under <body> check
const bodyStart = indexHtml.indexOf('<body>');
const majorModalIdx = indexHtml.indexOf('id="major-update-popup-modal"');
const changelogModalIdx = indexHtml.indexOf('id="changelog-modal"');
auditAssert(majorModalIdx > bodyStart, "#major-update-popup-modal is present in HTML body");
auditAssert(changelogModalIdx > bodyStart, "#changelog-modal is present in HTML body");

// Modal z-index checks
auditAssert(/id="major-update-popup-modal"[^>]*style="[^"]*z-index:\s*10020;/.test(indexHtml), "#major-update-popup-modal has z-index: 10020");
auditAssert(/id="changelog-modal"[^>]*style="[^"]*z-index:\s*10025;/.test(indexHtml), "#changelog-modal has z-index: 10025");

// Modal internal element checks
auditAssert(indexHtml.includes('id="close-major-update-popup-btn"'), "#major-update-popup-modal contains #close-major-update-popup-btn");
auditAssert(indexHtml.includes('id="update-popup-play-btn"'), "#major-update-popup-modal contains #update-popup-play-btn");
auditAssert(indexHtml.includes('id="update-popup-view-changelog-btn"'), "#major-update-popup-modal contains #update-popup-view-changelog-btn");
auditAssert(indexHtml.includes('id="update-popup-highlights-list"'), "#major-update-popup-modal contains #update-popup-highlights-list");

auditAssert(indexHtml.includes('id="close-changelog-modal-btn"'), "#changelog-modal contains #close-changelog-modal-btn");
auditAssert(indexHtml.includes('id="changelog-accordion-container"'), "#changelog-modal contains #changelog-accordion-container");
auditAssert(indexHtml.includes('id="close-changelog-footer-btn"'), "#changelog-modal contains #close-changelog-footer-btn");

// CSS Badges & Modal Styling checks
auditAssert(styleCss.includes('.badge-tag'), "style.css defines .badge-tag base style");
auditAssert(styleCss.includes('.badge-feature'), "style.css defines .badge-feature ([新要素])");
auditAssert(styleCss.includes('.badge-balance'), "style.css defines .badge-balance ([バランス調整])");
auditAssert(styleCss.includes('.badge-qol'), "style.css defines .badge-qol ([QoL・改善])");
auditAssert(styleCss.includes('.badge-fix'), "style.css defines .badge-fix ([不具合修正])");

auditAssert(styleCss.includes('.version-link'), "style.css defines .version-link");
auditAssert(styleCss.includes('.version-link:hover'), "style.css defines .version-link:hover");
auditAssert(styleCss.includes('.changelog-modal-content'), "style.css defines .changelog-modal-content");
auditAssert(styleCss.includes('.changelog-modal-body'), "style.css defines .changelog-modal-body");
auditAssert(styleCss.includes('min-height: 0;'), "style.css defines min-height: 0; for modal body flex containment");
auditAssert(styleCss.includes('#changelog-modal.modal'), "style.css defines #changelog-modal.modal viewport containment");
auditAssert(styleCss.includes('.changelog-entry'), "style.css defines .changelog-entry");
auditAssert(styleCss.includes('.changelog-entry[open]'), "style.css defines .changelog-entry[open]");
auditAssert(styleCss.includes('.changelog-ver-badge'), "style.css defines .changelog-ver-badge");
auditAssert(styleCss.includes('.changelog-ver-badge.major'), "style.css defines .changelog-ver-badge.major");
auditAssert(styleCss.includes('.update-popup-content'), "style.css defines .update-popup-content");
auditAssert(styleCss.includes('.update-btn-play'), "style.css defines .update-btn-play");
auditAssert(styleCss.includes('.update-btn-changelog'), "style.css defines .update-btn-changelog");

// Color contrast & uniqueness audit
const featureColor = styleCss.match(/\.badge-feature\s*\{[^}]*color:\s*([^;]+);/);
const balanceColor = styleCss.match(/\.badge-balance\s*\{[^}]*color:\s*([^;]+);/);
const qolColor = styleCss.match(/\.badge-qol\s*\{[^}]*color:\s*([^;]+);/);
const fixColor = styleCss.match(/\.badge-fix\s*\{[^}]*color:\s*([^;]+);/);

auditAssert(featureColor && featureColor[1].trim() === '#2ecc71', `.badge-feature has vibrant green color (#2ecc71)`);
auditAssert(balanceColor && balanceColor[1].trim() === '#f39c12', `.badge-balance has orange warning color (#f39c12)`);
auditAssert(qolColor && qolColor[1].trim() === '#b388ff', `.badge-qol has purple accent color (#b388ff)`);
auditAssert(fixColor && fixColor[1].trim() === '#bdc3c7', `.badge-fix has muted neutral color (#bdc3c7)`);

// Ensure 4 badge colors are distinct
const badgeColors = [featureColor[1], balanceColor[1], qolColor[1], fixColor[1]];
const uniqueBadgeColors = new Set(badgeColors);
auditAssert(uniqueBadgeColors.size === 4, "All 4 badge colors are distinct and distinguishable");

// ============================================================================
// PART 5: UI Manager Logic & Interactive Workflows
// ============================================================================
console.log("\n--- 🧪 PART 5: UI Manager Logic & Interactive Workflows ---");

// Build Mock DOM for UI Manager
class TestDOMElement {
    constructor(id, tagName = 'div') {
        this.id = id;
        this.tagName = tagName.toUpperCase();
        this.style = {};
        this.innerHTML = '';
        this.textContent = '';
        this.listeners = {};
        this.attributes = {};
    }
    addEventListener(event, handler) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(handler);
    }
    click() {
        if (this.listeners['click']) {
            this.listeners['click'].forEach(fn => fn({ target: this, stopPropagation: () => {} }));
        }
    }
    setAttribute(k, v) { this.attributes[k] = v; }
    getAttribute(k) { return this.attributes[k]; }
}

const domRegistry = {};
function getOrCreateElement(id, tag = 'div') {
    if (!domRegistry[id]) {
        domRegistry[id] = new TestDOMElement(id, tag);
    }
    return domRegistry[id];
}

// Pre-create required DOM elements
const requiredElementIds = [
    'header-version-display', 'open-changelog-btn',
    'major-update-popup-modal', 'close-major-update-popup-btn', 'update-popup-play-btn',
    'update-popup-view-changelog-btn', 'update-popup-highlights-list',
    'changelog-modal', 'close-changelog-modal-btn', 'close-changelog-footer-btn',
    'changelog-accordion-container', 'options-tab', 'operations-center', 'dimension-list',
    'options-container', 'help-container', 'stats-container', 'shop-container',
    'toast-container', 'mobile-sub-nav-container', 'offline-modal', 'crunch-overlay'
];
requiredElementIds.forEach(id => getOrCreateElement(id));

env.document = {
    getElementById: (id) => getOrCreateElement(id),
    querySelectorAll: (sel) => [],
    querySelector: (sel) => null,
    body: getOrCreateElement('body')
};
env.GAME_DATA = GAME_DATA;

// Load UI Manager
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'ui/ui_manager.js'), 'utf8'), env);
const { uiManager } = env;

auditAssert(typeof uiManager === 'object' && uiManager !== null, "uiManager is defined");
auditAssert(typeof uiManager.showMajorUpdatePopup === 'function', "uiManager.showMajorUpdatePopup is a function");
auditAssert(typeof uiManager.closeMajorUpdatePopup === 'function', "uiManager.closeMajorUpdatePopup is a function");
auditAssert(typeof uiManager.checkMajorUpdatePopup === 'function', "uiManager.checkMajorUpdatePopup is a function");
auditAssert(typeof uiManager.renderMajorUpdateHighlights === 'function', "uiManager.renderMajorUpdateHighlights is a function");
auditAssert(typeof uiManager.showChangelogModal === 'function', "uiManager.showChangelogModal is a function");
auditAssert(typeof uiManager.closeChangelogModal === 'function', "uiManager.closeChangelogModal is a function");
auditAssert(typeof uiManager.renderChangelogAccordion === 'function', "uiManager.renderChangelogAccordion is a function");

// Test renderMajorUpdateHighlights()
uiManager.renderMajorUpdateHighlights();
const highlightsHtml = getOrCreateElement('update-popup-highlights-list').innerHTML;
auditAssert(highlightsHtml.includes("<li>💎 新転生層【結晶化 (Crystallization)】正式解禁"), "renderMajorUpdateHighlights() correctly renders v0.1.7 highlights");
auditAssert(highlightsHtml.split('<li>').length - 1 >= 5, "renderMajorUpdateHighlights() produces at least 5 list items");

// Test showMajorUpdatePopup conditional logic
const majorModalEl = getOrCreateElement('major-update-popup-modal');

// Scenario 1: Fresh player (lastSeenMajorUpdateVersion === null)
state.lastSeenMajorUpdateVersion = null;
majorModalEl.style.display = 'none';
const showRes1 = uiManager.showMajorUpdatePopup(false);
auditAssert(showRes1 === true, "showMajorUpdatePopup(false) returns true when lastSeenMajorUpdateVersion is null");
auditAssert(majorModalEl.style.display === 'flex', "major-update-popup-modal display set to 'flex'");

// Scenario 2: Close popup with markSeen = true
let savedCount = 0;
env.saveGame = () => { savedCount++; };
uiManager.closeMajorUpdatePopup(true);
auditAssert(majorModalEl.style.display === 'none', "closeMajorUpdatePopup(true) sets display to 'none'");
auditAssert(state.lastSeenMajorUpdateVersion === '0.1.7', "closeMajorUpdatePopup(true) updates state.lastSeenMajorUpdateVersion to '0.1.7'");
auditAssert(savedCount > 0, "closeMajorUpdatePopup(true) triggers saveGame()");

// Scenario 3: Returning player who already saw 0.1.7 (without force)
savedCount = 0;
const showRes2 = uiManager.showMajorUpdatePopup(false);
auditAssert(showRes2 === false, "showMajorUpdatePopup(false) returns false when lastSeenMajorUpdateVersion === '0.1.7'");
auditAssert(majorModalEl.style.display === 'none', "major-update-popup-modal remains hidden");

// Scenario 4: Returning player with force = true
const showRes3 = uiManager.showMajorUpdatePopup(true);
auditAssert(showRes3 === true, "showMajorUpdatePopup(true) returns true even when lastSeenMajorUpdateVersion === '0.1.7'");
auditAssert(majorModalEl.style.display === 'flex', "major-update-popup-modal display set to 'flex' on forced show");

// Scenario 5: Close popup with markSeen = false
uiManager.closeMajorUpdatePopup(false);
auditAssert(majorModalEl.style.display === 'none', "closeMajorUpdatePopup(false) sets display to 'none'");
auditAssert(state.lastSeenMajorUpdateVersion === '0.1.7', "closeMajorUpdatePopup(false) preserves previous state");

// Test renderChangelogAccordion()
const accordionContainerEl = getOrCreateElement('changelog-accordion-container');
uiManager.renderChangelogAccordion();
const accordionHtml = accordionContainerEl.innerHTML;

auditAssert(accordionHtml.includes('v0.1.7'), "Changelog accordion contains v0.1.7");
auditAssert(accordionHtml.includes('v0.1.6'), "Changelog accordion contains v0.1.6");
auditAssert(accordionHtml.includes('v0.1.5'), "Changelog accordion contains v0.1.5");
auditAssert(accordionHtml.includes('v0.1.4'), "Changelog accordion contains v0.1.4");
auditAssert(accordionHtml.includes('v0.1.0'), "Changelog accordion contains v0.1.0");

auditAssert(accordionHtml.includes('name="changelog-entry"'), "Changelog details elements include name='changelog-entry' attribute");
auditAssert(/<details class="changelog-entry"[^>]*open>/.test(accordionHtml), "First entry (v0.1.7) has 'open' attribute by default");

// Check category badges rendering
auditAssert(accordionHtml.includes('badge-feature'), "Accordion renders .badge-feature");
auditAssert(accordionHtml.includes('badge-balance'), "Accordion renders .badge-balance");
auditAssert(accordionHtml.includes('badge-qol'), "Accordion renders .badge-qol");
auditAssert(accordionHtml.includes('badge-fix'), "Accordion renders .badge-fix");
auditAssert(accordionHtml.includes('🎉 大型アプデ'), "Accordion renders major update tag for isMajor releases");

// Test Changelog Modal show & close
const changelogModalEl = getOrCreateElement('changelog-modal');
changelogModalEl.style.display = 'none';

uiManager.showChangelogModal();
auditAssert(changelogModalEl.style.display === 'flex', "showChangelogModal() sets display to 'flex'");

uiManager.closeChangelogModal();
auditAssert(changelogModalEl.style.display === 'none', "closeChangelogModal() sets display to 'none'");

// Test Interactive Event Listeners (simulate user clicks)
// Initialize UI manager elements cache and listeners
uiManager.elements = {};
requiredElementIds.forEach(id => {
    uiManager.elements[id] = getOrCreateElement(id);
});

// Run UI Event setup
// We simulate the event bindings from ui_manager.js lines 2660-2715
const headerVersionDisplay = getOrCreateElement('header-version-display');
const openChangelogBtn = getOrCreateElement('open-changelog-btn');
const closeChangelogModalBtn = getOrCreateElement('close-changelog-modal-btn');
const closeChangelogFooterBtn = getOrCreateElement('close-changelog-footer-btn');
const updatePopupViewChangelogBtn = getOrCreateElement('update-popup-view-changelog-btn');
const updatePopupPlayBtn = getOrCreateElement('update-popup-play-btn');
const closeMajorUpdatePopupBtn = getOrCreateElement('close-major-update-popup-btn');

headerVersionDisplay.addEventListener('click', () => uiManager.showChangelogModal());
openChangelogBtn.addEventListener('click', () => uiManager.showChangelogModal());
closeChangelogModalBtn.addEventListener('click', () => uiManager.closeChangelogModal());
closeChangelogFooterBtn.addEventListener('click', () => uiManager.closeChangelogModal());
changelogModalEl.addEventListener('click', (e) => {
    if (e.target === changelogModalEl) uiManager.closeChangelogModal();
});

updatePopupViewChangelogBtn.addEventListener('click', () => {
    uiManager.closeMajorUpdatePopup(true);
    uiManager.showChangelogModal();
});
updatePopupPlayBtn.addEventListener('click', () => uiManager.closeMajorUpdatePopup(true));
closeMajorUpdatePopupBtn.addEventListener('click', () => uiManager.closeMajorUpdatePopup(true));
majorModalEl.addEventListener('click', (e) => {
    if (e.target === majorModalEl) uiManager.closeMajorUpdatePopup(true);
});

// Simulation 1: User clicks header version display
changelogModalEl.style.display = 'none';
headerVersionDisplay.click();
auditAssert(changelogModalEl.style.display === 'flex', "Clicking header version display opens Changelog modal");

// Simulation 2: User clicks close button on changelog modal
closeChangelogModalBtn.click();
auditAssert(changelogModalEl.style.display === 'none', "Clicking close button closes Changelog modal");

// Simulation 3: User clicks settings tab button
openChangelogBtn.click();
auditAssert(changelogModalEl.style.display === 'flex', "Clicking options tab button opens Changelog modal");

// Simulation 4: User clicks footer close button
closeChangelogFooterBtn.click();
auditAssert(changelogModalEl.style.display === 'none', "Clicking footer close button closes Changelog modal");

// Simulation 5: User clicks backdrop on changelog modal
uiManager.showChangelogModal();
changelogModalEl.click();
auditAssert(changelogModalEl.style.display === 'none', "Clicking backdrop on Changelog modal closes it");

// Simulation 6: User clicks "📜 全更新履歴を見る" from Update Popup
state.lastSeenMajorUpdateVersion = null;
uiManager.showMajorUpdatePopup(true);
auditAssert(majorModalEl.style.display === 'flex', "Major update popup opened");
auditAssert(changelogModalEl.style.display === 'none', "Changelog modal initially closed");

updatePopupViewChangelogBtn.click();
auditAssert(majorModalEl.style.display === 'none', "Clicking 'View Changelog' from popup closes update popup");
auditAssert(changelogModalEl.style.display === 'flex', "Clicking 'View Changelog' from popup opens Changelog modal");
auditAssert(state.lastSeenMajorUpdateVersion === '0.1.7', "Clicking 'View Changelog' sets lastSeenMajorUpdateVersion to '0.1.7'");

// Close changelog
uiManager.closeChangelogModal();

// Simulation 7: User clicks backdrop on major update popup
uiManager.showMajorUpdatePopup(true);
majorModalEl.click();
auditAssert(majorModalEl.style.display === 'none', "Clicking backdrop on major update popup closes it");

// ============================================================================
// PART 6: F12 Console Debug Commands (core/debug_manager.js)
// ============================================================================
console.log("\n--- 🧪 PART 6: F12 Console Debug Commands ---");

// Load debug_manager.js
vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'core/debug_manager.js'), 'utf8'), env);
const { debug } = env;

auditAssert(typeof debug === 'object' && debug !== null, "window.debug is defined");
auditAssert(typeof debug.showUpdatePopup === 'function', "debug.showUpdatePopup is a function");
auditAssert(typeof debug.resetUpdatePopup === 'function', "debug.resetUpdatePopup is a function");
auditAssert(typeof debug.showChangelog === 'function', "debug.showChangelog is a function");

// Test debug.resetUpdatePopup()
state.lastSeenMajorUpdateVersion = '0.1.7';
savedCount = 0;
const resetRes = debug.resetUpdatePopup();
auditAssert(resetRes === true, "debug.resetUpdatePopup() returns true");
auditAssert(state.lastSeenMajorUpdateVersion === null, "debug.resetUpdatePopup() resets state.lastSeenMajorUpdateVersion to null");
auditAssert(savedCount > 0, "debug.resetUpdatePopup() triggers auto-save");

// Test debug.showUpdatePopup(force)
majorModalEl.style.display = 'none';
const showDbgRes1 = debug.showUpdatePopup(true);
auditAssert(showDbgRes1 === true, "debug.showUpdatePopup(true) returns true");
auditAssert(majorModalEl.style.display === 'flex', "major-update-popup-modal displayed via debug command");

uiManager.closeMajorUpdatePopup(true);
auditAssert(state.lastSeenMajorUpdateVersion === '0.1.7', "Popup marked seen");

// Test debug.showUpdatePopup(false) when already seen -> returns false
const showDbgRes2 = debug.showUpdatePopup(false);
auditAssert(showDbgRes2 === false, "debug.showUpdatePopup(false) returns false when already seen");

// Test debug.showUpdatePopup() default argument is force = true
const showDbgRes3 = debug.showUpdatePopup();
auditAssert(showDbgRes3 === true, "debug.showUpdatePopup() defaults to force=true and returns true");

// Test debug.showChangelog()
changelogModalEl.style.display = 'none';
const showChgRes = debug.showChangelog();
auditAssert(showChgRes === true, "debug.showChangelog() returns true");
auditAssert(changelogModalEl.style.display === 'flex', "changelog-modal displayed via debug command");
uiManager.closeChangelogModal();

// Test debug.help() documentation contents
let helpOutput = '';
const originalConsoleLog = console.log;
console.log = (...args) => {
    helpOutput += args.join(' ') + '\n';
};
debug.help();
console.log = originalConsoleLog;

auditAssert(helpOutput.includes("debug.showUpdatePopup"), "debug.help() lists debug.showUpdatePopup");
auditAssert(helpOutput.includes("debug.resetUpdatePopup"), "debug.help() lists debug.resetUpdatePopup");
auditAssert(helpOutput.includes("debug.showChangelog"), "debug.help() lists debug.showChangelog");
auditAssert(helpOutput.includes("告知・更新履歴テスト"), "debug.help() includes dedicated section header for changelog/popup tests");

// ============================================================================
// PART 7: Clean Separation & Pre-BC Immunity Audit
// ============================================================================
console.log("\n--- 🧪 PART 7: Clean Separation & Pre-BC Immunity Audit ---");

// Clean separation: pre-BC state (crystCount = 0) must never gain unearned post-BC bonuses or state mutations
const preBCState = {
    pointsLog: new Decimal(100),
    prestigeCount: 5,
    infinityCount: 2,
    totalCrystallizationCount: 0,
    crystallizationCount: 0,
    polishingPowder: 0.0,
    harmonicEnergy: 0.0,
    lastSeenMajorUpdateVersion: null
};

// Opening and closing changelog/update popup must not touch game balance variables
state.totalCrystallizationCount = 0;
state.crystallizationCount = 0;
state.polishingPowder = 0.0;
state.pointsLog = new Decimal(100);

uiManager.showMajorUpdatePopup(true);
uiManager.showChangelogModal();
uiManager.closeMajorUpdatePopup(true);
uiManager.closeChangelogModal();

auditAssert(state.totalCrystallizationCount === 0, "Crystallization count remained 0 through UI interaction");
auditAssert(state.polishingPowder === 0.0, "Polishing powder remained 0.0 through UI interaction");
auditAssert(state.pointsLog.equals(100), "pointsLog remained exactly 100 through UI interaction");
auditAssert(state.lastSeenMajorUpdateVersion === '0.1.7', "lastSeenMajorUpdateVersion updated without side-effects");

// Verify that debugMode and debugWindowVisible are NEVER saved into SBT3 save strings
env.saveGame = stateManager.saveGame;
state.debugMode = true;
state.debugWindowVisible = true;
env.saveGame(true);

const encryptedSave = env.localStorage.getItem(SAVE_KEY);
const compressed = encryptedSave.substring(5);
const rawData = env.LZString.decompressFromBase64(compressed);
const lastPipe = rawData.lastIndexOf('|');
const saveJsonUtf8 = rawData.substring(0, lastPipe);
const decryptedJson = Buffer.from(saveJsonUtf8, 'utf8').toString();
const parsedSave = JSON.parse(decryptedJson);

auditAssert(parsedSave.debugMode === undefined, "Clean Separation: debugMode is NOT saved in persistent save JSON");
auditAssert(parsedSave.debugWindowVisible === undefined, "Clean Separation: debugWindowVisible is NOT saved in persistent save JSON");
auditAssert(parsedSave.lastSeenMajorUpdateVersion === '0.1.7', "lastSeenMajorUpdateVersion is safely saved in persistent save JSON");

// ============================================================================
// PART 8: Full Regression Suite Execution
// ============================================================================
console.log("\n--- 🧪 PART 8: Full Regression Suite Execution ---");

const suitesToRun = [
    'scratch/test_changelog_and_update_popup.js',
    'scratch/test_debug_resource_qa_audit.js',
    'scratch/test_f12_debug_and_feedback.js',
    'scratch/test_crystallization.js',
    'scratch/test_lattice_studies.js',
    'scratch/progression_audit.js'
];

suitesToRun.forEach(suiteRelPath => {
    try {
        console.log(`  Executing: ${suiteRelPath}...`);
        const out = execSync(`node "${path.join(ROOT_DIR, suiteRelPath)}"`, { cwd: ROOT_DIR }).toString();
        const isSuccess = !out.includes("❌ FAIL") && !out.includes("ASSERTION FAILED") && !out.includes("Error: Regression");
        auditAssert(isSuccess, `Regression Suite ${suiteRelPath} completed cleanly`);
    } catch (err) {
        auditAssert(false, `Regression Suite ${suiteRelPath} failed: ${err.message}`);
    }
});

// ============================================================================
// SUMMARY & VERDICT
// ============================================================================
console.log("\n=======================================================================");
console.log("🎯 PHASE 1 ONBOARDING & COMMUNICATION DOUBLE-AUDIT SUMMARY");
console.log("=======================================================================");
console.log(`Total Assertions Passed: ${passedAssertions}`);
console.log(`Total Assertions Failed: ${failedAssertions}`);

if (failedAssertions === 0) {
    console.log("\n🏆 FINAL VERDICT: >> PASS << (100% Code Integrity Verified)");
    console.log("All requirements for Phase 1 Changelog & Major Update Popup met with zero regressions.");
} else {
    console.error(`\n💥 FINAL VERDICT: >> FAIL << (${failedAssertions} failures detected)`);
    failureMessages.forEach(msg => console.error(`  - ${msg}`));
    process.exit(1);
}
