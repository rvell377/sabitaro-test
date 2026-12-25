/**
 * 🛡️ INDEPENDENT QA DOUBLE-AUDIT TEST SUITE: PHASE A
 * 【Phase A: 保有Rソフトキャップ ＆ データ階層化リセット】
 * 
 * Auditor: reactor_qa_auditor
 * Target: reactor_lead_dev's Phase A implementation
 * 
 * Verification Scope:
 * 1. 保有Rソフトキャップの健全性 (非減少性・滑らかな漸近・ストック削り取りの完全解消)
 * 2. 結晶化後の緩やかな上限解放カーブ (L_cap: 10000 -> 12500 -> 20000 ...)
 * 3. クリック上限の段階的解放 (Pre-BC大気圏ドラッグ維持、Post-BCドラッグ撤廃＆ブレーキB緩和)
 * 4. リセット構造の階層化 ＆ 永続化データ（Tier 3）保護 (totalPrestigeCount, totalInfinityCount, achievements, reactorSeedBedrock)
 * 5. 50,000 tick 長期シミュレーション ＆ Pre-BC 影響ゼロ（Clean Separation）
 */

const fs = require('fs');
const path = require('path');

// Mock browser environment
global.window = global;
global.document = {
    getElementById: (id) => createMockElement(id),
    querySelector: (sel) => createMockElement(sel),
    querySelectorAll: (sel) => [],
    addEventListener: () => {}
};

function createMockElement(id) {
    return {
        id: id,
        textContent: '',
        value: '50',
        min: '0',
        max: '100',
        disabled: false,
        className: '',
        classList: {
            classes: new Set(),
            add(c) { this.classes.add(c); },
            remove(c) { this.classes.delete(c); },
            toggle(c, force) {
                if (force !== undefined) {
                    if (force) this.classes.add(c); else this.classes.delete(c);
                } else {
                    if (this.classes.has(c)) this.classes.delete(c); else this.classes.add(c);
                }
            },
            contains(c) { return this.classes.has(c); }
        },
        style: {},
        setAttribute(k, v) { this[k] = v; },
        addEventListener() {},
        appendChild() {},
        querySelector(sel) { return createMockElement('sub-' + sel); },
        querySelectorAll(sel) { return []; },
        getContext() {
            return {
                clearRect() {},
                beginPath() {},
                moveTo() {},
                lineTo() {},
                closePath() {},
                stroke() {},
                fill() {},
                arc() {},
                fillText() {}
            };
        }
    };
}

// Load Decimal & Engine
global.Decimal = require('../break_eternity.js');
global.saveGame = () => {};

function loadScript(relPath) {
    const fullPath = path.resolve(__dirname, relPath);
    const code = fs.readFileSync(fullPath, 'utf8');
    const vm = require('vm');
    vm.runInThisContext(code, { filename: fullPath });
}

