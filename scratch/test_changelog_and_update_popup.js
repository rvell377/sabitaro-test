/**
 * scratch/test_changelog_and_update_popup.js
 * Comprehensive QA Test Suite for Phase 1: Onboarding & Communication System
 * 
 * Verifies:
 * 1. GAME_DATA.changelog schema, versions, structure, badges
 * 2. State initialization and migration for lastSeenMajorUpdateVersion
 * 3. Save & load serialization roundtrip
 * 4. UI Manager rendering for Major Update Popup & Changelog Accordion
 * 5. F12 debugManager commands: showUpdatePopup, resetUpdatePopup, showChangelog
 * 6. HTML DOM presence & hierarchy (modals, buttons, version links)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock browser environment
const mockLocalStorage = {};
global.window = global;
global.localStorage = {
    getItem: (k) => (mockLocalStorage.hasOwnProperty(k) ? mockLocalStorage[k] : null),
    setItem: (k, v) => { mockLocalStorage[k] = String(v); },
    removeItem: (k) => { delete mockLocalStorage[k]; },
    clear: () => { Object.keys(mockLocalStorage).forEach(k => delete mockLocalStorage[k]); }
};

// LZString shim
global.LZString = {
    compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
    decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
};

// Simple DOM Mock
const mockElements = {};
class MockElement {
    constructor(id, tagName = 'div') {
        this.id = id;
        this.tagName = tagName.toUpperCase();
        this.style = {};
        this.innerHTML = '';
        this.textContent = '';
        this._classes = new Set();
        this.attributes = {};
        this.eventListeners = {};
        this.children = [];
    }

    get classList() {
        const self = this;
        return {
            add: (c) => self._classes.add(c),
            remove: (c) => self._classes.delete(c),
            contains: (c) => self._classes.has(c)
        };
    }

    setAttribute(k, v) { this.attributes[k] = v; }
    getAttribute(k) { return this.attributes[k]; }
    hasAttribute(k) { return k in this.attributes; }
    removeAttribute(k) { delete this.attributes[k]; }

    addEventListener(event, fn) {
        if (!this.eventListeners[event]) this.eventListeners[event] = [];
        this.eventListeners[event].push(fn);
    }

    dispatchEvent(event) {
        const fns = this.eventListeners[event.type || event] || [];
        fns.forEach(fn => fn(event));
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }
}

global.document = {
    getElementById: (id) => {
        if (!mockElements[id]) {
            mockElements[id] = new MockElement(id);
        }
        return mockElements[id];
    },
    createElement: (tag) => new MockElement('', tag),
    querySelectorAll: () => [],
    querySelector: () => null,
    body: new MockElement('body')
};

// SoundManager mock
global.SoundManager = {
    play: () => {}
};

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

// Helper to load scripts
const loadScript = (relativePath) => {
    const fullPath = path.resolve(__dirname, '..', relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
loadScript('core/security_utils.js');
loadScript('data/database.js');
loadScript('core/state_migrations.js');
loadScript('core/state_manager.js');
loadScript('logic/calc_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('ui/ui_manager.js');
loadScript('core/debug_manager.js');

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

console.log("=========================================================================");
console.log("🚀 STARTING ONBOARDING & COMMUNICATION SYSTEM QA AUDIT");
console.log("=========================================================================\n");

// =========================================================================
// TEST SUITE 1: GAME_DATA.changelog Schema Integrity
// =========================================================================
console.log("--- TEST SUITE 1: GAME_DATA.changelog Schema Integrity ---");
assert(Array.isArray(GAME_DATA.changelog), "GAME_DATA.changelog is an array");
assert(GAME_DATA.changelog.length === 5, `changelog contains 5 releases (actual: ${GAME_DATA.changelog.length})`);

const v017 = GAME_DATA.changelog.find(c => c.version === '0.1.7');
assert(!!v017, "v0.1.7 release entry found");
assert(v017.isMajor === true, "v0.1.7 is marked as isMajor: true");
assert(typeof v017.title === 'string' && v017.title.length > 0, "v0.1.7 title is non-empty string");
assert(typeof v017.date === 'string' && v017.date.length > 0, "v0.1.7 date is non-empty string");
assert(typeof v017.summary === 'string' && v017.summary.length > 0, "v0.1.7 summary is non-empty string");
assert(Array.isArray(v017.highlights) && v017.highlights.length >= 5, `v0.1.7 highlights has at least 5 points (actual: ${v017.highlights.length})`);
assert(v017.details && Array.isArray(v017.details.features) && v017.details.features.length > 0, "v0.1.7 has features detail list");
assert(v017.details && Array.isArray(v017.details.balance) && v017.details.balance.length > 0, "v0.1.7 has balance detail list");
assert(v017.details && Array.isArray(v017.details.qol) && v017.details.qol.length > 0, "v0.1.7 has qol detail list");
assert(v017.details && Array.isArray(v017.details.fixes) && v017.details.fixes.length > 0, "v0.1.7 has fixes detail list");

const v016 = GAME_DATA.changelog.find(c => c.version === '0.1.6');
assert(!!v016, "v0.1.6 release entry found");
assert(v016.isMajor === true, "v0.1.6 is marked as isMajor: true");
assert(Array.isArray(v016.highlights) && v016.highlights.length > 0, "v0.1.6 highlights list exists");

const v015 = GAME_DATA.changelog.find(c => c.version === '0.1.5');
const v014 = GAME_DATA.changelog.find(c => c.version === '0.1.4');
const v010 = GAME_DATA.changelog.find(c => c.version === '0.1.0');
assert(!!v015 && v015.isMajor === false, "v0.1.5 release entry found with isMajor: false");
assert(!!v014 && v014.isMajor === false, "v0.1.4 release entry found with isMajor: false");
assert(!!v010 && v010.isMajor === false, "v0.1.0 release entry found with isMajor: false");

// =========================================================================
// TEST SUITE 2: State Management & Migration
// =========================================================================
console.log("\n--- TEST SUITE 2: State Management & Migration ---");
const freshState = createInitialState();
assert(freshState.lastSeenMajorUpdateVersion === null, "createInitialState() initializes lastSeenMajorUpdateVersion to null");

// Test migration of legacy save lacking lastSeenMajorUpdateVersion
const legacySave = {
    version: "0.1.6.00",
    pointsLog: 100
};
stateMigrations.migrate(legacySave, freshState);
assert(legacySave.lastSeenMajorUpdateVersion === null, "stateMigrations defaults undefined lastSeenMajorUpdateVersion to null");

// Test migration preserving existing version
const updatedSave = {
    version: "0.1.7.00",
    lastSeenMajorUpdateVersion: "0.1.7"
};
stateMigrations.migrate(updatedSave, freshState);
assert(updatedSave.lastSeenMajorUpdateVersion === "0.1.7", "stateMigrations preserves existing lastSeenMajorUpdateVersion");

// Save & load serialization roundtrip
global.state = createInitialState();
global.state.lastSeenMajorUpdateVersion = "0.1.7";
saveGame(true);

global.state = createInitialState();
assert(global.state.lastSeenMajorUpdateVersion === null, "State reset before load");
loadGame();
assert(global.state.lastSeenMajorUpdateVersion === "0.1.7", "loadGame() successfully restored lastSeenMajorUpdateVersion = '0.1.7'");

// =========================================================================
// TEST SUITE 3: UI Rendering of Major Update Popup & Changelog
// =========================================================================
console.log("\n--- TEST SUITE 3: UI Rendering of Major Update Popup & Changelog ---");

// Test highlights population
const highlightsList = document.getElementById('update-popup-highlights-list');
uiManager.renderMajorUpdateHighlights();
assert(highlightsList.innerHTML.includes("結晶化 (Crystallization)"), "renderMajorUpdateHighlights() populates highlights HTML with v0.1.7 data");

// Test showMajorUpdatePopup logic
const updateModal = document.getElementById('major-update-popup-modal');

// Scenario A: User has seen 0.1.7 -> should not open when force = false
global.state.lastSeenMajorUpdateVersion = "0.1.7";
const shownA = uiManager.showMajorUpdatePopup(false);
assert(shownA === false, "showMajorUpdatePopup(false) returns false when already seen");

// Scenario B: User has NOT seen 0.1.7 -> should open
global.state.lastSeenMajorUpdateVersion = null;
const shownB = uiManager.showMajorUpdatePopup(false);
assert(shownB === true, "showMajorUpdatePopup(false) returns true when lastSeenMajorUpdateVersion is null");
assert(updateModal.style.display === 'flex', "major-update-popup-modal display set to 'flex'");

// Scenario C: Close popup with markSeen = true
uiManager.closeMajorUpdatePopup(true);
assert(updateModal.style.display === 'none', "major-update-popup-modal display set to 'none' on close");
assert(global.state.lastSeenMajorUpdateVersion === "0.1.7", "closeMajorUpdatePopup(true) sets lastSeenMajorUpdateVersion to '0.1.7'");

// Scenario D: Force display
const shownD = uiManager.showMajorUpdatePopup(true);
assert(shownD === true, "showMajorUpdatePopup(true) returns true even when already seen");
assert(updateModal.style.display === 'flex', "major-update-popup-modal reopened with force=true");
uiManager.closeMajorUpdatePopup(false); // Close without resetting
assert(global.state.lastSeenMajorUpdateVersion === "0.1.7", "closeMajorUpdatePopup(false) preserves lastSeenMajorUpdateVersion");

// Test Changelog Accordion rendering
const changelogContainer = document.getElementById('changelog-accordion-container');
uiManager.renderChangelogAccordion();
assert(changelogContainer.innerHTML.includes('v0.1.7'), "Changelog accordion contains v0.1.7");
assert(changelogContainer.innerHTML.includes('v0.1.6'), "Changelog accordion contains v0.1.6");
assert(changelogContainer.innerHTML.includes('v0.1.0'), "Changelog accordion contains v0.1.0");
assert(changelogContainer.innerHTML.includes('badge-feature'), "Changelog accordion renders [新要素] badge-feature");
assert(changelogContainer.innerHTML.includes('badge-balance'), "Changelog accordion renders [バランス調整] badge-balance");
assert(changelogContainer.innerHTML.includes('badge-qol'), "Changelog accordion renders [QoL・改善] badge-qol");
assert(changelogContainer.innerHTML.includes('badge-fix'), "Changelog accordion renders [不具合修正] badge-fix");
assert(changelogContainer.innerHTML.includes('name="changelog-entry"'), "Changelog details elements have name='changelog-entry' for exclusive accordion behavior");
assert(/<details class="changelog-entry"[^>]*open>/.test(changelogContainer.innerHTML), "First release (v0.1.7) has open attribute by default");

// Test Changelog Modal Open/Close
const changelogModal = document.getElementById('changelog-modal');
uiManager.showChangelogModal();
assert(changelogModal.style.display === 'flex', "showChangelogModal() sets changelog-modal display to 'flex'");
uiManager.closeChangelogModal();
assert(changelogModal.style.display === 'none', "closeChangelogModal() sets changelog-modal display to 'none'");

// =========================================================================
// TEST SUITE 4: Debug Manager Testing Commands
// =========================================================================
console.log("\n--- TEST SUITE 4: Debug Manager Testing Commands ---");
assert(typeof debug.showUpdatePopup === 'function', "debug.showUpdatePopup is a function");
assert(typeof debug.resetUpdatePopup === 'function', "debug.resetUpdatePopup is a function");
assert(typeof debug.showChangelog === 'function', "debug.showChangelog is a function");

// Reset command
global.state.lastSeenMajorUpdateVersion = "0.1.7";
debug.resetUpdatePopup();
assert(global.state.lastSeenMajorUpdateVersion === null, "debug.resetUpdatePopup() resets state.lastSeenMajorUpdateVersion to null");

// Show command
const debugShowRes = debug.showUpdatePopup(true);
assert(debugShowRes === true, "debug.showUpdatePopup(true) executes successfully");
assert(updateModal.style.display === 'flex', "major-update-popup-modal displayed via debug command");
uiManager.closeMajorUpdatePopup(true);

// Changelog show command
const debugChangelogRes = debug.showChangelog();
assert(debugChangelogRes === true, "debug.showChangelog() executes successfully");
assert(changelogModal.style.display === 'flex', "changelog-modal displayed via debug command");
uiManager.closeChangelogModal();

// Check debug.help() contains new section
let helpLogged = '';
const originalConsoleLog = console.log;
console.log = function(...args) {
    helpLogged += args.join(' ') + '\n';
};
debug.help();
console.log = originalConsoleLog;
assert(helpLogged.includes("debug.showUpdatePopup"), "debug.help() includes debug.showUpdatePopup");
assert(helpLogged.includes("debug.resetUpdatePopup"), "debug.help() includes debug.resetUpdatePopup");
assert(helpLogged.includes("debug.showChangelog"), "debug.help() includes debug.showChangelog");

// =========================================================================
// TEST SUITE 5: HTML Markup & CSS Validation
// =========================================================================
console.log("\n--- TEST SUITE 5: HTML Markup & CSS Validation ---");
const htmlContent = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf-8');
const cssContent = fs.readFileSync(path.join(__dirname, '../style.css'), 'utf-8');

assert(htmlContent.includes('<title>超次元・錆び落とし職人・錆太郎 v0.1.7</title>'), "index.html <title> updated to v0.1.7");
assert(htmlContent.includes('id="header-version-display"'), "index.html contains #header-version-display");
assert(htmlContent.includes('class="version-link"'), "index.html #header-version-display has version-link class");
assert(htmlContent.includes('id="open-changelog-btn"'), "index.html #options-tab contains #open-changelog-btn");
assert(htmlContent.includes('id="major-update-popup-modal"'), "index.html contains #major-update-popup-modal");
assert(htmlContent.includes('id="changelog-modal"'), "index.html contains #changelog-modal");
assert(htmlContent.includes('z-index: 10020;'), "#major-update-popup-modal has z-index 10020");
assert(htmlContent.includes('z-index: 10025;'), "#changelog-modal has z-index 10025");

assert(cssContent.includes('.update-popup-content'), "style.css contains .update-popup-content");
assert(cssContent.includes('.changelog-modal-content'), "style.css contains .changelog-modal-content");
assert(cssContent.includes('.badge-feature'), "style.css contains .badge-feature");
assert(cssContent.includes('.badge-balance'), "style.css contains .badge-balance");
assert(cssContent.includes('.badge-qol'), "style.css contains .badge-qol");
assert(cssContent.includes('.badge-fix'), "style.css contains .badge-fix");
assert(cssContent.includes('.changelog-modal-body'), "style.css contains .changelog-modal-body");
assert(cssContent.includes('min-height: 0;'), "style.css defines min-height: 0 for .changelog-modal-body");
assert(cssContent.includes('#changelog-modal.modal'), "style.css contains #changelog-modal.modal containment");
assert(htmlContent.includes('min-height: 0;'), "index.html changelog-accordion-container has inline min-height: 0;");
assert(cssContent.includes('.version-link:hover'), "style.css contains .version-link:hover");

// =========================================================================
// TEST SUMMARY
// =========================================================================
console.log("\n=========================================================================");
console.log(`🎉 TEST SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED (${failedTests} failures)`);
console.log("=========================================================================");

if (failedTests > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
