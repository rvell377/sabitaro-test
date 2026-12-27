/**
 * Sabitaro Focused Headless Edge CDP Diagnostic:
 * 1. Rapid Auto-Buy & Auto-Reset Button Jitter (Desktop 1280x800 & Mobile 375x812)
 * 2. Mobile Top Header & Numbers Overlap (320x568, 375x812, 390x844 in uiMode='mobile')
 *
 * READ-ONLY on production files. Runs under scratch/.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const HTTP_PORT = 8769;
const CDP_PORT = 9227;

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
    throw new Error('Timed out waiting for Edge CDP endpoint');
}

class CDPClient {
    constructor(wsUrl) {
        this.wsUrl = wsUrl;
        this.id = 0;
        this.pending = new Map();
    }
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
    async eval(expression) {
        const res = await this.send('Runtime.evaluate', {
            expression: `(async () => { ${expression} })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        if (res.exceptionDetails) {
            const txt = res.exceptionDetails.exception
                ? (res.exceptionDetails.exception.description || res.exceptionDetails.exception.value)
                : res.exceptionDetails.text;
            throw new Error('Eval exception: ' + txt);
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
    await sleep(200);
}

async function runJitterAudit(cdp, label, viewport) {
    await setViewport(cdp, viewport.width, viewport.height, viewport.mobile);

    return await cdp.eval(`
        const uiMode = ${JSON.stringify(viewport.uiMode)};
        const round2 = v => Math.round(v * 100) / 100;
        const raf = () => new Promise(r => { let done = false; const fin = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(fin); setTimeout(fin, 25); });
        window.confirm = () => true;
        window.alert = () => {};

        // Apply UI mode & dismiss overlays
        const playBtn = document.getElementById('update-popup-play-btn');
        if (playBtn) playBtn.click();
        state.uiMode = uiMode;
        state.hasExplicitlySetUiMode = true;
        if (state.tutorialGuide) {
            state.tutorialGuide.completed = true;
            state.tutorialGuide.dismissed = true;
            state.tutorialGuide.enabled = false;
        }
        state.hasSeenCrystallizationTutorial = true;
        uiManager.applyUIMode(true);
        window.scrollTo(0, 0);

        // Configure post-BC / post-Crystallization state with autobuyers & auto-click ON
        function setupPostCrystState(ptsLog) {
            state.pointsLog = new Decimal(ptsLog);
            state.prestigePointsLog = new Decimal(500);
            state.infinityPointsLog = new Decimal(250);
            state.eternityPointsLog = new Decimal(15);
            state.isInfinityBroken = true;
            state.isEternityBroken = false;
            state.prestigeCount = 25;
            state.totalPrestigeCount = 60;
            state.infinityCount = 20;
            state.totalInfinityCount = 40;
            state.eternalCount = 1;
            state.crystallizationCount = 5;
            state.totalCrystallizationCount = 5;
            state.crystalPoints = 12345;
            state.rawCrystallon = 500;
            state.hasUnlockedAutomation = true;
            state.storedOfflineTime = 1800;
            state.challengesCompleted = ['c1','c2','c3','c4','c5','c6','c7','c8','c9','c10'];
            state.autobuyers.d1 = true; state.autobuyers.d2 = true;
            state.autobuyers.d3 = true; state.autobuyers.d4 = true;
            state.autobuyers.d5 = true; state.autobuyers.d6 = true;
            state.autobuyers.d7 = true; state.autobuyers.d8 = true;
            state.autobuyers.tick = true;
            state.autobuyers.prestige = true;
            state.autobuyers.crunch = true;
            state.autobuyers.sacrifice = true;
            state.autobuyers.dimBuyMode = 'max';
            state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];
            state.eternalUpgrades = ['et_auto_p'];
            state.notation = 'Scientific';
            state.uiFocusLayer = 0;
            // Ensure dimensions have some counts so sacrifice & all rows are active
            state.dimensions.forEach((d, idx) => {
                d.amountLog = new Decimal(Math.max(1, 100 - idx * 10));
                d.bought = Math.max(1, 50 - idx * 5);
            });
            state.tickCostLog = new Decimal(20);
            state.tickReductionCount = 10;
            state.sacrificeMultiplierLog = new Decimal(5);
        }

        function switchTab(tabId) {
            const btn = document.querySelector('#main-tab-nav .tab-btn[data-tab="' + tabId + '"]');
            if (btn) btn.click();
            if (typeof window.currentTab !== 'undefined') window.currentTab = tabId;
            uiManager.update(true);
        }

        function trackMetrics(map, selectorList) {
            for (const sel of selectorList) {
                const els = document.querySelectorAll(sel);
                els.forEach((el, idx) => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return;
                    const r = el.getBoundingClientRect();
                    if (r.width <= 0 || r.height <= 0) return;
                    const key = el.id ? ('#' + el.id) : (sel + '[' + idx + ']');
                    if (!map[key]) {
                        map[key] = {
                            key,
                            tag: el.tagName.toLowerCase(),
                            cls: el.className,
                            samples: 0,
                            minW: Infinity, maxW: -Infinity,
                            minH: Infinity, maxH: -Infinity,
                            minTop: Infinity, maxTop: -Infinity,
                            minLeft: Infinity, maxLeft: -Infinity,
                            minWText: '', maxWText: '',
                            minHText: '', maxHText: '',
                            minTopVal: null, maxTopVal: null,
                        };
                    }
                    const m = map[key];
                    m.samples++;
                    const txt = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60);
                    if (r.width < m.minW) { m.minW = r.width; m.minWText = txt; }
                    if (r.width > m.maxW) { m.maxW = r.width; m.maxWText = txt; }
                    if (r.height < m.minH) { m.minH = r.height; m.minHText = txt; }
                    if (r.height > m.maxH) { m.maxH = r.height; m.maxHText = txt; }
                    if (r.top < m.minTop) { m.minTop = r.top; m.minTopVal = { top: round2(r.top), text: txt }; }
                    if (r.top > m.maxTop) { m.maxTop = r.top; m.maxTopVal = { top: round2(r.top), text: txt }; }
                    if (r.left < m.minLeft) m.minLeft = r.left;
                    if (r.left > m.maxLeft) m.maxLeft = r.left;
                });
            }
        }

        function summarize(map) {
            const jitteredSize = [];
            const shiftedPos = [];
            let totalTracked = 0;
            for (const m of Object.values(map)) {
                if (m.samples < 2) continue;
                totalTracked++;
                const dW = round2(m.maxW - m.minW);
                const dH = round2(m.maxH - m.minH);
                const dTop = round2(m.maxTop - m.minTop);
                const dLeft = round2(m.maxLeft - m.minLeft);
                if (dW > 0.5 || dH > 0.5) {
                    jitteredSize.push({
                        key: m.key,
                        samples: m.samples,
                        dW, dH, dTop, dLeft,
                        wRange: [round2(m.minW), round2(m.maxW)],
                        hRange: [round2(m.minH), round2(m.maxH)],
                        topRange: [round2(m.minTop), round2(m.maxTop)],
                        minWText: m.minWText,
                        maxWText: m.maxWText,
                        minHText: m.minHText,
                        maxHText: m.maxHText,
                    });
                } else if (dTop > 0.5 || dLeft > 0.5) {
                    shiftedPos.push({
                        key: m.key,
                        samples: m.samples,
                        dTop, dLeft,
                        topRange: [round2(m.minTop), round2(m.maxTop)],
                        leftRange: [round2(m.minLeft), round2(m.maxLeft)],
                    });
                }
            }
            jitteredSize.sort((a, b) => (b.dW + b.dH) - (a.dW + a.dH));
            shiftedPos.sort((a, b) => (b.dTop + b.dLeft) - (a.dTop + a.dLeft));
            return { totalTracked, jitteredSizeCount: jitteredSize.length, shiftedPosCount: shiftedPos.length, jitteredSize, shiftedPos };
        }

        // --- Sub-phase 1A: Dimensions tab (30 rapid frames) ---
        setupPostCrystState(1200);
        switchTab('dimensions');
        window.scrollTo(0, 0);
        await raf();
        const dimMap = {};
        const dimSelectors = [
            '#tick-btn', '#prestige-btn', '#infinity-btn', '#eternity-btn',
            '#sacrifice-btn', '#buy-max-all-btn',
            '.dimension-row', '.dim-buy .shop-btn', '.buy-btn', '.buy-max-btn', '.qty-btn'
        ];

        const numberSteps = [
            10, 50, 308, 9999.999, 123456.09,
            1, 10.5, 400, 1234567.89, 2,
            10, 150, 9999.999, 123456.09, 5,
            309, 1000, 50000, 123456.09, 10,
            10, 9999.999, 123456.09, 1, 308.5,
            123456.09, 10, 9999.999, 2, 123456.09
        ];

        for (let f = 0; f < 30; f++) {
            const pts = numberSteps[f];
            state.pointsLog = new Decimal(pts);
            // Vary prestige/infinity/eternity gains & affordable states
            if (f % 3 === 0) {
                state.tickCostLog = new Decimal(pts + 50); // unaffordable
                state.prestigePointsLog = new Decimal(10);
                state.infinityPointsLog = new Decimal(5);
                state.eternityPointsLog = new Decimal(1);
            } else if (f % 3 === 1) {
                state.tickCostLog = new Decimal(Math.max(3, pts - 5)); // affordable
                state.prestigePointsLog = new Decimal(9999.99);
                state.infinityPointsLog = new Decimal(123456.09);
                state.eternityPointsLog = new Decimal(9999.99);
            } else {
                state.tickCostLog = new Decimal(3);
                state.prestigePointsLog = new Decimal(123456.09);
                state.infinityPointsLog = new Decimal(500);
                state.eternityPointsLog = new Decimal(50);
            }
            // Trigger real Prestige & Big Crunch resets mid-sequence
            if (f === 8 && typeof gameLogic.prestige === 'function') {
                state.pointsLog = new Decimal(1200);
                try { gameLogic.prestige(true); } catch (e) {}
            }
            if (f === 16 && typeof gameLogic.bigCrunch === 'function') {
                state.pointsLog = new Decimal(1200);
                try { gameLogic.bigCrunch(true); } catch (e) {}
                // Restore broken infinity & autobuyers after crunch
                state.isInfinityBroken = true;
                state.eternalCount = 1;
            }
            // Run autobuyers / tick
            if (typeof window.autobuyerLogic !== 'undefined' && typeof autobuyerLogic.runAutobuyers === 'function') {
                try { autobuyerLogic.runAutobuyers(0.05); } catch (e) {}
            }
            if (typeof gameLogic.tick === 'function') {
                try { gameLogic.tick(0.05); } catch (e) {}
            }
            uiManager.update(true);
            await raf();
            trackMetrics(dimMap, dimSelectors);
        }

        // --- Sub-phase 1B: Upgrades tab (30 rapid frames) ---
        setupPostCrystState(1200);
        state.upgrades = []; // unbought so we test affordable <-> unaffordable + bought
        switchTab('upgrades');
        window.scrollTo(0, 0);
        await raf();
        const upgMap = {};
        const upgSelectors = ['#upgrade-list .upgrade-card', '#upgrade-list .shop-btn', '.upgrade-btn'];

        for (let f = 0; f < 30; f++) {
            const pts = [0, 5, 10, 50, 500, 9999.99, 123456.09][f % 7];
            state.pointsLog = new Decimal(pts);
            if (f === 10 && GAME_DATA && GAME_DATA.upgrades && GAME_DATA.upgrades.length > 0) {
                state.upgrades = [GAME_DATA.upgrades[0].id, GAME_DATA.upgrades[1].id];
            } else if (f === 20) {
                state.upgrades = [];
            }
            uiManager.update(true);
            await raf();
            trackMetrics(upgMap, upgSelectors);
        }

        // --- Sub-phase 1C: Crystallization tab (15 rapid frames) ---
        setupPostCrystState(1200);
        switchTab('crystallization-tab');
        window.scrollTo(0, 0);
        await raf();
        const crystMap = {};
        const crystSelectors = ['#cryst-reset-btn'];
        const crystSteps = [924.8, 950, 1200, 5000, 9999.99, 50000, 123456.09, 924.8, 2000, 999999, 10, 925, 123456.09, 1000, 500000];
        for (let f = 0; f < crystSteps.length; f++) {
            state.pointsLog = new Decimal(crystSteps[f]);
            uiManager.update(true);
            await raf();
            trackMetrics(crystMap, crystSelectors);
        }

        return {
            viewport: { width: window.innerWidth, height: window.innerHeight, uiMode: state.uiMode },
            dimensionsPhase: summarize(dimMap),
            upgradesPhase: summarize(upgMap),
            crystallizationPhase: summarize(crystMap),
        };
    `);
}

async function runMobileHeaderAudit(cdp, viewport) {
    await setViewport(cdp, viewport.width, viewport.height, true);

    return await cdp.eval(`
        const round2 = v => Math.round(v * 100) / 100;
        const raf = () => new Promise(r => { let done = false; const fin = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(fin); setTimeout(fin, 25); });
        window.confirm = () => true;
        window.alert = () => {};

        // Dismiss update popup & set mobile mode
        const playBtn = document.getElementById('update-popup-play-btn');
        if (playBtn) playBtn.click();
        state.uiMode = 'mobile';
        state.hasExplicitlySetUiMode = true;
        if (state.tutorialGuide) {
            state.tutorialGuide.completed = true;
            state.tutorialGuide.dismissed = true;
            state.tutorialGuide.enabled = false;
        }
        state.hasSeenCrystallizationTutorial = true;
        uiManager.applyUIMode(true);
        const dimTabBtn = document.querySelector('#main-tab-nav .tab-btn[data-tab="dimensions"]');
        if (dimTabBtn) dimTabBtn.click();
        window.scrollTo(0, 0);

        function inspectLayout(stageName) {
            window.scrollTo(0, 0);
            const vw = window.innerWidth;
            const docSW = document.documentElement.scrollWidth;
            const header = document.querySelector('.fixed-header');
            const hRect = header.getBoundingClientRect();
            const bodyPadTop = parseFloat(getComputedStyle(document.body).paddingTop) || 0;

            // Check main content elements for header occlusion
            const contentCandidates = [
                '#main-clicker-container',
                '#operations-center',
                '#hierarchy-areas',
                '.top-controls',
                '#tick-btn',
                '#active-crystal-trial-bar',
                '#dimensions'
            ];
            const contentRects = [];
            let firstVisibleContent = null;
            for (const sel of contentCandidates) {
                const el = document.querySelector(sel);
                if (!el) continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                const overlapPx = round2(hRect.bottom - r.top);
                const info = { sel, top: round2(r.top), bottom: round2(r.bottom), height: round2(r.height), overlapPx };
                contentRects.push(info);
                if (!firstVisibleContent || r.top < firstVisibleContent.top) {
                    firstVisibleContent = info;
                }
            }

            // Pairwise bounding-rect overlaps INSIDE .fixed-header
            const headerItemSelectors = [
                { name: '.news-ticker', sel: '.news-ticker' },
                { name: '.header-main h1', sel: '.header-main h1' },
                { name: '.points-display', sel: '.points-display' },
                { name: '#dynamic-status-line', sel: '#dynamic-status-line' },
                { name: '#rust-points-tiny', sel: '#rust-points-tiny' },
                { name: '#prestige-points-tiny', sel: '#prestige-points-tiny' },
                { name: '#infinity-points-tiny', sel: '#infinity-points-tiny' },
                { name: '#crystal-points-tiny', sel: '#crystal-points-tiny' },
                { name: '#eternity-points-tiny', sel: '#eternity-points-tiny' },
                { name: '#stored-time-tiny', sel: '#stored-time-tiny' },
                { name: '#offline-speedup-bar', sel: '#offline-speedup-bar' },
            ];
            const visibleItems = [];
            for (const item of headerItemSelectors) {
                const el = document.querySelector(item.sel);
                if (!el) continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                const text = (el.innerText || el.textContent || '').trim();
                if (!text) continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                visibleItems.push({
                    name: item.name,
                    left: round2(r.left), right: round2(r.right),
                    top: round2(r.top), bottom: round2(r.bottom),
                    width: round2(r.width), height: round2(r.height),
                    scrollWidth: el.scrollWidth,
                    clientWidth: el.clientWidth,
                    overflowRightPx: round2(r.right - vw),
                    internalOverflowPx: round2(el.scrollWidth - el.clientWidth),
                    text: text.slice(0, 80)
                });
            }

            const pairwiseOverlaps = [];
            for (let i = 0; i < visibleItems.length; i++) {
                for (let j = i + 1; j < visibleItems.length; j++) {
                    const a = visibleItems[i];
                    const b = visibleItems[j];
                    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                    if (ox > 0.5 && oy > 0.5) {
                        pairwiseOverlaps.push({
                            a: a.name,
                            b: b.name,
                            overlapW: round2(ox),
                            overlapH: round2(oy),
                        });
                    }
                }
            }

            // Specific horizontal overflow checks for #points-display (.points-display) and #dynamic-status-line
            const ptsItem = visibleItems.find(x => x.name === '.points-display') || null;
            const dynItem = visibleItems.find(x => x.name === '#dynamic-status-line') || null;

            return {
                stageName,
                vw,
                docSW,
                docHorizontalOverflowPx: round2(docSW - vw),
                header: {
                    top: round2(hRect.top),
                    bottom: round2(hRect.bottom),
                    height: round2(hRect.height),
                    scrollWidth: header.scrollWidth,
                    overflowPx: round2(header.scrollWidth - vw),
                },
                bodyPaddingTop: round2(bodyPadTop),
                headerMinusPaddingTop: round2(hRect.height - bodyPadTop),
                firstVisibleContent,
                contentRects,
                visibleHeaderItemCount: visibleItems.length,
                pairwiseOverlaps,
                pointsDisplay: ptsItem,
                dynamicStatusLine: dynItem,
            };
        }

        const stages = [];

        // Stage 1: Early
        state.pointsLog = new Decimal(2.5);
        state.prestigePointsLog = new Decimal(-Infinity);
        state.infinityPointsLog = new Decimal(-Infinity);
        state.eternityPointsLog = new Decimal(-Infinity);
        state.prestigeCount = 0; state.totalPrestigeCount = 0;
        state.infinityCount = 0; state.totalInfinityCount = 0;
        state.eternalCount = 0;
        state.crystallizationCount = 0; state.crystalPoints = 0;
        state.storedOfflineTime = 0; state.isProcessingOfflineTime = false;
        state.exhibitionSlots = [null]; state.eternalUpgrades = [];
        state.activeCrystalTrial = null;
        state.uiFocusLayer = 0;
        state.notation = 'Scientific';
        uiManager.update(true);
        await raf(); await raf();
        stages.push(inspectLayout('Early (Scientific)'));

        // Stage 2: Post-BC (all pre-cryst tiny badges visible)
        state.pointsLog = new Decimal(450.25);
        state.prestigePointsLog = new Decimal(120.5);
        state.infinityPointsLog = new Decimal(15.75);
        state.eternityPointsLog = new Decimal(-Infinity);
        state.prestigeCount = 20; state.totalPrestigeCount = 40;
        state.infinityCount = 10; state.totalInfinityCount = 15;
        state.isInfinityBroken = true;
        state.crystallizationCount = 0; state.crystalPoints = 0;
        state.storedOfflineTime = 1800; state.isProcessingOfflineTime = false;
        state.exhibitionSlots = [null]; state.eternalUpgrades = [];
        state.activeCrystalTrial = null;
        state.uiFocusLayer = 0;
        state.notation = 'Scientific';
        uiManager.update(true);
        await raf(); await raf();
        stages.push(inspectLayout('Post-BC (focus=Rust, Scientific)'));

        // Stage 3A: Post-Cryst (focus=Rust, Scientific, auto-click RPS + trial bar + 5 badges)
        state.pointsLog = new Decimal(123456.09);
        state.prestigePointsLog = new Decimal(50000.5);
        state.infinityPointsLog = new Decimal(12345.67);
        state.eternityPointsLog = new Decimal(999.99);
        state.eternalCount = 5;
        state.crystallizationCount = 12; state.totalCrystallizationCount = 12;
        state.crystalPoints = 9876543;
        state.rawCrystallon = 456789;
        state.storedOfflineTime = 7200; state.isProcessingOfflineTime = true;
        state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];
        state.eternalUpgrades = ['et_auto_p'];
        state.activeCrystalTrial = 'ct1';
        state.uiFocusLayer = 0;
        state.notation = 'Scientific';
        uiManager.update(true);
        await raf(); await raf();
        stages.push(inspectLayout('Post-Cryst (focus=Rust, e123456, Scientific, AutoClick+Trial)'));

        // Stage 3B: Post-Cryst (focus=Rust, Standard notation, e123456)
        state.notation = 'Standard';
        uiManager.update(true);
        await raf(); await raf();
        stages.push(inspectLayout('Post-Cryst (focus=Rust, e123456, Standard, AutoClick+Trial)'));

        // Stage 3C: Post-Cryst (focus=Infinity -> rust-points-tiny visible instead of infinity-points-tiny)
        state.uiFocusLayer = 1;
        state.notation = 'Scientific';
        uiManager.update(true);
        await raf(); await raf();
        stages.push(inspectLayout('Post-Cryst (focus=Infinity, rust-tiny visible, Scientific)'));

        // Stage 3D: Force ALL 6 tiny badges visible simultaneously (worst-case density)
        state.uiFocusLayer = 0;
        state.notation = 'Scientific';
        uiManager.update(true);
        const rustTiny = document.getElementById('rust-points-tiny');
        if (rustTiny) { rustTiny.style.display = 'inline-block'; rustTiny.textContent = '錆: 1.23e123456'; }
        await raf(); await raf();
        stages.push(inspectLayout('Post-Cryst (ALL 6 tiny badges forced visible, Scientific)'));

        return {
            viewport: { width: window.innerWidth, height: window.innerHeight },
            stages
        };
    `);
}

async function main() {
    let server = null;
    let edgeProc = null;
    let cdp = null;
    let userDataDir = null;

    try {
        server = await startStaticServer(ROOT_DIR, HTTP_PORT);
        userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sabitaro-jitter-'));
        edgeProc = spawn(EDGE_PATH, [
            '--headless=new',
            '--disable-gpu',
            '--no-first-run',
            '--no-default-browser-check',
            `--remote-debugging-port=${CDP_PORT}`,
            `--user-data-dir=${userDataDir}`,
            'about:blank'
        ], { stdio: 'ignore' });

        const wsUrl = await waitForCDP(CDP_PORT);
        cdp = new CDPClient(wsUrl);
        await cdp.connect();
        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
        await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
        await sleep(1800);

        const report = {
            part1_jitter: {},
            part2_mobileHeader: {},
        };

        // Part 1: Jitter on Desktop 1280x800 (modern) & Mobile 375x812 (mobile)
        console.log('Running Part 1: Desktop 1280x800...');
        report.part1_jitter.desktop_1280x800_modern = await runJitterAudit(cdp, 'desktop_modern', { width: 1280, height: 800, mobile: false, uiMode: 'modern' });
        console.log('Running Part 1: Mobile 375x812...');
        report.part1_jitter.mobile_375x812 = await runJitterAudit(cdp, 'mobile_375', { width: 375, height: 812, mobile: true, uiMode: 'mobile' });

        // Part 2: Mobile Header Overlap on 320x568, 375x812, 390x844
        for (const vp of [
            { key: '320x568', width: 320, height: 568 },
            { key: '375x812', width: 375, height: 812 },
            { key: '390x844', width: 390, height: 844 },
        ]) {
            console.log('Running Part 2: Mobile ' + vp.key + '...');
            report.part2_mobileHeader[vp.key] = await runMobileHeaderAudit(cdp, vp);
        }

        const outPath = path.join(ROOT_DIR, 'scratch', 'ui_jitter_and_header_audit_results.json');
        fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
        console.log('AUDIT_COMPLETE_JSON:', outPath);

        // Print concise quantitative summary
        console.log('\n=== PART 1: BUTTON JITTER SUMMARY ===');
        for (const [vpKey, res] of Object.entries(report.part1_jitter)) {
            console.log(`\n[${vpKey}]`);
            for (const phase of ['dimensionsPhase', 'upgradesPhase', 'crystallizationPhase']) {
                const p = res[phase];
                console.log(`  ${phase}: tracked=${p.totalTracked}, sizeJitter(>0.5px)=${p.jitteredSizeCount}, posShiftOnly(>0.5px)=${p.shiftedPosCount}`);
                for (const j of p.jitteredSize) {
                    console.log(`    SIZE_JITTER ${j.key}: dW=${j.dW}px [${j.wRange}], dH=${j.dH}px [${j.hRange}], dTop=${j.dTop}px [${j.topRange}] | minW="${j.minWText}" vs maxW="${j.maxWText}"`);
                }
                for (const s of p.shiftedPos.slice(0, 15)) {
                    console.log(`    POS_SHIFT   ${s.key}: dTop=${s.dTop}px [${s.topRange}], dLeft=${s.dLeft}px [${s.leftRange}]`);
                }
            }
        }

        console.log('\n=== PART 2: MOBILE HEADER & OVERLAP SUMMARY ===');
        for (const [vpKey, res] of Object.entries(report.part2_mobileHeader)) {
            console.log(`\n[Viewport ${vpKey}]`);
            for (const st of res.stages) {
                const firstOv = st.firstVisibleContent ? `${st.firstVisibleContent.sel} top=${st.firstVisibleContent.top}px overlap=${st.firstVisibleContent.overlapPx}px` : 'none';
                console.log(`  Stage: ${st.stageName}`);
                console.log(`    header: bottom=${st.header.bottom}px height=${st.header.height}px (body.paddingTop=${st.bodyPaddingTop}px, diff=${st.headerMinusPaddingTop}px) | firstContent: ${firstOv}`);
                console.log(`    docOverflow=${st.docHorizontalOverflowPx}px | headerOverflow=${st.header.overflowPx}px | pairwiseOverlaps=${st.pairwiseOverlaps.length}`);
                if (st.pairwiseOverlaps.length > 0) {
                    for (const ov of st.pairwiseOverlaps) {
                        console.log(`      OVERLAP: ${ov.a} <-> ${ov.b} (${ov.overlapW}px x ${ov.overlapH}px)`);
                    }
                }
                if (st.pointsDisplay) {
                    console.log(`    .points-display: w=${st.pointsDisplay.width}px h=${st.pointsDisplay.height}px rightOverflow=${st.pointsDisplay.overflowRightPx}px internalOverflow=${st.pointsDisplay.internalOverflowPx}px text="${st.pointsDisplay.text}"`);
                }
                if (st.dynamicStatusLine) {
                    console.log(`    #dynamic-status-line: w=${st.dynamicStatusLine.width}px h=${st.dynamicStatusLine.height}px rightOverflow=${st.dynamicStatusLine.overflowRightPx}px internalOverflow=${st.dynamicStatusLine.internalOverflowPx}px text="${st.dynamicStatusLine.text}"`);
                }
                // Also print all content rects with positive overlap
                const occluded = st.contentRects.filter(c => c.overlapPx > 0.5);
                if (occluded.length > 0) {
                    console.log(`    OCCLUDED_CONTENT: ${occluded.map(c => `${c.sel}(top=${c.top}, ov=${c.overlapPx}px)`).join(', ')}`);
                }
            }
        }
    } finally {
        if (cdp) { try { cdp.close(); } catch {} }
        if (edgeProc) {
            try { edgeProc.kill('SIGKILL'); } catch {}
        }
        if (server) {
            try { server.close(); } catch {}
        }
        if (userDataDir) {
            await sleep(300);
            try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
        }
    }
}

main().catch(err => {
    console.error('FATAL:', err);
    process.exit(1);
});
