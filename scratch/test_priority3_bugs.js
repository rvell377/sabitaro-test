// test_priority3_bugs.js
// Verification suite for BUG_REPORTS.md Priority 3 (⑩ ~ ⑭)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let passCount = 0;
let failCount = 0;

function assert(condition, testName, details = '') {
    if (condition) {
        console.log(`  [PASS] ${testName}`);
        passCount++;
    } else {
        console.error(`  [FAIL] ${testName}: ${details}`);
        failCount++;
    }
}

console.log('=== Starting Priority 3 Bug Verification ===\n');

// 1. Test ⑩: Gallery pedestal hover & differential DOM update
console.log('[Test ⑩: Gallery Pedestal Hover & Differential Update]');
const styleCss = fs.readFileSync('style.css', 'utf8');
const pedestalHoverBlock = styleCss.slice(styleCss.indexOf('.gallery-pedestal-card:hover'), styleCss.indexOf('.gallery-pedestal-card:hover') + 300);
assert(!pedestalHoverBlock.includes('translateY'), 'style.css: translateY removed from .gallery-pedestal-card:hover');
assert(pedestalHoverBlock.includes('box-shadow'), 'style.css: box-shadow retained for hover glow');

const uiCrystJs = fs.readFileSync('ui/ui_crystallization.js', 'utf8');
assert(uiCrystJs.includes('if (slotsContainer.innerHTML !== slotsHTML)'), 'ui_crystallization.js: slotsContainer uses differential innerHTML');
assert(uiCrystJs.includes('if (synergiesContainer.innerHTML !== synHTML)'), 'ui_crystallization.js: synergiesContainer uses differential innerHTML');
assert(uiCrystJs.includes('if (catalogContainer.innerHTML !== catalogHTML)'), 'ui_crystallization.js: catalogContainer uses differential innerHTML');
assert(uiCrystJs.includes('if (buffsContainer.innerHTML !== buffsHTML)'), 'ui_crystallization.js: buffsContainer uses differential innerHTML');

// 2. Test ⑪: Responsive top-controls
console.log('\n[Test ⑪: Responsive Top Controls]');
const indexHtml = fs.readFileSync('index.html', 'utf8');
assert(!indexHtml.includes('grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 1.5rem;'), 'index.html: rigid inline grid style removed from top-controls');
assert(styleCss.includes('grid-template-columns: repeat(auto-fit, minmax('), 'style.css: top-controls uses responsive auto-fit grid');
const modernTopControls = styleCss.slice(styleCss.indexOf('body.ui-mode-modern .top-controls'), styleCss.indexOf('body.ui-mode-modern .top-controls') + 250);
assert(modernTopControls.includes('max-width: 100%'), 'style.css: modern mode top-controls expanded to max-width 100%');

// 3. Test ⑫: Dimension autobuyer single vs max mode
console.log('\n[Test ⑫: Autobuyer Dimension Mode (Single vs Max)]');
const stateManagerJs = fs.readFileSync('core/state_manager.js', 'utf8');
assert(stateManagerJs.includes('dimBuyMode: "max"'), 'state_manager.js: initialState has dimBuyMode');
assert(stateManagerJs.includes('loaded.autobuyers.dimBuyMode = "max"'), 'state_manager.js: load fallback ensures dimBuyMode');

const autobuyerLogicJs = fs.readFileSync('logic/autobuyer_logic.js', 'utf8');
assert(autobuyerLogicJs.includes("(dimMode === 'single') ? 1 : 'max'"), 'autobuyer_logic.js: respects dimMode single vs max when instant');

const uiTemplatesJs = fs.readFileSync('ui/ui_templates.js', 'utf8');
assert(uiTemplatesJs.includes('toggle-dim-buy-mode-btn'), 'ui_templates.js: global dimBuyMode toggle button rendered');
assert(uiTemplatesJs.includes('toggle-dim-mode-'), 'ui_templates.js: per-dimension dimMode toggle button rendered');

