/**
 * Comprehensive test for:
 * 1. Crystallization clickability audit (Reactor, Gallery, Lattice, Trials, Reset, Tutorial)
 * 2. Automation controls: Auto-Click toggle, Normal/Inf Upgrade auto-buy, Bulk ON/OFF
 * 3. Stats expansion: Max/Total Rust, Automation vs Manual filter, Crystallization stats, progressive disclosure
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const rootDir = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;
function test(name, fn) {
    try {
        fn();
        console.log(`  [PASS] ${name}`);
        passed++;
    } catch (e) {
        console.error(`  [FAIL] ${name}: ${e.message}`);
        failed++;
    }
}

console.log('=== Crystallization Clickability, Automation & Stats Expansion Tests ===');

function createMockDOM() {
    const idMap = new Map();
    function makeEl(tag, id) {
        const listeners = {};
        const attrs = {};
        const classes = new Set();
        const el = {
            tagName: (tag || 'DIV').toUpperCase(),
            id: id || '',
            _innerHTML: '',
            textContent: '',
            value: '0',
            checked: false,
            disabled: false,
            style: {},
            children: [],
            setAttribute(k, v) { attrs[k] = String(v); if (k === 'id') { this.id = String(v); idMap.set(this.id, this); } },
            getAttribute(k) { return attrs[k] !== undefined ? attrs[k] : null; },
            classList: {
                add: (...c) => c.forEach(x => classes.add(x)),
                remove: (...c) => c.forEach(x => classes.delete(x)),
                contains: (c) => classes.has(c),
                toggle: (c, f) => { if (f === undefined) { classes.has(c) ? classes.delete(c) : classes.add(c); } else if (f) classes.add(c); else classes.delete(c); }
            },
            appendChild(child) { this.children.push(child); return child; },
            querySelector(sel) {
                if (sel === '.gallery-catalog-card') return this._innerHTML.includes('gallery-catalog-card') ? el : null;
                return null;
            },
            querySelectorAll(sel) {
                if (sel === '.stat-filter-btn') {
                    const out = [];
                    const re = /data-stat-filter="([^"]+)"/g;
                    let m;
                    while ((m = re.exec(this._innerHTML)) !== null) {
                        const b = makeEl('BUTTON', '');
                        b.setAttribute('data-stat-filter', m[1]);
                        out.push(b);
                    }
                    return out;
                }
                return [];
            },
            closest(sel) {
                if (sel.startsWith('.') && classes.has(sel.slice(1))) return el;
                return null;
            },
            addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
            dispatchEvent(evt) { (listeners[evt.type] || []).forEach(fn => fn(evt)); },
            hasListener(type) { return !!(listeners[type] && listeners[type].length > 0); },
            contains() { return false; }
        };
        Object.defineProperty(el, 'innerHTML', {
            get() { return this._innerHTML; },
            set(v) {
                this._innerHTML = String(v);
                const re = /id="([^"]+)"/g;
                let m;
                while ((m = re.exec(this._innerHTML)) !== null) {
                    if (!idMap.has(m[1])) {
                        const sub = makeEl('DIV', m[1]);
                        idMap.set(m[1], sub);
                    }
                }
            }
        });
        if (id) idMap.set(id, el);
        return el;
    }

    const document = {
        body: makeEl('BODY', 'body'),
        getElementById(id) { return idMap.get(id) || null; },
        createElement(tag) { return makeEl(tag, ''); },
        createElementNS(ns, tag) { return makeEl(tag, ''); },
        querySelector() { return null; },
        querySelectorAll() { return []; }
    };
    return { document, makeEl, idMap };
}

const { document, makeEl } = createMockDOM();
const sandbox = {
    window: null,
    document,
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout: () => 0,
    clearTimeout: () => {},
    requestAnimationFrame: (cb) => cb(),
    confirm: () => true,
    alert: () => {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    LZString: { compressToEncodedURIComponent: s => s, decompressFromEncodedURIComponent: s => s },
    SoundManager: { play: () => {} },
    addEventListener: () => {},
    currentTab: 'stats',
    saveGame: () => {}
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);

function loadScript(rel) {
    const code = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
}

loadScript('break_eternity.js');
loadScript('data/database.js');
loadScript('core/math_utils.js');
loadScript('core/state_migrations.js');
loadScript('core/state_manager.js');
loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');
loadScript('ui/ui_formatter.js');
loadScript('ui/ui_templates.js');
loadScript('ui/ui_crystallization.js');
loadScript('ui/ui_manager.js');

// --- 1. Crystallization Clickability Audit ---
test('All Crystallization controls in index.html bind cleanly and respond to click events', () => {
    ctx.state = ctx.createInitialState();
    ctx.state.crystallizationCount = 1;
    ctx.state.totalCrystallizationCount = 1;
    ctx.state.crystalMilestones = ['cryst_mile_9'];
    ctx.state.crystalMass = { goethite: 50, hematite: 50, magnetite: 50, akaganeite: 50 };
    ctx.state.reactorSupersaturation = 100;
    ctx.state.reactorDissolvedSolute = 25;
    ctx.state.reactorPressure = 60;
    ctx.state.crystalPoints = 10;

    // Create all crystallization DOM containers/buttons
    const crystIds = [
        'cryst-subtab-gallery', 'cryst-subtab-lattice', 'cryst-lattice-overlay', 'cryst-subtab-trials',
        'cryst-giveup-trial-btn', 'btn-exit-crystal-trial', 'cryst-respec-toggle', 'cryst-respec-toggle-overlay',
        'cryst-respec-immediate-btn', 'cryst-respec-immediate-overlay-btn', 'cryst-open-overlay-btn',
        'cryst-close-overlay-btn', 'cryst-mobile-fab-close', 'cryst-jump-start-btn',
        'reactor-temp-slider', 'reactor-hum-slider', 'reactor-ph-slider', 'reactor-aeration-slider',
        'resonance-mode-container', 'btn-trigger-surge', 'reactor-vent-btn',
        'reactor-ripening-toggle-btn', 'reactor-seed-imprint-btn',
        'btn-auto-tune-goethite', 'btn-auto-tune-hematite', 'btn-auto-tune-magnetite'
    ];
    crystIds.forEach(id => makeEl('BUTTON', id));

    ctx.uiManager.elements = {
        reactorTempSlider: document.getElementById('reactor-temp-slider'),
        reactorHumSlider: document.getElementById('reactor-hum-slider'),
        reactorPhSlider: document.getElementById('reactor-ph-slider'),
        reactorVentBtn: document.getElementById('reactor-vent-btn'),
        reactorRipeningToggleBtn: document.getElementById('reactor-ripening-toggle-btn'),
        reactorSeedImprintBtn: document.getElementById('reactor-seed-imprint-btn')
    };
    ctx.uiManager.setupCrystEventListeners();

    // Verify key buttons actually have listeners and execute state changes when clicked!
    ['btn-trigger-surge', 'reactor-vent-btn', 'reactor-ripening-toggle-btn', 'reactor-seed-imprint-btn',
     'btn-auto-tune-goethite', 'btn-auto-tune-hematite', 'btn-auto-tune-magnetite',
     'cryst-subtab-gallery', 'cryst-subtab-lattice', 'cryst-subtab-trials', 'resonance-mode-container'
    ].forEach(id => {
        const el = document.getElementById(id);
        assert.ok(el.hasListener('click'), `Missing click listener on #${id}`);
    });

    // Click Ripening toggle -> state.reactorRipeningActive flips true
    document.getElementById('reactor-ripening-toggle-btn').dispatchEvent({ type: 'click' });
    assert.strictEqual(ctx.state.reactorRipeningActive, true, 'Ripening toggle click should activate ripening');

    // Click Auto-Tune Goethite -> temp becomes 30
    document.getElementById('btn-auto-tune-goethite').dispatchEvent({ type: 'click' });
    assert.strictEqual(ctx.state.reactorSettings.temperature, 30, 'Auto-tune Goethite should set temp=30');

    // Click Vent -> pressure drops
    const pBefore = ctx.state.reactorPressure;
    document.getElementById('reactor-vent-btn').dispatchEvent({ type: 'click' });
    assert.ok(ctx.state.reactorPressure < pBefore, 'Vent click should reduce reactor pressure');

    // Click Resonance mode button via delegation
    const resBtn = makeEl('BUTTON', 'resonance-btn-plate');
    resBtn.classList.add('resonance-mode-btn');
    resBtn.setAttribute('data-mode', 'plate');
    document.getElementById('resonance-mode-container').dispatchEvent({ type: 'click', target: resBtn });
    assert.strictEqual(ctx.state.crystalResonance.activeMode, 'plate', 'Resonance delegation should switch mode to plate');

    // Click Gallery Craft & Exhibit via delegation
    const craftBtn = makeEl('BUTTON', 'sc-action-btn-sc_scraper');
    craftBtn.classList.add('gallery-craft-btn');
    craftBtn.setAttribute('data-id', 'sc_scraper');
    document.getElementById('cryst-subtab-gallery').dispatchEvent({ type: 'click', target: craftBtn });
    assert.ok(ctx.state.unlockedSculptures.includes('sc_scraper'), 'Gallery delegation click should craft sc_scraper');

    const exhibitBtn = makeEl('BUTTON', 'sc-action-btn-sc_scraper-ex');
    exhibitBtn.classList.add('gallery-exhibit-btn');
    exhibitBtn.setAttribute('data-id', 'sc_scraper');
    document.getElementById('cryst-subtab-gallery').dispatchEvent({ type: 'click', target: exhibitBtn });
    assert.strictEqual(ctx.state.exhibitionSlots[0], 'sc_scraper', 'Gallery delegation click should exhibit sc_scraper');
});

// --- 2. Automation Controls (Auto-Click, Normal/Inf Upgrades, Bulk ON/OFF) ---
test('Auto-Click toggle controls Calc.getAutoClickRate() and Automation UI renders Auto-Click & Upgrade Auto-Buy', () => {
    ctx.state = ctx.createInitialState();
    ctx.state.exhibitionSlots = ['sc_scraper'];
    ctx.state.infinityUpgrades = ['inf_auto_upg'];
    ctx.state.isInfinityBroken = true;
    ctx.state.infinityCount = 10;
    ctx.state.totalInfinityCount = 10;

    assert.ok(ctx.Calc.getRawAutoClickRate() >= 1, 'Raw auto-click rate should be >= 1 with sc_scraper');
    assert.strictEqual(ctx.Calc.getAutoClickRate(), ctx.Calc.getRawAutoClickRate(), 'Auto-click enabled by default');

    ctx.state.autobuyers.autoClick = false;
    assert.strictEqual(ctx.Calc.getAutoClickRate(), 0, 'Auto-click rate should be 0 when toggled OFF');
    assert.ok(ctx.Calc.getRawAutoClickRate() >= 1, 'Raw auto-click rate still reported when OFF');

    const autobuyerList = makeEl('DIV', 'autobuyer-list');
    ctx.uiManager.elements = { autobuyerList };
    ctx.uiManager.updateAutobuyerUI(true);

    assert.ok(document.getElementById('toggle-auto-autoClick'), 'Auto-Click toggle should be rendered');
    assert.ok(document.getElementById('toggle-auto-normalUpgrades'), 'Normal Upgrades auto-buy toggle should be rendered');
    assert.ok(document.getElementById('toggle-auto-infUpgrades'), 'Infinity Upgrades auto-buy toggle should be rendered');
    assert.ok(document.getElementById('auto-all-on-btn'), 'Bulk All ON button should be rendered');
    assert.ok(document.getElementById('auto-all-off-btn'), 'Bulk All OFF button should be rendered');

    // Test auto-buying normal & infinity upgrades via runAutobuyers
    ctx.state.pointsLog = new ctx.Decimal(50);
    ctx.state.infinityPointsLog = new ctx.Decimal(20);
    ctx.state.autobuyers.normalUpgrades = true;
    ctx.state.autobuyers.infUpgrades = true;
    ctx.Auto.runAutobuyers('max', Date.now());
    assert.ok(ctx.state.upgrades.length > 0, 'Normal upgrades should be auto-bought when ON');
    assert.ok(ctx.state.infinityUpgrades.length > 1, 'Infinity upgrades should be auto-bought when ON');
    assert.ok(ctx.state.autoStats.upgradeBuys > 0, 'autoStats.upgradeBuys should increment');
});

// --- 3. Stats Expansion & Progressive Disclosure ---
test('Stats tab tracks Max/Total Rust and progressively reveals Prestige, Automation, and Crystallization sections', () => {
    ctx.state = ctx.createInitialState();
    ctx.state.dimensions = Array.from({ length: 8 }, (_, id) => ({
        id,
        countLog: new ctx.Decimal(id === 0 ? 2 : -Infinity),
        bought: id === 0 ? 1 : 0,
        baseCost: 10 * Math.pow(10, id),
        costLog: new ctx.Decimal(1 + id),
        baseProduction: 1
    }));
    ctx.state.pointsLog = new ctx.Decimal(5);
    ctx.gameLogic.produce(1.0);
    assert.ok(ctx.decGte(ctx.state.maxPointsLog, ctx.state.pointsLog), 'maxPointsLog should track peak rust');
    assert.ok(ctx.decGte(ctx.state.totalRustLog, ctx.state.pointsLog), 'totalRustLog should track cumulative rust');

    const statContainer = makeEl('DIV', 'stat-container');
    ctx.uiManager.elements = { statContainer };
    ctx.uiManager._statFilterMode = 'all';
    ctx.uiManager._lastStatFilterHash = null;

    // Early game: NO Prestige, NO Infinity, NO Automation, NO Crystallization, NO Eternity
    ctx.uiManager.updateStatUI();
    const filterBar = document.getElementById('stat-filter-bar');
    const bodyHost = document.getElementById('stat-body-host');
    assert.strictEqual(filterBar.style.display, 'none', 'Filter bar should be hidden in early game');
    assert.ok(bodyHost.innerHTML.includes('最大保有錆'), 'Early stats should show Max Rust');
    assert.ok(bodyHost.innerHTML.includes('累計獲得錆'), 'Early stats should show Cumulative Rust');
    assert.ok(!bodyHost.innerHTML.includes('自動化統計'), 'Early stats must NOT spoil Automation');
    assert.ok(!bodyHost.innerHTML.includes('錆結晶統計'), 'Early stats must NOT spoil Crystallization');
    assert.ok(!bodyHost.innerHTML.includes('保有・∞錆'), 'Early stats must NOT spoil Infinity');

    // Post-BC + Automation unlocked: filter bar appears with Automation, still no Crystallization
    ctx.state.totalPrestigeCount = 5;
    ctx.state.totalInfinityCount = 3;
    ctx.state.infinityCount = 3;
    ctx.state.infinityPointsLog = new ctx.Decimal(4);
    ctx.state.hasUnlockedAutomation = true;
    ctx.uiManager.updateStatUI();
    assert.strictEqual(filterBar.style.display, 'flex', 'Filter bar should show after Automation unlocks');
    assert.ok(bodyHost.innerHTML.includes('自動化統計'), 'All mode should show Automation stats');
    assert.ok(!bodyHost.innerHTML.includes('錆結晶統計'), 'Pre-Cryst must NOT show Crystallization stats');

    // Switch filter to 'manual' -> hides Automation stats
    ctx.uiManager._statFilterMode = 'manual';
    ctx.uiManager.updateStatUI();
    assert.ok(!bodyHost.innerHTML.includes('自動化統計'), 'Manual filter should hide Automation stats');
    assert.ok(bodyHost.innerHTML.includes('最大保有錆'), 'Manual filter should keep Rust stats');

    // Switch filter to 'auto' -> shows ONLY Automation stats
    ctx.uiManager._statFilterMode = 'auto';
    ctx.uiManager.updateStatUI();
    assert.ok(bodyHost.innerHTML.includes('自動化統計'), 'Auto filter should show Automation stats');
    assert.ok(!bodyHost.innerHTML.includes('最大保有錆'), 'Auto filter should hide non-auto Rust stats');

    // Post-Crystallization -> shows Crystallization filter & stats
    ctx.state.crystallizationCount = 1;
    ctx.state.totalCrystallizationCount = 1;
    ctx.state.crystalPoints = 42;
    ctx.uiManager._statFilterMode = 'crystal';
    ctx.uiManager.updateStatUI();
    assert.ok(filterBar.innerHTML.includes('錆結晶統計'), 'Crystallization filter button should appear');
    assert.ok(bodyHost.innerHTML.includes('錆結晶統計'), 'Crystal filter should show Crystallization stats');
    assert.ok(bodyHost.innerHTML.includes('42 CP'), 'Crystal stats should display current CP');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
