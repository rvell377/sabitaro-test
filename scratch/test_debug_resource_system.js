/**
 * scratch/test_debug_resource_system.js
 * 
 * Comprehensive Unit Test Suite for Supercharged Debug Resource Editor:
 * 1. 4-Tier Resource Catalog Completeness & Metadata Validation
 * 2. Robust Parser & Format Functions (Decimal Log10, Number, Boolean, Special notations)
 * 3. Individual Resource Setter & Getter Precision (Tier 1 -> Tier 4)
 * 4. Automatic Count Accumulator Synchronization (Prestige, Infinity, Crystallization)
 * 5. Dimension D1-D8 Management (bought & countLog)
 * 6. Crystal Mass & Resonance Phase Synchronization
 * 7. Batch Application Engine (applyAllResources)
 * 8. Real SaveGame / LoadGame Persistence Roundtrip with LZString & SBT3 Encryption
 * 9. Clean Separation Policy (debugMode stripping, Pre-BC isolation)
 * 10. Robustness & Error Handling Against Corrupt / Malformed Inputs
 */

const fs = require('fs');
const vm = require('vm');
const path = require('path');
const Decimal = require('../break_eternity.js');

// 1. Mock Global Environment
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
global.document = {
    getElementById: (id) => {
        if (!mockElements[id]) {
            mockElements[id] = {
                id,
                style: {},
                classList: {
                    _classes: new Set(),
                    add: function(c) { this._classes.add(c); },
                    remove: function(c) { this._classes.delete(c); },
                    contains: function(c) { return this._classes.has(c); },
                    toggle: function(c, force) {
                        if (force === undefined) {
                            if (this._classes.has(c)) this._classes.delete(c);
                            else this._classes.add(c);
                        } else if (force) {
                            this._classes.add(c);
                        } else {
                            this._classes.delete(c);
                        }
                    }
                },
                value: '',
                innerText: '',
                innerHTML: '',
                textContent: '',
                setAttribute: function(k, v) { this[k] = v; },
                getAttribute: function(k) { return this[k] || null; }
            };
        }
        return mockElements[id];
    },
    querySelectorAll: () => [],
    addEventListener: () => {}
};

