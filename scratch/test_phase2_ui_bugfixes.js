/**
 * scratch/test_phase2_ui_bugfixes.js
 * Phase 2 (UI/Bug Fixes A-D + Priority QoL #15 & #16) Regression Test Suite
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  [PASS] ${name}`);
        passed++;
    } catch (err) {
        console.error(`  [FAIL] ${name}`);
        console.error(`         ${err.message}`);
        failed++;
    }
}

// --- Lightweight DOM Mock ---
function createMockElement(tag = 'div', attrs = {}) {
    const classes = new Set();
    const listeners = {};
    const children = [];
    const el = {
        tagName: tag.toUpperCase(),
        attributes: { ...attrs },
        style: {},
        textContent: '',
        innerHTML: '',
        children,
        classList: {
            add: (c) => classes.add(c),
            remove: (c) => classes.delete(c),
            contains: (c) => classes.has(c)
        },
        setAttribute: (k, v) => { el.attributes[k] = String(v); },
        getAttribute: (k) => (k in el.attributes ? el.attributes[k] : null),
        addEventListener: (ev, fn) => {
            if (!listeners[ev]) listeners[ev] = [];
            listeners[ev].push(fn);
        },
        dispatchEvent: (ev, eventObj = {}) => {
            (listeners[ev] || []).forEach(fn => fn(eventObj));
        },
        appendChild: (child) => { children.push(child); return child; },
        remove: () => {},
        querySelectorAll: () => [],
        closest: (selector) => {
            if (selector === '[draggable="true"][data-sculpture-id]' && el.attributes.draggable === 'true' && el.attributes['data-sculpture-id']) return el;
            if (selector === '.gallery-pedestal-card[data-slot-idx]' && classes.has('gallery-pedestal-card') && 'data-slot-idx' in el.attributes) return el;
            return null;
        },
        contains: () => false,
        get offsetHeight() { return 0; }
    };
    return el;
}

const domById = {};
const windowMock = {
    addEventListener: () => {},
    removeEventListener: () => {},
    debugSpeed: 1,
    document: {
        body: createMockElement('body'),
        getElementById: (id) => domById[id] || null,
        querySelectorAll: () => [],
        addEventListener: () => {},
        createElement: (tag) => createMockElement(tag)
    }
};
global.window = windowMock;
global.document = windowMock.document;

// Load break_eternity.js
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'break_eternity.js'), 'utf8'));
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

// Global state mock
global.state = {
    version: '0.1.7',
    pointsLog: new Decimal(10),
    pendingPointsLog: new Decimal(-Infinity),
    prestigePointsLog: new Decimal(-Infinity),
    infinityPointsLog: new Decimal(-Infinity),
    eternalPointsLog: new Decimal(-Infinity),
    crystalPoints: 0,
    rawCrystallon: 0,
    crystallizationCount: 0,
    totalClicks: 0,
    prestigeCount: 0,
    totalPrestigeCount: 0,
    infinityCount: 0,
    totalInfinityCount: 0,
    isInfinityBroken: false,
    isProcessingOfflineTime: false,
    uiMode: 'modern',
    showSidePanel: true,
    uiFocusLayer: 0,
    notation: 'Scientific',
    activeChallenge: null,
    activeCrystalTrial: null,
    challengeLevels: {},
    trialLevels: {},
    unlockedStudies: [],
    exhibitionSlots: [null, null],
    unlockedSculptures: [],
    sculpturePolish: {},
    reactorSettings: { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 },
    crystalMass: { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 },
    dimensions: Array(8).fill(null).map((_, i) => ({
        countLog: i === 0 ? new Decimal(2) : new Decimal(-Infinity),
        baseProduction: 1,
        bought: i === 0 ? 10 : 0
    })),
    historyLog: { prestige: [], infinity: [], eternity: [] },
    eternalUpgrades: [],
    infinityUpgrades: [],
    upgrades: [],
    achievements: [],
    achievementDates: {},
    prestigeMilestones: [],
    infinityMilestones: [],
    autobuyers: {}
};
window.state = global.state;
global.saveGame = () => {};

// Load core + logic + UI files
const filesToLoad = [
    'core/math_utils.js',
    'data/database.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/challenge_logic.js',
    'logic/crystallization_logic.js',
    'ui/ui_formatter.js',
    'ui/ui_manager.js',
    'ui/ui_templates.js',
    'ui/ui_crystallization.js'
];
filesToLoad.forEach(f => {
    vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'));
});
Object.assign(global, window);

const styleCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const uiManagerSrc = fs.readFileSync(path.join(ROOT, 'ui/ui_manager.js'), 'utf8');
const uiTemplatesSrc = fs.readFileSync(path.join(ROOT, 'ui/ui_templates.js'), 'utf8');

console.log('=== Phase 2 UI/Bug Fixes & QoL Tests ===');

// --- Bug A ---
test('Bug A: #debug-floating-window.minimized overrides min-height, height, width, min-width, resize', () => {
    const m = styleCss.match(/#debug-floating-window\.minimized\s*\{([^}]*)\}/);
    assert(m, 'Missing #debug-floating-window.minimized rule');
    const body = m[1];
    assert(body.includes('min-height: 0 !important'), 'Missing min-height: 0 !important');
    assert(body.includes('height: 42px !important'), 'Missing height: 42px !important');
    assert(body.includes('width: 260px !important'), 'Missing width: 260px !important');
    assert(body.includes('min-width: 220px !important'), 'Missing min-width: 220px !important');
    assert(body.includes('resize: none !important'), 'Missing resize: none !important');
});

test('Bug A: setupFloatingDebugWindow ignores .debug-control-btn in drag mousedown', () => {
    assert(uiManagerSrc.includes("closest('.debug-control-btn')"), 'Missing .debug-control-btn guard in setupFloatingDebugWindow');
});

// --- Bug B ---
test('Bug B: .top-controls & modern mode use repeat(2, minmax(0, 1fr)) and :has() full-width Tick rule', () => {
    const baseMatch = styleCss.match(/\.top-controls\s*\{([^}]*)\}/);
    assert(baseMatch && baseMatch[1].includes('repeat(2, minmax(0, 1fr))'), '.top-controls must use repeat(2, minmax(0, 1fr))');
    const modernMatch = styleCss.match(/body\.ui-mode-modern\s+\.top-controls\s*\{([^}]*)\}/);
    assert(modernMatch && modernMatch[1].includes('repeat(2, minmax(0, 1fr))'), 'modern .top-controls must use repeat(2, minmax(0, 1fr))');
    assert(styleCss.includes('.top-controls:has(#prestige-btn[style*="display: none"]) #tick-btn'), 'Missing :has() full-width Tick rule');
    const mobileMatch = styleCss.match(/body\.ui-mode-mobile\s+\.top-controls\s*\{([^}]*)\}/);
    assert(mobileMatch && mobileMatch[1].includes('1fr !important'), 'Mobile .top-controls must remain 1fr !important');
});

// --- Bug C ---
test('Bug C: Calc.getAutoClickRate and getAutoClickRPSLog calculate accurately', () => {
    state.eternalUpgrades = [];
    state.exhibitionSlots = [null, null];
    assert.strictEqual(Calc.getAutoClickRate(), 0);
    assert.strictEqual(Calc.getAutoClickRPSLog().toNumber(), -Infinity);

    state.eternalUpgrades = ['et_auto_p'];
    assert.strictEqual(Calc.getAutoClickRate(), 10);
    const expectedLog = Calc.getClickPowerLog().add(Math.log10(10));
    assert(Math.abs(Calc.getAutoClickRPSLog().toNumber() - expectedLog.toNumber()) < 1e-9);

    state.eternalUpgrades = [];
    state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];
    state.sculpturePolish = {};
    // 1 + 9 = 10, * 2 for master_workshop synergy = 20
    assert.strictEqual(Calc.getAutoClickRate(), 20);
});

test('Bug C: updateUIHeader and updatePermanentSidebar show click RPS when auto-click is ON', () => {
    const pointEl = createMockElement('span');
    const unitEl = createMockElement('span');
    const statusEl = createMockElement('div');
    const sidebarEl = createMockElement('div');
    uiManager.elements = {
        pointDisplay: pointEl,
        resourceUnit: unitEl,
        dynamicStatusLine: statusEl,
        permanentSidebar: sidebarEl
    };

    state.eternalUpgrades = [];
    state.exhibitionSlots = [null, null];
    state.uiFocusLayer = 0;
    uiManager.updateUIHeader('Scientific');
    assert(!statusEl.textContent.includes('うち自動クリック:'), 'Should not show +クリック when auto-click is OFF');
    uiManager.updatePermanentSidebar();
    assert(!sidebarEl.innerHTML.includes('うち自動クリック:'), 'Sidebar should not show クリック when auto-click is OFF');

    state.eternalUpgrades = ['et_auto_p'];
    uiManager.updateUIHeader('Scientific');
    assert(statusEl.textContent.includes('(うち自動クリック: '), 'Should show (うち自動クリック: ...) in header when auto-click is ON');
    uiManager.updatePermanentSidebar();
    assert(sidebarEl.innerHTML.includes('うち自動クリック:'), 'Sidebar should show うち自動クリック:.../s when auto-click is ON');
});

// --- Bug D ---
test('Bug D: showToast / processToastQueue distinguishes achievements, milestones, general notifications, and strings', () => {
    const toastContainer = createMockElement('div');
    domById['toast-container'] = toastContainer;
    uiManager.elements.toastContainer = toastContainer;

    const captureToast = (payload) => {
        toastContainer.children.length = 0;
        uiManager.showToast(payload);
        assert.strictEqual(toastContainer.children.length, 1, 'Toast element should be appended');
        const el = toastContainer.children[0];
        // Dismiss immediately so queue is unlocked for next call
        el.dispatchEvent('click');
        return el.innerHTML;
    };

    const achHtml = captureToast({ id: 'ach_1', name: '最初の錆', desc: '説明' });
    assert(achHtml.includes('実績解除: 最初の錆'), `Expected achievement title, got: ${achHtml}`);
    assert(achHtml.includes('🏆'), 'Achievement default icon should be 🏆');

    const msHtml = captureToast({ name: '転生10回', effect: '転生マイルストーン', desc: '自動化解禁' });
    assert(msHtml.includes('転生マイルストーン: 転生10回'), `Expected milestone title, got: ${msHtml}`);
    assert(!msHtml.includes('実績解除:'), 'Milestone must not say 実績解除:');

    const genHtml = captureToast({ name: '自動購入設定', icon: '🤖', desc: 'Max一括購入に変更' });
    assert(genHtml.includes('<div class="toast-title">自動購入設定</div>'), `Expected plain title, got: ${genHtml}`);
    assert(!genHtml.includes('実績解除:'), 'General notification must not say 実績解除:');
    assert(genHtml.includes('🤖'), 'Expected custom icon 🤖');

    const blowoutHtml = captureToast({ name: '熱暴走', description: '急冷ペナルティ発生' });
    assert(blowoutHtml.includes('急冷ペナルティ発生'), 'Should fall back to a.description');
    assert(blowoutHtml.includes('ℹ️'), 'Non-achievement default icon should be ℹ️');

    const strHtml = captureToast('単純な文字列通知');
    assert(strHtml.includes('<div class="toast-title">通知</div>'), 'String toast title should be 通知');
    assert(strHtml.includes('単純な文字列通知'), 'String toast desc should contain message');
    assert(!strHtml.includes('実績解除:'), 'String toast must not say 実績解除:');

    assert(!uiTemplatesSrc.includes('showToast(`次元自動購入モード'), 'ui_templates.js must use this.showToast({...})');
});

// --- QoL #15 ---
test('QoL #15: Standard notation formats 1e3, 1e15, 999.99e63 rollover, 1e308, 1e924, and falls back > tier 999', () => {
    assert.strictEqual(formatDecimal(new Decimal('1e3'), 'Standard'), '1.00K');
    assert.strictEqual(formatDecimal(new Decimal('1e15'), 'Standard'), '1.00Qa');
    assert.strictEqual(formatDecimal(new Decimal('999.99e63'), 'Standard'), '1.00UVg');
    assert.strictEqual(formatDecimal(new Decimal('1e308'), 'Standard'), '100.00UCe');
    assert.strictEqual(formatDecimal(new Decimal('1e924'), 'Standard'), '1.00SpTc');
    assert.strictEqual(formatDecimal(new Decimal('1e3000'), 'Standard'), '1.00e3,000');
});

test('QoL #15: index.html Standard tooltip and ui_manager.js showOfflineReport notation key', () => {
    assert(indexHtml.includes('data-notation="Standard" title="K, M, B, T, Qa, Qi..."'), 'Missing title tooltip on Standard button');
    assert(!uiManagerSrc.includes('state.options && state.options.notation'), 'showOfflineReport must not read state.options.notation');
    assert(uiManagerSrc.includes("const notation = state.notation || 'Scientific';"), 'showOfflineReport must read state.notation || Scientific');
});

// --- QoL #16 ---
test('QoL #16: Sculpture Gallery Drag & Drop markup, catalog->slot exhibit, slot<->slot swap, and drag guard', () => {
    const slotsContainer = createMockElement('div');
    const catalogContainer = createMockElement('div');
    const buffsContainer = createMockElement('div');
    const galleryTab = createMockElement('div');
    domById['gallery-slots-container'] = slotsContainer;
    domById['gallery-catalog-container'] = catalogContainer;
    domById['gallery-buffs-container'] = buffsContainer;
    domById['cryst-subtab-gallery'] = galleryTab;

    state.unlockedSculptures = ['sc_scraper', 'sc_precision_chisel'];
    state.exhibitionSlots = ['sc_scraper', null];
    state.unlockedStudies = [51]; // ensure >= 2 slots if Calc.ensureExhibitionSlots checks it

    // Stub Calc.ensureExhibitionSlots to keep our 2 slots
    const origEnsure = Calc.ensureExhibitionSlots;
    Calc.ensureExhibitionSlots = () => {
        if (!Array.isArray(state.exhibitionSlots) || state.exhibitionSlots.length < 2) {
            state.exhibitionSlots = [state.exhibitionSlots?.[0] || null, null];
        }
    };

    uiManager.updateGalleryUI();
    assert(slotsContainer.innerHTML.includes('data-slot-idx="0" draggable="true" data-sculpture-id="sc_scraper"'), 'Occupied pedestal missing drag attributes');
    assert(slotsContainer.innerHTML.includes('data-slot-idx="1"'), 'Empty pedestal missing data-slot-idx');
    assert(catalogContainer.innerHTML.includes('class="gallery-catalog-card" draggable="true" data-sculpture-id="sc_precision_chisel"'), 'Crafted non-exhibited catalog card missing drag attributes');

    // Attach event handlers via setupCrystEventListeners
    uiManager.setupCrystEventListeners();

    // 1. Catalog -> Slot 1 drop
    const catalogCard = createMockElement('div', { draggable: 'true', 'data-sculpture-id': 'sc_precision_chisel' });
    const pedestal1 = createMockElement('div', { 'data-slot-idx': '1' });
    pedestal1.classList.add('gallery-pedestal-card');
    let transferred = '';
    const dt = {
        effectAllowed: '',
        dropEffect: '',
        setData: (_, v) => { transferred = v; },
        getData: () => transferred
    };

    galleryTab.dispatchEvent('dragstart', { target: catalogCard, dataTransfer: dt });
    // While dragging, updateGalleryUI should NOT overwrite DOM
    const frozenHtml = slotsContainer.innerHTML;
    state.exhibitionSlots = ['sc_scraper', null];
    slotsContainer.innerHTML = 'FROZEN_DURING_DRAG';
    uiManager.updateGalleryUI();
    assert.strictEqual(slotsContainer.innerHTML, 'FROZEN_DURING_DRAG', 'updateGalleryUI must skip DOM updates while dragging');
    slotsContainer.innerHTML = frozenHtml;

    galleryTab.dispatchEvent('drop', { target: pedestal1, dataTransfer: dt, preventDefault: () => {} });
    assert.deepStrictEqual(state.exhibitionSlots, ['sc_scraper', 'sc_precision_chisel'], 'Catalog -> Slot drop should exhibit sculpture');

    // 2. Slot 0 <-> Slot 1 swap
    const pedestal0 = createMockElement('div', { draggable: 'true', 'data-sculpture-id': 'sc_scraper', 'data-slot-idx': '0' });
    pedestal0.classList.add('gallery-pedestal-card');
    galleryTab.dispatchEvent('dragstart', { target: pedestal0, dataTransfer: dt });
    galleryTab.dispatchEvent('drop', { target: pedestal1, dataTransfer: dt, preventDefault: () => {} });
    assert.deepStrictEqual(state.exhibitionSlots, ['sc_precision_chisel', 'sc_scraper'], 'Slot 0 -> Slot 1 drop should swap sculptures');

    // Verify CSS rules
    assert(styleCss.includes('.gallery-catalog-card[draggable="true"]'), 'Missing draggable catalog CSS');
    assert(styleCss.includes('.gallery-pedestal-card.drag-over'), 'Missing drag-over pedestal CSS');

    Calc.ensureExhibitionSlots = origEnsure;
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