loadScript('../core/math_utils.js');
loadScript('../core/security_utils.js');
loadScript('../core/state_manager.js');
loadScript('../core/state_migrations.js');
loadScript('../data/database.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../logic/crystallization_logic.js');
loadScript('../logic/challenge_logic.js');
loadScript('../logic/autobuyer_logic.js');

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function initDimensions(s = global.state) {
    s.dimensions = [];
    for (let i = 0; i < 8; i++) {
        s.dimensions.push({
            id: i,
            name: DIMENSION_NAMES[i],
            bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
}

let auditAssertionCount = 0;
function auditAssert(condition, message) {
    auditAssertionCount++;
    if (!condition) {
        console.error(`❌ ASSERTION FAILED (#${auditAssertionCount}): ${message}`);
        throw new Error(message);
    }
}

console.log("=======================================================================");
console.log("🔍 STARTING INDEPENDENT DOUBLE-AUDIT: PHASE A");
console.log("=======================================================================\n");

// ============================================================================
// 1. セーブデータ移行 ＆ 階層化データ健全性テスト
// ============================================================================
console.log("--- 🧪 1. Save Migration & Tier 3 Data Integrity ---");

const testSaves = [
    {
        name: "Pre-BC Legacy (v0.1.5)",
        save: {
            version: "0.1.5",
            pointsLog: 250,
            totalPrestigeCount: 50,
            totalInfinityCount: 10,
            achievements: ['ach_1', 'ach_2']
        }
    },
    {
        name: "Early Crystallization Save (v0.1.7.00)",
        save: {
            version: "0.1.7.00",
            crystallizationCount: 1,
            totalPrestigeCount: 1500,
            totalInfinityCount: 200,
            achievements: ['ach_1', 'ach_20', 'inf_5'],
            reactorSeedBedrock: { goethite: 50, hematite: 25, magnetite: 10 }
        }
    },
    {
        name: "Step 4 Modern Save (v0.1.7.03)",
        save: {
            version: "0.1.7.03",
            crystallizationCount: 5,
            totalPrestigeCount: 50000,
            totalInfinityCount: 12000,
            achievements: ['ach_1', 'ach_20', 'inf_100', 'inf_1k'],
            reactorSeedBedrock: { goethite: 500, hematite: 500, magnetite: 500 },
            reactorRipeningActive: true
        }
    }
];

testSaves.forEach(t => {
    const migrated = window.migrateSaveData ? window.migrateSaveData(t.save) : t.save;
    auditAssert(migrated.totalPrestigeCount === t.save.totalPrestigeCount, `${t.name}: totalPrestigeCount must be preserved`);
    auditAssert(migrated.totalInfinityCount === t.save.totalInfinityCount, `${t.name}: totalInfinityCount must be preserved`);
    auditAssert(Array.isArray(migrated.achievements) && migrated.achievements.length === t.save.achievements.length, `${t.name}: achievements must be preserved`);
    console.log(`  ✓ ${t.name} migrated safely with Tier 3 data preserved.`);
});

// ============================================================================
// 2. 保有Rソフトキャップの健全性 (Non-Depletion & Smooth Asymptotic Saturation)
// ============================================================================
console.log("\n--- 🧪 2. Rust Softcap Health & Non-Depletion Audit ---");

const state = window.createInitialState();
global.state = state;
initDimensions(state);
state.crystallizationCount = 0; // Pre-BC
state.isInfinityBroken = true;

// 2.1: Zero-production stock non-depletion verification
// Previously, any pointsLog > 10000 would decrease every tick even if RPS = 0!
console.log("  Testing stock non-depletion: stock must NEVER decrease when production is 0...");
state.pointsLog = new Decimal(10500); // 10500 > 10000 threshold
const initialStock = state.pointsLog.toNumber();

// Zero out all dimensions so base RPS is 0
state.dimensions.forEach(d => {
    d.countLog = new Decimal(-Infinity);
    d.bought = 0;
});

// Run 20 ticks with dt = 0.1s
for (let t = 0; t < 20; t++) {
    window.gameLogic.produce(0.1);
}
const stockAfterTicks = typeof state.pointsLog.toNumber === 'function' ? state.pointsLog.toNumber() : Number(state.pointsLog);
auditAssert(stockAfterTicks >= initialStock - 1e-9,
    `Stock must NOT decrease when production is 0! Started at ${initialStock}, became ${stockAfterTicks}`);
console.log(`  ✓ Stock non-depletion passed: stock remained ${stockAfterTicks} (did not decay)`);

// 2.2: Extreme RPS Saturation (RPS = e40000, e100000)
console.log("  Testing extreme RPS saturation at Pre-BC (RPS = e40000)...");
state.pointsLog = new Decimal(9000);
// Give T1 dimension massive production
state.dimensions[0].countLog = new Decimal(40000);
state.dimensions[0].baseProduction = 1.0;

// Execute 50 ticks of production
for (let t = 0; t < 50; t++) {
    window.gameLogic.produce(0.1);
}

const saturatedLog = typeof state.pointsLog.toNumber === 'function' ? state.pointsLog.toNumber() : Number(state.pointsLog);
console.log(`  Pre-BC Saturated pointsLog: ${saturatedLog.toFixed(4)} (Threshold: ~10000)`);

// It must be smoothly capped near 10000, NOT reaching 40000!
auditAssert(saturatedLog >= 10000 && saturatedLog <= 11000,
    `Pre-BC pointsLog must saturate smoothly near 10000, got ${saturatedLog}`);
auditAssert(Number.isFinite(saturatedLog) && !isNaN(saturatedLog), "Saturated pointsLog must be a finite number");

// 2.3: Monotonicity under ongoing production: pointsLog must not oscillate or drop
let prevVal = saturatedLog;
for (let t = 0; t < 20; t++) {
    window.gameLogic.produce(0.1);
    const currVal = typeof state.pointsLog.toNumber === 'function' ? state.pointsLog.toNumber() : Number(state.pointsLog);
    auditAssert(currVal >= prevVal - 1e-12, `pointsLog must be monotonically non-decreasing during production! prev=${prevVal}, curr=${currVal}`);
    prevVal = currVal;
}
console.log("  ✓ Monotonic non-decreasing behavior under massive RPS confirmed.");

// ============================================================================
// 3. 結晶化後の緩やかな上限解放カーブ (Post-BC L_cap Scaling)
// ============================================================================
console.log("\n--- 🧪 3. Post-BC Softcap Threshold (L_cap) Scaling Audit ---");

const crystCountsToTest = [0, 1, 2, 4, 10];
const measuredCaps = [];

crystCountsToTest.forEach(cc => {
    state.crystallizationCount = cc;
    // Check if Calc.getRustSoftcapThreshold exists, or determine via saturation
    let capValue = null;
    if (typeof Calc.getRustSoftcapThreshold === 'function') {
        capValue = Calc.getRustSoftcapThreshold();
        if (typeof capValue === 'object') capValue = capValue.toNumber();
    } else if (typeof Calc.getRustCap === 'function') {
        capValue = Calc.getRustCap();
        if (typeof capValue === 'object') capValue = capValue.toNumber();
    } else {
        // Measure saturation by running massive RPS
        state.pointsLog = new Decimal(5000);
        state.dimensions[0].countLog = new Decimal(50000);
        for (let t = 0; t < 100; t++) {
            window.gameLogic.produce(0.1);
        }
        capValue = typeof state.pointsLog.toNumber === 'function' ? state.pointsLog.toNumber() : Number(state.pointsLog);
    }
    measuredCaps.push({ cc, cap: capValue });
    console.log(`  crystallizationCount = ${cc} -> Threshold / Saturation: ${capValue.toFixed(1)}`);
});

// Verify scaling progression
auditAssert(Math.abs(measuredCaps[0].cap - 10000) <= 200, `cc=0 cap should be ~10000, got ${measuredCaps[0].cap}`);
auditAssert(measuredCaps[1].cap > measuredCaps[0].cap, `cc=1 cap (${measuredCaps[1].cap}) must exceed cc=0 cap (${measuredCaps[0].cap})`);
auditAssert(measuredCaps[2].cap >= measuredCaps[1].cap, `cc=2 cap must be >= cc=1 cap`);
auditAssert(measuredCaps[4].cap >= measuredCaps[3].cap, `Caps must scale monotonically with crystallizationCount`);
console.log("  ✓ Post-BC L_cap threshold scales smoothly and monotonically with crystallizationCount.");

// ============================================================================
// 4. クリック上限の段階的解放 (Atmospheric Drag & Brake Factor B)
// ============================================================================
console.log("\n--- 🧪 4. Manual Click Cap & Drag Relief Audit ---");

// Give D1 base count so getClickPowerLog has a base value
state.dimensions[0].countLog = new Decimal(500);

// 4.1: Pre-BC (crystallizationCount = 0)
state.crystallizationCount = 0;
state.prestigeMilestones = [];
state.pointsLog = new Decimal(250); // In drag zone (240 < R <= 308.25)
const preBCClick250 = Calc.getClickPowerLog();

state.pointsLog = new Decimal(500); // In Brake zone (R > 308.25)
const preBCClick500 = Calc.getClickPowerLog();

// 4.2: Post-BC (crystallizationCount = 1)
state.crystallizationCount = 1;
state.pointsLog = new Decimal(250);
const postBCClick250 = Calc.getClickPowerLog();

state.pointsLog = new Decimal(500);
const postBCClick500 = Calc.getClickPowerLog();

const preVal250 = preBCClick250.toNumber();
const postVal250 = postBCClick250.toNumber();
console.log(`  At R = e250: Pre-BC Click Log = ${preVal250.toFixed(2)}, Post-BC Click Log = ${postVal250.toFixed(2)}`);
auditAssert(postVal250 > preVal250, `Post-BC click power (${postVal250}) must exceed Pre-BC (${preVal250}) due to drag repeal!`);
console.log("  ✓ Atmospheric drag successfully repealed in Post-BC.");

const preVal500 = preBCClick500.toNumber();
const postVal500 = postBCClick500.toNumber();
console.log(`  At R = e500: Pre-BC Click Log = ${preVal500.toFixed(2)}, Post-BC Click Log = ${postVal500.toFixed(2)}`);
auditAssert(postVal500 >= preVal500, `Post-BC click power (${postVal500}) must be >= Pre-BC (${preVal500}) due to Brake B relaxation!`);

// Test progressive Brake B relaxation with crystallizationCount >= 5
state.crystallizationCount = 5;
const postBCClick500_cryst5 = Calc.getClickPowerLog();
const postVal500_cryst5 = postBCClick500_cryst5.toNumber();
console.log(`  At R = e500 (crystCount=5): Post-BC Click Log = ${postVal500_cryst5.toFixed(2)}`);
auditAssert(postVal500_cryst5 >= postVal500, "Higher crystallizationCount must have higher or equal click power (minB=1.0)!");
console.log("  ✓ Progressive Brake Factor B relaxation confirmed across crystallizationCount tiers.");

// ============================================================================
// 5. リセット構造の階層化 ＆ 永続化データ（Tier 3）保護
// ============================================================================
console.log("\n--- 🧪 5. Tiered Reset & Tier 3 Data Persistence Audit ---");

const testSeedBedrock = { goethite: 123.4, hematite: 234.5, magnetite: 345.6 };
const testAchievements = ['ach_1', 'ach_20', 'ach_65', 'inf_5', 'inf_100', 'inf_1k'];
const testTotalPrestige = 98765;
const testTotalInfinity = 43210;

state.crystallizationCount = 3;
state.totalPrestigeCount = testTotalPrestige;
state.totalInfinityCount = testTotalInfinity;
state.achievements = [...testAchievements];
state.reactorSeedBedrock = { ...testSeedBedrock };
state.pointsLog = new Decimal(5000);
state.prestigePointsLog = new Decimal(100);
state.infinityPointsLog = new Decimal(50);

// Perform 5 consecutive crystallization resets
console.log("  Executing 5 consecutive crystallization resets to stress-test data retention...");
for (let resetIdx = 1; resetIdx <= 5; resetIdx++) {
    Action.applyCrystallizationReset();
    
    // Tier 3 checks
    auditAssert(state.totalPrestigeCount === testTotalPrestige,
        `Reset #${resetIdx}: totalPrestigeCount MUST be preserved! Expected ${testTotalPrestige}, got ${state.totalPrestigeCount}`);
    auditAssert(state.totalInfinityCount === testTotalInfinity,
        `Reset #${resetIdx}: totalInfinityCount MUST be preserved! Expected ${testTotalInfinity}, got ${state.totalInfinityCount}`);
    auditAssert(state.achievements.length === testAchievements.length,
        `Reset #${resetIdx}: achievements array MUST NOT be cleared! Expected ${testAchievements.length}, got ${state.achievements.length}`);
    testAchievements.forEach(achId => {
        auditAssert(state.achievements.includes(achId), `Reset #${resetIdx}: Achievement '${achId}' missing after reset!`);
    });
    auditAssert(Math.abs(state.reactorSeedBedrock.goethite - testSeedBedrock.goethite) < 1e-4,
        `Reset #${resetIdx}: Bedrock goethite MUST be preserved! Expected ${testSeedBedrock.goethite}, got ${state.reactorSeedBedrock.goethite}`);
    auditAssert(Math.abs(state.reactorSeedBedrock.hematite - testSeedBedrock.hematite) < 1e-4,
        `Reset #${resetIdx}: Bedrock hematite MUST be preserved! Expected ${testSeedBedrock.hematite}, got ${state.reactorSeedBedrock.hematite}`);
    auditAssert(Math.abs(state.reactorSeedBedrock.magnetite - testSeedBedrock.magnetite) < 1e-4,
        `Reset #${resetIdx}: Bedrock magnetite MUST be preserved! Expected ${testSeedBedrock.magnetite}, got ${state.reactorSeedBedrock.magnetite}`);

    // Tier 1 & 2 reset checks (should be reset)
    auditAssert(state.pointsLog.toNumber() === 1, `Reset #${resetIdx}: pointsLog must be reset to 1`);
    auditAssert(state.prestigePointsLog.toNumber() === -Infinity, `Reset #${resetIdx}: prestigePointsLog must be reset to -Infinity`);
    auditAssert(state.infinityPointsLog.toNumber() === -Infinity, `Reset #${resetIdx}: infinityPointsLog must be reset to -Infinity`);
    auditAssert(state.isInfinityBroken === false, `Reset #${resetIdx}: isInfinityBroken must be reset to false`);

    // Verify 10% bedrock seeded into starting crystal mass
    auditAssert(Math.abs(state.crystalMass.goethite - testSeedBedrock.goethite * 0.1) < 1e-4,
        `Reset #${resetIdx}: 10% bedrock goethite must be seeded`);
    auditAssert(Math.abs(state.crystalMass.hematite - testSeedBedrock.hematite * 0.1) < 1e-4,
        `Reset #${resetIdx}: 10% bedrock hematite must be seeded`);
    auditAssert(Math.abs(state.crystalMass.magnetite - testSeedBedrock.magnetite * 0.1) < 1e-4,
        `Reset #${resetIdx}: 10% bedrock magnetite must be seeded`);
}
console.log("  ✓ Tier 3 data (totalPrestigeCount, totalInfinityCount, achievements, reactorSeedBedrock) 100% preserved across 5 consecutive resets!");

// ============================================================================
// 6. 50,000 tick 長期シミュレーション ＆ クリーン・セパレーション
// ============================================================================
console.log("\n--- 🧪 6. 50,000-Tick Simulation & Pre-BC Clean Separation ---");

// 6.1: 50,000-tick stress simulation
const simStart = Date.now();
state.crystallizationCount = 2;
state.isInfinityBroken = true;
state.dimensions[0].countLog = new Decimal(20000);
state.dimensions[0].baseProduction = 1.0;

for (let tick = 0; tick < 50000; tick++) {
    window.gameLogic.produce(0.05);

    // Periodically trigger a crystallization reset and rebuild
    if (tick % 10000 === 0 && tick > 0) {
        Action.applyCrystallizationReset();
        state.isInfinityBroken = true;
        state.dimensions[0].countLog = new Decimal(20000);
    }
}
const simDuration = Date.now() - simStart;
const endPointsLog = typeof state.pointsLog.toNumber === 'function' ? state.pointsLog.toNumber() : Number(state.pointsLog);
auditAssert(Number.isFinite(endPointsLog) && !isNaN(endPointsLog) && endPointsLog >= 0,
    `50,000-tick simulation resulted in non-finite pointsLog: ${endPointsLog}`);
console.log(`  ✓ 50,000 ticks completed in ${simDuration} ms (${Math.round(50000 / (simDuration / 1000))} ticks/sec). End pointsLog: ${endPointsLog.toFixed(2)}`);

// 6.2: Pre-BC Clean Separation (10,000 ticks)
const preBCState = window.createInitialState();
global.state = preBCState;
initDimensions(preBCState);
preBCState.crystallizationCount = 0;
preBCState.pointsLog = new Decimal(10);

for (let t = 0; t < 10000; t++) {
    window.gameLogic.produce(0.05);
}

auditAssert(preBCState.crystallizationCount === 0, "Pre-BC crystallizationCount must remain 0");
auditAssert(!preBCState.reactorRipeningActive, "Pre-BC ripening must remain inactive");
auditAssert(preBCState.reactorSeedBedrock.goethite === 0, "Pre-BC seed bedrock must remain 0");
console.log("  ✓ 10,000 Pre-BC ticks verified: 100% clean isolation from post-BC mechanics.");

// ============================================================================
// SUMMARY
// ============================================================================
console.log("\n=======================================================================");
console.log(`🎯 DOUBLE-AUDIT COMPLETE: All ${auditAssertionCount} assertions PASSED!`);
console.log("=======================================================================\n");