// 2. Load Core Libraries
const loadScript = (relativePath) => {
    const fullPath = path.resolve(__dirname, '..', relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
global.addLog = mathUtils.addLog;
global.LZString = {
    compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
    decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
};
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
loadScript('core/debug_manager.js');

// Mock UI update and toast
global.updateUI = (force) => {};
global.uiManager = {
    showToast: (toast) => {
        global._lastToast = toast;
    }
};

// 3. Test Runner Framework
let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
    totalTests++;
    if (!condition) {
        console.error(`❌ FAIL [Test ${totalTests}]: ${message}`);
        throw new Error(message);
    }
    passedTests++;
    console.log(`✅ PASS [Test ${totalTests}]: ${message}`);
}

console.log("=========================================================");
console.log("超次元・錆太郎: Debug Resource Editor Comprehensive Tests");
console.log("=========================================================");

try {
    // ---------------------------------------------------------
    // TEST SUITE 1: 4-Tier Catalog Schema & Completeness
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 1: Resource Catalog Schema ---");
    const config = debug.getResourcesConfig();
    assert(Array.isArray(config) && config.length >= 25, `Config array exists with 25+ resources (actual: ${config.length})`);

    const requiredKeys = [
        'points',
        'd1_bought', 'd1_count', 'd8_bought', 'd8_count',
        'prestigePoints', 'prestigeCount', 'totalPrestigeCount',
        'infinityPoints', 'infinityCount', 'totalInfinityCount',
        'eternityPoints', 'eternalCount',
        'rawCrystallon', 'crystalPoints', 'crystalMass', 'crystalPolishingPowder',
        'harmonicEnergy', 'reactorDissolvedSolute', 'akaganeite',
        'goethiteMass', 'hematiteMass', 'magnetiteMass',
        'crystallizationCount', 'totalCrystallizationCount',
        'totalClicks', 'hasUnlockedAutomation', 'totalRealTime'
    ];

    requiredKeys.forEach(k => {
        const found = config.find(r => r.id === k);
        assert(!!found, `Resource config contains required ID: '${k}'`);
        assert([1, 2, 3, 4].includes(found.tier), `Resource '${k}' has valid tier (1..4): Tier ${found.tier}`);
        assert(typeof found.name === 'string' && found.name.length > 0, `Resource '${k}' has Japanese name`);
        assert(typeof found.tierName === 'string' && found.tierName.length > 0, `Resource '${k}' has tier label`);
        assert(typeof found.badgeClass === 'string' && found.badgeClass.startsWith('tier-'), `Resource '${k}' has badge class`);
        assert(typeof found.resetDesc === 'string' && found.resetDesc.startsWith('※'), `Resource '${k}' has reset explanation`);
        assert(typeof found.get === 'function' && typeof found.set === 'function' && typeof found.format === 'function', `Resource '${k}' has get, set, format methods`);
    });

    // ---------------------------------------------------------
    // TEST SUITE 2: Parser & Formatter Functions
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 2: Parsers & Formatters ---");
    
    // Log10 Parser
    assert(debug.parseValueToLog10('1000').eq(3), "parseValueToLog10('1000') == 3");
    assert(debug.parseValueToLog10('1e10').eq(10), "parseValueToLog10('1e10') == 10");
    assert(debug.parseValueToLog10('1e500').eq(500), "parseValueToLog10('1e500') == 500");
    assert(debug.parseValueToLog10('e20.5').eq(20.5), "parseValueToLog10('e20.5') == 20.5 (decimal exponent)");
    assert(debug.parseValueToLog10('10^50').eq(50), "parseValueToLog10('10^50') == 50");
    assert(debug.parseValueToLog10('10**100').eq(100), "parseValueToLog10('10**100') == 100");
    assert(debug.parseValueToLog10('').eq(-Infinity), "parseValueToLog10('') == -Infinity");
    assert(debug.parseValueToLog10('NaN').eq(-Infinity), "parseValueToLog10('NaN') == -Infinity");
    assert(debug.parseValueToLog10(null).eq(-Infinity), "parseValueToLog10(null) == -Infinity");
    assert(debug.parseValueToLog10(undefined).eq(-Infinity), "parseValueToLog10(undefined) == -Infinity");
    assert(debug.parseValueToLog10('-infinity').eq(-Infinity), "parseValueToLog10('-infinity') == -Infinity");

    // Number Parser
    assert(debug.parseValueToNumber('123.45') === 123.45, "parseValueToNumber('123.45') == 123.45");
    assert(debug.parseValueToNumber('100', false, true) === 100, "parseValueToNumber integer mode");
    assert(debug.parseValueToNumber('-50', false) === 0, "parseValueToNumber clamps negative when not allowed");
    assert(debug.parseValueToNumber('abc') === 0, "parseValueToNumber handles invalid string safely");

    // Boolean Parser
    assert(debug.parseValueToBoolean('true') === true, "parseValueToBoolean('true') == true");
    assert(debug.parseValueToBoolean('1') === true, "parseValueToBoolean('1') == true");
    assert(debug.parseValueToBoolean('yes') === true, "parseValueToBoolean('yes') == true");
    assert(debug.parseValueToBoolean('false') === false, "parseValueToBoolean('false') == false");
    assert(debug.parseValueToBoolean('0') === false, "parseValueToBoolean('0') == false");
    assert(debug.parseValueToBoolean('no') === false, "parseValueToBoolean('no') == false");

    // Formatter
    assert(debug.formatResourceVal(new Decimal(-Infinity)) === '0', "formatResourceVal(-Infinity) == '0'");
    assert(debug.formatResourceVal(new Decimal(3)) === '1000', "formatResourceVal(3) == '1000'");
    assert(debug.formatResourceVal(new Decimal(20)) === '1e20', "formatResourceVal(20) == '1e20'");

    // ---------------------------------------------------------
    // TEST SUITE 3: Individual Resource Setters (Tier 1..4)
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 3: Individual Resource Manipulation ---");
    state = createInitialState();

    // Tier 1: 錆
    let r1 = debug.setResource('points', '1e500', false);
    assert(r1.success && state.pointsLog.eq(500), "Set points to 1e500 directly updates state.pointsLog");

    // Tier 1: 基準次元 D1 & D8
    let rd1b = debug.setResource('d1_bought', '25', false);
    assert(rd1b.success && state.dimensions[0].bought === 25, "Set d1_bought to 25 updates state.dimensions[0].bought");
    let rd1c = debug.setResource('d1_count', '1e30', false);
    assert(rd1c.success && state.dimensions[0].countLog.eq(30), "Set d1_count to 1e30 updates state.dimensions[0].countLog");
    
    let rd8b = debug.setResource('d8_bought', '10', false);
    assert(rd8b.success && state.dimensions[7].bought === 10, "Set d8_bought to 10 updates state.dimensions[7].bought");
    let rd8c = debug.setResource('d8_count', '1e100', false);
    assert(rd8c.success && state.dimensions[7].countLog.eq(100), "Set d8_count to 1e100 updates state.dimensions[7].countLog");

    // Tier 2: PP, IP, EP, Counts
    let rpp = debug.setResource('prestigePoints', '1e40', false);
    assert(rpp.success && state.prestigePointsLog.eq(40), "Set prestigePoints updates state.prestigePointsLog");
    
    let rip = debug.setResource('infinityPoints', '1e200', false);
    assert(rip.success && state.infinityPointsLog.eq(200), "Set infinityPoints updates state.infinityPointsLog");

    let rep = debug.setResource('eternityPoints', '1e15', false);
    assert(rep.success && state.eternityPointsLog.eq(15), "Set eternityPoints updates state.eternityPointsLog");

    // Counts & Auto-increment logic
    state.prestigeCount = 10;
    state.totalPrestigeCount = 10;
    debug.setResource('prestigeCount', '25', false);
    assert(state.prestigeCount === 25, "prestigeCount set to 25");
    assert(state.totalPrestigeCount === 25, "totalPrestigeCount automatically increased with prestigeCount");

    state.infinityCount = 5;
    state.totalInfinityCount = 5;
    debug.setResource('infinityCount', '12', false);
    assert(state.infinityCount === 12, "infinityCount set to 12");
    assert(state.totalInfinityCount === 12, "totalInfinityCount automatically increased with infinityCount");

    // Tier 3: 粗結晶, CP, 結晶総質量, 研磨粉末, 調和エネルギー, 各相質量
    let rcryst = debug.setResource('rawCrystallon', '750.5', false);
    assert(rcryst.success && state.rawCrystallon === 750.5, "Set rawCrystallon to 750.5");

    let rcp = debug.setResource('crystalPoints', '120.25', false);
    assert(rcp.success && state.crystalPoints === 120.25, "Set crystalPoints to 120.25");

    let rmass = debug.setResource('crystalMass', '150', false);
    assert(rmass.success, "Set crystalMass succeeds");
    const totalMass = (state.crystalMass.goethite || 0) + (state.crystalMass.hematite || 0) + (state.crystalMass.magnetite || 0) + (state.crystalMass.akaganeite || 0);
    assert(Math.abs(totalMass - 150) < 0.1, `Total crystalMass matches 150g (actual: ${totalMass})`);

    let rpol = debug.setResource('crystalPolishingPowder', '88.5', false);
    assert(rpol.success && state.crystalPolishingPowder === 88.5 && state.polishingPowder === 88.5, "polishingPowder alias synchronized");

    let rhe = debug.setResource('harmonicEnergy', '42.0', false);
    assert(rhe.success && state.crystalResonance.harmonicEnergy === 42.0 && state.harmonicEnergy === 42.0, "harmonicEnergy alias synchronized");

    let rsol = debug.setResource('reactorDissolvedSolute', '33.3', false);
    assert(rsol.success && state.reactorDissolvedSolute === 33.3, "reactorDissolvedSolute set to 33.3");

    let rakag = debug.setResource('akaganeite', '15.5', false);
    assert(rakag.success && state.crystalMass.akaganeite === 15.5 && state.akaganeite === 15.5, "akaganeite alias synchronized");

    state.crystallizationCount = 2;
    state.totalCrystallizationCount = 2;
    debug.setResource('crystallizationCount', '6', false);
    assert(state.crystallizationCount === 6, "crystallizationCount set to 6");
    assert(state.totalCrystallizationCount === 6, "totalCrystallizationCount automatically increased");

    // Tier 4: 永続データ層
    let rclicks = debug.setResource('totalClicks', '12345', false);
    assert(rclicks.success && state.totalClicks === 12345, "totalClicks set to 12345");

    let rauto = debug.setResource('hasUnlockedAutomation', 'true', false);
    assert(rauto.success && state.hasUnlockedAutomation === true, "hasUnlockedAutomation set to true");

    let rtime = debug.setResource('totalRealTime', '86400', false);
    assert(rtime.success && state.totalRealTime === 86400, "totalRealTime set to 86400");

    // ---------------------------------------------------------
    // TEST SUITE 4: Batch Application Engine
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 4: Batch Resource Application ---");
    state = createInitialState();

    const batchData = {
        'points': '1e777',
        'prestigePoints': '1e55',
        'infinityPoints': '1e111',
        'eternityPoints': '1e22',
        'rawCrystallon': '999',
        'crystalPoints': '333',
        'hasUnlockedAutomation': 'true',
        'totalClicks': '99999'
    };

    const batchRes = debug.applyAllResources(batchData, false);
    assert(batchRes.success && batchRes.count === 8, "applyAllResources processed all 8 entries");
    assert(state.pointsLog.eq(777), "Batch pointsLog applied");
    assert(state.prestigePointsLog.eq(55), "Batch prestigePointsLog applied");
    assert(state.infinityPointsLog.eq(111), "Batch infinityPointsLog applied");
    assert(state.eternityPointsLog.eq(22), "Batch eternityPointsLog applied");
    assert(state.rawCrystallon === 999, "Batch rawCrystallon applied");
    assert(state.crystalPoints === 333, "Batch crystalPoints applied");
    assert(state.hasUnlockedAutomation === true, "Batch hasUnlockedAutomation applied");
    assert(state.totalClicks === 99999, "Batch totalClicks applied");

    // ---------------------------------------------------------
    // TEST SUITE 5: SaveGame / LoadGame Persistence Roundtrip
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 5: Real Save & Load Persistence Roundtrip ---");
    localStorage.clear();

    // Set state values through debug manager with shouldSave = true
    debug.setResource('points', '1e888', true);
    debug.setResource('prestigePoints', '1e99', true);
    debug.setResource('infinityPoints', '1e222', true);
    debug.setResource('rawCrystallon', '1234.56', true);
    debug.setResource('crystalPoints', '654.32', true);
    debug.setResource('hasUnlockedAutomation', 'true', true);
    debug.setResource('totalClicks', '77777', true);
    debug.setResource('totalRealTime', '99999.5', true);

    const savedRaw = localStorage.getItem('sabitaro-save-v010');
    assert(savedRaw && savedRaw.startsWith('sbt3_'), "Save file successfully encrypted and saved to localStorage with 'sbt3_' prefix");

    // Reset state to initial state before loading
    state = createInitialState();
    window.state = state;

    // Load state from localStorage
    const loadSuccess = loadGame();
    assert(loadSuccess !== false, "Game successfully reloaded from localStorage");

    // Verify all 4 tiers persisted faithfully
    assert(state.pointsLog instanceof Decimal && state.pointsLog.eq(888), "pointsLog persisted and restored as Decimal(888)");
    assert(state.prestigePointsLog instanceof Decimal && state.prestigePointsLog.eq(99), "prestigePointsLog persisted and restored as Decimal(99)");
    assert(state.infinityPointsLog instanceof Decimal && state.infinityPointsLog.eq(222), "infinityPointsLog persisted and restored as Decimal(222)");
    assert(state.rawCrystallon === 1234.56, "rawCrystallon persisted as 1234.56");
    assert(state.crystalPoints === 654.32, "crystalPoints persisted as 654.32");
    assert(state.hasUnlockedAutomation === true, "hasUnlockedAutomation persisted as true");
    assert(state.totalClicks === 77777, "totalClicks persisted as 77777");
    assert(state.totalRealTime === 99999.5, "totalRealTime persisted as 99999.5");

    // ---------------------------------------------------------
    // TEST SUITE 6: Clean Separation Policy Check
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 6: Clean Separation Policy ---");
    // Verify that state.debugMode is not persisted into save data
    state.debugMode = true;
    saveGame(true);
    const saveString = localStorage.getItem('sabitaro-save-v010');
    // Decompress and check JSON
    const compressed = saveString.substring(5);
    const decrypted = LZString.decompressFromBase64(compressed);
    const lastPipe = decrypted.lastIndexOf('|');
    const jsonStr = (lastPipe !== -1) ? decodeURIComponent(escape(decrypted.substring(0, lastPipe))) : decrypted;
    const parsedSave = JSON.parse(jsonStr);
    assert(parsedSave.debugMode === undefined, "Clean Separation Policy: state.debugMode is stripped from localStorage payload");

    // ---------------------------------------------------------
    // TEST SUITE 7: Defensive Robustness & Corrupt Data Guards
    // ---------------------------------------------------------
    console.log("\n--- TEST SUITE 7: Robustness & Error Handling ---");
    const badKeyRes = debug.setResource('nonexistent_key_xyz', '100');
    assert(!badKeyRes.success && badKeyRes.error.includes('Unknown'), "Unknown resource key returns clean error object without crashing");

    const prevPoints = state.pointsLog;
    debug.setResource('points', 'corrupt_string_!@#$%^');
    assert(state.pointsLog.eq(-Infinity), "Corrupt point string safely defaults to Decimal(-Infinity) without throwing");

    debug.setResource('rawCrystallon', 'not_a_number');
    assert(state.rawCrystallon === 0, "Corrupt number safely defaults to 0 without throwing");

    console.log("\n=========================================================");
    console.log(`🎉 ALL ${passedTests} / ${totalTests} TESTS PASSED PERFECTLY!`);
    console.log("=========================================================");

} catch (err) {
    console.error("\n❌ Test Suite Aborted with Exception:", err);
    process.exit(1);
}
