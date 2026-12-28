/**
 * Regression test for:
 * 1. IC cooldown live display update & expiration reset
 * 2. IC cooldown strict start blocking
 * 3. Milestones & Crystallization (Lattice + Gallery) anti-flicker DOM stability
 * 4. Sculpture Catalog Craft & Exhibit clickability
 * 5. All 10 sculptures have valid existing image files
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

console.log('=== IC Cooldown, Anti-Flicker & Sculpture Gallery Tests ===');

// Minimal DOM mock supporting innerHTML, getElementById, classList, style, events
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
            disabled: false,
            style: {},
            children: [],
            innerHTMLWrites: 0,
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
            querySelectorAll() { return []; },
            closest(sel) {
                if (sel.startsWith('.') && classes.has(sel.slice(1))) return el;
                return null;
            },
            addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
            dispatchEvent(evt) { (listeners[evt.type] || []).forEach(fn => fn(evt)); },
            contains() { return false; }
        };
        Object.defineProperty(el, 'innerHTML', {
            get() { return this._innerHTML; },
            set(v) {
                this._innerHTML = String(v);
                this.innerHTMLWrites++;
                // Auto-register any id="..." found in HTML for getElementById lookups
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
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    LZString: { compressToEncodedURIComponent: s => s, decompressFromEncodedURIComponent: s => s },
    SoundManager: { play: () => {} },
    currentTab: 'challenges',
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
loadScript('ui/ui_formatter.js');
loadScript('ui/ui_templates.js');
loadScript('ui/ui_crystallization.js');
loadScript('ui/ui_manager.js');

// Test 1: All 10 sculptures have valid existing image files
test('All 10 sculptures in GAME_DATA.sculptures have valid image paths on disk', () => {
    const sculptures = ctx.GAME_DATA.sculptures;
    assert.strictEqual(sculptures.length, 10, `Expected 10 sculptures, got ${sculptures.length}`);
    sculptures.forEach(sc => {
        assert.ok(sc.image && sc.image.startsWith('images/sculptures/'), `${sc.id} missing image path`);
        const fullPath = path.join(rootDir, sc.image);
        assert.ok(fs.existsSync(fullPath), `Image file missing: ${fullPath}`);
        assert.ok(fs.statSync(fullPath).size > 500, `Image file too small: ${fullPath}`);
    });
});

// Test 2: IC cooldown live update, block while active, and auto-clear on expiry
test('IC cooldown updates live, disables & blocks start while active, and clears on expiry', () => {
    ctx.state = ctx.createInitialState();
    const challengeList = makeEl('DIV', 'challenge-list');
    ctx.uiManager.elements = { challengeList };

    // Put IC 1 on 120s cooldown
    ctx.state.challengeCooldowns = { 1: Date.now() + 120000 };
    ctx.uiManager.updateChallengeUI(true);

    const btn1 = document.getElementById('handle-ch-1');
    assert.ok(btn1, 'handle-ch-1 button should exist');
    assert.strictEqual(btn1.disabled, true, 'Button should be disabled during cooldown');
    assert.ok(btn1.textContent.includes('クールダウン中'), `Expected cooldown text, got: ${btn1.textContent}`);

    // Clicking while on cooldown must NOT start IC 1
    btn1.onclick();
    assert.strictEqual(ctx.state.activeChallenge, null, 'IC 1 must NOT start during cooldown');

    // Also Action.startChallenge(1) must return false
    assert.strictEqual(ctx.Action.startChallenge(1), false, 'Action.startChallenge(1) must return false during cooldown');

    // Advance cooldown to 45s remaining and call updateChallengeUI(false) (normal frame)
    ctx.state.challengeCooldowns[1] = Date.now() + 45000;
    const writesBefore = challengeList.innerHTMLWrites;
    ctx.uiManager.updateChallengeUI(false);
    assert.strictEqual(challengeList.innerHTMLWrites, writesBefore, 'Challenge list must NOT rebuild innerHTML on cooldown tick');
    assert.ok(btn1.textContent.includes('45s') || btn1.textContent.includes('44s'), `Countdown should update live, got: ${btn1.textContent}`);

    // Expire cooldown and call updateChallengeUI(false)
    ctx.state.challengeCooldowns[1] = Date.now() - 1000;
    ctx.uiManager.updateChallengeUI(false);
    assert.strictEqual(btn1.disabled, false, 'Button should re-enable after cooldown expires');
    assert.strictEqual(btn1.textContent, '挑戦開始', `Button text should revert to 挑戦開始, got: ${btn1.textContent}`);
    assert.strictEqual(ctx.state.challengeCooldowns[1], undefined, 'Expired cooldown entry should be cleaned up');
});

// Test 3: Milestone UI does NOT rebuild cards innerHTML every frame
test('updateMilestoneUI updates top goal in-place and does not rebuild milestone cards every frame', () => {
    ctx.state = ctx.createInitialState();
    ctx.state.pointsLog = new ctx.Decimal(15);
    const milestoneList = makeEl('DIV', 'milestone-list');
    ctx.uiManager.elements = { milestoneList };

    ctx.uiManager.updateMilestoneUI();
    const cardsHost = document.getElementById('milestone-cards-host');
    const topHost = document.getElementById('milestone-top-goal-host');
    assert.ok(cardsHost && topHost, 'Milestone hosts should be created');
    const cardsWrites1 = cardsHost.innerHTMLWrites;
    const topWrites1 = topHost.innerHTMLWrites;

    // Simulate rust increasing on next frame
    ctx.state.pointsLog = new ctx.Decimal(16.5);
    ctx.uiManager.updateMilestoneUI();
    assert.strictEqual(cardsHost.innerHTMLWrites, cardsWrites1, 'Milestone cards should NOT rewrite innerHTML on normal frame');
    assert.strictEqual(topHost.innerHTMLWrites, topWrites1, 'Milestone top goal card should NOT rewrite innerHTML when goal unchanged');
});

// Test 4: Gallery UI does NOT rewrite catalog innerHTML when crystalMass ticks, and Craft/Exhibit work
test('updateGalleryUI preserves catalog DOM across crystalMass ticks and Craft/Exhibit succeed', () => {
    ctx.state = ctx.createInitialState();
    ctx.state.crystallizationCount = 1;
    ctx.state.totalCrystallizationCount = 1;
    ctx.state.crystalMass = { goethite: 25, hematite: 0, magnetite: 0, akaganeite: 0 };
    ctx.state.exhibitionSlots = [null];
    ctx.state.unlockedSculptures = [];

    const slotsEl = makeEl('DIV', 'gallery-slots-container');
    const catalogEl = makeEl('DIV', 'gallery-catalog-container');
    const buffsEl = makeEl('DIV', 'gallery-buffs-container');
    const synEl = makeEl('DIV', 'gallery-synergies-container');

    ctx.uiManager._lastGalleryCatalogStructHash = null;
    ctx.uiManager.updateGalleryUI();
    assert.ok(catalogEl.innerHTML.includes('images/sculptures/sc_scraper.jpg'), 'Catalog should include sculpture image');
    const catalogWrites1 = catalogEl.innerHTMLWrites;

    // Simulate reactor producing crystal mass every frame
    ctx.state.crystalMass.goethite = 25.37;
    ctx.uiManager.updateGalleryUI();
    ctx.state.crystalMass.goethite = 25.92;
    ctx.uiManager.updateGalleryUI();
    assert.strictEqual(catalogEl.innerHTMLWrites, catalogWrites1, 'Catalog container must NOT rebuild innerHTML as crystalMass ticks');

    // Craft sc_scraper
    const craftOk = ctx.Action.craftSculpture('sc_scraper');
    assert.strictEqual(craftOk, true, 'Action.craftSculpture("sc_scraper") should succeed');
    assert.ok(ctx.state.unlockedSculptures.includes('sc_scraper'), 'sc_scraper should be unlocked');

    // Exhibit sc_scraper
    const exhibitOk = ctx.Action.exhibitSculpture('sc_scraper');
    assert.strictEqual(exhibitOk, true, 'Action.exhibitSculpture("sc_scraper") should succeed');
    assert.strictEqual(ctx.state.exhibitionSlots[0], 'sc_scraper', 'sc_scraper should be exhibited in slot 0');

    // Re-render gallery and verify pedestal shows sculpture image
    ctx.uiManager.updateGalleryUI();
    assert.ok(slotsEl.innerHTML.includes('images/sculptures/sc_scraper.jpg'), 'Pedestal should render sculpture image');
});

// Test 5: Lattice UI summary container does NOT rewrite innerHTML every frame
test('updateLatticeUI summary container is hash-guarded against per-frame innerHTML flicker', () => {
    const summaryEl = makeEl('DIV', 'cryst-lattice-summary-container');
    ctx.uiManager._lastLatticeSummaryHash = null;
    ctx.uiManager.updateLatticeUI();
    const writes1 = summaryEl.innerHTMLWrites;
    ctx.uiManager.updateLatticeUI();
    ctx.uiManager.updateLatticeUI();
    assert.strictEqual(summaryEl.innerHTMLWrites, writes1, 'Lattice summary must NOT rewrite innerHTML when unchanged');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
