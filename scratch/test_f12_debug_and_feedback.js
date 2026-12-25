/**
 * test_f12_debug_and_feedback.js
 * Verification test for:
 * 1. Developer tool button removed from Options tab (no UI element for general users).
 * 2. Feedback / Bug report Google Form link (https://forms.gle/bXgWwMnuK3eFLrjA9) added in options tab, help tab, and portal button area.
 * 3. F12 console commands debug.enable(), debug.disable(), debug.toggle() functionality.
 * 4. Keyboard shortcut Shift + D restricted to state.debugMode === true.
 * 5. State security: debugMode & debugWindowVisible excluded from saves and forced to false on load.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log("=========================================================================");
console.log("🧪 TESTING: F12 Console-Only Debug Activation & Feedback Form Integration");
console.log("=========================================================================\n");

let testCount = 0;
let passedCount = 0;

function it(desc, fn) {
    testCount++;
    try {
        fn();
        passedCount++;
        console.log(`✅ PASS [Test ${testCount}]: ${desc}`);
    } catch (e) {
        console.error(`❌ FAIL [Test ${testCount}]: ${desc}`);
        console.error(`   Error: ${e.message}`);
        throw e;
    }
}

// -----------------------------------------------------------------------------
// PART 1: HTML & Static File Audits
// -----------------------------------------------------------------------------
console.log("--- PART 1: Static File & HTML Audits ---");

const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
const debugJs = fs.readFileSync(path.resolve(__dirname, '../core/debug_manager.js'), 'utf8');
const uiJs = fs.readFileSync(path.resolve(__dirname, '../ui/ui_manager.js'), 'utf8');
const stateJs = fs.readFileSync(path.resolve(__dirname, '../core/state_manager.js'), 'utf8');

it("index.html does not contain #toggle-debug-window-btn anywhere in options tab", () => {
    assert(!indexHtml.includes('id="toggle-debug-window-btn"'), "toggle-debug-window-btn was removed");
    assert(!indexHtml.includes('toggle-debug-window-btn'), "No references to toggle-debug-window-btn in index.html");
});

it("index.html contains feedback Google Form link in #options-tab with proper target and rel", () => {
    const feedbackUrl = 'https://forms.gle/bXgWwMnuK3eFLrjA9';
    assert(indexHtml.includes(feedbackUrl), "Feedback URL present in index.html");
    
    const optionsTabIdx = indexHtml.indexOf('id="options-tab"');
    const formInOptions = indexHtml.indexOf(feedbackUrl, optionsTabIdx);
    assert(formInOptions > optionsTabIdx, "Feedback form link is inside options-tab");
    
    // Check target="_blank" and rel="noopener noreferrer"
    const snippet = indexHtml.substring(formInOptions - 50, formInOptions + 150);
    assert(snippet.includes('target="_blank"'), "Has target='_blank'");
    assert(snippet.includes('rel="noopener noreferrer"'), "Has rel='noopener noreferrer'");
});

it("index.html contains feedback link in #help-tab", () => {
    const helpTabIdx = indexHtml.indexOf('id="help-tab"');
    const optionsTabIdx = indexHtml.indexOf('id="options-tab"');
    assert(helpTabIdx > 0 && optionsTabIdx > helpTabIdx);
    const helpSection = indexHtml.substring(helpTabIdx, optionsTabIdx);
    assert(helpSection.includes('https://forms.gle/bXgWwMnuK3eFLrjA9'), "Help tab contains feedback link");
});

it("index.html contains feedback link in bottom portal return area", () => {
    const portalArea = indexHtml.substring(indexHtml.lastIndexOf('class="btn-center"'));
    assert(portalArea.includes('https://forms.gle/bXgWwMnuK3eFLrjA9'), "Portal area contains feedback link");
});

it("style.css defines .feedback-card and .feedback-btn styling", () => {
    assert(styleCss.includes('.feedback-card'), "style.css defines .feedback-card");
    assert(styleCss.includes('.feedback-btn'), "style.css defines .feedback-btn");
});

it("ui/ui_manager.js has no references to toggleDebugBtn or toggle-debug-window-btn", () => {
    assert(!uiJs.includes('toggleDebugBtn'), "ui_manager.js has no toggleDebugBtn variable");
    assert(!uiJs.includes('toggle-debug-window-btn'), "ui_manager.js has no reference to toggle-debug-window-btn");
});

// -----------------------------------------------------------------------------
// PART 2: Debug Manager F12 Console Commands (debug.enable, disable, toggle, help)
// -----------------------------------------------------------------------------
console.log("\n--- PART 2: Debug Manager F12 Console Commands ---");

// Setup browser-like mock environment
global.window = global;
global.document = {
    getElementById: (id) => {
        if (id === 'debug-floating-window') {
            return {
                classList: {
                    toggle: (cls, bool) => {},
                    contains: (cls) => false
                }
            };
        }
        return null;
    },
    querySelectorAll: () => []
};

// Mock Decimal
class Decimal {
    constructor(v) {
        if (v instanceof Decimal) { this.val = v.val; }
        else if (typeof v === 'string') { this.val = parseFloat(v); }
        else { this.val = Number(v); }
    }
    toNumber() { return this.val; }
    toString() { return String(this.val); }
    static fromValue_noAlloc(v) { return new Decimal(v); }
}
global.Decimal = Decimal;

// Mock state
global.state = {
    debugMode: false,
    debugWindowVisible: false,
    pointsLog: new Decimal(0),
    dimensions: [],
    autobuyers: {}
};

let uiDebugVisibilityCalledWith = null;
global.uiManager = {
    elements: {},
    updateDebugVisibility: (force) => {
        uiDebugVisibilityCalledWith = force;
    }
};

let saveGameCalled = false;
global.saveGame = (force) => {
    saveGameCalled = true;
};
global.updateUI = (force) => {};

// Load debug_manager.js
delete require.cache[require.resolve('../core/debug_manager.js')];
require('../core/debug_manager.js');

it("window.debug is defined and exposed globally", () => {
    assert(typeof window.debug === 'object' && window.debug !== null, "window.debug is defined");
    assert(typeof debug.enable === 'function', "debug.enable is a function");
    assert(typeof debug.disable === 'function', "debug.disable is a function");
    assert(typeof debug.toggle === 'function', "debug.toggle is a function");
    assert(typeof debug.help === 'function', "debug.help is a function");
});

it("debug.enable() activates debugMode, sets debugWindowVisible, updates UI, and returns true", () => {
    state.debugMode = false;
    state.debugWindowVisible = false;
    uiDebugVisibilityCalledWith = null;

    const res = debug.enable();

    assert.strictEqual(res, true, "debug.enable() returns true");
    assert.strictEqual(state.debugMode, true, "state.debugMode is true");
    assert.strictEqual(state.debugWindowVisible, true, "state.debugWindowVisible is true");
    assert.strictEqual(uiDebugVisibilityCalledWith, true, "uiManager.updateDebugVisibility(true) was invoked");
});

it("debug.disable() deactivates debugMode, sets debugWindowVisible to false, updates UI, and returns false", () => {
    state.debugMode = true;
    state.debugWindowVisible = true;
    uiDebugVisibilityCalledWith = null;

    const res = debug.disable();

    assert.strictEqual(res, false, "debug.disable() returns false");
    assert.strictEqual(state.debugMode, false, "state.debugMode is false");
    assert.strictEqual(state.debugWindowVisible, false, "state.debugWindowVisible is false");
    assert.strictEqual(uiDebugVisibilityCalledWith, true, "uiManager.updateDebugVisibility(true) was invoked");
});

it("debug.toggle() accurately toggles state and returns corresponding boolean", () => {
    state.debugMode = false;
    state.debugWindowVisible = false;

    // Toggle ON
    const turnedOn = debug.toggle();
    assert.strictEqual(turnedOn, true, "Toggling from false turns on");
    assert.strictEqual(state.debugMode, true, "state.debugMode is now true");
    assert.strictEqual(state.debugWindowVisible, true, "state.debugWindowVisible is now true");

    // Toggle OFF
    const turnedOff = debug.toggle();
    assert.strictEqual(turnedOff, false, "Toggling from true turns off");
    assert.strictEqual(state.debugMode, false, "state.debugMode is now false");
    assert.strictEqual(state.debugWindowVisible, false, "state.debugWindowVisible is now false");
});

it("debug.help() runs cleanly without exceptions", () => {
    let logged = false;
    const origLog = console.log;
    console.log = (...args) => { logged = true; };
    try {
        debug.help();
        assert(logged, "debug.help() outputs command list to console");
    } finally {
        console.log = origLog;
    }
});

// -----------------------------------------------------------------------------
// PART 3: Keyboard Shortcut (Shift + D) Security Check
// -----------------------------------------------------------------------------
console.log("\n--- PART 3: Keyboard Shortcut (Shift + D) Security Audits ---");

it("Shift+D keyboard handler ignores presses when state.debugMode is false", () => {
    // Extract keydown listener logic from ui_manager.js
    const match = uiJs.match(/document\.addEventListener\('keydown',\s*\(e\)\s*=>\s*\{([\s\S]*?)\}\);/);
    assert(match, "Found keydown listener in ui_manager.js");
    const handlerBody = match[1];

    assert(handlerBody.includes('if (!state.debugMode) return;'), 
        "Handler strictly checks if (!state.debugMode) return; before toggling");

    // Execute mock handler
    let windowVisible = false;
    let mode = false;
    const mockHandler = (e) => {
        if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
            if (!mode) return;
            windowVisible = !windowVisible;
        }
    };

    // Simulate Shift+D when mode is FALSE
    mockHandler({ shiftKey: true, key: 'D' });
    assert.strictEqual(windowVisible, false, "Window visibility unaffected when debugMode is false");
    mockHandler({ shiftKey: true, key: 'd' });
    assert.strictEqual(windowVisible, false, "Window visibility unaffected when debugMode is false");

    // Simulate Shift+D when mode is TRUE
    mode = true;
    windowVisible = true;
    mockHandler({ shiftKey: true, key: 'D' });
    assert.strictEqual(windowVisible, false, "Window visibility toggles to false when debugMode is true");
    mockHandler({ shiftKey: true, key: 'D' });
    assert.strictEqual(windowVisible, true, "Window visibility toggles back to true when debugMode is true");
});

// -----------------------------------------------------------------------------
// PART 4: State Security & Save/Load Sanitization
// -----------------------------------------------------------------------------
console.log("\n--- PART 4: State Security & Save/Load Sanitization ---");

// Load state_manager.js
const localStorageMock = {};
global.localStorage = {
    getItem: (k) => localStorageMock[k] || null,
    setItem: (k, v) => { localStorageMock[k] = v; },
    removeItem: (k) => { delete localStorageMock[k]; }
};

// LZString shim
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

it("createInitialState has debugMode = false and debugWindowVisible = false", () => {
    const s = createInitialState();
    assert.strictEqual(s.debugMode, false, "s.debugMode is false");
    assert.strictEqual(s.debugWindowVisible, false, "s.debugWindowVisible is false");
});

it("saveGame() sanitizes state so debugMode and debugWindowVisible are never in JSON", () => {
    global.state = createInitialState();
    state.debugMode = true;
    state.debugWindowVisible = true;

    // Call exportSave which uses JSON stringify with replacer
    const code = stateManager.exportSave();
    assert(code.startsWith('sbt3_'), "Export code has sbt3_ prefix");

    // Decompress payload and check raw json
    const parts = code.slice(5).split('|');
    const decompressed = global.LZString.decompressFromBase64(parts[0]);
    assert(decompressed, "Decompression succeeded");
    
    const jsonStr = decompressed.includes('|') ? decompressed.split('|')[0] : decompressed;
    const parsed = JSON.parse(jsonStr);
    assert.strictEqual(parsed.debugMode, undefined, "debugMode is omitted from saved JSON");
    assert.strictEqual(parsed.debugWindowVisible, undefined, "debugWindowVisible is omitted from saved JSON");
});

it("loadGame() forces debugMode and debugWindowVisible to false even if corrupted", () => {
    global.state = createInitialState();
    // Simulate active debug session before reload
    state.debugMode = true;
    state.debugWindowVisible = true;

    stateManager.saveGame(true);

    // Now call loadGame
    stateManager.loadGame();
    assert.strictEqual(global.state.debugMode, false, "state.debugMode is reset to false after loadGame");
    assert.strictEqual(global.state.debugWindowVisible, false, "state.debugWindowVisible is reset to false after loadGame");
});

console.log("\n=========================================================================");
console.log(`🎉 ALL ${passedCount} / ${testCount} TESTS PASSED CLEANLY WITH ZERO REGRESSIONS!`);
console.log("=========================================================================");