// 4. Test ⑬: Debug Stat Editor enhancements
console.log('\n[Test ⑬: Debug Stat Editor Labels, Categories, Units]');
const uiManagerJs = fs.readFileSync('ui/ui_manager.js', 'utf8');
assert(uiManagerJs.includes("unit: '回'") && uiManagerJs.includes("category: '基本統計'"), 'ui_manager.js: DEBUG_STAT_FIELDS has categories and units');
assert(uiManagerJs.includes('crystalResetCount') && uiManagerJs.includes('supersaturation'), 'ui_manager.js: DEBUG_STAT_FIELDS includes crystallization stats');
assert(uiManagerJs.includes('📁 ${catName}'), 'ui_manager.js: generateDebugStatEditor groups fields by category');

const debugManagerJs = fs.readFileSync('core/debug_manager.js', 'utf8');
assert(debugManagerJs.includes('crystalResetCount: { integer: true, min: 0 }'), 'debug_manager.js: EDITABLE_STATS includes crystalResetCount');
assert(debugManagerJs.includes('supersaturation: { integer: false, min: 0 }'), 'debug_manager.js: EDITABLE_STATS includes supersaturation');

// 5. Test ⑭: Debug floating window dimensions & resize
console.log('\n[Test ⑭: Debug Floating Window Dimensions & Resize]');
const debugWindowBlock = styleCss.slice(styleCss.indexOf('#debug-floating-window {'), styleCss.indexOf('#debug-floating-window {') + 350);
assert(debugWindowBlock.includes('height: min(720px, 85vh);'), 'style.css: debug window height set to min(720px, 85vh)');
assert(debugWindowBlock.includes('resize: both;'), 'style.css: debug window supports resize: both');

// 6. Test Logic Simulation: State Manager & Autobuyer
console.log('\n[Logic Simulation: State & Autobuyer]');
const sandbox = {
    console: console,
    Math: Math,
    Date: Date,
    JSON: JSON,
    Number: Number,
    String: String,
    Boolean: Boolean,
    Object: Object,
    Array: Array
};
sandbox.window = sandbox;
vm.createContext(sandbox);

// Load Decimal
const breakEternityJs = fs.readFileSync('break_eternity.js', 'utf8');
vm.runInContext(breakEternityJs, sandbox);
sandbox.Decimal = sandbox.Decimal || sandbox.window.Decimal;

// Mock GAME_DATA & Calc
sandbox.GAME_DATA = {
    challenges: [{ id: 1 }, { id: 3 }, { id: 4 }, { id: 9 }],
    upgrades: [],
    achievements: []
};
sandbox.Calc = {
    getChallengeReward: (id) => (id === 4 ? 'max' : 1.0)
};
sandbox.Shop = {
    purchases: [],
    buyDimension: function(dimIdx, qty) {
        this.purchases.push({ dimIdx, qty });
    }
};

// Load state_manager
vm.runInContext(stateManagerJs, sandbox);
const initialState = sandbox.createInitialState ? sandbox.createInitialState() : sandbox.window.createInitialState();
assert(initialState.autobuyers.dimBuyMode === 'max', 'State Manager: initialState.autobuyers.dimBuyMode is max');

// Simulate autobuyer with single vs max
vm.runInContext(autobuyerLogicJs, sandbox);
const autoRunner = sandbox.Auto || sandbox.window.Auto;
sandbox.state = initialState;
sandbox.state.debugMode = false;
sandbox.state.infinityCount = 1;
sandbox.state.autobuyers.d1 = true;
sandbox.state.challengeLevels = { 4: 1 }; // unlocks d1 instant
sandbox.state.pointsLog = new sandbox.Decimal(100);

// Test 1: dimBuyMode = 'max'
sandbox.Shop.purchases = [];
autoRunner.autobuyerLastRuns = {};
autoRunner.runAutobuyers();
assert(sandbox.Shop.purchases.length > 0 && sandbox.Shop.purchases[0].qty === 'max', 'Autobuyer: buys max when dimBuyMode is max');

// Test 2: dimBuyMode = 'single'
sandbox.state.autobuyers.dimBuyMode = 'single';
sandbox.Shop.purchases = [];
autoRunner.autobuyerLastRuns = {};
autoRunner.runAutobuyers();
assert(sandbox.Shop.purchases.length > 0 && sandbox.Shop.purchases[0].qty === 1, 'Autobuyer: buys 1 when dimBuyMode is single');

console.log(`\n========================================`);
console.log(`Verification Complete: ${passCount} Passed, ${failCount} Failed`);
console.log(`========================================\n`);

if (failCount > 0) process.exit(1);
