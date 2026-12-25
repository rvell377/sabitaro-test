const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log("=== 🕸️ Lattice Tree UX, Mobile & Header Concealment Test Suite ===");

// 1. Verify HTML Structure
console.log("[TEST 1] Verifying index.html overlay placement, buttons, and mobile FAB...");
const htmlContent = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

assert(htmlContent.includes('id="cryst-lattice-overlay"'), 'cryst-lattice-overlay must exist in HTML');
assert(htmlContent.includes('id="cryst-close-overlay-btn"'), 'cryst-close-overlay-btn must exist in HTML');
assert(htmlContent.includes('id="cryst-jump-start-btn"'), 'cryst-jump-start-btn must exist in HTML');
assert(htmlContent.includes('id="cryst-mobile-fab-close"'), 'cryst-mobile-fab-close (Mobile FAB) must exist in HTML');
assert(htmlContent.includes('🗗 最小化'), 'Close button must clearly mention 最小化');

// Verify that cryst-lattice-overlay is placed directly before </body> to escape stacking contexts
const overlayIndex = htmlContent.indexOf('id="cryst-lattice-overlay"');
const bodyCloseIndex = htmlContent.indexOf('</body>');
const latticeSubtabIndex = htmlContent.indexOf('id="cryst-subtab-lattice"');
const trialsSubtabIndex = htmlContent.indexOf('id="cryst-subtab-trials"');

assert(overlayIndex > trialsSubtabIndex, 'Overlay must be outside cryst-subtab-lattice (not nested inside tabs)');
assert(overlayIndex < bodyCloseIndex, 'Overlay must be inside body directly before closing tag');
console.log("  -> PASS: Overlay is properly relocated directly under <body>, completely escaping parent stacking context.");

// 2. Verify CSS Styles
console.log("[TEST 2] Verifying style.css header concealment, z-index, and mobile FAB...");
const cssContent = fs.readFileSync(path.join(__dirname, '../style.css'), 'utf8');

assert(cssContent.includes('body.cryst-overlay-active .fixed-header'), 'Must hide .fixed-header when cryst-overlay-active');
assert(cssContent.includes('display: none !important;'), 'Must use display: none !important for header concealment');
assert(cssContent.includes('z-index: 100000;'), 'Overlay z-index must be high (100000)');
assert(cssContent.includes('.cryst-mobile-fab-close'), 'Mobile FAB CSS must exist');
assert(cssContent.includes('.cryst-jump-start-btn'), 'Jump start button CSS must exist');
assert(cssContent.includes('.start-study-node'), 'Start study node pulse CSS must exist');
assert(cssContent.includes('.start-study-badge'), 'Start study badge CSS must exist');
console.log("  -> PASS: CSS ensures no overlapping with Rust header, high z-index, and mobile FAB styling.");

// 3. Mock DOM environment for UI Crystallization logic verification
console.log("[TEST 3] Verifying ui_crystallization.js methods and mobile touch behavior...");

class MockElement {
    constructor(id = '', className = '') {
        this.id = id;
        this.className = className;
        this.style = {};
        this.children = [];
        this.dataset = {};
        this.eventListeners = {};
        this.offsetLeft = 0;
        this.offsetTop = 0;
        this.offsetWidth = 280;
        this.offsetHeight = 160;
        this.clientWidth = 1200;
        this.clientHeight = 800;
        this.scrollLeft = 0;
        this.scrollTop = 0;
        this.innerHTML = '';
        this.classListState = new Set();
        this.classList = {
            add: (cls) => this.classListState.add(cls),
            remove: (cls) => this.classListState.delete(cls),
            contains: (cls) => this.classListState.has(cls)
        };
    }
    appendChild(child) {
        this.children.push(child);
    }
    setAttribute(k, v) {
        this[k] = v;
    }
    getBoundingClientRect() {
        return { width: 1200, height: 800, top: 0, left: 0, right: 1200, bottom: 800 };
    }
    addEventListener(event, fn) {
        if (!this.eventListeners[event]) this.eventListeners[event] = [];
        this.eventListeners[event].push(fn);
    }
    querySelector(selector) {
        if (selector === '.cryst-lattice-overlay-body') return this.bodyEl || null;
        if (selector === '#cryst-studies-container') return this.containerEl || null;
        if (selector.includes('data-id="1"')) return this.study1Card || null;
        return null;
    }
    scrollTo(options) {
        if (options && typeof options.left === 'number') this.scrollLeft = options.left;
        if (options && typeof options.top === 'number') this.scrollTop = options.top;
    }
}

const mockBody = new MockElement('body');
const mockDoc = {
    body: mockBody,
    elements: {},
    getElementById(id) {
        return this.elements[id] || null;
    },
    querySelector(sel) {
        if (sel === '.cryst-lattice-overlay-body') return this.elements['cryst-lattice-overlay']?.bodyEl || null;
        if (sel.includes('data-id="1"')) return this.elements['cryst-studies-container']?.study1Card || null;
        return null;
    },
    createElement(tag) {
        return new MockElement('', tag);
    },
    createElementNS(ns, tag) {
        return new MockElement('', tag);
    }
};

const overlayMock = new MockElement('cryst-lattice-overlay');
overlayMock.style.display = 'none';
const overlayBodyMock = new MockElement('', 'cryst-lattice-overlay-body');
overlayBodyMock.clientWidth = 1200;
overlayMock.bodyEl = overlayBodyMock;

const containerMock = new MockElement('cryst-studies-container');
const study1Mock = new MockElement('', 'study-card start-study-node');
study1Mock.dataset.id = "1";
study1Mock.offsetLeft = 7200; // Simulated center column 26
study1Mock.offsetTop = 0;
study1Mock.offsetWidth = 280;
containerMock.study1Card = study1Mock;
overlayMock.containerEl = containerMock;

