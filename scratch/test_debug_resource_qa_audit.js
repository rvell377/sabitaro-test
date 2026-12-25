/**
 * scratch/test_debug_resource_qa_audit.js
 * 
 * =========================================================================
 * INDEPENDENT QA & CODE INTEGRITY AUDIT SUITE
 * Feature: Debug Tab All-Tier Resource Editing (Permanent & In-Depth Inspection)
 * =========================================================================
 * 
 * Verifies:
 * 1. Source Code & Static File Completeness (debug_manager, ui_manager, index.html, style.css)
 * 2. 4-Tier Resource Catalog Completeness & Metadata (T1 Normal, T2 Infinity, T3 Cryst, T4 Permanent)
 * 3. Parser & Formatter Rigor (Decimals, exponents, powers, integers, floats, booleans)
 * 4. All Resource Setters across Tiers 1-4 with immediate save triggers
 * 5. Batch Resource Application Engine (applyAllResources)
 * 6. Save Integrity: SBT3 Encryption format, LZString compression, SHA-256 + Salt signature
 * 7. Permanent Save Roundtrip: Complete state recovery on loadGame()
 * 8. UI Generation, Badges, Labels, Reset Notes, and Filter Controls
 * 9. Clean Separation Policy & Crystallization Subtab Navigation Lock Removal
 * 10. Zero Regression Across All Existing Test Suites
 */

const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { execSync } = require('child_process');
const Decimal = require('../break_eternity.js');

// Global mock setup
global.window = global;
global.Decimal = Decimal;
global.NUMBER_LIMIT_LOG = 308.25471555991675;

global.decGt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gt(db);
};
global.decGte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gte(db);
};
global.decLt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lt(db);
};
global.decLte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lte(db);
};

const mockLocalStorage = {};
global.localStorage = {
    getItem: (k) => (mockLocalStorage.hasOwnProperty(k) ? mockLocalStorage[k] : null),
    setItem: (k, v) => { mockLocalStorage[k] = String(v); },
    removeItem: (k) => { delete mockLocalStorage[k]; },
    clear: () => { Object.keys(mockLocalStorage).forEach(k => delete mockLocalStorage[k]); }
};

const mockElements = {};
class MockElement {
    constructor(id) {
        this.id = id;
        this.style = {};
        this._classes = new Set();
        this.value = '';
        this.innerText = '';
        this.innerHTML = '';
        this.textContent = '';
        this.children = [];
        this._eventListeners = {};
    }
    get classList() {
        const self = this;
        return {
            add: (c) => self._classes.add(c),
            remove: (c) => self._classes.delete(c),
            contains: (c) => self._classes.has(c),
            toggle: (c, force) => {
                if (force === undefined) {
                    if (self._classes.has(c)) { self._classes.delete(c); return false; }
                    else { self._classes.add(c); return true; }
                } else if (force) {
                    self._classes.add(c); return true;
                } else {
                    self._classes.delete(c); return false;
                }
            }
        };
    }
    setAttribute(k, v) { this[k] = v; }
    getAttribute(k) { return this[k] || null; }
    addEventListener(event, handler) {
        if (!this._eventListeners[event]) this._eventListeners[event] = [];
        this._eventListeners[event].push(handler);
    }
    dispatchEvent(event, data) {
        if (this._eventListeners[event]) {
            this._eventListeners[event].forEach(fn => fn(data || { target: this }));
        }
    }
    querySelectorAll(selector) {
        return [];
    }
}

global.document = {
    getElementById: (id) => {
        if (!mockElements[id]) {
            mockElements[id] = new MockElement(id);
        }
        return mockElements[id];
    },
    querySelectorAll: (selector) => [],
    querySelector: (selector) => null,
    addEventListener: () => {},
    body: new MockElement('body')
};

// LZString shim
global.LZString = {
    compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
    decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
};

