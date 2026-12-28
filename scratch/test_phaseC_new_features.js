/**
 * Phase C (v0.1.6.11) New Features Regression & Acceptance Test Suite
 * Verifies:
 *  1. Internal version 0.1.6.11 -> public v0.1.6, initial defaults & legacy migration
 *     for seenNewsIds, settings.resetTransformEffect, settings.holdToConfirmReset.
 *  2. Feature 1: Clickable News Ticker -> Newspaper Article Modal ("超次元錆日報")
 *     curated + fallback generation for all GAME_DATA.news items, modal open/close, seenNewsIds tracking.
 *  3. Feature 2: triggerResetTransformEffect for prestige, infinity, crystallization, eternity
 *     image/class changes, crystallization 2-stage swap, auto-revert, rapid re-trigger safety, and OFF no-op.
 *  4. Feature 3: setupHoldOrConfirm in mobile mode: holdToConfirmReset === false triggers immediate
 *     one-tap execution without confirm() or hold fill; holdToConfirmReset === true requires hold;
 *     runtime toggle takes effect immediately without reload.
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
        console.error(`         ${err && err.stack ? err.stack : err}`);
        failed++;
    }
}

function makeMockElement(id, tag = 'div') {
    const classes = new Set();
    const listeners = {};
    const styles = {};
    const attrs = {};
    const children = [];
    const el = {
        id,
        tagName: tag.toUpperCase(),
        textContent: '',
        innerHTML: '',
        src: '',
        disabled: false,
        children,
        style: new Proxy(styles, {
            set(target, prop, val) {
                target[prop] = val;
                return true;
            },
            get(target, prop) {
                if (prop === 'setProperty') return (k, v) => { target[k] = v; };
                if (prop === 'removeProperty') return (k) => { delete target[k]; };
                return target[prop] !== undefined ? target[prop] : '';
            }
        }),
        classList: {
            add: (...c) => c.forEach(x => classes.add(x)),
            remove: (...c) => c.forEach(x => classes.delete(x)),
            contains: (c) => classes.has(c),
            toggle: (c, force) => {
                if (force === undefined) {
                    if (classes.has(c)) classes.delete(c);
                    else classes.add(c);
                } else if (force) {
                    classes.add(c);
                } else {
                    classes.delete(c);
                }
            }
        },
        setAttribute: (k, v) => {
            attrs[k] = String(v);
            if (k === 'src') el.src = String(v);
        },
        getAttribute: (k) => (k in attrs ? attrs[k] : (k === 'src' ? el.src : null)),
        appendChild: (child) => { children.push(child); return child; },
        querySelector: (sel) => {
            if (sel === 'img') return children.find(c => c.tagName === 'IMG') || null;
            return null;
        },
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({ left: 0, top: 0, right: 200, bottom: 80 }),
        addEventListener: (type, fn) => {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
        },
        dispatchEvent: (type, eventObj = {}) => {
            const ev = Object.assign({
                type,
                target: el,
                cancelable: true,
                defaultPrevented: false,
                preventDefault() { this.defaultPrevented = true; },
                stopPropagation() {}
            }, eventObj);
            (listeners[type] || []).forEach(fn => fn(ev));
            return ev;
        }
    };
    return el;
}

function createSandbox() {
    const storage = new Map();
    const elements = new Map();
    const registerEl = (id, tag = 'div') => {
        const el = makeMockElement(id, tag);
        elements.set(id, el);
        return el;
    };

    // Register key DOM elements used by Phase C features
    const rustBtn = registerEl('rust-click-btn', 'div');
    const smileImg = registerEl('sabitaro-smile', 'img');
    smileImg.setAttribute('src', 'images/錆太郎_smile(透過).png');
    rustBtn.appendChild(smileImg);

    registerEl('news-ticker', 'div');
    registerEl('news-ticker-content', 'div');
    const newsModal = registerEl('modal-news-article', 'div');
    newsModal.style.display = 'none';
    registerEl('close-news-article-btn', 'button');
    registerEl('close-news-article-footer-btn', 'button');
    registerEl('news-article-issue', 'span');
    registerEl('news-article-date', 'span');
    registerEl('news-article-category', 'span');
    registerEl('news-article-headline', 'h2');
    registerEl('news-article-lead', 'p');
    registerEl('news-article-body', 'div');
    registerEl('news-article-column-title', 'div');
    registerEl('news-article-column-text', 'p');
    registerEl('news-article-reporter', 'div');
    registerEl('news-article-read-count', 'div');

    registerEl('toggle-reset-transform-btn', 'button');
    registerEl('toggle-hold-confirm-btn', 'button');

    // Fake controllable timers & RAF
    let nowMs = 1000;
    let nextTimerId = 1;
    const timers = new Map();
    const rafQueue = new Map();

    const fakeSetTimeout = (fn, delay = 0) => {
        const id = nextTimerId++;
        timers.set(id, { fn, runAt: nowMs + delay });
        return id;
    };
    const fakeClearTimeout = (id) => {
        timers.delete(id);
    };
    const fakeRAF = (fn) => {
        const id = nextTimerId++;
        rafQueue.set(id, fn);
        return id;
    };
    const fakeCancelRAF = (id) => {
        rafQueue.delete(id);
    };
    const advanceTime = (ms) => {
        nowMs += ms;
        // Drain timers due up to nowMs
        let progressed = true;
        while (progressed) {
            progressed = false;
            const due = [...timers.entries()]
                .filter(([, t]) => t.runAt <= nowMs)
                .sort((a, b) => a[1].runAt - b[1].runAt);
            for (const [id, t] of due) {
                if (timers.has(id)) {
                    timers.delete(id);
                    t.fn();
                    progressed = true;
                }
            }
        }
    };
    const flushRAF = () => {
        const entries = [...rafQueue.entries()];
        rafQueue.clear();
        for (const [, fn] of entries) fn(nowMs);
    };

    let confirmCalls = 0;
    let confirmReturn = true;
    let saveCalls = 0;

    const docListeners = {};
    const documentMock = {
        getElementById: (id) => elements.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: (tag) => makeMockElement('', tag),
        body: makeMockElement('body', 'body'),
        addEventListener: (type, fn) => {
            if (!docListeners[type]) docListeners[type] = [];
            docListeners[type].push(fn);
        },
        dispatchEvent: (type, ev) => {
            (docListeners[type] || []).forEach(fn => fn(ev));
        }
    };

    const sandbox = {
        console,
        Math,
        Date,
        JSON,
        Object,
        Array,
        String,
        Number,
        Boolean,
        RegExp,
        Error,
        TypeError,
        RangeError,
        Set,
        Map,
        parseInt,
        parseFloat,
        isNaN,
        isFinite,
        encodeURIComponent,
        decodeURIComponent,
        escape: (s) => encodeURIComponent(s),
        unescape: (s) => decodeURIComponent(s),
        btoa: (s) => Buffer.from(String(s), 'binary').toString('base64'),
        atob: (s) => Buffer.from(String(s), 'base64').toString('binary'),
        localStorage: {
            getItem: (k) => (storage.has(k) ? storage.get(k) : null),
            setItem: (k, v) => storage.set(k, String(v)),
            removeItem: (k) => storage.delete(k)
        },
        document: documentMock,
        performance: { now: () => nowMs },
        setTimeout: fakeSetTimeout,
        clearTimeout: fakeClearTimeout,
        requestAnimationFrame: fakeRAF,
        cancelAnimationFrame: fakeCancelRAF,
        alert: () => {},
        confirm: () => { confirmCalls++; return confirmReturn; },
        location: { reload: () => {} },
        SoundManager: { play: () => {} },
        innerWidth: 1200,
        addEventListener: () => {}
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);

    const filesToLoad = [
        'break_eternity.js',
        'data/database.js',
        'core/math_utils.js',
        'core/security_utils.js',
        'core/state_migrations.js',
        'core/state_manager.js',
        'ui/ui_manager.js',
        'ui/ui_mobile.js',
        'ui/ui_templates.js'
    ];

    for (const rel of filesToLoad) {
        const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        vm.runInContext(code, sandbox, { filename: rel });
    }

    // Wrap saveGame to count calls
    const origSave = sandbox.saveGame;
    sandbox.saveGame = () => {
        saveCalls++;
        if (typeof origSave === 'function') return origSave();
    };

    return {
        sandbox,
        elements,
        advanceTime,
        flushRAF,
        getConfirmCalls: () => confirmCalls,
        resetConfirmCalls: () => { confirmCalls = 0; },
        setConfirmReturn: (v) => { confirmReturn = v; },
        getSaveCalls: () => saveCalls
    };
}

console.log('=== Phase C (v0.1.6.11) New Features Test Suite ===');

const env = createSandbox();
const { sandbox, elements, advanceTime, flushRAF } = env;

// ---------------------------------------------------------------------------
// 1. Version & Migration Tests
// ---------------------------------------------------------------------------
test('Version is 0.1.6.11 (internal) -> v0.1.6 (public) with Phase C initial defaults', () => {
    const init = sandbox.createInitialState();
    assert.strictEqual(init.version, '0.1.6.11');
    assert.strictEqual(sandbox.stateManager.toInternalVersion(), '0.1.6.11');
    assert.strictEqual(sandbox.stateManager.toPublicVersion('0.1.6.11'), 'v0.1.6');
    assert(Array.isArray(init.seenNewsIds) && init.seenNewsIds.length === 0, 'seenNewsIds defaults to []');
    assert.strictEqual(init.settings.resetTransformEffect, true, 'resetTransformEffect defaults to true');
    assert.strictEqual(init.settings.holdToConfirmReset, true, 'holdToConfirmReset defaults to true');
});

test('stateMigrations.migrate safely backfills missing seenNewsIds / resetTransformEffect / holdToConfirmReset', () => {
    const initialState = sandbox.createInitialState();
    const legacyNoSettings = { version: '0.1.6.09', pointsLog: '5', totalRealTime: 10 };
    sandbox.stateMigrations.migrate(legacyNoSettings, initialState);
    assert(Array.isArray(legacyNoSettings.seenNewsIds) && legacyNoSettings.seenNewsIds.length === 0);
    assert.strictEqual(legacyNoSettings.settings.resetTransformEffect, true);
    assert.strictEqual(legacyNoSettings.settings.holdToConfirmReset, true);

    const legacyPartialSettings = {
        version: '0.1.6.09',
        pointsLog: '5',
        seenNewsIds: [0, '3', 3, -1, 'bad'],
        settings: { soundEnabled: false }
    };
    sandbox.stateMigrations.migrate(legacyPartialSettings, initialState);
    assert.deepStrictEqual(Array.from(legacyPartialSettings.seenNewsIds), [0, 3]);
    assert.strictEqual(legacyPartialSettings.settings.soundEnabled, false);
    assert.strictEqual(legacyPartialSettings.settings.resetTransformEffect, true);
    assert.strictEqual(legacyPartialSettings.settings.holdToConfirmReset, true);
});

// ---------------------------------------------------------------------------
// 2. Feature 1: Clickable News Ticker -> Newspaper Article Modal
// ---------------------------------------------------------------------------
test('Feature 1: Curated news articles exist (15+) and return rich structured newspaper articles', () => {
    const curatedKeys = Object.keys(sandbox.GAME_DATA.newsArticles || {});
    assert(curatedKeys.length >= 15, `Expected >=15 curated articles, got ${curatedKeys.length}`);

    const art0 = sandbox.uiManager.generateNewsArticle(0, sandbox.GAME_DATA.news[0]);
    assert.strictEqual(art0.category, '結晶科学');
    assert(art0.lead && art0.lead.length > 20);
    assert(Array.isArray(art0.paragraphs) && art0.paragraphs.length >= 2);
    assert(art0.reporter && art0.reporter.length > 0);
    assert(art0.columnText && art0.columnText.length > 0);
});

test('Feature 1: Smart fallback generator produces coherent articles for EVERY item in GAME_DATA.news', () => {
    const allNews = sandbox.GAME_DATA.news;
    assert(Array.isArray(allNews) && allNews.length > 100, 'GAME_DATA.news should have >100 items');

    const categoriesSeen = new Set();
    allNews.forEach((headline, idx) => {
        const art = sandbox.uiManager.generateNewsArticle(idx, headline);
        assert.strictEqual(art.index, idx);
        assert.strictEqual(art.headline, headline.trim());
        assert(art.category && art.category.length > 0, `Missing category for index ${idx}`);
        assert(art.lead && art.lead.length > 10, `Missing lead for index ${idx}`);
        assert(Array.isArray(art.paragraphs) && art.paragraphs.length >= 2, `Need >=2 paragraphs for index ${idx}`);
        assert(art.reporter && art.reporter.length > 0, `Missing reporter for index ${idx}`);
        categoriesSeen.add(art.category);
    });
    assert(categoriesSeen.size >= 5, `Expected >=5 distinct categories across news, got ${categoriesSeen.size}`);
});

test('Feature 1: openNewsArticle opens modal, tracks deduplicated seenNewsIds, updates footer, closeNewsArticle closes', () => {
    sandbox.state = sandbox.createInitialState();
    const ui = sandbox.uiManager;

    ui.setCurrentNews(2, sandbox.GAME_DATA.news[2]);
    assert.strictEqual(ui.currentNewsIndex, 2);
    assert.strictEqual(elements.get('news-ticker-content').textContent, sandbox.GAME_DATA.news[2]);

    ui.openNewsArticle();
    assert.strictEqual(elements.get('modal-news-article').style.display, 'flex');
    assert.strictEqual(elements.get('news-article-headline').textContent, sandbox.GAME_DATA.news[2]);
    assert.deepStrictEqual(Array.from(sandbox.state.seenNewsIds), [2]);
    assert.strictEqual(
        elements.get('news-article-read-count').textContent,
        `既読記事: 1 / ${sandbox.GAME_DATA.news.length}種（累計閲覧: 1回）`
    );

    // Opening same news again does not duplicate
    ui.openNewsArticle(2);
    assert.deepStrictEqual(Array.from(sandbox.state.seenNewsIds), [2]);

    // Opening a fallback news item increments seen count
    ui.openNewsArticle(50);
    assert.deepStrictEqual(Array.from(sandbox.state.seenNewsIds), [2, 50]);
    assert.strictEqual(
        elements.get('news-article-read-count').textContent,
        `既読記事: 2 / ${sandbox.GAME_DATA.news.length}種（累計閲覧: 3回）`
    );

    ui.closeNewsArticle();
    assert.strictEqual(elements.get('modal-news-article').style.display, 'none');
});

// ---------------------------------------------------------------------------
// 3. Feature 2: Reset Visual Transformation on Sabitaro Icon -> Auto-Revert
// ---------------------------------------------------------------------------
test('Feature 2: triggerResetTransformEffect transforms & auto-reverts for prestige, infinity, eternity', () => {
    sandbox.state = sandbox.createInitialState();
    sandbox.state.settings.resetTransformEffect = true;
    const ui = sandbox.uiManager;
    const container = elements.get('rust-click-btn');
    const img = elements.get('sabitaro-smile');
    const origSrc = 'images/錆太郎_smile(透過).png';
    img.setAttribute('src', origSrc);

    const cases = [
        { type: 'prestige', src: 'images/錆太郎_smile2.png', cls: 'sabitaro-transform-prestige' },
        { type: 'infinity', src: 'images/錆太郎_bikkuri2.png', cls: 'sabitaro-transform-infinity' },
        { type: 'eternity', src: 'images/錆太郎_iei.png', cls: 'sabitaro-transform-eternity' }
    ];

    for (const c of cases) {
        const ran = ui.triggerResetTransformEffect(c.type);
        assert.strictEqual(ran, true);
        assert.strictEqual(img.src, c.src, `${c.type} should switch img.src`);
        assert(container.classList.contains(c.cls), `${c.type} should add ${c.cls}`);
        assert(container.classList.contains('sabitaro-transform-active'));

        advanceTime(1100);
        assert.strictEqual(img.src, origSrc, `${c.type} should revert img.src`);
        assert(!container.classList.contains(c.cls), `${c.type} should remove ${c.cls}`);
        assert(!container.classList.contains('sabitaro-transform-active'));
    }
});

test('Feature 2: crystallization performs 2-stage swap (bikkuri -> silhouette) and auto-reverts', () => {
    sandbox.state = sandbox.createInitialState();
    sandbox.state.settings.resetTransformEffect = true;
    const ui = sandbox.uiManager;
    const container = elements.get('rust-click-btn');
    const img = elements.get('sabitaro-smile');
    const origSrc = 'images/錆太郎_smile(透過).png';
    img.setAttribute('src', origSrc);

    const ran = ui.triggerResetTransformEffect('crystallization');
    assert.strictEqual(ran, true);
    assert.strictEqual(img.src, 'images/錆太郎_bikkuri.png');
    assert(container.classList.contains('sabitaro-transform-crystallization'));

    advanceTime(500);
    assert.strictEqual(img.src, 'images/錆太郎_シルエット.png');

    advanceTime(650);
    assert.strictEqual(img.src, origSrc);
    assert(!container.classList.contains('sabitaro-transform-crystallization'));
    assert(!container.classList.contains('sabitaro-transform-active'));
});

test('Feature 2: rapid re-trigger safely cancels prior timer and still reverts to original src', () => {
    sandbox.state = sandbox.createInitialState();
    sandbox.state.settings.resetTransformEffect = true;
    const ui = sandbox.uiManager;
    const img = elements.get('sabitaro-smile');
    const origSrc = 'images/錆太郎_smile(透過).png';
    img.setAttribute('src', origSrc);

    ui.triggerResetTransformEffect('prestige');
    assert.strictEqual(img.src, 'images/錆太郎_smile2.png');

    advanceTime(300);
    ui.triggerResetTransformEffect('infinity');
    assert.strictEqual(img.src, 'images/錆太郎_bikkuri2.png');

    // Old timer would have fired at +700ms; should NOT revert early
    advanceTime(750);
    assert.strictEqual(img.src, 'images/錆太郎_bikkuri2.png');

    // New timer finishes at +1000ms from second trigger
    advanceTime(350);
    assert.strictEqual(img.src, origSrc);
});

test('Feature 2: triggerResetTransformEffect is a complete no-op when resetTransformEffect === false', () => {
    sandbox.state = sandbox.createInitialState();
    sandbox.state.settings.resetTransformEffect = false;
    const ui = sandbox.uiManager;
    const container = elements.get('rust-click-btn');
    const img = elements.get('sabitaro-smile');
    const origSrc = 'images/錆太郎_smile(透過).png';
    img.setAttribute('src', origSrc);

    const ran = ui.triggerResetTransformEffect('prestige');
    assert.strictEqual(ran, false);
    assert.strictEqual(img.src, origSrc);
    assert(!container.classList.contains('sabitaro-transform-prestige'));
    assert(!container.classList.contains('sabitaro-transform-active'));
});

// ---------------------------------------------------------------------------
// 4. Feature 3: Toggleable Hold-to-Confirm for Reset Buttons (Mobile)
// ---------------------------------------------------------------------------
test('Feature 3: setupHoldOrConfirm in mobile mode executes immediately without confirm() when holdToConfirmReset === false', () => {
    sandbox.state = sandbox.createInitialState();
    sandbox.state.uiMode = 'mobile';
    sandbox.state.settings.holdToConfirmReset = false;

    const btn = makeMockElement('test-prestige-btn', 'button');
    let actionCount = 0;
    env.resetConfirmCalls();

    sandbox.uiManager.setupHoldOrConfirm(btn, () => { actionCount++; }, '転生？');

    // touchstart should NOT start hold fill or preventDefault
    const touchEv = btn.dispatchEvent('touchstart');
    assert.strictEqual(touchEv.defaultPrevented, false, 'touchstart should not preventDefault when hold is OFF');
    assert(!btn.classList.contains('hold-confirm-btn'), 'hold-confirm-btn should not be added when hold is OFF');

    // Single click immediately executes action with NO confirm()
    btn.dispatchEvent('click');
    assert.strictEqual(actionCount, 1, 'Single click should execute action immediately');
    assert.strictEqual(env.getConfirmCalls(), 0, 'confirm() must NOT be called when holdToConfirmReset === false');
});

test('Feature 3: setupHoldOrConfirm in mobile mode requires 1s hold when holdToConfirmReset === true & respects live toggle', () => {
    sandbox.state = sandbox.createInitialState();
    sandbox.state.uiMode = 'mobile';
    sandbox.state.settings.holdToConfirmReset = true;

    const btn = makeMockElement('test-infinity-btn', 'button');
    let actionCount = 0;
    env.resetConfirmCalls();

    sandbox.uiManager.setupHoldOrConfirm(btn, () => { actionCount++; }, 'BC?');

    // Single click does nothing when hold is required on mobile
    btn.dispatchEvent('click');
    assert.strictEqual(actionCount, 0);
    assert.strictEqual(env.getConfirmCalls(), 0);

    // Start hold -> progress starts
    btn.dispatchEvent('mousedown');
    assert(btn.classList.contains('hold-confirm-btn'), 'hold-confirm-btn should be added on hold start');

    // Advance 500ms -> not yet complete
    advanceTime(500);
    flushRAF();
    assert.strictEqual(actionCount, 0);

    // Advance another 600ms (total 1100ms >= 1000ms) -> executes!
    advanceTime(600);
    flushRAF();
    assert.strictEqual(actionCount, 1);
    assert.strictEqual(env.getConfirmCalls(), 0);
    assert(!btn.classList.contains('hold-confirm-btn'), 'hold-confirm-btn should be cleaned up after completion');

    // Now toggle holdToConfirmReset to false WITHOUT re-binding -> single click works immediately!
    sandbox.state.settings.holdToConfirmReset = false;
    btn.dispatchEvent('click');
    assert.strictEqual(actionCount, 2, 'Live toggle to OFF must take effect immediately without reload');
    assert.strictEqual(env.getConfirmCalls(), 0);

    // Toggle back to desktop mode -> confirm() is used again
    sandbox.state.uiMode = 'modern';
    env.setConfirmReturn(true);
    btn.dispatchEvent('click');
    assert.strictEqual(actionCount, 3);
    assert.strictEqual(env.getConfirmCalls(), 1);
});

// ---------------------------------------------------------------------------
// 5. HTML & CSS Structural Integrity Checks
// ---------------------------------------------------------------------------
test('index.html & style.css contain required Phase C modal, toggles, and mobile 44px touch targets', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');

    assert(html.includes('id="news-ticker"'), 'index.html must have #news-ticker');
    assert(html.includes('id="modal-news-article"'), 'index.html must have #modal-news-article');
    assert(html.includes('超次元錆日報'), 'index.html must have 超次元錆日報 masthead');
    assert(html.includes('id="toggle-reset-transform-btn"'), 'index.html must have #toggle-reset-transform-btn');
    assert(html.includes('id="toggle-hold-confirm-btn"'), 'index.html must have #toggle-hold-confirm-btn');
    assert(html.includes('リセット時の錆太郎変身演出'), 'Options tab label for reset transform missing');
    assert(html.includes('リセットボタン長押し必須 (モバイル)'), 'Options tab label for hold-to-confirm missing');

    assert(css.includes('.sabitaro-transform-prestige'), 'style.css missing prestige transform class');
    assert(css.includes('.sabitaro-transform-infinity'), 'style.css missing infinity transform class');
    assert(css.includes('.sabitaro-transform-crystallization'), 'style.css missing crystallization transform class');
    assert(css.includes('.sabitaro-transform-eternity'), 'style.css missing eternity transform class');
    assert(css.includes('#toggle-reset-transform-btn') && css.includes('#toggle-hold-confirm-btn'), 'style.css missing mobile 44px rule for new toggles');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
