/**
 * Feature Request #22: Version & Asset Integrity Test
 * Verifies:
 *  1. core/state_manager.js CURRENT_VERSION ("0.1.7.01"), toInternalVersion, toPublicVersion, createInitialState().version
 *  2. core/state_migrations.js migration & version normalization behavior (including loadGame version upgrade)
 *  3. All local <script src="..."> and <link rel="stylesheet" href="..."> assets in index.html exist on disk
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
        console.error(`         ${err && err.message ? err.message : err}`);
        failed++;
    }
}

function createSandbox() {
    const storage = new Map();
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
        alert: () => {},
        confirm: () => true,
        location: { reload: () => {} },
        setTimeout,
        clearTimeout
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
        'core/state_manager.js'
    ];

    for (const rel of filesToLoad) {
        const fullPath = path.join(ROOT, rel);
        const code = fs.readFileSync(fullPath, 'utf8');
        vm.runInContext(code, sandbox, { filename: rel });
    }

    return sandbox;
}

console.log('=== Version & Asset Integrity Test (Feature Request #22) ===');

const sandbox = createSandbox();
const stateManagerSrc = fs.readFileSync(path.join(ROOT, 'core/state_manager.js'), 'utf8');

test('core/state_manager.js defines CURRENT_VERSION === "0.1.7.01"', () => {
    const match = stateManagerSrc.match(/const\s+CURRENT_VERSION\s*=\s*["']([^"']+)["']/);
    assert(match, 'CURRENT_VERSION constant not found in core/state_manager.js');
    assert.strictEqual(match[1], '0.1.7.01');
});

test('createInitialState().version === "0.1.7.01"', () => {
    const init = sandbox.createInitialState();
    assert(init && typeof init === 'object', 'createInitialState() must return an object');
    assert.strictEqual(init.version, '0.1.7.01');
});

test('stateManager.toInternalVersion normalizes version strings properly', () => {
    const sm = sandbox.stateManager;
    assert.strictEqual(sm.toInternalVersion(), '0.1.7.01');
    assert.strictEqual(sm.toInternalVersion(''), '0.1.7.01');
    assert.strictEqual(sm.toInternalVersion('v0.1.6'), '0.1.6.00');
    assert.strictEqual(sm.toInternalVersion('0.1.6'), '0.1.6.00');
    assert.strictEqual(sm.toInternalVersion('v0.1.7.00'), '0.1.7.00');
    assert.strictEqual(sm.toInternalVersion('v0.1.7.01'), '0.1.7.01');
    assert.strictEqual(sm.toInternalVersion('0.1.7.01'), '0.1.7.01');
    assert.strictEqual(sm.toInternalVersion('  v0.1.5  '), '0.1.5.00');
});

test('stateManager.toPublicVersion returns "v0.1.7" for current internal version', () => {
    const sm = sandbox.stateManager;
    assert.strictEqual(sm.toPublicVersion(), 'v0.1.7');
    assert.strictEqual(sm.toPublicVersion('0.1.7.01'), 'v0.1.7');
    assert.strictEqual(sm.toPublicVersion('v0.1.7.01'), 'v0.1.7');
    assert.strictEqual(sm.toPublicVersion('0.1.7'), 'v0.1.7');
    assert.strictEqual(sm.toPublicVersion('v0.1.7'), 'v0.1.7');
});

test('core/state_migrations.js migrates legacy saves cleanly and normalizes version on load', () => {
    const sm = sandbox.stateManager;
    const migrations = sandbox.stateMigrations;
    const initialState = sandbox.createInitialState();

    // Legacy v0.1.3 save object
    const legacy = {
        version: 'v0.1.3',
        pointsLog: '10',
        challengesCompleted: [1, 2],
        totalRealTime: 100
    };

    migrations.migrateChallenges(legacy);
    migrations.migrate(legacy, initialState);

    assert.strictEqual(legacy.challengeLevels[4], 1, 'Legacy IC 1 should map to new IC 4 Lv1');
    assert.strictEqual(legacy.challengeLevels[1], 1, 'Legacy IC 2 should map to new IC 1 Lv1');
    assert(Array.isArray(legacy.achievements), 'achievements array should be initialized');
    assert(Array.isArray(legacy.prestigeMilestones), 'prestigeMilestones array should be initialized');
    assert(legacy.tutorialGuide && typeof legacy.tutorialGuide === 'object', 'tutorialGuide should be initialized');
    assert.strictEqual(sm.toInternalVersion(legacy.version), '0.1.3.00');
    assert.strictEqual(sm.toPublicVersion(legacy.version), 'v0.1.3');

    // Verify loadGame updates loaded version to CURRENT_VERSION ("0.1.7.01")
    const legacySavePayload = JSON.stringify({
        version: 'v0.1.5',
        pointsLog: '5',
        totalRealTime: 42
    });
    sandbox.localStorage.setItem('sabitaro-save-v010', legacySavePayload);
    sandbox.state = sandbox.createInitialState();
    const loadedOk = sm.loadGame();
    assert.strictEqual(loadedOk, true, 'loadGame() should return true on valid legacy save');
    assert.strictEqual(sandbox.state.version, '0.1.7.01');
    assert.strictEqual(sm.toPublicVersion(sandbox.state.version), 'v0.1.7');
});

test('index.html local <script> and CSS <link> references all exist on disk', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const missing = [];
    const checked = [];

    // Match <script ... src="...">
    const scriptRegex = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
    let m;
    while ((m = scriptRegex.exec(html)) !== null) {
        const rawSrc = m[1].trim();
        if (/^(https?:)?\/\//i.test(rawSrc) || /^data:/i.test(rawSrc)) continue;
        const cleanPath = rawSrc.split('?')[0].split('#')[0];
        const fullPath = path.join(ROOT, cleanPath);
        checked.push(cleanPath);
        if (!fs.existsSync(fullPath)) {
            missing.push(`script: ${cleanPath}`);
        }
    }

    // Match <link ... rel="stylesheet" ... href="..."> (in either attribute order)
    const linkRegex = /<link\b[^>]*>/gi;
    while ((m = linkRegex.exec(html)) !== null) {
        const tag = m[0];
        if (!/\brel\s*=\s*["'][^"']*stylesheet[^"']*["']/i.test(tag)) continue;
        const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
        if (!hrefMatch) continue;
        const rawHref = hrefMatch[1].trim();
        if (/^(https?:)?\/\//i.test(rawHref) || /^data:/i.test(rawHref)) continue;
        const cleanPath = rawHref.split('?')[0].split('#')[0];
        const fullPath = path.join(ROOT, cleanPath);
        checked.push(cleanPath);
        if (!fs.existsSync(fullPath)) {
            missing.push(`stylesheet: ${cleanPath}`);
        }
    }

    assert(checked.length >= 15, `Expected at least 15 local assets in index.html, found ${checked.length}`);
    assert.strictEqual(missing.length, 0, `Missing assets referenced in index.html:\n  - ${missing.join('\n  - ')}`);
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