// Script loader
const loadScript = (relativePath) => {
    const fullPath = path.resolve(__dirname, '..', relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
global.addLog = mathUtils.addLog;
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
loadScript('core/debug_manager.js');

global.state = createInitialState();

// Initialize UI mocks
global.updateUI = (force) => {};
global.uiManager = {
    elements: {
        debugResourceEditor: document.getElementById('debug-resource-editor')
    },
    showToast: (toast) => { global._lastToast = toast; }
};
loadScript('ui/ui_manager.js');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    totalTests++;
    if (!condition) {
        failedTests++;
        console.error(`❌ FAIL [Test ${totalTests}]: ${message}`);
        throw new Error(message);
    }
    passedTests++;
    console.log(`✅ PASS [Test ${totalTests}]: ${message}`);
}

console.log("=========================================================================");
console.log("🔍 SABITARO QA AUDIT: Comprehensive Debug Resource System Verification");
console.log("=========================================================================");

try {
    // =========================================================================
    // AUDIT 1: Source Code & Static File Verification
    // =========================================================================
    console.log("\n--- AUDIT 1: Source Code & Static File Inspection ---");
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
    const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
    const debugJs = fs.readFileSync(path.resolve(__dirname, '../core/debug_manager.js'), 'utf8');
    const uiJs = fs.readFileSync(path.resolve(__dirname, '../ui/ui_manager.js'), 'utf8');

    // 1.1 Verify options tab toggle button removed and feedback form added in index.html
    assert(!indexHtml.includes('id="toggle-debug-window-btn"'), "index.html does NOT contain #toggle-debug-window-btn (hidden from normal users)");
    assert(indexHtml.includes('https://forms.gle/bXgWwMnuK3eFLrjA9'), "index.html contains feedback Google form link");
    assert(indexHtml.includes('id="debug-floating-window"'), "index.html contains #debug-floating-window");
    assert(indexHtml.includes('id="debug-resource-editor"'), "index.html contains #debug-resource-editor");
    
    // Check that feedback link is properly placed inside #options-tab
    const optionsTabIdx = indexHtml.indexOf('id="options-tab"');
    const feedbackIdx = indexHtml.indexOf('https://forms.gle/bXgWwMnuK3eFLrjA9', optionsTabIdx);
    const exportBtnIdx = indexHtml.indexOf('id="export-save-btn"');
    assert(optionsTabIdx > 0 && feedbackIdx > optionsTabIdx && feedbackIdx < exportBtnIdx, 
        "feedback form link is properly placed inside #options-tab");

    // 1.2 Verify CSS styling for all 4 tiers & debug editor
    assert(styleCss.includes('.debug-tier-badge.tier-normal'), "style.css defines .debug-tier-badge.tier-normal");
    assert(styleCss.includes('.debug-tier-badge.tier-infinity'), "style.css defines .debug-tier-badge.tier-infinity");
    assert(styleCss.includes('.debug-tier-badge.tier-crystallization'), "style.css defines .debug-tier-badge.tier-crystallization");
    assert(styleCss.includes('.debug-tier-badge.tier-permanent'), "style.css defines .debug-tier-badge.tier-permanent");
    assert(styleCss.includes('.debug-res-card'), "style.css defines .debug-res-card");
    assert(styleCss.includes('.debug-res-toolbar'), "style.css defines .debug-res-toolbar");

    // 1.3 Verify debug_manager.js functions
    assert(typeof debug.setResource === 'function', "debug.setResource is implemented");
    assert(typeof debug.applyAllResources === 'function', "debug.applyAllResources is implemented");
    assert(typeof debug.getResource === 'function', "debug.getResource is implemented");
    assert(typeof debug.getFormattedResource === 'function', "debug.getFormattedResource is implemented");
    assert(typeof debug.savePermanently === 'function', "debug.savePermanently is implemented");

    // 1.4 Verify ui_manager.js resource editor implementation
    assert(typeof uiManager.generateDebugResourceEditor === 'function', "uiManager.generateDebugResourceEditor is implemented");
    assert(typeof uiManager.syncDebugResourceInputs === 'function', "uiManager.syncDebugResourceInputs is implemented");

    // =========================================================================
    // AUDIT 2: 4-Tier Resource Catalog & Metadata Audit
    // =========================================================================
    console.log("\n--- AUDIT 2: 4-Tier Resource Catalog & Metadata ---");
    const resources = debug.getResourcesConfig();
    assert(Array.isArray(resources) && resources.length >= 25, `Resource catalog has at least 25 entries (actual: ${resources.length})`);

    const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    resources.forEach(r => {
        assert([1, 2, 3, 4].includes(r.tier), `Resource '${r.id}' has valid tier 1..4`);
        assert(typeof r.name === 'string' && r.name.length > 0, `Resource '${r.id}' has Japanese name: '${r.name}'`);
        assert(typeof r.tierName === 'string' && r.tierName.length > 0, `Resource '${r.id}' has tierName: '${r.tierName}'`);
        assert(typeof r.badgeClass === 'string' && r.badgeClass.startsWith('tier-'), `Resource '${r.id}' has badgeClass: '${r.badgeClass}'`);
        assert(typeof r.resetDesc === 'string' && r.resetDesc.includes('※'), `Resource '${r.id}' has reset explanation: '${r.resetDesc}'`);
        assert(typeof r.get === 'function', `Resource '${r.id}' has get function`);
        assert(typeof r.set === 'function', `Resource '${r.id}' has set function`);
        assert(typeof r.format === 'function', `Resource '${r.id}' has format function`);
        tierCounts[r.tier]++;
    });

    console.log(`Resource breakdown by tier: Tier 1: ${tierCounts[1]}, Tier 2: ${tierCounts[2]}, Tier 3: ${tierCounts[3]}, Tier 4: ${tierCounts[4]}`);
    assert(tierCounts[1] >= 17, "Tier 1 (Normal) contains points and D1-D8 bought & count (>= 17)");
    assert(tierCounts[2] >= 8, "Tier 2 (Infinity) contains PP, IP, EP, counts & accumulators (>= 8)");
    assert(tierCounts[3] >= 12, "Tier 3 (Crystallization) contains rawCrystallon, CP, masses, HE, solute, counts (>= 12)");
    assert(tierCounts[4] >= 3, "Tier 4 (Permanent) contains totalClicks, hasUnlockedAutomation, totalRealTime (>= 3)");

    // =========================================================================
    // AUDIT 3: Parsers & Formatters Rigor
    // =========================================================================
    console.log("\n--- AUDIT 3: Parsers & Formatters Rigor ---");
    const parseLog10 = debug.parseValueToLog10;
    const parseNum = debug.parseValueToNumber;
    const parseBool = debug.parseValueToBoolean;
    const formatVal = debug.formatResourceVal;

    // Log10 parsing
    assert(parseLog10("1000").eq(3), "parseValueToLog10('1000') == 3");
    assert(parseLog10("1e10").eq(10), "parseValueToLog10('1e10') == 10");
    assert(parseLog10("1e500").eq(500), "parseValueToLog10('1e500') == 500");
    assert(parseLog10("e20.5").eq(20.5), "parseValueToLog10('e20.5') == 20.5 (decimal exponent)");
    assert(parseLog10("1e2314.25").eq(2314.25), "parseValueToLog10('1e2314.25') == 2314.25");
    assert(parseLog10("10^50").eq(50), "parseValueToLog10('10^50') == 50");
    assert(parseLog10("10**100").eq(100), "parseValueToLog10('10**100') == 100");
    assert(parseLog10("").eq(-Infinity), "parseValueToLog10('') safely returns -Infinity");
    assert(parseLog10("invalid_xyz").eq(-Infinity), "parseValueToLog10('invalid') safely returns -Infinity");
    assert(parseLog10(null).eq(-Infinity), "parseValueToLog10(null) safely returns -Infinity");
    assert(parseLog10(undefined).eq(-Infinity), "parseValueToLog10(undefined) safely returns -Infinity");

    // Number parsing
    assert(parseNum("123.456") === 123.456, "parseValueToNumber('123.456') == 123.456");
    assert(parseNum("42.9", false, true) === 42, "parseValueToNumber integer floor mode");
    assert(parseNum("-50", false) === 0, "parseValueToNumber negative clamp to 0");
    assert(parseNum("-50", true) === -50, "parseValueToNumber allowNegative keeps negative");
    assert(parseNum("invalid") === 0, "parseValueToNumber invalid string defaults to 0");

    // Boolean parsing
    assert(parseBool("true") === true, "parseValueToBoolean('true') === true");
    assert(parseBool("1") === true, "parseValueToBoolean('1') === true");
    assert(parseBool("yes") === true, "parseValueToBoolean('yes') === true");
    assert(parseBool("on") === true, "parseValueToBoolean('on') === true");
    assert(parseBool("false") === false, "parseValueToBoolean('false') === false");
    assert(parseBool("0") === false, "parseValueToBoolean('0') === false");
    assert(parseBool("no") === false, "parseValueToBoolean('no') === false");
    assert(parseBool("off") === false, "parseValueToBoolean('off') === false");

    // Formatter
    assert(formatVal(new Decimal(-Infinity)) === '0', "formatResourceVal(-Infinity) == '0'");
    assert(formatVal(new Decimal(3)) === '1000', "formatResourceVal(3) == '1000'");
    assert(formatVal(new Decimal(20)) === '1e20', "formatResourceVal(20) == '1e20'");
    assert(formatVal(12.34) === '12.34' || formatVal(12.34) === '1e12.34', "formatResourceVal handles number types");

    // =========================================================================
    // AUDIT 4: Comprehensive Setter & Synchronizer Verification (All 4 Tiers)
    // =========================================================================
    console.log("\n--- AUDIT 4: Individual Resource Manipulation Across Tiers 1-4 ---");
    
    // Tier 1: Normal
    debug.setResource('points', '1e500', true);
    assert(state.pointsLog.eq(500), "T1: points updated to 1e500");
    debug.setResource('d1_bought', '100', true);
    assert(state.dimensions[0].bought === 100, "T1: d1_bought updated to 100");
    debug.setResource('d1_count', '1e50', true);
    assert(state.dimensions[0].countLog.eq(50), "T1: d1_count updated to 1e50");
    debug.setResource('d8_bought', '25', true);
    assert(state.dimensions[7].bought === 25, "T1: d8_bought updated to 25");
    debug.setResource('d8_count', '1e200', true);
    assert(state.dimensions[7].countLog.eq(200), "T1: d8_count updated to 1e200");

    // Tier 2: Infinity
    debug.setResource('prestigePoints', '1e80', true);
    assert(state.prestigePointsLog.eq(80), "T2: prestigePoints updated to 1e80");
    state.prestigeCount = 10;
    state.totalPrestigeCount = 10;
    debug.setResource('prestigeCount', '30', true);
    assert(state.prestigeCount === 30, "T2: prestigeCount set to 30");
    assert(state.totalPrestigeCount === 30, "T2: totalPrestigeCount synchronized to 30");
    
    debug.setResource('infinityPoints', '1e150', true);
    assert(state.infinityPointsLog.eq(150), "T2: infinityPoints updated to 1e150");
    state.infinityCount = 5;
    state.totalInfinityCount = 5;
    debug.setResource('infinityCount', '20', true);
    assert(state.infinityCount === 20, "T2: infinityCount set to 20");
    assert(state.totalInfinityCount === 20, "T2: totalInfinityCount synchronized to 20");

    debug.setResource('eternityPoints', '1e25', true);
    assert(state.eternityPointsLog.eq(25), "T2: eternityPoints updated to 1e25");
    debug.setResource('eternalCount', '7', true);
    assert(state.eternalCount === 7, "T2: eternalCount set to 7");

    // Tier 3: Crystallization
    debug.setResource('rawCrystallon', '1250.75', true);
    assert(state.rawCrystallon === 1250.75, "T3: rawCrystallon updated to 1250.75");
    debug.setResource('crystalPoints', '450.5', true);
    assert(state.crystalPoints === 450.5, "T3: crystalPoints updated to 450.5");
    
    // Proportional mass update
    debug.setResource('crystalMass', '300', true);
    const sumMass = state.crystalMass.goethite + state.crystalMass.hematite + state.crystalMass.magnetite + state.crystalMass.akaganeite;
    assert(Math.abs(sumMass - 300) < 0.1, `T3: crystalMass total distributed to 300g (actual: ${sumMass})`);

    debug.setResource('crystalPolishingPowder', '99.5', true);
    assert(state.crystalPolishingPowder === 99.5 && state.polishingPowder === 99.5, "T3: crystalPolishingPowder and polishingPowder alias synced");

    debug.setResource('harmonicEnergy', '64.2', true);
    assert(state.crystalResonance.harmonicEnergy === 64.2 && state.harmonicEnergy === 64.2, "T3: harmonicEnergy and crystalResonance.harmonicEnergy synced");

    debug.setResource('reactorDissolvedSolute', '55.0', true);
    assert(state.reactorDissolvedSolute === 55.0, "T3: reactorDissolvedSolute set to 55.0");

    debug.setResource('akaganeite', '15.5', true);
    assert(state.crystalMass.akaganeite === 15.5 && state.akaganeite === 15.5, "T3: akaganeite and crystalMass.akaganeite synced");

    debug.setResource('goethiteMass', '85.0', true);
    assert(state.crystalMass.goethite === 85.0 && state.goethiteMass === 85.0, "T3: goethiteMass and crystalMass.goethite synced");

    state.crystallizationCount = 2;
    state.totalCrystallizationCount = 2;
    debug.setResource('crystallizationCount', '10', true);
    assert(state.crystallizationCount === 10, "T3: crystallizationCount set to 10");
    assert(state.totalCrystallizationCount === 10, "T3: totalCrystallizationCount synchronized to 10");

    // Tier 4: Permanent
    debug.setResource('totalClicks', '88888', true);
    assert(state.totalClicks === 88888, "T4: totalClicks set to 88888");
    debug.setResource('hasUnlockedAutomation', 'true', true);
    assert(state.hasUnlockedAutomation === true, "T4: hasUnlockedAutomation set to true");
    debug.setResource('totalRealTime', '98765.4', true);
    assert(state.totalRealTime === 98765.4, "T4: totalRealTime set to 98765.4");

    // =========================================================================
    // AUDIT 5: Batch Resource Application Engine
    // =========================================================================
    console.log("\n--- AUDIT 5: Batch Resource Application Engine ---");
    const batchMap = {
        'points': '1e999',
        'd1_bought': '150',
        'prestigePoints': '1e120',
        'infinityPoints': '1e300',
        'eternityPoints': '1e45',
        'rawCrystallon': '5000.5',
        'crystalPoints': '888.8',
        'totalClicks': '99999',
        'hasUnlockedAutomation': 'true'
    };
    const batchRes = debug.applyAllResources(batchMap, true);
    assert(batchRes.success === true, "applyAllResources returned success: true");
    assert(batchRes.count === Object.keys(batchMap).length, `applyAllResources applied all ${Object.keys(batchMap).length} items`);
    assert(state.pointsLog.eq(999), "Batch pointsLog applied (1e999)");
    assert(state.dimensions[0].bought === 150, "Batch d1_bought applied (150)");
    assert(state.prestigePointsLog.eq(120), "Batch prestigePointsLog applied (1e120)");
    assert(state.infinityPointsLog.eq(300), "Batch infinityPointsLog applied (1e300)");
    assert(state.rawCrystallon === 5000.5, "Batch rawCrystallon applied (5000.5)");

    // =========================================================================
    // AUDIT 6: Save Integrity (SBT3 Encryption, LZString, SHA256 Signature)
    // =========================================================================
    console.log("\n--- AUDIT 6: Save Integrity & SBT3 Encryption ---");
    const rawSaved = localStorage.getItem('sabitaro-save-v010');
    assert(typeof rawSaved === 'string' && rawSaved.length > 0, "localStorage contains save data for 'sabitaro-save-v010'");
    assert(rawSaved.startsWith('sbt3_'), "Save data has 'sbt3_' encrypted prefix");

    const base64Data = rawSaved.substring(5);
    const decompressed = LZString.decompressFromBase64(base64Data);
    assert(typeof decompressed === 'string' && decompressed.includes('|'), "Decompressed payload contains data and '|' separator");

    const lastPipe = decompressed.lastIndexOf('|');
    const saveJsonUtf8 = decompressed.substring(0, lastPipe);
    const storedSig = decompressed.substring(lastPipe + 1);
    
    // Verify signature with SALT
    const SALT = "sabitaro_secure_salt_2026_x9z";
    const expectedSig = securityUtils.sha256(saveJsonUtf8 + SALT);
    assert(storedSig === expectedSig, `SHA256 signature verified against salt (stored: ${storedSig.substring(0, 10)}..., calculated: ${expectedSig.substring(0, 10)}...)`);

    // Verify JSON content inside decrypted string
    const decodedJson = decodeURIComponent(escape(saveJsonUtf8));
    const parsedState = JSON.parse(decodedJson);
    assert(parsedState.version !== undefined, "Decrypted save state contains version");
    assert(parsedState.debugMode === undefined, "Clean Separation: debugMode is omitted from saved JSON");
    assert(parsedState.hasUnlockedAutomation === true, "Decrypted save state contains hasUnlockedAutomation = true");
    assert(parsedState.totalClicks === 99999, "Decrypted save state contains totalClicks = 99999");

    // =========================================================================
    // AUDIT 7: Permanent Save Roundtrip (loadGame)
    // =========================================================================
    console.log("\n--- AUDIT 7: Permanent Save Roundtrip ---");
    // Completely wipe state to default
    global.state = createInitialState();
    assert(global.state.pointsLog.eq(1), "State reset to initial (pointsLog = 1)");
    assert(global.state.hasUnlockedAutomation === false, "State reset to initial (hasUnlockedAutomation = false)");

    const loadSuccess = loadGame();
    assert(loadSuccess === true || loadSuccess === undefined, "loadGame() executed successfully");
    assert(global.state.pointsLog instanceof Decimal, "Reloaded pointsLog is instance of Decimal");
    assert(global.state.pointsLog.eq(999), "Reloaded pointsLog matches 999");
    assert(global.state.prestigePointsLog.eq(120), "Reloaded prestigePointsLog matches 120");
    assert(global.state.infinityPointsLog.eq(300), "Reloaded infinityPointsLog matches 300");
    assert(global.state.eternityPointsLog.eq(45), "Reloaded eternityPointsLog matches 45");
    assert(global.state.rawCrystallon === 5000.5, "Reloaded rawCrystallon matches 5000.5");
    assert(global.state.crystalPoints === 888.8, "Reloaded crystalPoints matches 888.8");
    assert(global.state.totalClicks === 99999, "Reloaded totalClicks matches 99999");
    assert(global.state.hasUnlockedAutomation === true, "Reloaded hasUnlockedAutomation matches true");

    // =========================================================================
    // AUDIT 8: UI Generation, Badges, Labels, Notes, & Filter Controls
    // =========================================================================
    console.log("\n--- AUDIT 8: UI Generation, Badges, Labels & Filter Controls ---");
    const container = document.getElementById('debug-resource-editor');
    uiManager.generateDebugResourceEditor();

    assert(container.innerHTML.length > 500, "uiManager.generateDebugResourceEditor generated non-empty HTML");
    const editorHtml = container.innerHTML;

    // Check all 4 tier group titles
    assert(editorHtml.includes('🟡 通常データ層 (Tier 1: 転生でリセット)'), "UI contains Tier 1 group header");
    assert(editorHtml.includes('🔵 無限データ層 (Tier 2: 転生保持・BCリセット)'), "UI contains Tier 2 group header");
    assert(editorHtml.includes('🟣 結晶化データ層 (Tier 3: 結晶化進行・素材)'), "UI contains Tier 3 group header");
    assert(editorHtml.includes('🟢 永続データ層 (Tier 4: 全リセット完全保持)'), "UI contains Tier 4 group header");

    // Check filter buttons
    assert(editorHtml.includes('data-res-filter="all"'), "UI toolbar has 'all' filter button");
    assert(editorHtml.includes('data-res-filter="1"'), "UI toolbar has Tier 1 filter button");
    assert(editorHtml.includes('data-res-filter="2"'), "UI toolbar has Tier 2 filter button");
    assert(editorHtml.includes('data-res-filter="3"'), "UI toolbar has Tier 3 filter button");
    assert(editorHtml.includes('data-res-filter="4"'), "UI toolbar has Tier 4 filter button");
    assert(editorHtml.includes('data-res-filter="dim"'), "UI toolbar has Dimensions filter button");

    // Check action buttons & banners
    assert(editorHtml.includes('id="debug-res-refresh-all-btn"'), "UI toolbar has #debug-res-refresh-all-btn");
    assert(editorHtml.includes('id="debug-res-apply-all-btn"'), "UI toolbar has #debug-res-apply-all-btn");
    assert(editorHtml.includes('id="debug-res-status-banner"'), "UI toolbar has #debug-res-status-banner");

    // Check badges and reset notes in HTML
    assert(editorHtml.includes('debug-tier-badge tier-normal'), "HTML contains tier-normal badges");
    assert(editorHtml.includes('debug-tier-badge tier-infinity'), "HTML contains tier-infinity badges");
    assert(editorHtml.includes('debug-tier-badge tier-crystallization'), "HTML contains tier-crystallization badges");
    assert(editorHtml.includes('debug-tier-badge tier-permanent'), "HTML contains tier-permanent badges");
    assert(editorHtml.includes('※全リセット完全保持'), "HTML contains permanent reset endurance notes");

    // Test syncDebugResourceInputs
    uiManager.syncDebugResourceInputs(true);
    assert(true, "uiManager.syncDebugResourceInputs executed cleanly without exceptions");

    // =========================================================================
    // AUDIT 9: Clean Separation & Crystallization Navigation Lock Removal
    // =========================================================================
    console.log("\n--- AUDIT 9: Clean Separation & Crystallization Navigation ---");
    
    // Test that switchCrystSubTab navigates between subtabs without error
    const subtabs = ['reactor', 'gallery', 'lattice', 'trials'];
    subtabs.forEach(subtab => {
        uiManager.switchCrystSubTab(subtab);
        assert(state.crystallizationSubTab === subtab, `switchCrystSubTab('${subtab}') updates state.crystallizationSubTab`);
    });

    // Test that UI mode switches cleanly
    debug.setUIMode('classic');
    assert(state.uiMode === 'classic', "debug.setUIMode('classic') works");
    debug.setUIMode('modern');
    assert(state.uiMode === 'modern', "debug.setUIMode('modern') works");

    // =========================================================================
    // AUDIT 10: Zero Regression Across All Existing Test Suites
    // =========================================================================
    console.log("\n--- AUDIT 10: Zero Regression Across Existing Test Suites ---");
    const testScripts = [
        'scratch/test_debug_resource_system.js',
        'scratch/test_phase4_offline_and_automation.js',
        'scratch/test_phase3_tutorial.js',
        'scratch/test_phase2_milestones.js',
        'scratch/test_crystallization.js',
        'scratch/test_lattice_studies.js'
    ];

    testScripts.forEach(script => {
        const fullScriptPath = path.resolve(__dirname, '..', script);
        console.log(`Running regression test: ${script}...`);
        try {
            const out = execSync(`node "${fullScriptPath}"`, {
                cwd: path.resolve(__dirname, '..'),
                encoding: 'utf8',
                timeout: 30000
            });
            assert(true, `Regression suite '${script}' passed without error`);
        } catch (e) {
            assert(false, `Regression suite '${script}' FAILED with error:\n${e.stdout || e.message}`);
        }
    });

    console.log("\n=========================================================================");
    console.log(`🎉 ALL ${passedTests} / ${totalTests} QA AUDIT TESTS PASSED WITH 0 FAILURES!`);
    console.log("=========================================================================");

} catch (err) {
    console.error("\n❌ FATAL AUDIT FAILURE:", err.message);
    process.exit(1);
}
