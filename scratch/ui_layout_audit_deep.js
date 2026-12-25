/**
 * Deep verification pass for specific UI/Mobile Layout Audit findings.
 * Read-only on production files.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const HTTP_PORT = 8766;
const CDP_PORT = 9224;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

function startStaticServer(rootDir, port) {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
            let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
            if (!filePath.startsWith(rootDir)) { res.writeHead(403); res.end(); return; }
            fs.stat(filePath, (err, stat) => {
                if (err || !stat.isFile()) { res.writeHead(404); res.end(); return; }
                const ext = path.extname(filePath).toLowerCase();
                res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
                fs.createReadStream(filePath).pipe(res);
            });
        });
        server.on('error', reject);
        server.listen(port, '127.0.0.1', () => resolve(server));
    });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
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
    throw new Error('CDP timeout');
}
class CDPClient {
    constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); }
    connect() {
        return new Promise((resolve, reject) => {
            this.ws = new WebSocket(this.wsUrl);
            this.ws.addEventListener('open', resolve);
            this.ws.addEventListener('error', reject);
            this.ws.addEventListener('message', ev => {
                const msg = JSON.parse(ev.data);
                if (msg.id && this.pending.has(msg.id)) {
                    const { resolve, reject } = this.pending.get(msg.id);
                    this.pending.delete(msg.id);
                    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
                    else resolve(msg.result);
                }
            });
        });
    }
    send(method, params = {}) {
        const id = ++this.id;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }
    async eval(expr) {
        const res = await this.send('Runtime.evaluate', {
            expression: `(async () => { ${expr} })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
        return res.result ? res.result.value : undefined;
    }
    close() { if (this.ws) this.ws.close(); }
}

async function run() {
    const server = await startStaticServer(ROOT_DIR, HTTP_PORT);
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sabitaro-deep-'));
    const edgeProc = spawn(EDGE_PATH, [
        '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
        `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${userDataDir}`, 'about:blank'
    ], { stdio: 'ignore' });

    let cdp = null;
    try {
        const wsUrl = await waitForCDP(CDP_PORT);
        cdp = new CDPClient(wsUrl);
        await cdp.connect();
        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
        await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
        await sleep(1600);

        const out = {};

        // Dismiss major update modal
        await cdp.eval(`
            const btn = document.getElementById('update-popup-play-btn');
            if (btn) btn.click();
        `);
        await sleep(200);

        // 1. Desktop Modern overflow root cause + top-controls on Desktop (Classic, Horizontal, Modern)
        out.desktopModernDetail = await cdp.eval(`
            state.uiMode = 'modern';
            state.hasExplicitlySetUiMode = true;
            uiManager.applyUIMode(true);
            state.points = new Decimal('1e310');
            state.prestigePoints = new Decimal('1e50');
            state.infinityPoints = new Decimal('500');
            state.bigCrunchCount = 5;
            state.brokenInfinity = true;
            state.tutorialSkipped = true;
            if (typeof updateUI === 'function') updateUI(); else if (uiManager.update) uiManager.update();
            await new Promise(r => setTimeout(r, 200));
            const mc = document.getElementById('main-clicker-container');
            const sb = document.getElementById('permanent-sidebar');
            const cs = getComputedStyle(mc);
            const tc = document.querySelector('.top-controls');
            const tcBtns = ['tick-btn','prestige-btn','infinity-btn'].map(id => {
                const el = document.getElementById(id);
                const r = el.getBoundingClientRect();
                return { id, display: getComputedStyle(el).display, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10, left: Math.round(r.left*10)/10, right: Math.round(r.right*10)/10 };
            });
            return {
                vw: window.innerWidth,
                docSW: document.documentElement.scrollWidth,
                mcRect: mc.getBoundingClientRect().toJSON(),
                mcGridCols: cs.gridTemplateColumns,
                mcWidth: cs.width,
                mcMaxWidth: cs.maxWidth,
                mcPadding: cs.padding,
                sbRect: sb ? sb.getBoundingClientRect().toJSON() : null,
                topControlsGrid: tc ? getComputedStyle(tc).gridTemplateColumns : null,
                topControlsBtns: tcBtns,
            };
        `);

        // Also check Desktop Classic & Horizontal top-controls when infinity-btn hidden vs visible
        out.desktopTopControls = await cdp.eval(`
            const res = {};
            for (const mode of ['classic', 'horizontal', 'modern']) {
                state.uiMode = mode;
                uiManager.applyUIMode(true);
                await new Promise(r => setTimeout(r, 100));
                const tc = document.querySelector('.top-controls');
                const measure = () => ['tick-btn','prestige-btn','infinity-btn'].map(id => {
                    const el = document.getElementById(id);
                    const r = el.getBoundingClientRect();
                    return { id, display: getComputedStyle(el).display, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10 };
                });
                const inf = document.getElementById('infinity-btn');
                const pre = document.getElementById('prestige-btn');
                pre.style.display = 'block';
                inf.style.display = 'none';
                const hiddenInf = { grid: getComputedStyle(tc).gridTemplateColumns, btns: measure() };
                inf.style.display = 'block';
                const visibleInf = { grid: getComputedStyle(tc).gridTemplateColumns, btns: measure() };
                res[mode] = { hiddenInf, visibleInf };
            }
            return res;
        `);

        // Switch to Mobile 375x812
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
        await cdp.eval(`
            window.dispatchEvent(new Event('resize'));
            state.uiMode = 'mobile';
            state.hasExplicitlySetUiMode = true;
            uiManager.applyUIMode(true);
        `);
        await sleep(300);

        // 2. Test modals trapped inside #tutorial-guide-container when tutorialSkipped = true!
        out.trappedModalsWhenTutorialSkipped = await cdp.eval(`
            state.tutorialSkipped = true;
            if (uiManager.updateTutorialGuide) uiManager.updateTutorialGuide();
            const tut = document.getElementById('tutorial-guide-container');
            tut.style.display = 'none';
            await new Promise(r => setTimeout(r, 200));

            const testModal = (id) => {
                const el = document.getElementById(id);
                el.style.display = 'flex';
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                const tutCs = getComputedStyle(tut);
                el.style.display = 'none';
                return {
                    id,
                    elDisplay: cs.display,
                    tutDisplay: tutCs.display,
                    rectW: r.width,
                    rectH: r.height,
                    actuallyVisible: r.width > 0 && r.height > 0,
                };
            };
            return {
                sculptureReplace: testModal('modal-sculpture-replace'),
                presetLoadConfirm: testModal('modal-preset-load-confirm'),
            };
        `);

        // 3. Major update popup modal exact button clipping on 375x812
        out.majorUpdateModal375 = await cdp.eval(`
            const m = document.getElementById('major-update-popup-modal');
            m.style.display = 'flex';
            await new Promise(r => setTimeout(r, 100));
            const content = m.querySelector('.modal-content');
            const body = m.querySelector('.modal-body');
            const playBtn = document.getElementById('update-popup-play-btn');
            const clBtn = document.getElementById('update-popup-view-changelog-btn');
            const res = {
                modalOverflowY: getComputedStyle(m).overflowY,
                contentRect: content.getBoundingClientRect().toJSON(),
                contentOverflowY: getComputedStyle(content).overflowY,
                contentMaxHeight: getComputedStyle(content).maxHeight,
                bodyOverflowY: getComputedStyle(body).overflowY,
                playBtnRect: playBtn.getBoundingClientRect().toJSON(),
                clBtnRect: clBtn.getBoundingClientRect().toJSON(),
                playBtnClippedBottom: playBtn.getBoundingClientRect().bottom > window.innerHeight,
            };
            m.style.display = 'none';
            return res;
        `);

        // 4. Tutorial bubble exact rect vs bottom nav & sub-nav on 375x812
        out.tutorialBubble375 = await cdp.eval(`
            state.tutorialSkipped = false;
            state.tutorialStep = 0;
            if (uiManager.updateTutorialGuide) uiManager.updateTutorialGuide();
            const tut = document.getElementById('tutorial-guide-container');
            tut.style.display = 'block';
            await new Promise(r => setTimeout(r, 150));
            const bubble = document.getElementById('tutorial-guide-bubble');
            const bnav = document.getElementById('mobile-bottom-nav');
            const snav = document.getElementById('mobile-sub-nav-container');
            const res = {
                containerStyle: { position: getComputedStyle(tut).position, bottom: getComputedStyle(tut).bottom, top: getComputedStyle(tut).top, height: getComputedStyle(tut).height },
                bubbleRect: bubble.getBoundingClientRect().toJSON(),
                bottomNavRect: bnav.getBoundingClientRect().toJSON(),
                subNavRect: snav && getComputedStyle(snav).display !== 'none' ? snav.getBoundingClientRect().toJSON() : null,
            };
            state.tutorialSkipped = true;
            tut.style.display = 'none';
            return res;
        `);

        // 5. Scroll-to-bottom overlap check on dimensions tab (with sub-nav visible!)
        out.bottomScrollOverlap375 = await cdp.eval(`
            state.bigCrunchCount = 5;
            state.challengesUnlocked = true;
            state.milestonesUnlocked = true;
            if (typeof updateUI === 'function') updateUI(); else if (uiManager.update) uiManager.update();
            if (typeof switchTab === 'function') switchTab('dimensions');
            uiManager.updateMobileSubNav();
            await new Promise(r => setTimeout(r, 200));
            window.scrollTo(0, document.documentElement.scrollHeight);
            await new Promise(r => setTimeout(r, 150));
            const footer = document.querySelector('footer, .footer, .portal-link');
            const rows = document.querySelectorAll('#dimension-list tr, #dimension-list .dim-row, #dimension-list > *');
            const lastRow = rows[rows.length - 1];
            const bnav = document.getElementById('mobile-bottom-nav');
            const snav = document.getElementById('mobile-sub-nav-container');
            const res = {
                bodyPaddingBottom: getComputedStyle(document.body).paddingBottom,
                mainPaddingBottom: getComputedStyle(document.querySelector('main')).paddingBottom,
                dimRowCount: rows.length,
                lastRowRect: lastRow ? lastRow.getBoundingClientRect().toJSON() : null,
                footerRect: footer ? footer.getBoundingClientRect().toJSON() : null,
                bottomNavRect: bnav.getBoundingClientRect().toJSON(),
                subNavVisible: snav && getComputedStyle(snav).display !== 'none',
                subNavRect: snav && getComputedStyle(snav).display !== 'none' ? snav.getBoundingClientRect().toJSON() : null,
            };
            window.scrollTo(0, 0);
            return res;
        `);

        // 6. Touch targets under 44px across key mobile tabs (post_cryst)
        out.under44ByTab = await cdp.eval(`
            state.points = new Decimal('1e1000');
            state.crystallizationUnlocked = true;
            state.crystallizationCount = 10;
            state.eternityCount = 3;
            if (state.crystallization) {
                state.crystallization.latticeUnlocked = true;
                state.crystallization.trialsUnlocked = true;
                state.crystallization.milestones = [1,2,3,4,5,6,7,8,9,10];
            }
            if (typeof updateUI === 'function') updateUI(); else if (uiManager.update) uiManager.update();

            const collectSmall = () => {
                const interactive = document.querySelectorAll('button, a[href], input, select, summary, [role="button"], .close-btn');
                const small = [];
                for (const el of interactive) {
                    const s = getComputedStyle(el);
                    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width <= 0 || r.height <= 0) continue;
                    if (r.width < 43.5 || r.height < 43.5) {
                        small.push({
                            sel: el.tagName.toLowerCase() + (el.id ? '#'+el.id : (el.className && typeof el.className === 'string' ? '.'+el.className.trim().split(/\\s+/).slice(0,2).join('.') : '')),
                            text: (el.textContent || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 24),
                            w: Math.round(r.width*10)/10,
                            h: Math.round(r.height*10)/10,
                        });
                    }
                }
                return { count: small.length, items: small };
            };

const switchT = (t) => { if (uiManager.switchTab) uiManager.switchTab(t); else document.querySelector(\`.tab-btn[data-tab="\${t}"]\`)?.click(); };
            const tabs = [
                { name: 'dimensions', fn: () => switchT('dimensions') },
                { name: 'cryst-reactor', fn: () => { switchT('crystallization-tab'); document.querySelector('.tab-btn[data-cryst-tab="reactor"]')?.click(); } },
                { name: 'cryst-lattice', fn: () => { switchT('crystallization-tab'); document.getElementById('cryst-subtab-btn-lattice')?.click(); } },
                { name: 'cryst-trials', fn: () => { switchT('crystallization-tab'); document.getElementById('cryst-subtab-btn-trials')?.click(); } },
                { name: 'options-tab', fn: () => switchT('options-tab') },
                { name: 'help-tab', fn: () => switchT('help-tab') },
            ];
            const outTabs = {};
            for (const t of tabs) {
                t.fn();
                await new Promise(r => setTimeout(r, 150));
                const ov = document.getElementById('cryst-lattice-overlay');
                if (ov && getComputedStyle(ov).display !== 'none') ov.style.display = 'none';
                outTabs[t.name] = collectSmall();
            }
            return outTabs;
        `);

        fs.writeFileSync(path.join(__dirname, 'ui_layout_audit_deep_result.json'), JSON.stringify(out, null, 2), 'utf8');
        console.log('DEEP_COMPLETE');
    } finally {
        if (cdp) cdp.close();
        try { edgeProc.kill(); } catch {}
        server.close();
        await sleep(200);
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
}
run().catch(e => { console.error(e); process.exit(1); });
