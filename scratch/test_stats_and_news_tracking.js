/**
 * Sabitaro Regression Test Suite: Stats, Counters, Timers, Serialization & News/Newspaper Tracking
 * Verifies:
 *  1. newsDisplayCount & newspaperReadCount init, increments, modal footer, migration backfill & sanitization
 *  2. totalCrystallizationCount in-session increment + historyLog preservation & crystallization history recording
 *  3. crystallizationRealTime & crystallizationGameTime increment in main.js ticks & OfflineSim.simulateOffline
 *  4. crystalReactorBlowouts increment on blowout & migration sanitization
 *  5. clickHistory pruning (10s window, 200 cap) & stripping on saveGame / exportSave
 *  6. Removal of duplicate top-level crystal aliases & legacy migration cleanup
 *  7. importSave() peakEffLog Decimal preservation & deepRestore() Infinity/-Infinity handling
 *  8. Zero orphan keys in uiManager.DEBUG_STAT_FIELDS & debug.EDITABLE_STATS + reactorSupersaturation clamp
 *  9. updateStatUI() rendering of enhanced stats
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function createElementMock(id, tag = 'div') {
    const listeners = {};
    const children = [];
    const el = {
        id,
        tagName: tag.toUpperCase(),
        style: {
            display: '',
            opacity: '',
            setProperty: function(k, v) { this[k] = v; }
        },
        className: '',
        textContent: '',
        innerHTML: '',
        value: '',
        checked: false,
        disabled: false,
        dataset: {},
        classList: {
            _set: new Set(),
            add: function(...cls) { cls.forEach(c => this._set.add(c)); },
            remove: function(...cls) { cls.forEach(c => this._set.delete(c)); },
            contains: function(c) { return this._set.has(c); },
            toggle: function(c, force) {
                if (force === undefined) {
                    if (this._set.has(c)) { this._set.delete(c); return false; }
                    this._set.add(c); return true;
                }
                if (force) this._set.add(c); else this._set.delete(c);
                return !!force;
            }
        },
        addEventListener: function(ev, fn) {
            if (!listeners[ev]) listeners[ev] = [];
            listeners[ev].push(fn);
        },
        dispatchEvent: function(evName, payload = {}) {
            (listeners[evName] || []).forEach(fn => fn(payload));
        },
        appendChild: function(child) { children.push(child); return child; },
        remove: function() {},
        querySelector: () => null,
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        _listeners: listeners,
        _children: children
    };
    return el;
}

function buildSandbox() {
    const elements = new Map();
    const registerEl = (id, tag = 'div') => {
        const el = createElementMock(id, tag);
        elements.set(id, el);
        return el;
    };

    // Key DOM elements used by uiManager & main.js
    [
        'news-ticker-content',
        'modal-news-article',
        'news-article-issue',
        'news-article-date',
        'news-article-category',
        'news-article-headline',
        'news-article-lead',
        'news-article-body',
        'news-article-column-title',
        'news-article-column-text',
        'news-article-reporter',
        'news-article-read-count',
        'stat-container',
        'metal-object',
        'rust-click-btn',
        'layer-bikkuri',
        'layer-smile'
    ].forEach(id => registerEl(id, 'div'));

    const storage = {};
    const localStorageMock = {
        getItem: (k) => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
        setItem: (k, v) => { storage[k] = String(v); },
        removeItem: (k) => { delete storage[k]; },
        clear: () => { Object.keys(storage).forEach(k => delete storage[k]); }
    };

    const docListeners = {};
    const intervals = [];

    const documentMock = {
        getElementById: (id) => elements.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: (tag) => createElementMock('', tag),
        body: createElementMock('body', 'body'),
        visibilityState: 'visible',
        addEventListener: (ev, fn) => {
            if (!docListeners[ev]) docListeners[ev] = [];
            docListeners[ev].push(fn);
        }
    };

    const sandbox = {
        console,
        Math,
        Date,
        JSON,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Set,
        Map,
        RegExp,
        Error,
        parseInt,
        parseFloat,
        isNaN,
        isFinite,
        encodeURIComponent,
        decodeURIComponent,
        escape,
        unescape,
        btoa: (str) => Buffer.from(str, 'binary').toString('base64'),
        atob: (b64) => Buffer.from(b64, 'base64').toString('binary'),
        setTimeout: (fn) => { return 0; },
        clearTimeout: () => {},
        setInterval: (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; },
        clearInterval: () => {},
        alert: () => {},
        confirm: () => true,
        localStorage: localStorageMock,
        document: documentMock,
        location: { reload: () => {} },
        navigator: { clipboard: { writeText: () => Promise.resolve() } },
        performance: { now: () => Date.now() },
        requestAnimationFrame: () => 0,
        addEventListener: () => {},
        removeEventListener: () => {},
        LZString: {
            compressToBase64: (str) => Buffer.from(str, 'utf8').toString('base64'),
            decompressFromBase64: (b64) => Buffer.from(b64, 'base64').toString('utf8')
        }
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    sandbox.globalThis = sandbox;

    vm.createContext(sandbox);

    const loadScript = (relPath) => {
        const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
        vm.runInContext(code, sandbox, { filename: relPath });
    };

    loadScript('break_eternity.js');
    loadScript('data/database.js');
    loadScript('core/math_utils.js');
    loadScript('core/security_utils.js');
    loadScript('core/state_migrations.js');
    loadScript('core/state_manager.js');
    loadScript('core/debug_manager.js');
    loadScript('logic/calc_logic.js');
    loadScript('logic/game_logic.js');
    loadScript('logic/crystallization_logic.js');
    loadScript('logic/challenge_logic.js');
    loadScript('logic/autobuyer_logic.js');
    loadScript('ui/ui_formatter.js');
    loadScript('ui/ui_templates.js');
    loadScript('ui/ui_mobile.js');
    loadScript('ui/ui_manager.js');

    return { sandbox, elements, storage, docListeners, intervals, loadScript };
}

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        passed++;
        console.log(`  [PASS] ${name}`);
    } catch (err) {
        failed++;
        console.error(`  [FAIL] ${name}`);
        console.error('        ', err.stack || err.message);
    }
}

console.log('=== Sabitaro Stats & News Tracking Test Suite ===\n');

// ---------------------------------------------------------------------------
// 1. News & Newspaper Tracking
// ---------------------------------------------------------------------------
test('1. Initial state has newsDisplayCount=0, newspaperReadCount=0, crystalReactorBlowouts=0, historyLog.crystallization=[]', () => {
    const { sandbox } = buildSandbox();
    const init = sandbox.createInitialState();
    assert.strictEqual(init.newsSeen, 0);
    assert.strictEqual(init.newsDisplayCount, 0);
    assert.strictEqual(init.newspaperReadCount, 0);
    assert.strictEqual(init.crystalReactorBlowouts, 0);
    assert(Array.isArray(init.historyLog.crystallization) && init.historyLog.crystallization.length === 0);
});

test('2. stateMigrations backfills & sanitizes newsDisplayCount, newspaperReadCount, crystalReactorBlowouts, historyLog.crystallization', () => {
    const { sandbox } = buildSandbox();
    const init = sandbox.createInitialState();

    // Legacy save with newsSeen=15, seenNewsIds=[0, 2, 5], no newsDisplayCount/newspaperReadCount
    const legacy = {
        version: '0.1.6.10',
        pointsLog: new sandbox.Decimal(5),
        newsSeen: 15,
        seenNewsIds: [0, 2, 5, 2],
        historyLog: { prestige: [], infinity: [], eternity: [] }
    };
    sandbox.stateMigrations.migrate(legacy, init);
    assert.strictEqual(legacy.newsDisplayCount, 15, 'newsDisplayCount backfills from newsSeen');
    assert.strictEqual(legacy.newspaperReadCount, 3, 'newspaperReadCount backfills from deduplicated seenNewsIds.length');
    assert.strictEqual(legacy.crystalReactorBlowouts, 0, 'crystalReactorBlowouts defaults to 0');
    assert(Array.isArray(legacy.historyLog.crystallization), 'historyLog.crystallization backfilled as array');

    // Negative / NaN / float sanitization
    const dirty = {
        version: '0.1.6.10',
        pointsLog: new sandbox.Decimal(5),
        newsSeen: -5,
        newsDisplayCount: -10,
        newspaperReadCount: 'NaN',
        seenNewsIds: [1, 4],
        crystalReactorBlowouts: -3.7
    };
    sandbox.stateMigrations.migrate(dirty, init);
    assert.strictEqual(dirty.newsSeen, 0);
    assert.strictEqual(dirty.newsDisplayCount, 0);
    assert.strictEqual(dirty.newspaperReadCount, 2);
    assert.strictEqual(dirty.crystalReactorBlowouts, 0);
});

test('3. openNewsArticle increments newspaperReadCount on EVERY open & updates modal footer', () => {
    const { sandbox, elements } = buildSandbox();
    sandbox.state = sandbox.createInitialState();
    const ui = sandbox.uiManager;
    const total = sandbox.GAME_DATA.news.length;

    ui.openNewsArticle(0);
    assert.strictEqual(sandbox.state.newspaperReadCount, 1);
    assert.deepStrictEqual(Array.from(sandbox.state.seenNewsIds), [0]);
    assert.strictEqual(elements.get('news-article-read-count').textContent, `既読記事: 1 / ${total}種（累計閲覧: 1回）`);

    // Re-opening same article still increments newspaperReadCount, but not seenNewsIds.length
    ui.openNewsArticle(0);
    assert.strictEqual(sandbox.state.newspaperReadCount, 2);
    assert.deepStrictEqual(Array.from(sandbox.state.seenNewsIds), [0]);
    assert.strictEqual(elements.get('news-article-read-count').textContent, `既読記事: 1 / ${total}種（累計閲覧: 2回）`);

    ui.openNewsArticle(3);
    assert.strictEqual(sandbox.state.newspaperReadCount, 3);
    assert.deepStrictEqual(Array.from(sandbox.state.seenNewsIds), [0, 3]);
    assert.strictEqual(elements.get('news-article-read-count').textContent, `既読記事: 2 / ${total}種（累計閲覧: 3回）`);
});

test('4. main.js increments newsDisplayCount on startup ticker & on updateNews interval, and increments crystallizationRealTime/GameTime on tick', () => {
    const { sandbox, docListeners, intervals, loadScript } = buildSandbox();
    // Stub uiManager.init and update to avoid full DOM requirements
    sandbox.uiManager.init = () => {};
    sandbox.uiManager.update = () => {};
    sandbox.uiManager.showOfflineReport = () => {};

    loadScript('main.js');
    assert(docListeners['DOMContentLoaded'] && docListeners['DOMContentLoaded'].length > 0, 'DOMContentLoaded registered');
    docListeners['DOMContentLoaded'].forEach(fn => fn());

    // Startup ticker display incremented newsDisplayCount to 1 (newsSeen still 0)
    assert.strictEqual(sandbox.state.newsDisplayCount, 1, 'startup ticker increments newsDisplayCount');
    assert.strictEqual(sandbox.state.newsSeen, 0, 'startup ticker does not change newsSeen');

    // Find the 30000ms updateNews interval and invoke it
    const newsInterval = intervals.find(i => i.ms === 30000);
    assert(newsInterval, 'updateNews interval registered');
    newsInterval.fn();
    assert.strictEqual(sandbox.state.newsSeen, 1, 'updateNews increments newsSeen');
    assert.strictEqual(sandbox.state.newsDisplayCount, 2, 'updateNews increments newsDisplayCount');

    // Find the 50ms (20Hz) main loop interval and advance lastUpdate by 500ms
    const loopInterval = intervals.find(i => i.ms === 50);
    assert(loopInterval, 'main loop interval registered');
    sandbox.state.lastUpdate = Date.now() - 500;
    const beforeReal = sandbox.state.crystallizationRealTime;
    const beforeGame = sandbox.state.crystallizationGameTime;
    loopInterval.fn();
    assert(sandbox.state.crystallizationRealTime > beforeReal, 'crystallizationRealTime increments on tick');
    assert(sandbox.state.crystallizationGameTime > beforeGame, 'crystallizationGameTime increments on tick');
});

// ---------------------------------------------------------------------------
// 2. Crystallization Count, HistoryLog, Offline Timers & Blowouts
// ---------------------------------------------------------------------------
test('5. applyCrystallizationReset increments totalCrystallizationCount, preserves historyLog.{prestige,infinity,eternity}, and records crystallization history (capped at 5, >=1s guard)', () => {
    const { sandbox } = buildSandbox();
    sandbox.state = sandbox.createInitialState();
    // Init dimensions
    sandbox.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i, name: `D${i + 1}`, bought: 0, countLog: new sandbox.Decimal(-Infinity), costLog: new sandbox.Decimal(1), baseProduction: 1
    }));
    sandbox.state.historyLog.prestige.push({ gainLog: '10', realTime: 5, gameTime: 5, efficiencyLog: '9', timestamp: 1000 });
    sandbox.state.historyLog.infinity.push({ gainLog: '20', realTime: 10, gameTime: 10, efficiencyLog: '19', timestamp: 2000 });
    sandbox.state.historyLog.eternity.push({ gainLog: '5', realTime: 100, gameTime: 100, efficiencyLog: '3', timestamp: 3000 });
    sandbox.state.crystallizationRealTime = 120;
    sandbox.state.crystallizationGameTime = 240;

    sandbox.Action.applyCrystallizationReset(950);
    assert.strictEqual(sandbox.state.crystallizationCount, 1);
    assert.strictEqual(sandbox.state.totalCrystallizationCount, 1);
    assert.strictEqual(sandbox.state.historyLog.prestige.length, 1, 'prestige history preserved');
    assert.strictEqual(sandbox.state.historyLog.infinity.length, 1, 'infinity history preserved');
    assert.strictEqual(sandbox.state.historyLog.eternity.length, 1, 'eternity history preserved');
    assert.strictEqual(sandbox.state.historyLog.crystallization.length, 1, 'crystallization history recorded');
    assert.strictEqual(sandbox.state.historyLog.crystallization[0].realTime, 120);
    assert.strictEqual(sandbox.state.historyLog.crystallization[0].gameTime, 240);

    // Immediate second call (< 1s) should still increment counts, but skip duplicate spam history entry
    sandbox.Action.applyCrystallizationReset(960);
    assert.strictEqual(sandbox.state.crystallizationCount, 2);
    assert.strictEqual(sandbox.state.totalCrystallizationCount, 2);
    assert.strictEqual(sandbox.state.historyLog.crystallization.length, 1, '<1s spam skipped');

    // Backdate timestamps and verify cap at 5 entries
    for (let k = 0; k < 6; k++) {
        sandbox.state.historyLog.crystallization[0].timestamp -= 5000;
        sandbox.state.crystallizationRealTime = 50 + k;
        sandbox.Action.applyCrystallizationReset(970 + k);
    }
    assert.strictEqual(sandbox.state.historyLog.crystallization.length, 5, 'crystallization history capped at 5');
});

test('6. OfflineSim.simulateOffline increments crystallizationRealTime & crystallizationGameTime', () => {
    const { sandbox } = buildSandbox();
    sandbox.state = sandbox.createInitialState();
    sandbox.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i, name: `D${i + 1}`, bought: 1, countLog: new sandbox.Decimal(0), costLog: new sandbox.Decimal(1), baseProduction: 1
    }));
    sandbox.gameLogic.simulateOffline(600);
    assert.strictEqual(sandbox.state.crystallizationRealTime, 600);
    assert.strictEqual(sandbox.state.crystallizationGameTime, 300, 'default 50% offline efficiency -> 300s');
});

test('7. Reactor blowout increments state.crystalReactorBlowouts', () => {
    const { sandbox } = buildSandbox();
    sandbox.state = sandbox.createInitialState();
    sandbox.state.crystallizationCount = 1;
    sandbox.state.reactorSettings.temperature = 140;
    sandbox.state.reactorSettings.humidity = 100;
    sandbox.state.reactorPressure = 99.5;
    sandbox.state.reactorBlowoutPenalty = 0;

    sandbox.Calc.simulateReactorTick(1.0);
    assert.strictEqual(sandbox.state.crystalReactorBlowouts, 1, 'blowout counter incremented');
    assert.strictEqual(sandbox.state.reactorBlowoutPenalty, 10.0, 'blowout penalty triggered');
});

// ---------------------------------------------------------------------------
// 3. clickHistory Pruning & Save Stripping
// ---------------------------------------------------------------------------
test('8. clickHistory is pruned (10s window & 200 cap) on click and stripped to [] in saveGame & exportSave', () => {
    const { sandbox, elements, storage } = buildSandbox();
    sandbox.state = sandbox.createInitialState();
    sandbox.state.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i, name: `D${i + 1}`, bought: 0, countLog: new sandbox.Decimal(-Infinity), costLog: new sandbox.Decimal(1), baseProduction: 1
    }));

    // Bind metalObject click listener via setupEventListeners
    sandbox.uiManager.elements = {
        metalObject: elements.get('metal-object'),
        layerBikkuri: elements.get('layer-bikkuri')
    };
    sandbox.uiManager.update = () => {};
    sandbox.uiManager.setupEventListeners();

    const now = Date.now();
    // Pre-populate with 50 stale (>10s) and 220 fresh entries
    sandbox.state.clickHistory = [];
    for (let i = 0; i < 50; i++) {
        sandbox.state.clickHistory.push({ time: now - 20000, amountLog: new sandbox.Decimal(0) });
    }
    for (let i = 0; i < 220; i++) {
        sandbox.state.clickHistory.push({ time: now - 1000, amountLog: new sandbox.Decimal(0) });
    }

    elements.get('metal-object').dispatchEvent('click', { clientX: 10, clientY: 10 });
    assert(sandbox.state.clickHistory.length <= 200, `clickHistory capped at <=200 (got ${sandbox.state.clickHistory.length})`);
    assert(sandbox.state.clickHistory.every(c => Date.now() - c.time <= 10500), 'stale clickHistory entries pruned');

    // Auto-save JSON strips clickHistory to []
    sandbox.stateManager.saveGame(false);
    const savedRaw = storage['sabitaro-save-v010'];
    assert(savedRaw, 'save written to localStorage');
    const parsedAuto = JSON.parse(savedRaw);
    assert.deepStrictEqual(parsedAuto.clickHistory, [], 'saveGame strips clickHistory to []');

    // exportSave strips clickHistory to []
    const exported = sandbox.stateManager.exportSave();
    assert(exported.startsWith('sbt3_'));
    const decompressed = sandbox.LZString.decompressFromBase64(exported.substring(5));
    const jsonPart = decompressed.substring(0, decompressed.lastIndexOf('|'));
    const parsedExport = JSON.parse(decodeURIComponent(escape(jsonPart)));
    assert.deepStrictEqual(parsedExport.clickHistory, [], 'exportSave strips clickHistory to []');
});

// ---------------------------------------------------------------------------
// 4. Duplicate Top-Level Crystal Aliases & Serialization Fixes
// ---------------------------------------------------------------------------
test('9. Duplicate top-level crystal aliases removed from createInitialState & migrated/deleted in stateMigrations', () => {
    const { sandbox } = buildSandbox();
    const init = sandbox.createInitialState();
    const removedAliases = ['polishingPowder', 'harmonicEnergy', 'goethiteMass', 'hematiteMass', 'magnetiteMass', 'akaganeite'];
    removedAliases.forEach(k => {
        assert.strictEqual(Object.prototype.hasOwnProperty.call(init, k), false, `createInitialState must not have stale alias ${k}`);
    });

    const legacy = {
        version: '0.1.6.10',
        pointsLog: new sandbox.Decimal(10),
        polishingPowder: 12.5,
        harmonicEnergy: 33.3,
        goethiteMass: 4.5,
        hematiteMass: 5.5,
        magnetiteMass: 6.5,
        akaganeite: 1.5
    };
    sandbox.stateMigrations.migrate(legacy, init);
    assert.strictEqual(legacy.crystalPolishingPowder, 12.5);
    assert.strictEqual(legacy.crystalResonance.harmonicEnergy, 33.3);
    assert.strictEqual(legacy.crystalMass.goethite, 4.5);
    assert.strictEqual(legacy.crystalMass.hematite, 5.5);
    assert.strictEqual(legacy.crystalMass.magnetite, 6.5);
    assert.strictEqual(legacy.crystalMass.akaganeite, 1.5);
    removedAliases.forEach(k => {
        assert.strictEqual(Object.prototype.hasOwnProperty.call(legacy, k), false, `migrate must delete stale alias ${k}`);
    });
});

test('10. importSave() leaves peakEffLog as a Decimal instance & deepRestore() handles Infinity/-Infinity', () => {
    const { sandbox } = buildSandbox();
    sandbox.state = sandbox.createInitialState();

    // JSON save missing autobuyers entirely -> triggers stateMigrations default path in importSave
    const minimalJson = JSON.stringify({
        version: '0.1.6.10',
        pointsLog: '12',
        totalRealTime: 100
    });
    const ok = sandbox.stateManager.importSave(minimalJson);
    assert.strictEqual(ok, true, 'importSave succeeds');
    assert(sandbox.state.autobuyers.crunchSettings.peakEffLog instanceof sandbox.Decimal, 'peakEffLog is a Decimal instance, not a string');
    assert.strictEqual(sandbox.state.autobuyers.crunchSettings.peakEffLog.toString(), '-Infinity');

    // deepRestore restores Infinity / -Infinity on non-Log fields
    const restored = sandbox.stateManager.deepRestore({
        pointsLog: '-Infinity',
        somePosInf: 'Infinity',
        someNegInf: '-Infinity'
    });
    assert(restored.pointsLog instanceof sandbox.Decimal);
    assert.strictEqual(restored.somePosInf, Infinity);
    assert.strictEqual(restored.someNegInf, -Infinity);
});

// ---------------------------------------------------------------------------
// 5. DEBUG_STAT_FIELDS & EDITABLE_STATS Integrity + Stats Tab Rendering
// ---------------------------------------------------------------------------
test('11. All DEBUG_STAT_FIELDS & EDITABLE_STATS keys exist in createInitialState() (0 orphan keys) & reactorSupersaturation clamps 0-200', () => {
    const { sandbox } = buildSandbox();
    const init = sandbox.createInitialState();

    const debugFields = sandbox.uiManager.DEBUG_STAT_FIELDS;
    assert(Array.isArray(debugFields) && debugFields.length > 0, 'DEBUG_STAT_FIELDS exposed');
    const orphanUiKeys = Array.from(debugFields).filter(f => !Object.prototype.hasOwnProperty.call(init, f.key)).map(f => f.key);
    assert.strictEqual(orphanUiKeys.length, 0, `DEBUG_STAT_FIELDS has orphan keys: ${orphanUiKeys.join(', ')}`);

    const editableKeys = Object.keys(sandbox.debug.EDITABLE_STATS);
    const orphanDebugKeys = editableKeys.filter(k => !Object.prototype.hasOwnProperty.call(init, k));
    assert.strictEqual(orphanDebugKeys.length, 0, `EDITABLE_STATS has orphan keys: ${orphanDebugKeys.join(', ')}`);

    // Verify new keys present
    ['newsDisplayCount', 'newspaperReadCount', 'crystallizationCount', 'totalCrystallizationCount', 'crystallizationRealTime', 'crystallizationGameTime', 'crystalReactorBlowouts', 'reactorSupersaturation'].forEach(k => {
        assert(debugFields.some(f => f.key === k), `DEBUG_STAT_FIELDS contains ${k}`);
        assert(Object.prototype.hasOwnProperty.call(sandbox.debug.EDITABLE_STATS, k), `EDITABLE_STATS contains ${k}`);
    });

    // Verify reactorSupersaturation clamping 0-200
    sandbox.state = sandbox.createInitialState();
    sandbox.debug.setStat('reactorSupersaturation', 999, true);
    assert.strictEqual(sandbox.state.reactorSupersaturation, 200, 'reactorSupersaturation clamped to 200');
    sandbox.debug.setStat('reactorSupersaturation', -50, true);
    assert.strictEqual(sandbox.state.reactorSupersaturation, 0, 'reactorSupersaturation clamped to 0');
});

test('12. updateStatUI displays all enhanced stats cleanly', () => {
    const { sandbox, elements } = buildSandbox();
    sandbox.state = sandbox.createInitialState();
    sandbox.state.infinityCount = 3;
    sandbox.state.totalInfinityCount = 17;
    sandbox.state.crystallizationCount = 2;
    sandbox.state.totalCrystallizationCount = 5;
    sandbox.state.crystallizationRealTime = 90;
    sandbox.state.crystallizationGameTime = 180;
    sandbox.state.newsDisplayCount = 42;
    sandbox.state.newspaperReadCount = 11;
    sandbox.state.seenNewsIds = [0, 1, 2];
    sandbox.state.achievements = ['ach_1', 'ach_2'];

    const statEl = elements.get('stat-container');
    sandbox.uiManager.elements = { statContainer: statEl };
    sandbox.uiManager.updateStatUI();

    const html = (statEl.innerHTML || '') + (statEl._children || statEl.children || []).map(c => c.innerHTML || '').join('');
    assert(html.includes('3回 (累計: 17回)'), 'displays infinityCount & totalInfinityCount');
    assert(html.includes('2回 (累計: 5回)'), 'displays crystallizationCount & totalCrystallizationCount');
    assert(html.includes('今回の結晶化'), 'displays crystallization time row');
    assert(html.includes('42回'), 'displays newsDisplayCount');
    assert(html.includes('11回'), 'displays newspaperReadCount');
    assert(html.includes(`3 / ${sandbox.GAME_DATA.news.length}種`), 'displays seenNewsIds / GAME_DATA.news.length');
    assert(html.includes(`2 / ${sandbox.GAME_DATA.achievements.length}`), 'displays achievements / GAME_DATA.achievements.length');
});

console.log(`\nResult: ${passed}/${passed + failed} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