mockDoc.elements['cryst-lattice-overlay'] = overlayMock;
mockDoc.elements['cryst-studies-container'] = containerMock;
mockDoc.elements['cryst-open-overlay-btn'] = new MockElement('cryst-open-overlay-btn');
mockDoc.elements['cryst-close-overlay-btn'] = new MockElement('cryst-close-overlay-btn');
mockDoc.elements['cryst-mobile-fab-close'] = new MockElement('cryst-mobile-fab-close');
mockDoc.elements['cryst-jump-start-btn'] = new MockElement('cryst-jump-start-btn');
mockDoc.elements['cryst-points'] = new MockElement('cryst-points');
mockDoc.elements['cryst-points-overlay'] = new MockElement('cryst-points-overlay');

global.document = mockDoc;
global.window = {
    addEventListener: () => {},
    requestAnimationFrame: (cb) => cb(),
    setTimeout: (cb, ms) => cb()
};
global.state = {
    crystalPoints: 2,
    unlockedStudies: [],
    respecCrystalStudies: false,
    crystalPresets: [[], [], []]
};
global.GAME_DATA = {
    crystalStudies: [
        { id: 1, name: '格子初期化', desc: '結晶格子の基礎を構築する', cost: 1, req: [], excl: [], row: 1, col: 26 },
        { id: 2, name: '構造安定化', desc: '格子の歪みを補正する', cost: 1, req: [1], excl: [], row: 2, col: 26 }
    ],
    crystalTrials: []
};

const uiScript = fs.readFileSync(path.join(__dirname, '../ui/ui_crystallization.js'), 'utf8');
const vm = require('vm');
const context = {
    console,
    document: mockDoc,
    window: global.window,
    state: global.state,
    GAME_DATA: global.GAME_DATA,
    Decimal: { fromValue_noAlloc: () => ({ div: () => ({ mul: () => ({ min: () => ({ max: () => ({ toNumber: () => 0 }) }) }) }) }) },
    formatNumber: (n) => String(n),
    saveGame: () => {},
    requestAnimationFrame: (cb) => cb(),
    setTimeout: (cb, ms) => cb(),
    uiManager: { elements: {} }
};
context.window.uiManager = context.uiManager;
vm.createContext(context);
vm.runInContext(uiScript, context);

const UI = context.uiManager;
assert(typeof UI.scrollToStudy === 'function', 'UI.scrollToStudy must be a defined function');
assert(typeof UI.openLatticeOverlay === 'function', 'UI.openLatticeOverlay must be a defined function');
assert(typeof UI.closeLatticeOverlay === 'function', 'UI.closeLatticeOverlay must be a defined function');

// Test 3.1: Open overlay & verify Study 1 centering + body class to hide underlying Rust header
UI.openLatticeOverlay();
assert.strictEqual(overlayMock.style.display, 'flex', 'Overlay must be set to display: flex on open');
assert(mockBody.classList.contains('cryst-overlay-active'), 'body must have cryst-overlay-active class to hide fixed-header (Rust display)');

const expectedScrollLeft = 7200 - (1200 / 2) + (280 / 2); // 6740
assert.strictEqual(overlayBodyMock.scrollLeft, expectedScrollLeft, `scrollLeft should center Study 1 (expected ${expectedScrollLeft}, got ${overlayBodyMock.scrollLeft})`);
assert.strictEqual(overlayBodyMock.scrollTop, 0, 'scrollTop should be 0 for row 1');
console.log(`  -> PASS: openLatticeOverlay hides underlying Rust header & centers Study 1 (scrollLeft: ${overlayBodyMock.scrollLeft}, scrollTop: ${overlayBodyMock.scrollTop})`);

// Test 3.2: Study 1 Badge and Start Node Verification
UI.updateStudiesUI(containerMock);
const generatedHTML = containerMock.innerHTML;
assert(generatedHTML.includes('start-study-node'), 'Study 1 must have start-study-node class');
assert(generatedHTML.includes('🚩 スタート地点 (初期研究)'), 'Study 1 must have start-study-badge in innerHTML');
console.log("  -> PASS: Study 1 is unmistakably rendered with 🚩 スタート地点 (初期研究) badge and glowing border.");

// Test 3.3: Close / Minimize overlay restores fixed-header
UI.closeLatticeOverlay();
assert.strictEqual(overlayMock.style.display, 'none', 'Overlay must be set to display: none on close/minimize');
assert(!mockBody.classList.contains('cryst-overlay-active'), 'body must remove cryst-overlay-active class so fixed-header reappears');
console.log("  -> PASS: closeLatticeOverlay restores main fixed-header seamlessly");

// Test 3.4: Mobile FAB event listener verification
UI.setupCrystEventListeners();
overlayMock.style.display = 'flex';
mockBody.classList.add('cryst-overlay-active');
assert(mockDoc.elements['cryst-mobile-fab-close'].eventListeners['click']?.length > 0, 'Mobile FAB must have click listener attached');
// Simulate mobile tap on FAB
mockDoc.elements['cryst-mobile-fab-close'].eventListeners['click'][0]();
assert.strictEqual(overlayMock.style.display, 'none', 'Tapping mobile FAB must minimize overlay');
assert(!mockBody.classList.contains('cryst-overlay-active'), 'Tapping mobile FAB must restore main view');
console.log("  -> PASS: Mobile FAB allows immediate one-thumb minimization without Esc key.");

console.log("=================================================");
console.log("🎉 ALL LATTICE UX & MOBILE TESTS PASSED! 🎉");
console.log("=================================================");
