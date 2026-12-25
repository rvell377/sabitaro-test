/**
 * 超次元・錆び落とし職人・錆太郎 (Sabitaro)
 * Phase 4 独立二重監査テストスイート (Independent Double-Audit QA Test Suite)
 * 
 * 監査対象 (Phase 4):
 * 1. Pre-BC クリーンセパレーション & ベースライン・オフライン進行 (錆のみ獲得、PP/IP/XP/結晶/HE 獲得ゼロ、hasUnlockedAutomation 初期false)
 * 2. Post-BC オフライン自動転生 (IM10: fixed, time, relative モードの厳密計算、prestigeCount/totalPrestigeCount 加算、CM1 100% PP/s)
 * 3. 展示超次元彫刻の研磨XPオフライン付与 (+1.0 XP/秒、Calc.addSculptureXp レベルアップ & 余りXP、summary記録)
 * 4. リアクター熟成 (Ostwald Warm-Bath Ripening) & 結晶成長オフライン追いつき (Akaganeite 指数関数的減衰 & 50% 転換、粗結晶溶解 & 過飽和自発核生成、結晶キャップ制限)
 * 5. 自動化タブ プログレッシブ・ディスクロージャー & リセット永続化 (未解禁時非表示、ICクリアまたはBCで解禁、全リセット層で保持、セーブ移行)
 * 6. オフラインモーダル文言 & 表示項目のクリーンセパレーション (Pre-BC安全文言 vs Post-BC高度文言、進行度に応じた項目フィルタリング)
 * 7. 境界値・悪意ある入力・数値安全性 (0秒、負数、7日間長時間放置、NaN/Infinity耐性)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Decimal = require('../break_eternity.js');

// 仮想DOM環境
const mockElements = {};
const mockLocalStorage = {};

global.window = global;
global.Decimal = Decimal;
global.NUMBER_LIMIT_LOG = 308.25471555991675;

global.localStorage = {
    getItem: (k) => mockLocalStorage[k] || null,
    setItem: (k, v) => { mockLocalStorage[k] = String(v); },
    removeItem: (k) => { delete mockLocalStorage[k]; },
    clear: () => { for (const k in mockLocalStorage) delete mockLocalStorage[k]; }
};

function getOrCreateMockElement(id) {
    if (!mockElements[id]) {
        mockElements[id] = {
            id: id,
            style: {},
            classList: {
                _classes: new Set(),
                add: function(c) { this._classes.add(c); },
                remove: function(c) { this._classes.delete(c); },
                contains: function(c) { return this._classes.has(c); },
                toggle: function(c, force) {
                    if (force !== undefined) {
                        if (force) this._classes.add(c); else this._classes.delete(c);
                    } else {
                        if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
                    }
                }
            },
            innerText: '',
            innerHTML: '',
            textContent: '',
            disabled: false,
            value: '',
            setAttribute: function() {},
            getAttribute: function() { return null; }
        };
    }
    return mockElements[id];
}

global.document = {
    getElementById: getOrCreateMockElement,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
};

// 比較・数学ユーティリティ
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

const loadScript = (relativePath) => {
    const fullPath = path.resolve(__dirname, '..', relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code, { filename: fullPath });
};

// スクリプト群ロード
loadScript('core/math_utils.js');
global.addLog = mathUtils.addLog;
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
global.state = createInitialState();

const DIMENSION_NAMES = ['scraper', 'steel_wool', 'wire_brush', 'sandpaper', 'grinder', 'sandblaster', 'acid_bath', 'laser_cleaner'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
for (let i = 0; i < 8; i++) {
    state.dimensions.push({
        id: i,
        name: DIMENSION_NAMES[i],
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
        baseProduction: (i === 0 ? 1 : 0.1)
    });
}

loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');
loadScript('ui/ui_formatter.js');
loadScript('ui/ui_templates.js');
loadScript('ui/ui_manager.js');

global.Calc = window.Calc;
global.Action = window.Action;
global.Challenge = window.Challenge;
global.gameLogic = window.gameLogic;
global.formatLog = window.formatLog;
global.formatTime = window.formatTime;

let totalAssertions = 0;
let passedAssertions = 0;

function auditAssert(condition, message) {
    totalAssertions++;
    if (!condition) {
        console.error(`\x1b[31m❌ ASSERTION FAILED: ${message}\x1b[0m`);
        throw new Error(message);
    } else {
        passedAssertions++;
        console.log(`\x1b[32m  ✓ ${message}\x1b[0m`);
    }
}

function approxEqual(a, b, epsilon = 1e-4) {
    return Math.abs(a - b) < epsilon;
}

console.log("\n=======================================================================");
console.log("🔍 SABITARO PHASE 4: INDEPENDENT DOUBLE-AUDIT QA TEST SUITE");
console.log("=======================================================================\n");

// ===========================================================================
// SECTION 1: Pre-BC Clean Separation & Baseline Offline Progress
// ===========================================================================
console.log("--- 🧪 1. Pre-BC Clean Separation & Baseline Offline Progress ---");
{
    // 1.1 Fresh initial state audit
    const fresh = createInitialState();
    auditAssert(fresh.hasUnlockedAutomation === false, "Fresh state must have hasUnlockedAutomation === false");
    auditAssert(fresh.infinityCount === 0, "Fresh state must have infinityCount === 0");
    auditAssert(fresh.totalInfinityCount === 0, "Fresh state must have totalInfinityCount === 0");
    auditAssert(fresh.crystallizationCount === 0, "Fresh state must have crystallizationCount === 0");
    auditAssert(fresh.prestigeCount === 0, "Fresh state must have prestigeCount === 0");
    auditAssert(fresh.totalPrestigeCount === 0, "Fresh state must have totalPrestigeCount === 0");

    // 1.2 Pre-BC offline simulation
    state.crystallizationCount = 0;
    state.totalCrystallizationCount = 0;
    state.infinityCount = 0;
    state.totalInfinityCount = 0;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 0;
    state.pointsLog = new Decimal(5.0); // 100,000 Rust
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(-Infinity);
    state.infinityMilestones = [];
    state.crystalMilestones = [];
    state.autobuyers = {};
    state.hasUnlockedAutomation = false;
    state.exhibitionSlots = [null, null, null];
    state.sculpturePolish = {};
    state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.rawCrystallon = 0;
    state.reactorDissolvedSolute = 0;
    state.reactorSupersaturation = 0;
    state.reactorRipeningActive = false;

    // Dimension 1 gives active production
    state.dimensions[0].countLog = new Decimal(2); // 100 scrapers

    const testDurations = [1, 60, 3600, 86400]; // 1s, 1m, 1h, 24h
    for (const duration of testDurations) {
        const startPoints = state.pointsLog;
        const summary = Calc.calculateOfflineProgress(duration);

        auditAssert(decGt(summary.rustGainedLog, -Infinity), `Pre-BC (${duration}s): Rust gained log must be finite`);
        auditAssert(summary.ppGainedLog.toNumber() === -Infinity, `Pre-BC (${duration}s): PP gained must strictly be -Infinity`);
        auditAssert(summary.ipGainedLog.toNumber() === -Infinity, `Pre-BC (${duration}s): IP gained must strictly be -Infinity`);
        auditAssert(summary.sculptureXpGained === 0, `Pre-BC (${duration}s): Sculpture XP gained must strictly be 0`);
        auditAssert(summary.massGained === 0, `Pre-BC (${duration}s): Crystal mass gained must strictly be 0`);
        auditAssert(summary.heGained === 0, `Pre-BC (${duration}s): Harmonic energy gained must strictly be 0`);

        auditAssert(decGt(state.pointsLog, startPoints), `Pre-BC (${duration}s): state.pointsLog must increase from rust gain`);
        auditAssert(state.prestigePointsLog.toNumber() === -Infinity, `Pre-BC (${duration}s): state.prestigePointsLog remains -Infinity`);
        auditAssert(state.prestigeCount === 0, `Pre-BC (${duration}s): state.prestigeCount must remain 0`);
        auditAssert(state.totalPrestigeCount === 0, `Pre-BC (${duration}s): state.totalPrestigeCount must remain 0`);
        auditAssert(state.hasUnlockedAutomation === false, `Pre-BC (${duration}s): state.hasUnlockedAutomation must remain false`);
    }

    // 1.3 Pre-BC isolation
    state.infinityMilestones = [];
    state.autobuyers = {};
    state.infinityCount = 0;
    state.totalInfinityCount = 0;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 0;
    const malSummary = Calc.calculateOfflineProgress(3600);
    auditAssert(malSummary.sculptureXpGained === 0, "Sculpture XP strictly isolated when crystallizationCount === 0");
    auditAssert(malSummary.massGained === 0, "Crystal mass strictly isolated when crystallizationCount === 0");
    auditAssert(malSummary.heGained === 0, "Harmonic energy strictly isolated when crystallizationCount === 0");
}

// ===========================================================================
// SECTION 2: Post-BC Offline Auto-Prestige (IM10 & CM1)
// ===========================================================================
console.log("\n--- 🧪 2. Post-BC Offline Auto-Prestige (IM10 Modes & CM1) ---");
{
    state.infinityCount = 1;
    state.totalInfinityCount = 1;
    state.prestigeCount = 10;
    state.totalPrestigeCount = 20;
    state.prestigePointsLog = new Decimal(5.0);
    state.infinityMilestones = ['inf_mile_10'];
    state.crystalMilestones = [];
    state.crystallizationCount = 0;

    // 2.1 Mode: "fixed"
    // Value: "25" (target log 25)
    state.autobuyers = {
        prestige: true,
        prestigeSettings: {
            mode: "fixed",
            value: "25",
            lastPrestigeGainLog: "25"
        }
    };

    // Sub-test: Short offline duration where cycles < 1 (cycleInterval = 2.0s)
    let summaryShort = Calc.calculateOfflineProgress(1.5);
    auditAssert(summaryShort.ppGainedLog.toNumber() === -Infinity, "Fixed mode (<2s): cycles = 0, no PP gained");
    auditAssert(state.prestigeCount === 10, "Fixed mode (<2s): prestigeCount unchanged");
    auditAssert(state.totalPrestigeCount === 20, "Fixed mode (<2s): totalPrestigeCount unchanged");

    // Sub-test: 100 seconds offline -> Math.floor(100 / 2.0) = 50 cycles
    let summaryFixed = Calc.calculateOfflineProgress(100);
    let expectedGainLog = new Decimal(25).add(Math.log10(50)); // 25 + 1.69897 = 26.69897
    auditAssert(approxEqual(summaryFixed.ppGainedLog.toNumber(), expectedGainLog.toNumber()),
        `Fixed mode (100s): PP gained matches ${expectedGainLog.toNumber().toFixed(5)}`);
    auditAssert(state.prestigeCount === 60, `Fixed mode (100s): prestigeCount incremented by 50 (10 -> 60)`);
    auditAssert(state.totalPrestigeCount === 70, `Fixed mode (100s): totalPrestigeCount incremented by 50 (20 -> 70)`);
    auditAssert(state.autobuyers.prestigeSettings.lastPrestigeGainLog === "25", "Fixed mode: lastPrestigeGainLog preserved/updated");

    // Sub-test: Value format "1e30" (exponential notation)
    state.autobuyers.prestigeSettings.value = "1e30";
    state.autobuyers.prestigeSettings.lastPrestigeGainLog = "30";
    let summaryExp = Calc.calculateOfflineProgress(40); // 20 cycles
    let expectedExpPP = new Decimal(30).add(Math.log10(20));
    auditAssert(approxEqual(summaryExp.ppGainedLog.toNumber(), expectedExpPP.toNumber()),
        `Fixed mode ("1e30"): PP gained matches target 30 + log10(20) = ${expectedExpPP.toNumber().toFixed(5)}`);

    // 2.2 Mode: "time"
    // Setting value = "8" (8 seconds interval), no ach_101
    state.achievements = [];
    state.autobuyers.prestigeSettings = {
        mode: "time",
        value: "8",
        lastPrestigeGainLog: "18"
    };
    let prevPCount = state.prestigeCount;
    let prevTotalPCount = state.totalPrestigeCount;
    let summaryTime = Calc.calculateOfflineProgress(80); // 80s / 8s = 10 cycles
    let expectedTimePP = new Decimal(18).add(Math.log10(10)); // 18 + 1 = 19
    auditAssert(approxEqual(summaryTime.ppGainedLog.toNumber(), expectedTimePP.toNumber()),
        `Time mode (8s interval, 80s offline): PP gained = ${expectedTimePP.toNumber().toFixed(5)}`);
    auditAssert(state.prestigeCount === prevPCount + 10, "Time mode: prestigeCount incremented by 10");
    auditAssert(state.totalPrestigeCount === prevTotalPCount + 10, "Time mode: totalPrestigeCount incremented by 10");

    // Sub-test: Time mode with ach_101 (interval / 2.5)
    state.achievements = ['ach_101'];
    // Interval 8 / 2.5 = 3.2s -> 80s / 3.2s = 25 cycles
    prevPCount = state.prestigeCount;
    let summaryTimeAch = Calc.calculateOfflineProgress(80);
    let expectedTimeAchPP = new Decimal(18).add(Math.log10(25));
    auditAssert(approxEqual(summaryTimeAch.ppGainedLog.toNumber(), expectedTimeAchPP.toNumber()),
        `Time mode with ach_101: 25 cycles simulated, PP gained = ${expectedTimeAchPP.toNumber().toFixed(5)}`);
    auditAssert(state.prestigeCount === prevPCount + 25, "Time mode with ach_101: prestigeCount incremented by 25");

    // Sub-test: Clamping minimum interval (time mode cannot go below 1.0s)
    state.autobuyers.prestigeSettings.value = "0.2"; // Without clamp would be 0.2 / 2.5 = 0.08s
    let summaryClamp = Calc.calculateOfflineProgress(10); // Clamped to 1.0s -> 10 cycles
    auditAssert(state.prestigeCount === prevPCount + 25 + 10, "Time mode min clamp: interval clamped to >= 1.0s (10 cycles in 10s)");

    // 2.3 Mode: "relative"
    state.pointsLog = new Decimal(200);
    state.prestigeMilestones = ['pre_180']; // Removes prestige divisor penalty
    state.autobuyers.prestigeSettings = {
        mode: "relative",
        value: "100", // 100x multiplier over lastGain = 12 -> target = 12 + 2 = 14
        lastPrestigeGainLog: "12"
    };
    prevPCount = state.prestigeCount;
    // 50s / 2.0s = 25 cycles
    let summaryRel = Calc.calculateOfflineProgress(50);
    let expectedRelPP = new Decimal(14).add(Math.log10(25));
    auditAssert(approxEqual(summaryRel.ppGainedLog.toNumber(), expectedRelPP.toNumber()),
        `Relative mode (100x -> +2 log over 12): PP gained = ${expectedRelPP.toNumber().toFixed(5)}`);
    auditAssert(state.prestigeCount === prevPCount + 25, "Relative mode: prestigeCount incremented by 25");

    // 2.4 CM1 (cryst_mile_1): 100% PP/s continuous rate
    state.crystalMilestones = ['cryst_mile_1'];
    // CM1 overrides auto-prestige and calculates direct PP/sec
    const currentRate = Calc.getPrestigeGainLog();
    auditAssert(decGt(currentRate, -Infinity), "Prestige gain log is valid for CM1 calculation");
    let summaryCM1 = Calc.calculateOfflineProgress(120);
    let expectedCM1PP = currentRate.add(Math.log10(120));
    auditAssert(approxEqual(summaryCM1.ppGainedLog.toNumber(), expectedCM1PP.toNumber()),
        `CM1: PP gained offline = getPrestigeGainLog() + log10(120) = ${expectedCM1PP.toNumber().toFixed(5)}`);
}

// ===========================================================================
// SECTION 3: Exhibited Sculpture Polish XP Offline Grant
// ===========================================================================
console.log("\n--- 🧪 3. Exhibited Sculpture Polish XP (+1.0 XP/sec) ---");
{
    state.crystallizationCount = 1;
    state.crystalMilestones = [];

    // 3.1 Empty exhibition slots
    state.exhibitionSlots = [null, null, null];
    state.sculpturePolish = {
        sc_scraper: { level: 0, xp: 0 }
    };
    let summaryEmpty = Calc.calculateOfflineProgress(100);
    auditAssert(summaryEmpty.sculptureXpGained === 0, "No exhibited sculptures: sculptureXpGained is strictly 0");
    auditAssert(state.sculpturePolish.sc_scraper.xp === 0, "Un-exhibited sculpture receives 0 XP");

    // 3.2 Exhibited sculptures with level up and remainder
    // sc_scraper in slot 0, sc_gear in slot 2, slot 1 is null
    // Level 0 requires 60 XP (getSculptureXpReq(0) = 60)
    // Level 1 requires 90 XP (getSculptureXpReq(1) = 90)
    state.sculpturePolish = {
        sc_scraper: { level: 0, xp: 10 },
        sc_gear: { level: 0, xp: 0 },
        sc_tablet: { level: 0, xp: 0 } // Not exhibited
    };
    state.exhibitionSlots = ['sc_scraper', null, 'sc_gear'];

    // Offline 100 seconds:
    // sc_scraper: starts at Lv 0 (10 XP). Adds 100 XP -> total 110 XP.
    // Lv 0 takes 60 XP -> levels up to Lv 1. Remaining XP: 110 - 60 = 50 XP (< 90 XP).
    // sc_gear: starts at Lv 0 (0 XP). Adds 100 XP.
    // Lv 0 takes 60 XP -> levels up to Lv 1. Remaining XP: 100 - 60 = 40 XP (< 90 XP).
    // sc_tablet: not exhibited -> remains Lv 0 (0 XP).
    let summarySculpt = Calc.calculateOfflineProgress(100);
    auditAssert(summarySculpt.sculptureXpGained === 100.0, "summary.sculptureXpGained recorded 100.0 XP");
    
    const pScraper = state.sculpturePolish.sc_scraper;
    const pGear = state.sculpturePolish.sc_gear;
    const pTablet = state.sculpturePolish.sc_tablet;

    auditAssert(pScraper.level === 1 && pScraper.xp === 50,
        `sc_scraper: leveled up to Lv 1 with 50 remainder XP (got Lv ${pScraper.level}, ${pScraper.xp} XP)`);
    auditAssert(pGear.level === 1 && pGear.xp === 40,
        `sc_gear: leveled up to Lv 1 with 40 remainder XP (got Lv ${pGear.level}, ${pGear.xp} XP)`);
    auditAssert(pTablet.level === 0 && pTablet.xp === 0,
        "sc_tablet: not exhibited, remained strictly Lv 0 (0 XP)");

    // 3.3 Max Polish Level Cap enforcement (max level = 10 without sc_monument_sabi)
    state.sculpturePolish.sc_gear = { level: 10, xp: 0 };
    Calc.calculateOfflineProgress(50);
    auditAssert(state.sculpturePolish.sc_gear.level === 10 && state.sculpturePolish.sc_gear.xp === 0,
        "Max polish level cap: Level 10 does not gain XP and remains at max level 10");
}

// ===========================================================================
// SECTION 4: Reactor Ripening & Crystal Growth Offline Catchup
// ===========================================================================
console.log("\n--- 🧪 4. Reactor Ripening & Crystal Growth Offline Catchup ---");
{
    state.crystallizationCount = 1;
    state.crystalMassCap = 1000.0;
    state.crystalMass = {
        goethite: 50.0,
        hematite: 50.0,
        magnetite: 50.0,
        akaganeite: 100.0
    };
    state.rawCrystallon = 100.0;
    state.reactorDissolvedSolute = 0.0;
    state.reactorSupersaturation = 0.0;
    state.activeCrystalTrial = null;

    // 4.1 Ostwald Warm-Bath Ripening active check:
    // Temp 70°C (inside [60, 80]), reactorRipeningActive = true
    state.reactorRipeningActive = true;
    state.reactorSettings = {
        temperature: 70,
        humidity: 95,
        ph: 6.0,
        aeration: 0
    };

    // Theoretical Decay: A(t) = A_0 * exp(-0.05 * t)
    // In 40 sec: decay fraction = 1 - exp(-0.05 * 40) = 1 - exp(-2) = 1 - 0.13533528 = 0.86466472
    // Decayed akaganeite = 100 * 0.86466472 = 86.46647g
    // Expected remaining akaganeite = 100 - 86.46647 = 13.5335g
    // 50% converts to dominant phase: 86.46647 * 0.50 = 43.2332g
    const summaryRipening = Calc.calculateOfflineProgress(40);

    const actualRemainingAka = state.crystalMass.akaganeite;
    const expectedRemainingAka = 100.0 * Math.exp(-0.05 * 40);
    auditAssert(approxEqual(actualRemainingAka, expectedRemainingAka, 0.05),
        `Ostwald Ripening: Akaganeite decayed according to exp(-0.05*t). Expected ~${expectedRemainingAka.toFixed(2)}g, got ${actualRemainingAka.toFixed(2)}g`);
    auditAssert(summaryRipening.massGained > 40.0,
        `Ripening conversion: massGained recorded conversion (> 40.0g, got ${summaryRipening.massGained.toFixed(2)}g)`);

    // 4.2 Ripening Temperature Boundary Checks:
    // T = 55°C (below 60°C) -> Ripening inactive
    state.crystalMass.akaganeite = 50.0;
    state.reactorSettings.temperature = 55;
    Calc.calculateOfflineProgress(20);
    auditAssert(state.crystalMass.akaganeite === 50.0, "Ripening inactive at 55°C: Akaganeite does NOT decay");

    // T = 85°C (above 80°C) -> Ripening inactive
    state.reactorSettings.temperature = 85;
    Calc.calculateOfflineProgress(20);
    auditAssert(state.crystalMass.akaganeite === 50.0, "Ripening inactive at 85°C: Akaganeite does NOT decay");

    // Toggle off -> Ripening inactive even at 70°C
    state.reactorRipeningActive = false;
    state.reactorSettings.temperature = 70;
    Calc.calculateOfflineProgress(20);
    auditAssert(state.crystalMass.akaganeite === 50.0, "Ripening inactive when toggle is OFF: Akaganeite does NOT decay");

    // Trial 1 active (forces temperature to 0°C) -> Ripening inactive
    state.reactorRipeningActive = true;
    state.activeCrystalTrial = 1;
    Calc.calculateOfflineProgress(20);
    auditAssert(state.crystalMass.akaganeite === 50.0, "Trial 1 active (Temp forced 0°C): Ripening is inactive");
    state.activeCrystalTrial = null;

    // 4.3 Raw Crystallon Dissolution & Spontaneous Nucleation
    state.rawCrystallon = 60.0;
    state.reactorDissolvedSolute = 0.0;
    state.reactorSupersaturation = 0.0;
    state.crystalMass.akaganeite = 0.0; // Isolate from ripening

    // Offline 30s: 30g dissolved at 1.0g/s
    // Threshold = 10g -> 30g exceeds maxSolute (20g) and triggers spontaneous nucleation
    const summaryGrowth = Calc.calculateOfflineProgress(30);
    auditAssert(state.rawCrystallon < 60.0, `Raw crystallon consumed during offline (60 -> ${state.rawCrystallon.toFixed(2)})`);
    auditAssert(state.reactorDissolvedSolute <= 20.0, `Solute never exceeds maxSolute (20g) (got ${state.reactorDissolvedSolute.toFixed(2)}g)`);
    auditAssert(state.reactorSupersaturation <= 200.0, `Supersaturation clamped <= 200% (got ${state.reactorSupersaturation.toFixed(2)}%)`);
    auditAssert(summaryGrowth.massGained > 0, "Mass gained recorded from spontaneous nucleation and growth");
}

// ===========================================================================
// SECTION 5: Automation Tab Progressive Disclosure & Persistence
// ===========================================================================
console.log("\n--- 🧪 5. Automation Tab Progressive Disclosure & Persistence ---");
{
    // 5.1 Fresh initial state
    const cleanState = createInitialState();
    auditAssert(cleanState.hasUnlockedAutomation === false, "cleanState.hasUnlockedAutomation is false");

    // 5.2 UI visibility under fresh state
    state.hasUnlockedAutomation = false;
    state.infinityCount = 0;
    state.totalInfinityCount = 0;
    state.crystallizationCount = 0;
    state.totalCrystallizationCount = 0;
    state.challengeLevels = {};

    const tabGroupAutomation = getOrCreateMockElement('tab-group-automation');
    const mobileNavBtnAutomation = getOrCreateMockElement('mobile-nav-btn-automation');
    const tabBtnAutomation = getOrCreateMockElement('tab-btn-automation');

    const testUIContext = {
        elements: {
            tabGroupAutomation: tabGroupAutomation,
            mobileNavBtnAutomation: mobileNavBtnAutomation,
            tabBtnAutomation: tabBtnAutomation,
            tabBtnInfinity: getOrCreateMockElement('tab-btn-infinity'),
            tabBtnEternal: getOrCreateMockElement('tab-btn-eternal'),
            tabBtnChallenges: getOrCreateMockElement('tab-btn-challenges'),
            tabBtnMilestones: getOrCreateMockElement('tab-btn-milestones'),
            tabGroupCrystallization: getOrCreateMockElement('tab-group-crystallization'),
            mobileNavBtnCrystallization: getOrCreateMockElement('mobile-nav-btn-crystallization')
        }
    };

    UITemplates.updateUIResetButtons.call(testUIContext, 'scientific');
    auditAssert(tabGroupAutomation.style.display === 'none', "UI: tabGroupAutomation is hidden (display: none)");
    auditAssert(mobileNavBtnAutomation.style.display === 'none', "UI: mobileNavBtnAutomation is hidden (display: none)");
    auditAssert(tabBtnAutomation.style.display === 'none', "UI: tabBtnAutomation is hidden (display: none)");

    // 5.3 Trigger 1: Big Crunch / Infinity Reset unlocks automation
    Action.applyReset('infinity');
    auditAssert(state.hasUnlockedAutomation === true, "Action.applyReset('infinity') sets hasUnlockedAutomation = true");

    UITemplates.updateUIResetButtons.call(testUIContext, 'scientific');
    auditAssert(tabGroupAutomation.style.display === '', "UI: tabGroupAutomation is visible after Big Crunch");
    auditAssert(mobileNavBtnAutomation.style.display === 'flex', "UI: mobileNavBtnAutomation is visible (flex) after Big Crunch");

    // 5.4 Reset Persistence: Prestige Reset NEVER resets hasUnlockedAutomation
    Action.applyReset('prestige');
    auditAssert(state.hasUnlockedAutomation === true, "Prestige reset PRESERVES hasUnlockedAutomation = true");

    // 5.5 Reset Persistence: Emergency Prestige NEVER resets hasUnlockedAutomation
    Action.applyReset('emergency_prestige');
    auditAssert(state.hasUnlockedAutomation === true, "Emergency prestige PRESERVES hasUnlockedAutomation = true");

    // 5.6 Reset Persistence: Another Infinity Reset PRESERVES hasUnlockedAutomation
    Action.applyReset('infinity');
    auditAssert(state.hasUnlockedAutomation === true, "Infinity reset PRESERVES hasUnlockedAutomation = true");

    // 5.7 Reset Persistence: Crystallization Reset NEVER resets hasUnlockedAutomation
    Action.applyReset('crystallization');
    auditAssert(state.hasUnlockedAutomation === true, "Crystallization reset PRESERVES hasUnlockedAutomation = true");

    // 5.8 Trigger 2: Challenge Clear unlocks automation
    state.hasUnlockedAutomation = false;
    auditAssert(state.hasUnlockedAutomation === false, "Reset to false for challenge test");
    state.challengeLevels = { 1: 1 };
    UITemplates.updateUIResetButtons.call(testUIContext, 'scientific');
    auditAssert(state.hasUnlockedAutomation === true, "Challenge clear (challengeLevels > 0) unlocks hasUnlockedAutomation = true");

    // 5.9 Save Migration Robustness (core/state_migrations.js)
    // Case A: Pre-BC save without hasUnlockedAutomation
    const legacyPreBC = { infinityCount: 0, totalInfinityCount: 0, challengeLevels: {} };
    stateMigrations.migrate(legacyPreBC, createInitialState());
    auditAssert(legacyPreBC.hasUnlockedAutomation === false, "Migration: Pre-BC save migrates hasUnlockedAutomation to false");

    // Case B: Post-BC save (infinityCount: 1) without hasUnlockedAutomation
    const legacyPostBC = { infinityCount: 1, totalInfinityCount: 1, challengeLevels: {} };
    stateMigrations.migrate(legacyPostBC, createInitialState());
    auditAssert(legacyPostBC.hasUnlockedAutomation === true, "Migration: Post-BC save migrates hasUnlockedAutomation to true");

    // Case C: Pre-BC save with an IC clear
    const legacyICClear = { infinityCount: 0, totalInfinityCount: 0, challengeLevels: { 1: 1 } };
    stateMigrations.migrate(legacyICClear, createInitialState());
    auditAssert(legacyICClear.hasUnlockedAutomation === true, "Migration: IC clear save migrates hasUnlockedAutomation to true");

    // Case D: Crystallization save without hasUnlockedAutomation
    const legacyCryst = { crystallizationCount: 1, challengeLevels: {} };
    stateMigrations.migrate(legacyCryst, createInitialState());
    auditAssert(legacyCryst.hasUnlockedAutomation === true, "Migration: Cryst save migrates hasUnlockedAutomation to true");

    // Case E: Corrupted / string inputs
    const corruptedTruthy = { hasUnlockedAutomation: "yes" };
    stateMigrations.migrate(corruptedTruthy, createInitialState());
    auditAssert(corruptedTruthy.hasUnlockedAutomation === true, "Migration: Truthy string coerced to boolean true");

    const corruptedFalsy = { hasUnlockedAutomation: 0 };
    stateMigrations.migrate(corruptedFalsy, createInitialState());
    auditAssert(corruptedFalsy.hasUnlockedAutomation === false, "Migration: Falsy number coerced to boolean false");
}

// ===========================================================================
// SECTION 6: Offline Modal Clean Separation (UI & Content)
// ===========================================================================
console.log("\n--- 🧪 6. Offline Modal Clean Separation (UI & Content) ---");
{
    const offlineNoteText = getOrCreateMockElement('offline-note-text');
    const offlineSummaryContainer = getOrCreateMockElement('offline-summary-container');
    const offlineTimeText = getOrCreateMockElement('offline-time-text');
    const offlineModal = getOrCreateMockElement('offline-modal');

    uiManager.elements = {
        offlineNoteText: offlineNoteText,
        offlineSummaryContainer: offlineSummaryContainer,
        offlineTimeText: offlineTimeText,
        offlineModal: offlineModal,
        offlinePointsText: getOrCreateMockElement('offline-points-text')
    };

    // 6.1 Pre-BC Modal Presentation
    state.infinityCount = 0;
    state.totalInfinityCount = 0;
    state.crystallizationCount = 0;
    state.totalPrestigeCount = 0;
    state.hasOfflineTime = true;
    state.storedOfflineTime = 1800; // 30 min
    state.lastOfflineSummary = {
        rustGainedLog: new Decimal(8.5),
        ppGainedLog: new Decimal(-Infinity),
        ipGainedLog: new Decimal(-Infinity),
        massGained: 0,
        heGained: 0,
        sculptureXpGained: 0
    };

    uiManager.showOfflineReport();
    auditAssert(offlineNoteText.textContent === '※高速処理中はゲーム内の自動機能が正確にシミュレートされます。',
        `Pre-BC Modal Note: Safe wording without spoilers (got "${offlineNoteText.textContent}")`);
    auditAssert(!offlineNoteText.textContent.includes('自動転生') && !offlineNoteText.textContent.includes('自動BC') && !offlineNoteText.textContent.includes('自動クランチ'),
        "Pre-BC Modal Note: Strictly zero references to 自動転生 / 自動BC / 自動クランチ");
    auditAssert(!offlineSummaryContainer.innerHTML.includes('記憶獲得 (PP)'),
        "Pre-BC Modal Summary: PP line is NOT displayed");
    auditAssert(!offlineSummaryContainer.innerHTML.includes('無限ポイント (IP)'),
        "Pre-BC Modal Summary: IP line is NOT displayed");
    auditAssert(!offlineSummaryContainer.innerHTML.includes('展示彫刻研磨XP'),
        "Pre-BC Modal Summary: Sculpture XP line is NOT displayed");
    auditAssert(!offlineSummaryContainer.innerHTML.includes('結晶質量析出'),
        "Pre-BC Modal Summary: Crystal mass line is NOT displayed");

    // 6.2 Post-BC Modal Presentation
    state.hasOfflineTime = true;
    state.storedOfflineTime = 1800;
    state.infinityCount = 2;
    state.totalInfinityCount = 2;
    state.crystallizationCount = 0;
    state.totalPrestigeCount = 15;
    state.lastOfflineSummary = {
        rustGainedLog: new Decimal(20.0),
        ppGainedLog: new Decimal(14.0),
        ipGainedLog: new Decimal(6.0),
        massGained: 0,
        heGained: 0,
        sculptureXpGained: 0
    };

    uiManager.showOfflineReport();
    auditAssert(offlineNoteText.textContent === '※高速処理中は自動転生や自動BCが正確にシミュレートされます。',
        `Post-BC Modal Note: Advanced wording with auto prestige & BC info (got "${offlineNoteText.textContent}")`);
    auditAssert(offlineSummaryContainer.innerHTML.includes('記憶獲得 (PP)'),
        "Post-BC Modal Summary: Displays PP line");
    auditAssert(offlineSummaryContainer.innerHTML.includes('無限ポイント (IP)'),
        "Post-BC Modal Summary: Displays IP line");
    auditAssert(!offlineSummaryContainer.innerHTML.includes('展示彫刻研磨XP'),
        "Post-BC Modal Summary: Strictly does NOT show Sculpture XP (Cryst only)");

    // 6.3 Post-Crystallization Modal Presentation
    state.hasOfflineTime = true;
    state.storedOfflineTime = 1800;
    state.crystallizationCount = 2;
    state.lastOfflineSummary = {
        rustGainedLog: new Decimal(50.0),
        ppGainedLog: new Decimal(35.0),
        ipGainedLog: new Decimal(20.0),
        massGained: 78.45,
        heGained: 15.2,
        sculptureXpGained: 300.0
    };

    uiManager.showOfflineReport();
    auditAssert(offlineSummaryContainer.innerHTML.includes('展示彫刻研磨XP'),
        "Post-Cryst Modal Summary: Displays Sculpture Polish XP line");
    auditAssert(offlineSummaryContainer.innerHTML.includes('結晶質量析出'),
        "Post-Cryst Modal Summary: Displays Crystal Mass Precipitation line");
    auditAssert(offlineSummaryContainer.innerHTML.includes('調和エネルギー (HE)'),
        "Post-Cryst Modal Summary: Displays Harmonic Energy line");
}

// ===========================================================================
// SECTION 7: Edge Cases, Boundary Values & Number Safety
// ===========================================================================
console.log("\n--- 🧪 7. Edge Cases, Boundary Values & Number Safety ---");
{
    // 7.1 Zero and Negative offline seconds
    const zeroRes = Calc.calculateOfflineProgress(0);
    auditAssert(zeroRes.rustGainedLog.toNumber() === -Infinity, "0 seconds offline: rustGainedLog is -Infinity");
    auditAssert(zeroRes.ppGainedLog.toNumber() === -Infinity, "0 seconds offline: ppGainedLog is -Infinity");
    auditAssert(zeroRes.massGained === 0, "0 seconds offline: massGained is 0");

    const negRes = Calc.calculateOfflineProgress(-9999);
    auditAssert(negRes.rustGainedLog.toNumber() === -Infinity, "Negative seconds offline: clamped to 0, no gain");

    // 7.2 Long-duration offline: 7 Days (604,800 seconds) Stress Test
    state.crystallizationCount = 2;
    state.crystalMassCap = 5000.0;
    state.crystalMass = {
        goethite: 100.0,
        hematite: 100.0,
        magnetite: 100.0,
        akaganeite: 200.0
    };
    state.rawCrystallon = 1000.0;
    state.reactorDissolvedSolute = 0.0;
    state.reactorSupersaturation = 0.0;
    state.reactorRipeningActive = true;
    state.reactorSettings = { temperature: 70, humidity: 90, ph: 7.0, aeration: 0 };
    state.sculpturePolish = { sc_scraper: { level: 2, xp: 0 } };
    state.exhibitionSlots = ['sc_scraper'];
    state.autobuyers = {
        prestige: true,
        prestigeSettings: { mode: "fixed", value: "30", lastPrestigeGainLog: "30" }
    };

    const longSummary = Calc.calculateOfflineProgress(604800); // 7 days

    auditAssert(!isNaN(longSummary.rustGainedLog.toNumber()), "7-Day Offline: rustGainedLog is not NaN");
    auditAssert(!isNaN(longSummary.ppGainedLog.toNumber()), "7-Day Offline: ppGainedLog is not NaN");
    auditAssert(!isNaN(longSummary.massGained), "7-Day Offline: massGained is not NaN");
    auditAssert(!isNaN(longSummary.sculptureXpGained), "7-Day Offline: sculptureXpGained is not NaN");
    auditAssert(Number.isFinite(longSummary.massGained), "7-Day Offline: massGained is finite");

    auditAssert(!isNaN(state.crystalMass.akaganeite), "7-Day Offline: Akaganeite mass is not NaN");
    auditAssert(state.crystalMass.akaganeite >= 0, "7-Day Offline: Akaganeite never goes negative");
    auditAssert(state.crystalMass.akaganeite < 0.01, "7-Day Offline: Akaganeite asymptotically decayed to near 0");

    auditAssert(state.sculpturePolish.sc_scraper.level <= 10, "7-Day Offline: Sculpture polish capped at max level (10)");
    auditAssert(state.reactorDissolvedSolute <= 20.0, "7-Day Offline: Solute capped at 20.0g");
    auditAssert(state.reactorSupersaturation <= 200.0, "7-Day Offline: Supersaturation capped at 200.0%");

    // 7.3 Malicious & Missing state properties
    const brokenState = {
        crystallizationCount: 1,
        // missing dimensions, missing sculpturePolish, missing exhibitionSlots, missing reactorSettings
    };
    global.state = brokenState;
    let safeReturn = false;
    try {
        Calc.calculateOfflineProgress(60);
        safeReturn = true;
    } catch (e) {
        safeReturn = false;
    }
    auditAssert(safeReturn === true, "Missing optional state properties handled safely without crashing");
}

console.log("\n=======================================================================");
console.log(`🎯 SABITARO PHASE 4 DOUBLE-AUDIT COMPLETE!`);
console.log(`All ${passedAssertions} of ${totalAssertions} assertions PASSED with 0 errors!`);
console.log("=======================================================================\n");
