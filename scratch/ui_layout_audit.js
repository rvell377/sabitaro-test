/**
 * Sabitaro Real Browser (Headless Edge via CDP) UI & Mobile Layout Audit
 * Read-only on production files. Temporary script under scratch/.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const HTTP_PORT = 8765;
const CDP_PORT = 9223;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
};

function startStaticServer(rootDir, port) {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
            let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
            if (!filePath.startsWith(rootDir)) {
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }
            fs.stat(filePath, (err, stat) => {
                if (err || !stat.isFile()) {
                    res.writeHead(404);
                    res.end('Not Found');
                    return;
                }
                const ext = path.extname(filePath).toLowerCase();
                res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
                fs.createReadStream(filePath).pipe(res);
            });
        });
        server.on('error', reject);
        server.listen(port, '127.0.0.1', () => resolve(server));
    });
}

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function waitForCDP(port, timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(`http://127.0.0.1:${port}/json/list`);
            if (res.ok) {
                const list = await res.json();
                const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
                if (page) return page.webSocketDebuggerUrl;
            }
        } catch {}
        await sleep(200);
    }
    throw new Error('Timed out waiting for Edge CDP endpoint');
}

class CDPClient {
    constructor(wsUrl) {
        this.wsUrl = wsUrl;
        this.id = 0;
        this.pending = new Map();
        this.listeners = new Map();
    }

    async connect() {
        return new Promise((resolve, reject) => {
            this.ws = new WebSocket(this.wsUrl);
            this.ws.addEventListener('open', () => resolve());
            this.ws.addEventListener('error', (err) => reject(err));
            this.ws.addEventListener('message', (event) => {
                const msg = JSON.parse(event.data);
                if (msg.id && this.pending.has(msg.id)) {
                    const { resolve, reject } = this.pending.get(msg.id);
                    this.pending.delete(msg.id);
                    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
                    else resolve(msg.result);
                } else if (msg.method) {
                    const cbs = this.listeners.get(msg.method) || [];
                    for (const cb of cbs) cb(msg.params);
                }
            });
        });
    }

    on(method, cb) {
        if (!this.listeners.has(method)) this.listeners.set(method, []);
        this.listeners.get(method).push(cb);
    }

    send(method, params = {}) {
        const id = ++this.id;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }

    async eval(expression) {
        const res = await this.send('Runtime.evaluate', {
            expression: `(async () => { ${expression} })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        if (res.exceptionDetails) {
            throw new Error('Eval exception: ' + JSON.stringify(res.exceptionDetails));
        }
        return res.result ? res.result.value : undefined;
    }

    close() {
        if (this.ws) this.ws.close();
    }
}

async function setViewport(cdp, width, height, mobile = false) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: mobile ? 2 : 1,
        mobile,
    });
    await cdp.eval(`window.dispatchEvent(new Event('resize'));`);
    await sleep(250);
}

async function runAudit() {
    const server = await startStaticServer(ROOT_DIR, HTTP_PORT);
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sabitaro-edge-'));
    const edgeProc = spawn(EDGE_PATH, [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${userDataDir}`,
        'about:blank'
    ], { stdio: 'ignore' });

    const report = {
        runtime: {
            consoleErrors: [],
            consoleWarnings: [],
            pageExceptions: [],
            failedRequests: [],
            httpErrors: [],
        },
        desktop: {},
        mobile: {},
        topControls: {},
        debugWindow: {},
        mobileNavSwitch: {},
        modals375: {},
        overlaps: {},
        domStructureBugs: {},
    };

    let cdp = null;
    try {
        const wsUrl = await waitForCDP(CDP_PORT);
        cdp = new CDPClient(wsUrl);
        await cdp.connect();

        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');
        await cdp.send('Network.enable');

        cdp.on('Runtime.consoleAPICalled', (p) => {
            const text = (p.args || []).map(a => a.value ?? a.description ?? '').join(' ');
            if (p.type === 'error') report.runtime.consoleErrors.push(text);
            else if (p.type === 'warning') report.runtime.consoleWarnings.push(text);
        });
        cdp.on('Runtime.exceptionThrown', (p) => {
            report.runtime.pageExceptions.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || JSON.stringify(p));
        });
        cdp.on('Network.responseReceived', (p) => {
            if (p.response.status >= 400) {
                report.runtime.httpErrors.push({ url: p.response.url, status: p.response.status });
            }
        });
        cdp.on('Network.loadingFailed', (p) => {
            report.runtime.failedRequests.push({ errorText: p.errorText, type: p.type, canceled: p.canceled });
        });

        await setViewport(cdp, 1280, 800, false);
        await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
        await sleep(1800);

        // Dismiss major update modal if shown on fresh load, and record if it appeared
        const initialStateInfo = await cdp.eval(`
            const majorModal = document.getElementById('major-update-popup-modal');
            const majorVisible = majorModal && getComputedStyle(majorModal).display !== 'none';
            if (majorVisible) {
                const playBtn = document.getElementById('update-popup-play-btn');
                if (playBtn) playBtn.click();
                else majorModal.style.display = 'none';
            }
            return {
                title: document.title,
                majorUpdateShownOnFreshLoad: majorVisible,
                hasState: typeof state !== 'undefined',
                hasUiManager: typeof uiManager !== 'undefined',
                hasDebugManager: typeof debugManager !== 'undefined',
                initialUiMode: typeof state !== 'undefined' ? state.uiMode : null,
            };
        `);
        report.initialStateInfo = initialStateInfo;
        await sleep(300);

        // Check DOM structural bugs (e.g., modals trapped inside #tutorial-guide-container)
        report.domStructureBugs = await cdp.eval(`
            const tut = document.getElementById('tutorial-guide-container');
            const mSculp = document.getElementById('modal-sculpture-replace');
            const mPreset = document.getElementById('modal-preset-load-confirm');
            return {
                sculptureModalInsideTutorial: !!(tut && mSculp && tut.contains(mSculp)),
                presetModalInsideTutorial: !!(tut && mPreset && tut.contains(mPreset)),
                sculptureModalParentId: mSculp && mSculp.parentElement ? mSculp.parentElement.id : null,
                presetModalParentId: mPreset && mPreset.parentElement ? mPreset.parentElement.id : null,
            };
        `);

        // Inject helper functions into page for layout measurement
        await cdp.eval(`
            window.__auditHelpers = {
                isVisible(el) {
                    if (!el) return false;
                    const s = getComputedStyle(el);
                    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                },
                selector(el) {
                    if (!el) return '';
                    let s = el.tagName.toLowerCase();
                    if (el.id) s += '#' + el.id;
                    else if (el.className && typeof el.className === 'string') {
                        const cls = el.className.trim().split(/\\s+/).slice(0, 2).join('.');
                        if (cls) s += '.' + cls;
                    }
                    return s;
                },
                measureLayout(checkTouchTargets = false) {
                    const vw = window.innerWidth;
                    const vh = window.innerHeight;
                    const docSW = document.documentElement.scrollWidth;
                    const bodySW = document.body.scrollWidth;
                    const overflowing = [];
                    const all = document.querySelectorAll('*');
                    for (const el of all) {
                        if (!this.isVisible(el)) continue;
                        const r = el.getBoundingClientRect();
                        if (r.right > vw + 1 || r.left < -1) {
                            // skip ticker content inside overflow:hidden
                            let clipped = false;
                            let p = el.parentElement;
                            while (p && p !== document.body && p !== document.documentElement) {
                                const ps = getComputedStyle(p);
                                if (ps.overflowX === 'hidden' || ps.overflow === 'hidden' || ps.overflowX === 'auto' || ps.overflowX === 'scroll') {
                                    clipped = true;
                                    break;
                                }
                                p = p.parentElement;
                            }
                            if (!clipped) {
                                overflowing.push({
                                    sel: this.selector(el),
                                    left: Math.round(r.left * 10) / 10,
                                    right: Math.round(r.right * 10) / 10,
                                    width: Math.round(r.width * 10) / 10,
                                    overflowRight: Math.round((r.right - vw) * 10) / 10,
                                });
                            }
                        }
                    }
                    overflowing.sort((a, b) => b.overflowRight - a.overflowRight);

                    let touchAudit = null;
                    if (checkTouchTargets) {
                        const interactive = document.querySelectorAll('button, a[href], input, select, summary, [role="button"], .close-btn');
                        const small = [];
                        let totalVisible = 0;
                        for (const el of interactive) {
                            if (!this.isVisible(el)) continue;
                            const r = el.getBoundingClientRect();
                            totalVisible++;
                            if (r.width < 43.5 || r.height < 43.5) {
                                small.push({
                                    sel: this.selector(el),
                                    text: (el.textContent || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 30),
                                    w: Math.round(r.width * 10) / 10,
                                    h: Math.round(r.height * 10) / 10,
                                });
                            }
                        }
                        touchAudit = {
                            totalVisibleInteractive: totalVisible,
                            under44Count: small.length,
                            minW: small.length ? Math.min(...small.map(x => x.w)) : null,
                            minH: small.length ? Math.min(...small.map(x => x.h)) : null,
                            samples: small.slice(0, 30),
                        };
                    }

                    return {
                        vw, vh, docSW, bodySW,
                        hasHorizontalOverflow: docSW > vw || bodySW > vw,
                        overflowPx: Math.max(docSW - vw, bodySW - vw),
                        overflowingElements: overflowing.slice(0, 15),
                        touchAudit,
                    };
                },
                rectsOverlap(r1, r2) {
                    if (!r1 || !r2) return false;
                    return !(r1.right <= r2.left + 1 || r1.left >= r2.right - 1 || r1.bottom <= r2.top + 1 || r1.top >= r2.bottom - 1);
                },
                rectObj(el) {
                    if (!el || !this.isVisible(el)) return null;
                    const r = el.getBoundingClientRect();
                    return {
                        top: Math.round(r.top * 10) / 10,
                        bottom: Math.round(r.bottom * 10) / 10,
                        left: Math.round(r.left * 10) / 10,
                        right: Math.round(r.right * 10) / 10,
                        width: Math.round(r.width * 10) / 10,
                        height: Math.round(r.height * 10) / 10,
                    };
                },
                setGameStage(stage) {
                    if (stage === 'early') {
                        // keep fresh or reset light
                        state.points = new Decimal(50);
                        state.totalPoints = new Decimal(50);
                        state.prestigePoints = new Decimal(0);
                        state.infinityPoints = new Decimal(0);
                        state.bigCrunchCount = 0;
                        state.brokenInfinity = false;
                        state.eternityPoints = new Decimal(0);
                        state.eternityCount = 0;
                        state.crystallizationCount = 0;
                        state.crystallizationUnlocked = false;
                        state.tutorialStep = 0;
                        state.tutorialSkipped = false;
                        if (uiManager.updateTutorialGuide) uiManager.updateTutorialGuide();
                    } else if (stage === 'post_bc') {
                        state.points = new Decimal('1e310');
                        state.totalPoints = new Decimal('1e310');
                        state.prestigePoints = new Decimal('1e50');
                        state.infinityPoints = new Decimal('500');
                        state.bigCrunchCount = 5;
                        state.brokenInfinity = true;
                        state.challengesUnlocked = true;
                        state.automationUnlocked = true;
                        state.crystallizationUnlocked = false;
                        state.tutorialSkipped = true;
                        if (uiManager.updateTutorialGuide) uiManager.updateTutorialGuide();
                    } else if (stage === 'post_cryst') {
                        state.points = new Decimal('1e1000');
                        state.totalPoints = new Decimal('1e1000');
                        state.prestigePoints = new Decimal('1e200');
                        state.infinityPoints = new Decimal('1e50');
                        state.bigCrunchCount = 50;
                        state.brokenInfinity = true;
                        state.eternityPoints = new Decimal('100');
                        state.eternityCount = 3;
                        state.brokenEternity = true;
                        state.crystallizationUnlocked = true;
                        state.crystallizationCount = 10;
                        state.crystalPoints = new Decimal('5000');
                        state.rawCrystallon = new Decimal('1e6');
                        if (state.crystallization) {
                            state.crystallization.latticeUnlocked = true;
                            state.crystallization.trialsUnlocked = true;
                            state.crystallization.totalMass = 1e6;
                            state.crystallization.milestones = [1,2,3,4,5,6,7,8,9,10];
                        }
                        if (state.autobuyers) {
                            Object.keys(state.autobuyers).forEach(k => {
                                state.autobuyers[k].unlocked = true;
                                state.autobuyers[k].active = true;
                            });
                        }
                        if (state.upgrades) {
                            state.upgrades.autoClick = 1;
                        }
                        state.autoClickEnabled = true;
                        state.tutorialSkipped = true;
                        if (uiManager.updateTutorialGuide) uiManager.updateTutorialGuide();
                    }
                    if (uiManager.updateUI) uiManager.updateUI();
                    if (uiManager.updateMobileSubNav) uiManager.updateMobileSubNav();
                }
            };
        `);

        // 1. DESKTOP AUDIT (1280x800): Classic, Horizontal, Modern x Early, Post-BC, Post-Cryst
        await setViewport(cdp, 1280, 800, false);
        for (const mode of ['classic', 'horizontal', 'modern']) {
            report.desktop[mode] = {};
            for (const stage of ['early', 'post_bc', 'post_cryst']) {
                await cdp.eval(`
                    state.uiMode = '${mode}';
                    state.hasExplicitlySetUiMode = true;
                    uiManager.applyUIMode(true);
                    window.__auditHelpers.setGameStage('${stage}');
                    if (typeof switchTab === 'function') switchTab('dimensions');
                `);
                await sleep(250);
                report.desktop[mode][stage] = await cdp.eval(`return window.__auditHelpers.measureLayout(false);`);
            }
        }

        // 2. MOBILE AUDIT (375x812 and 390x844) in Mobile UI mode
        for (const vp of [{ name: '375x812', w: 375, h: 812 }, { name: '390x844', w: 390, h: 844 }]) {
            await setViewport(cdp, vp.w, vp.h, true);
            report.mobile[vp.name] = {};
            for (const stage of ['early', 'post_bc', 'post_cryst']) {
                await cdp.eval(`
                    state.uiMode = 'mobile';
                    state.hasExplicitlySetUiMode = true;
                    uiManager.applyUIMode(true);
                    window.__auditHelpers.setGameStage('${stage}');
                    if (typeof switchTab === 'function') switchTab('dimensions');
                `);
                await sleep(300);
                report.mobile[vp.name][stage] = await cdp.eval(`return window.__auditHelpers.measureLayout(true);`);
            }
        }

        // Focus remaining detailed mobile checks on 375x812
        await setViewport(cdp, 375, 812, true);
        await cdp.eval(`
            state.uiMode = 'mobile';
            state.hasExplicitlySetUiMode = true;
            uiManager.applyUIMode(true);
            window.__auditHelpers.setGameStage('post_bc');
            if (typeof switchTab === 'function') switchTab('dimensions');
        `);
        await sleep(300);

        // 3. TOP CONTROLS (.top-controls) button widths when #infinity-btn is hidden vs visible
        report.topControls = await cdp.eval(`
            const measureBtns = () => {
                const container = document.querySelector('.top-controls');
                const ids = ['tick-btn', 'prestige-btn', 'infinity-btn', 'eternity-btn'];
                const btns = {};
                for (const id of ids) {
                    const el = document.getElementById(id);
                    btns[id] = el ? {
                        display: getComputedStyle(el).display,
                        rect: window.__auditHelpers.rectObj(el),
                    } : null;
                }
                return {
                    containerRect: window.__auditHelpers.rectObj(container),
                    gridTemplateColumns: container ? getComputedStyle(container).gridTemplateColumns : null,
                    buttons: btns,
                };
            };

            // Hidden infinity-btn (early)
            window.__auditHelpers.setGameStage('early');
            const infBtn = document.getElementById('infinity-btn');
            const preBtn = document.getElementById('prestige-btn');
            if (infBtn) infBtn.style.display = 'none';
            if (preBtn) preBtn.style.display = 'none';
            const tickOnly = measureBtns();

            if (preBtn) preBtn.style.display = 'block';
            const tickAndPrestige = measureBtns();

            // Visible infinity-btn (post_bc)
            window.__auditHelpers.setGameStage('post_bc');
            if (preBtn) preBtn.style.display = 'block';
            if (infBtn) infBtn.style.display = 'block';
            const withInfinity = measureBtns();

            // Post cryst with eternity
            window.__auditHelpers.setGameStage('post_cryst');
            const etArea = document.getElementById('eternity-area-btn');
            if (etArea) etArea.style.display = 'block';
            const withEternity = measureBtns();

            return { tickOnly, tickAndPrestige, withInfinity, withEternity };
        `);

        // 4. DEBUG FLOATING WINDOW open vs minimized on 375x812 AND 1280x800
        report.debugWindow = await cdp.eval(`
            const win = document.getElementById('debug-floating-window');
            if (!win) return { error: 'not found' };
            state.devMode = true;
            document.body.classList.add('dev-mode');
            win.classList.remove('hidden');
            win.classList.remove('minimized');
            win.style.display = '';
            const openRect = window.__auditHelpers.rectObj(win);
            const openLayout = window.__auditHelpers.measureLayout(false);

            // Minimize
            const minBtn = document.getElementById('debug-min-btn');
            if (minBtn) minBtn.click();
            else win.classList.add('minimized');
            const minRect = window.__auditHelpers.rectObj(win);
            const minLayout = window.__auditHelpers.measureLayout(false);

            // Close again for clean state
            win.classList.add('hidden');
            win.classList.remove('minimized');
            state.devMode = false;
            document.body.classList.remove('dev-mode');

            return {
                viewport: { w: window.innerWidth, h: window.innerHeight },
                openRect,
                openOverflowsViewportRight: openRect ? openRect.right > window.innerWidth : null,
                openOverflowsViewportLeft: openRect ? openRect.left < 0 : null,
                openDocOverflowPx: openLayout.overflowPx,
                minRect,
                minOverflowsViewportRight: minRect ? minRect.right > window.innerWidth : null,
                minDocOverflowPx: minLayout.overflowPx,
            };
        `);

        // 5. MOBILE BOTTOM NAV & FLOATING SUB-NAV SWITCHING across ALL tab groups (Post-Cryst, 375x812)
        await cdp.eval(`
            window.__auditHelpers.setGameStage('post_cryst');
            // Ensure all group/subtab buttons are visible as in post_cryst
            ['tab-group-crystallization','tab-group-automation','tab-btn-challenges','tab-btn-milestones','tab-btn-infinity','tab-btn-eternal'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = '';
            });
            ['cryst-subtab-btn-lattice','cryst-subtab-btn-trials'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.remove('locked');
            });
            if (uiManager.updateUI) uiManager.updateUI();
            if (uiManager.updateMobileSubNav) uiManager.updateMobileSubNav();
        `);
        await sleep(300);

        report.mobileNavSwitch = await cdp.eval(`
            const navBtns = Array.from(document.querySelectorAll('#mobile-bottom-nav .mobile-nav-btn'));
            const results = [];
            for (const btn of navBtns) {
                const vis = window.__auditHelpers.isVisible(btn);
                const label = btn.textContent.trim().replace(/\\s+/g, ' ');
                const rect = window.__auditHelpers.rectObj(btn);
                if (!vis) {
                    results.push({ label, visible: false });
                    continue;
                }
                btn.click();
                await new Promise(r => setTimeout(r, 150));
                const subContainer = document.getElementById('mobile-sub-nav-container');
                const subVisible = window.__auditHelpers.isVisible(subContainer);
                const subBtns = subVisible ? Array.from(subContainer.querySelectorAll('.mobile-sub-nav-btn')).map(sb => ({
                    label: sb.textContent.trim(),
                    active: sb.classList.contains('active'),
                    rect: window.__auditHelpers.rectObj(sb),
                })) : [];

                // Test clicking each sub-nav button
                const subClickResults = [];
                if (subVisible) {
                    const liveSubBtns = Array.from(subContainer.querySelectorAll('.mobile-sub-nav-btn'));
                    for (let i = 0; i < liveSubBtns.length; i++) {
                        const freshBtns = Array.from(subContainer.querySelectorAll('.mobile-sub-nav-btn'));
                        const sb = freshBtns[i];
                        if (!sb) continue;
                        const sLabel = sb.textContent.trim();
                        sb.click();
                        await new Promise(r => setTimeout(r, 150));
                        const lay = window.__auditHelpers.measureLayout(true);
                        // Check if lattice overlay opened
                        const latticeOverlay = document.getElementById('cryst-lattice-overlay');
                        const latticeOpen = latticeOverlay && window.__auditHelpers.isVisible(latticeOverlay);
                        if (latticeOpen) {
                            const closeBtn = document.getElementById('cryst-close-overlay-btn');
                            if (closeBtn) closeBtn.click();
                            else latticeOverlay.style.display = 'none';
                            await new Promise(r => setTimeout(r, 100));
                        }
                        subClickResults.push({
                            subLabel: sLabel,
                            currentTab: typeof currentTab !== 'undefined' ? currentTab : null,
                            crystSubTab: state.crystallizationSubTab || null,
                            latticeOverlayOpened: !!latticeOpen,
                            overflowPx: lay.overflowPx,
                            overflowingTop3: lay.overflowingElements.slice(0, 3),
                            under44Count: lay.touchAudit ? lay.touchAudit.under44Count : null,
                        });
                    }
                } else {
                    const lay = window.__auditHelpers.measureLayout(true);
                    subClickResults.push({
                        subLabel: '(no sub-nav)',
                        currentTab: typeof currentTab !== 'undefined' ? currentTab : null,
                        overflowPx: lay.overflowPx,
                        overflowingTop3: lay.overflowingElements.slice(0, 3),
                        under44Count: lay.touchAudit ? lay.touchAudit.under44Count : null,
                    });
                }

                results.push({
                    label,
                    visible: true,
                    rect,
                    subNavVisible: subVisible,
                    subNavRect: window.__auditHelpers.rectObj(subContainer),
                    subBtns,
                    subClickResults,
                });
            }
            return {
                bottomNavRect: window.__auditHelpers.rectObj(document.getElementById('mobile-bottom-nav')),
                navItems: results,
            };
        `);

        // 6. OVERLAP CHECKS on 375x812 (tutorial box, toast, bottom nav, sub nav, header, bottom-most content)
        report.overlaps = await cdp.eval(`
            const h = window.__auditHelpers;
            // Switch to dimensions with tutorial visible
            h.setGameStage('early');
            if (typeof switchTab === 'function') switchTab('dimensions');
            const tutEl = document.getElementById('tutorial-guide-container');
            if (tutEl) tutEl.style.display = 'block';
            await new Promise(r => setTimeout(r, 150));

            const headerRect = h.rectObj(document.querySelector('header.fixed-header'));
            const bottomNavRect = h.rectObj(document.getElementById('mobile-bottom-nav'));
            const subNavRect = h.rectObj(document.getElementById('mobile-sub-nav-container'));
            const tutRect = h.rectObj(tutEl);

            // Trigger toast
            if (uiManager.showToast) {
                uiManager.showToast({ name: 'レイアウト検証トースト', desc: '位置と重なりを計測中' });
            }
            await new Promise(r => setTimeout(r, 150));
            const toastEl = document.querySelector('.achievement-toast, .toast, #toast-container .toast, [class*="toast"]');
            const toastRect = h.rectObj(toastEl);

            // Also check when scrolled to bottom of dimensions tab: does bottom nav cover the last dimension row?
            window.scrollTo(0, document.documentElement.scrollHeight);
            await new Promise(r => setTimeout(r, 150));
            const dimRows = document.querySelectorAll('#dimension-list tr');
            const lastRow = dimRows[dimRows.length - 1];
            const lastRowRect = h.rectObj(lastRow);
            const bottomNavRectAtBottom = h.rectObj(document.getElementById('mobile-bottom-nav'));
            const subNavRectAtBottom = h.rectObj(document.getElementById('mobile-sub-nav-container'));
            window.scrollTo(0, 0);

            if (tutEl) tutEl.style.display = 'none';

            return {
                headerRect,
                bottomNavRect,
                subNavRect,
                tutRect,
                tutorialOverlapsBottomNav: h.rectsOverlap(tutRect, bottomNavRect),
                tutorialOverlapsSubNav: h.rectsOverlap(tutRect, subNavRect),
                toastSelector: toastEl ? h.selector(toastEl) : null,
                toastRect,
                toastOverlapsHeader: h.rectsOverlap(toastRect, headerRect),
                toastOverlapsBottomNav: h.rectsOverlap(toastRect, bottomNavRect),
                lastDimRowRectAtMaxScroll: lastRowRect,
                lastDimRowCoveredByBottomNav: h.rectsOverlap(lastRowRect, bottomNavRectAtBottom),
                lastDimRowCoveredBySubNav: h.rectsOverlap(lastRowRect, subNavRectAtBottom),
            };
        `);

        // 7. MODALS ON 375x812 (visibility, overflow, scrollability)
        report.modals375 = await cdp.eval(`
            const h = window.__auditHelpers;
            const modalIds = [
                'offline-modal',
                'crunch-settings-modal',
                'crystallization-tutorial-modal',
                'major-update-popup-modal',
                'changelog-modal',
                'modal-sculpture-replace',
                'modal-preset-load-confirm',
                'cryst-lattice-overlay',
            ];
            // Make sure tutorial container is hidden (normal post-tutorial state)
            const tut = document.getElementById('tutorial-guide-container');
            if (tut) tut.style.display = 'none';
            if (uiManager.renderChangelogAccordion) {
                try { uiManager.renderChangelogAccordion(); } catch {}
            }

            const out = {};
            for (const id of modalIds) {
                const el = document.getElementById(id);
                if (!el) { out[id] = { exists: false }; continue; }
                const prevDisplay = el.style.display;
                el.style.display = 'flex';
                await new Promise(r => setTimeout(r, 100));

                const visible = h.isVisible(el);
                const content = el.querySelector('.modal-content, .cryst-lattice-overlay-body') || el.firstElementChild;
                const body = el.querySelector('.modal-body, .cryst-lattice-overlay-body');
                const contentRect = h.rectObj(content);
                const bodyRect = h.rectObj(body);
                const contentStyle = content ? getComputedStyle(content) : null;
                const bodyStyle = body ? getComputedStyle(body) : null;

                out[id] = {
                    exists: true,
                    visibleWhenOpenedWithTutorialHidden: visible,
                    contentRect,
                    contentOverflowsWidth: contentRect ? (contentRect.right > window.innerWidth + 1 || contentRect.left < -1) : null,
                    contentOverflowsHeight: contentRect ? (contentRect.bottom > window.innerHeight + 1 || contentRect.top < -1) : null,
                    contentScrollHeight: content ? content.scrollHeight : null,
                    contentClientHeight: content ? content.clientHeight : null,
                    contentOverflowY: contentStyle ? contentStyle.overflowY : null,
                    bodyScrollHeight: body ? body.scrollHeight : null,
                    bodyClientHeight: body ? body.clientHeight : null,
                    bodyOverflowY: bodyStyle ? bodyStyle.overflowY : null,
                    scrollable: !!(
                        (body && (bodyStyle.overflowY === 'auto' || bodyStyle.overflowY === 'scroll')) ||
                        (content && (contentStyle.overflowY === 'auto' || contentStyle.overflowY === 'scroll')) ||
                        (getComputedStyle(el).overflowY === 'auto' || getComputedStyle(el).overflowY === 'scroll')
                    ),
                };

                el.style.display = prevDisplay;
            }
            return out;
        `);

        fs.writeFileSync(path.join(__dirname, 'ui_layout_audit_result.json'), JSON.stringify(report, null, 2), 'utf8');
        console.log('AUDIT_COMPLETE');
        console.log('Runtime errors:', report.runtime.consoleErrors.length, 'Page exceptions:', report.runtime.pageExceptions.length, 'HTTP errors:', report.runtime.httpErrors.length);
        console.log('DOM structure bugs:', JSON.stringify(report.domStructureBugs));
    } finally {
        if (cdp) cdp.close();
        try { edgeProc.kill(); } catch {}
        server.close();
        await sleep(300);
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
}

runAudit().catch(err => {
    console.error('AUDIT_FAILED:', err);
    process.exit(1);
});
