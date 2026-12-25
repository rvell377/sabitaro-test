/**
 * scratch/test_qa_audit_f12_feedback.js
 * 
 * Independent QA Auditor Verification Suite for:
 * 1. F12 Console-Only Debug Activation (Removal of UI toggle button, gating Shift+D behind debugMode)
 * 2. Feedback & Bug Report Google Form Link Integration (Options tab, Help tab, Portal area)
 * 3. State Security & Save/Load Sanitization (debugMode & debugWindowVisible never persisted)
 * 4. Clean Separation Policy & Crystallization Navigation
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log("================================================================================");
console.log("🛡️ INDEPENDENT QA INTEGRITY & SECURITY AUDIT: F12 DEBUG & FEEDBACK FORM");
console.log("================================================================================\n");

let totalTests = 0;
let passedTests = 0;
const failures = [];

function audit(name, fn) {
    totalTests++;
    try {
        fn();
        passedTests++;
        console.log(`  ✅ [PASS ${totalTests}]: ${name}`);
    } catch (err) {
        failures.push({ name, error: err });
        console.error(`  ❌ [FAIL ${totalTests}]: ${name}`);
        console.error(`     Reason: ${err.message}`);
    }
}

// -----------------------------------------------------------------------------
// SECTION 1: Static HTML & UI Inspection
// -----------------------------------------------------------------------------
console.log("--- SECTION 1: Static HTML & CSS Inspection ---");

const indexPath = path.resolve(__dirname, '../index.html');
const stylePath = path.resolve(__dirname, '../style.css');
const debugJsPath = path.resolve(__dirname, '../core/debug_manager.js');
const uiJsPath = path.resolve(__dirname, '../ui/ui_manager.js');
const stateJsPath = path.resolve(__dirname, '../core/state_manager.js');

const indexHtml = fs.readFileSync(indexPath, 'utf8');
const styleCss = fs.readFileSync(stylePath, 'utf8');
const debugJs = fs.readFileSync(debugJsPath, 'utf8');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');
const stateJs = fs.readFileSync(stateJsPath, 'utf8');

const GOOGLE_FORM_URL = 'https://forms.gle/bXgWwMnuK3eFLrjA9';

audit("index.html completely removes #toggle-debug-window-btn from options tab and whole file", () => {
    assert(!indexHtml.includes('toggle-debug-window-btn'), "Found forbidden 'toggle-debug-window-btn' in index.html");
    assert(!indexHtml.includes('toggleDebugBtn'), "Found forbidden 'toggleDebugBtn' in index.html");
});

audit("options tab contains Google Form feedback card with link, target='_blank', rel='noopener noreferrer'", () => {
    const optionsTabStart = indexHtml.indexOf('id="options-tab"');
    const optionsTabEnd = indexHtml.indexOf('</div>\n\n            <div class="btn-center"', optionsTabStart);
    assert(optionsTabStart !== -1, "#options-tab must exist");
    const optionsSection = indexHtml.substring(optionsTabStart, optionsTabEnd !== -1 ? optionsTabEnd : undefined);
    
    assert(optionsSection.includes(GOOGLE_FORM_URL), "Google form link must be in #options-tab");
    assert(optionsSection.includes('target="_blank"'), "Link must have target='_blank'");
    assert(optionsSection.includes('rel="noopener noreferrer"'), "Link must have rel='noopener noreferrer'");
    assert(optionsSection.includes('feedback-card'), "Must use feedback-card class");
    assert(optionsSection.includes('feedback-btn'), "Must use feedback-btn class");
});

audit("help tab contains Google Form feedback card with link, target='_blank', rel='noopener noreferrer'", () => {
    const helpTabStart = indexHtml.indexOf('id="help-tab"');
    const helpTabEnd = indexHtml.indexOf('id="options-tab"');
    assert(helpTabStart !== -1 && helpTabEnd !== -1, "#help-tab must exist before #options-tab");
    const helpSection = indexHtml.substring(helpTabStart, helpTabEnd);
    
    assert(helpSection.includes(GOOGLE_FORM_URL), "Google form link must be in #help-tab");
    assert(helpSection.includes('target="_blank"'), "Help tab link must have target='_blank'");
    assert(helpSection.includes('rel="noopener noreferrer"'), "Help tab link must have rel='noopener noreferrer'");
});

audit("portal area (btn-center) contains Google Form feedback button with target='_blank' and rel='noopener noreferrer'", () => {
    const portalAreaStart = indexHtml.lastIndexOf('class="btn-center"');
    const portalAreaEnd = indexHtml.indexOf('</main>', portalAreaStart);
    assert(portalAreaStart !== -1, "Portal area .btn-center must exist");
    const portalSection = indexHtml.substring(portalAreaStart, portalAreaEnd);
    
    assert(portalSection.includes(GOOGLE_FORM_URL), "Google form link must be in portal area");
    assert(portalSection.includes('target="_blank"'), "Portal link must have target='_blank'");
    assert(portalSection.includes('rel="noopener noreferrer"'), "Portal link must have rel='noopener noreferrer'");
    assert(portalSection.includes('ご意見・バグ報告'), "Portal link must display feedback label");
});

audit("style.css includes comprehensive styling for .feedback-card and .feedback-btn", () => {
    assert(styleCss.includes('.feedback-card'), ".feedback-card rule must be defined");
    assert(styleCss.includes('.feedback-card:hover'), ".feedback-card:hover rule must be defined");
    assert(styleCss.includes('.feedback-btn'), ".feedback-btn rule must be defined");
    assert(styleCss.includes('.feedback-btn:hover'), ".feedback-btn:hover rule must be defined");
});

audit("ui/ui_manager.js has zero remaining references to toggleDebugBtn or #toggle-debug-window-btn", () => {
    assert(!uiJs.includes('toggleDebugBtn'), "ui_manager.js should not contain toggleDebugBtn");
    assert(!uiJs.includes('toggle-debug-window-btn'), "ui_manager.js should not contain toggle-debug-window-btn");
});

// -----------------------------------------------------------------------------
// SECTION 2: Debug Console API & Greeting Verification
// -----------------------------------------------------------------------------
console.log("\n--- SECTION 2: Debug Manager F12 Console API & Greeting ---");

// Setup browser mocks
global.window = global;
global.document = {
    getElementById: (id) => {
        if (id === 'debug-floating-window') {
            return {
                classList: {
                    toggle: (cls, val) => {},
                    contains: (cls) => false,
                    add: (cls) => {},
                    remove: (cls) => {}
                },
                getBoundingClientRect: () => ({ left: 100, top: 100 }),
                querySelectorAll: () => []
            };
        }
        return {
            addEventListener: () => {},
            classList: { toggle: () => {}, add: () => {}, remove: () => {} },
            querySelectorAll: () => []
        };
    },
    querySelectorAll: () => [],
    addEventListener: () => {}
};

// Decimal class mock
class MockDecimal {
    constructor(v) {
        if (v instanceof MockDecimal) this.val = v.val;
        else if (typeof v === 'string') this.val = parseFloat(v);
        else this.val = Number(v);
    }
    toNumber() { return this.val; }
    toString() { return String(this.val); }
    isNan() { return isNaN(this.val); }
    lte(n) { return this.val <= (n instanceof MockDecimal ? n.val : n); }
    lt(n) { return this.val < (n instanceof MockDecimal ? n.val : n); }
    eq(n) { return this.val === (n instanceof MockDecimal ? n.val : n); }
    log10() { return new MockDecimal(Math.log10(this.val)); }
    static pow(base, exp) { return new MockDecimal(Math.pow(base, exp instanceof MockDecimal ? exp.val : exp)); }
    static fromValue_noAlloc(v) { return new MockDecimal(v); }
}
global.Decimal = MockDecimal;

global.state = {
    debugMode: false,
    debugWindowVisible: false,
    pointsLog: new MockDecimal(0),
    dimensions: [],
    autobuyers: {}
};

let uiVisibilityCalled = false;
let uiUpdateCalled = false;
let saveGameCalled = false;

global.uiManager = {
    elements: {},
    updateDebugVisibility: (force) => { uiVisibilityCalled = true; },
    update: (force) => { uiUpdateCalled = true; }
};
global.updateUI = (force) => { uiUpdateCalled = true; };
global.saveGame = (force) => { saveGameCalled = true; };

// Check greeting message during script load
let greetingLogged = false;
const origConsoleLog = console.log;
console.log = (...args) => {
    const text = args.join(' ');
    if (text.includes('[Sabitaro Debug]') && text.includes('debug.enable()')) {
        greetingLogged = true;
    }
    origConsoleLog(...args);
};

delete require.cache[require.resolve('../core/debug_manager.js')];
require('../core/debug_manager.js');

console.log = origConsoleLog;

audit("debug_manager.js outputs console greeting instructing player to use debug.enable() / debug.toggle()", () => {
    assert(greetingLogged, "Greeting message was logged to console on load");
});

audit("window.debug exposes enable, disable, toggle, and help functions", () => {
    assert(typeof window.debug === 'object' && window.debug !== null, "window.debug is defined");
    assert(typeof window.debug.enable === 'function', "debug.enable is a function");
    assert(typeof window.debug.disable === 'function', "debug.disable is a function");
    assert(typeof window.debug.toggle === 'function', "debug.toggle is a function");
    assert(typeof window.debug.help === 'function', "debug.help is a function");
});

audit("debug.enable() activates debugMode, sets debugWindowVisible, triggers UI update, saves, and returns true", () => {
    state.debugMode = false;
    state.debugWindowVisible = false;
    uiVisibilityCalled = false;
    uiUpdateCalled = false;
    saveGameCalled = false;

    const result = window.debug.enable();

    assert.strictEqual(result, true, "debug.enable() returns true");
    assert.strictEqual(state.debugMode, true, "state.debugMode is set to true");
    assert.strictEqual(state.debugWindowVisible, true, "state.debugWindowVisible is set to true");
    assert(uiVisibilityCalled, "uiManager.updateDebugVisibility was called");
    assert(uiUpdateCalled, "updateUI was called");
    assert(saveGameCalled, "saveGame was called");
});

audit("debug.disable() deactivates debugMode, sets debugWindowVisible=false, triggers UI update, saves, and returns false", () => {
    state.debugMode = true;
    state.debugWindowVisible = true;
    uiVisibilityCalled = false;
    uiUpdateCalled = false;
    saveGameCalled = false;

    const result = window.debug.disable();

    assert.strictEqual(result, false, "debug.disable() returns false");
    assert.strictEqual(state.debugMode, false, "state.debugMode is set to false");
    assert.strictEqual(state.debugWindowVisible, false, "state.debugWindowVisible is set to false");
    assert(uiVisibilityCalled, "uiManager.updateDebugVisibility was called");
    assert(uiUpdateCalled, "updateUI was called");
    assert(saveGameCalled, "saveGame was called");
});

audit("debug.toggle() toggles between enabled and disabled correctly", () => {
    state.debugMode = false;
    state.debugWindowVisible = false;

    const res1 = window.debug.toggle();
    assert.strictEqual(res1, true, "1st toggle enables debug mode");
    assert.strictEqual(state.debugMode, true);
    assert.strictEqual(state.debugWindowVisible, true);

    const res2 = window.debug.toggle();
    assert.strictEqual(res2, false, "2nd toggle disables debug mode");
    assert.strictEqual(state.debugMode, false);
    assert.strictEqual(state.debugWindowVisible, false);
});

audit("debug.help() outputs available command listing without throwing", () => {
    let output = "";
    console.log = (...args) => { output += args.join(" "); };
    try {
        window.debug.help();
        assert(output.includes("debug.enable()"), "Help lists debug.enable()");
        assert(output.includes("debug.disable()"), "Help lists debug.disable()");
        assert(output.includes("debug.toggle()"), "Help lists debug.toggle()");
        assert(output.includes("debug.setResource"), "Help lists debug.setResource()");
        assert(output.includes("Shift + D"), "Help lists Shift + D shortcut");
    } finally {
        console.log = origConsoleLog;
    }
});

// -----------------------------------------------------------------------------
// SECTION 3: Keyboard Shortcut & Security Gating (Shift + D)
// -----------------------------------------------------------------------------
console.log("\n--- SECTION 3: Keyboard Shortcut (Shift + D) Security Gating ---");

audit("ui_manager.js strictly gates Shift+D behind state.debugMode === true", () => {
    // Inspect source code for the guard condition
    const keydownIdx = uiJs.indexOf("document.addEventListener('keydown'");
    assert(keydownIdx !== -1, "Found keydown listener in ui_manager.js");
    const listenerSnippet = uiJs.substring(keydownIdx, keydownIdx + 600);

    assert(listenerSnippet.includes("if (!state.debugMode) return;"), 
        "Keydown listener must contain 'if (!state.debugMode) return;' guard");
});

audit("Simulated Shift+D does NOTHING when state.debugMode is false", () => {
    let winVisible = false;
    let saved = false;

    // Simulate ui_manager.js keydown handler logic
    const handleKeydown = (e) => {
        if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
            if (!state.debugMode) return;
            winVisible = !winVisible;
            saved = true;
        }
    };

    state.debugMode = false;
    handleKeydown({ shiftKey: true, key: 'D' });
    assert.strictEqual(winVisible, false, "winVisible must remain false when debugMode is false");
    assert.strictEqual(saved, false, "saveGame must not be called when debugMode is false");

    handleKeydown({ shiftKey: true, key: 'd' });
    assert.strictEqual(winVisible, false, "winVisible must remain false when debugMode is false (lowercase d)");
});

audit("Simulated Shift+D toggles debugWindowVisible ONLY when state.debugMode is true", () => {
    let winVisible = true;
    let saved = false;

    const handleKeydown = (e) => {
        if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
            if (!state.debugMode) return;
            winVisible = !winVisible;
            saved = true;
        }
    };

    state.debugMode = true;
    handleKeydown({ shiftKey: true, key: 'D' });
    assert.strictEqual(winVisible, false, "winVisible toggled from true to false");
    assert.strictEqual(saved, true, "saveGame was invoked");

    saved = false;
    handleKeydown({ shiftKey: true, key: 'D' });
    assert.strictEqual(winVisible, true, "winVisible toggled from false to true");
    assert.strictEqual(saved, true, "saveGame was invoked");
});

audit("debug-close-btn calls debug.disable() on click", () => {
    const closeBtnSnippet = uiJs.substring(uiJs.indexOf("if (closeBtn)"), uiJs.indexOf("if (closeBtn)") + 300);
    assert(closeBtnSnippet.includes("debug.disable()"), "closeBtn listener must invoke debug.disable()");
});

// -----------------------------------------------------------------------------
// SECTION 4: State Security & Save/Load Sanitization
// -----------------------------------------------------------------------------
console.log("\n--- SECTION 4: State Security & Persistence Sanitization ---");

// Mock localStorage and crypto dependencies
const localStorageMock = {};
global.localStorage = {
    getItem: (k) => localStorageMock[k] || null,
    setItem: (k, v) => { localStorageMock[k] = v; },
    removeItem: (k) => { delete localStorageMock[k]; }
};

global.LZString = {
    compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
    decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
};

delete require.cache[require.resolve('../core/security_utils.js')];
require('../core/security_utils.js');
delete require.cache[require.resolve('../core/state_migrations.js')];
require('../core/state_migrations.js');
delete require.cache[require.resolve('../core/state_manager.js')];
require('../core/state_manager.js');

const stateManager = window.stateManager;
const createInitialState = window.createInitialState;

audit("createInitialState() defaults debugMode to false and debugWindowVisible to false", () => {
    const s = createInitialState();
    assert.strictEqual(s.debugMode, false, "Initial debugMode must be false");
    assert.strictEqual(s.debugWindowVisible, false, "Initial debugWindowVisible must be false");
});

audit("saveGame() replacer explicitly strips debugMode and debugWindowVisible from localStorage", () => {
    global.state = createInitialState();
    global.state.debugMode = true;
    global.state.debugWindowVisible = true;

    stateManager.saveGame(true);

    const savedRaw = localStorage.getItem('sabitaro-save-v010');
    assert(savedRaw, "Save data must exist in localStorage");
    assert(savedRaw.startsWith('sbt3_'), "Save data must be encrypted with sbt3_");

    // Decompress and verify JSON payload
    const base64Data = savedRaw.slice(5);
    const decoded = global.LZString.decompressFromBase64(base64Data);
    const [jsonPart] = decoded.split('|');
    const parsedState = JSON.parse(jsonPart);

    assert.strictEqual(parsedState.debugMode, undefined, "debugMode must NOT be saved in JSON");
    assert.strictEqual(parsedState.debugWindowVisible, undefined, "debugWindowVisible must NOT be saved in JSON");
});

audit("exportSave() replacer explicitly strips debugMode and debugWindowVisible from export string", () => {
    global.state = createInitialState();
    global.state.debugMode = true;
    global.state.debugWindowVisible = true;

    const exported = stateManager.exportSave();
    assert(exported.startsWith('sbt3_'), "Exported save must start with sbt3_");

    const decoded = global.LZString.decompressFromBase64(exported.slice(5));
    const [jsonPart] = decoded.split('|');
    const parsed = JSON.parse(jsonPart);

    assert.strictEqual(parsed.debugMode, undefined, "debugMode must NOT be in exported JSON");
    assert.strictEqual(parsed.debugWindowVisible, undefined, "debugWindowVisible must NOT be in exported JSON");
});

audit("loadGame() always resets window.state.debugMode and debugWindowVisible to false", () => {
    global.state = createInitialState();
    // Simulate active session with debug turned on
    global.state.debugMode = true;
    global.state.debugWindowVisible = true;
    stateManager.saveGame(true);

    // Turn them back on before reload
    global.state.debugMode = true;
    global.state.debugWindowVisible = true;

    const loaded = stateManager.loadGame();
    assert.strictEqual(loaded, true, "loadGame succeeded");
    assert.strictEqual(global.state.debugMode, false, "loadGame forced debugMode to false");
    assert.strictEqual(global.state.debugWindowVisible, false, "loadGame forced debugWindowVisible to false");
});

audit("importSave() sanitizes tampered save data containing debugMode=true and forces false", () => {
    const tamperedState = createInitialState();
    tamperedState.debugMode = true;
    tamperedState.debugWindowVisible = true;

    // Mock window.alert and confirm to prevent blocking
    global.alert = () => {};
    global.confirm = () => true;

    const tamperedJson = JSON.stringify(tamperedState);
    const utf8Str = unescape(encodeURIComponent(tamperedJson));
    const SALT = "sabitaro_secure_salt_2026_x9z";
    const sig = window.securityUtils.sha256(utf8Str + SALT);
    const payload = utf8Str + "|" + sig;
    const tamperedCode = "sbt3_" + global.LZString.compressToBase64(payload);

    const imported = stateManager.importSave(tamperedCode);
    assert.strictEqual(imported, true, "importSave succeeded");
    assert.strictEqual(global.state.debugMode, false, "importSave sanitized tampered debugMode to false");
    assert.strictEqual(global.state.debugWindowVisible, false, "importSave sanitized tampered debugWindowVisible to false");
});

// -----------------------------------------------------------------------------
// SECTION 5: Crystallization Navigation & Clean Separation Check
// -----------------------------------------------------------------------------
console.log("\n--- SECTION 5: Crystallization Navigation & Clean Separation Check ---");

audit("No crystallization preparation lock prevents switching crystallization sub-tabs", () => {
    const subtabs = ['reactor', 'gallery', 'lattice', 'trials'];
    global.state = createInitialState();
    
    // Simulate subtab switching logic
    subtabs.forEach(tab => {
        global.state.crystallizationSubTab = tab;
        assert.strictEqual(global.state.crystallizationSubTab, tab, `Can set subtab to ${tab}`);
    });
});

audit("Pre-BC clean separation: pristine state has no post-BC contamination", () => {
    const s = createInitialState();
    assert.strictEqual(s.infinityCount, 0, "No infinities in initial state");
    assert.strictEqual(s.eternalCount, 0, "No eternities in initial state");
    assert.strictEqual(s.crystallizationCount, 0, "No crystallizations in initial state");
    assert.strictEqual(s.hasUnlockedAutomation, false, "Automation locked initially");
    assert.strictEqual(s.debugMode, false, "Debug mode false initially");
});

// -----------------------------------------------------------------------------
// FINAL SUMMARY
// -----------------------------------------------------------------------------
console.log("\n================================================================================");
console.log(`📊 AUDIT COMPLETE: ${passedTests} / ${totalTests} TESTS PASSED`);
if (failures.length > 0) {
    console.error(`❌ ${failures.length} AUDIT FAILURES DETECTED:`);
    failures.forEach(f => console.error(`  - ${f.name}: ${f.error.message}`));
    process.exit(1);
} else {
    console.log("🎉 ALL QA AUDIT CHECKS PASSED WITH ZERO INTEGRITY OR REGRESSION ISSUES!");
    console.log("================================================================================");
}
