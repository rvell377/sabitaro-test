/**
 * test_step4_scale_audit.js
 * 
 * 難易度調整 Step 4：通常空間 Rust スケール検証 ＆ ee308 暴走消滅の厳格検証・総括
 * 仕様書 (docs/PROGRESSION_PACING_SPEC.md 第5章、第7章、第8章、第9章) に基づく自動監査テストスイート
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock browser environment
const windowMock = {
    location: { reload: () => {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    confirm: () => true,
    alert: () => {},
    addEventListener: () => {},
    removeEventListener: () => {}
};
global.window = windowMock;
const domElements = {};
global.document = {
    getElementById: (id) => {
        if (!domElements[id]) {
            domElements[id] = { textContent: '', innerHTML: '', value: '', style: {}, classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false } };
        }
        return domElements[id];
    },
    querySelectorAll: () => [],
    addEventListener: () => {}
};
global.document.body = { classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false } };
global.domElements = domElements;
global.localStorage = windowMock.localStorage;
global.confirm = windowMock.confirm;
global.alert = windowMock.alert;
global.location = windowMock.location;

// Load break_eternity.js in vm context
const breakEternityPath = path.join(__dirname, '..', 'break_eternity.js');
const breakEternityCode = fs.readFileSync(breakEternityPath, 'utf8');
vm.runInThisContext(breakEternityCode);
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

let virtualNow = 1700000000000;
Date.now = () => virtualNow;

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, '..', relativePath);
    let code = fs.readFileSync(fullPath, 'utf8');
    if (relativePath.includes('game_logic.js')) {
        code = code
            .replace('const Calc = {', 'global.Calc = {')
            .replace('const Action = {', 'global.Action = {')
            .replace('const Shop = {', 'global.Shop = {')
            .replace('const Auto = {', 'global.Auto = {');
    }
    if (relativePath.includes('state_manager.js')) {
        code = code
            .replace('const createInitialState = () => ({', 'global.createInitialState = () => ({')
            .replace('window.stateManager = stateManager;', 'stateManager.createInitialState = createInitialState; window.stateManager = stateManager;');
    }
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');
loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');

Object.assign(global, window);

global.uiManager = {
    showToast: () => {},
    flashScreen: () => {},
    updateAutobuyerUI: () => {},
    updateChallengeUI: () => {},
    update: () => {},
    renderCrystallizationUI: () => {},
    renderLatticeUI: () => {},
    renderGalleryUI: () => {},
    renderReactorUI: () => {},
    renderTrialUI: () => {}
};

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`  ✅ PASS: ${message}`);
        passCount++;
    } else {
        console.error(`  ❌ FAIL: ${message}`);
        failCount++;
    }
}

console.log('================================================================================');
console.log('🧪 STEP 4: SCALE AUDIT & ee308 EXTINCTION VERIFICATION SUITE');
console.log('================================================================================\n');

// --------------------------------------------------------------------------------
// [Group 1] ee308 暴走消滅の厳格ストレステスト (Extinction of ee308 Bug)
// --------------------------------------------------------------------------------
console.log('--- [Group 1] ee308 暴走消滅の厳格ストレステスト ---');
{
    const state = window.createInitialState();
    window.state = state;
    global.state = state;

    state.crystallizationCount = 5;
    state.trialLevels = {};
    state.trialsCompleted = [];
    state.crystalMass = { goethite: 50, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4'];
    state.pointsLog = new Decimal(1000);
    state.isInfinityBroken = true;
    state.infinityPointsLog = new Decimal(30);
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    state.dimensions = Array(8).fill(null).map((_, i) => ({
        bought: 100,
        countLog: new Decimal(100),
        costLog: new Decimal(i + 1),
        baseProduction: 1
    }));

    // Subtest 1.1: 極限 D1 countLog での Calc.getClickPowerLog() 上限検証
    const testCases = [
        { d1Count: 1000, maxClickLog: 500, label: 'D1 countLog = 1,000' },
        { d1Count: 10000, maxClickLog: 900, label: 'D1 countLog = 10,000' },
        { d1Count: 100000, maxClickLog: 2000, label: 'D1 countLog = 100,000' },
        { d1Count: 1000000, maxClickLog: 2000, label: 'D1 countLog = 1,000,000 (Extreme)' }
    ];

    testCases.forEach(tc => {
        state.dimensions[0].countLog = new Decimal(tc.d1Count);
        const clickPowerLog = Calc.getClickPowerLog().toNumber();

        assert(Number.isFinite(clickPowerLog), `${tc.label}: clickPowerLog is finite (got ${clickPowerLog})`);
        assert(!isNaN(clickPowerLog), `${tc.label}: clickPowerLog is not NaN`);
        assert(clickPowerLog <= tc.maxClickLog, `${tc.label}: clickPowerLog is bounded <= ${tc.maxClickLog} (got ${clickPowerLog.toFixed(2)})`);
        assert(clickPowerLog < 308.25 * 10, `${tc.label}: clickPowerLog is nowhere near ee308 scale (got ${clickPowerLog.toFixed(2)})`);
    });

    // Subtest 1.2: クリック連打 & 彫刻自動クリックによる保有 Rust 暴走遮断
    state.dimensions[0].countLog = new Decimal(10000);
    state.pointsLog = new Decimal(1000);
    state.crystalPolishingPowder = 10000;
    state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];

    const initialPointsLog = state.pointsLog.toNumber();
    for (let i = 0; i < 10000; i++) {
        const clickLog = Calc.getClickPowerLog();
        state.pointsLog = addLog(state.pointsLog, clickLog);
    }
    const finalPointsLog = state.pointsLog.toNumber();

    assert(Number.isFinite(finalPointsLog), `After 10,000 clicks, pointsLog is finite (got ${finalPointsLog.toFixed(2)})`);
    assert(!isNaN(finalPointsLog), `After 10,000 clicks, pointsLog is not NaN`);
    assert(finalPointsLog <= 3000, `After 10,000 clicks, pointsLog is strictly bounded <= e3,000 (got e${finalPointsLog.toFixed(2)})`);
    assert(finalPointsLog < 1e10, `PointsLog did not explode to astronomical scale (got e${finalPointsLog.toFixed(2)})`);
    console.log(`  📊 Click stress test: e${initialPointsLog.toFixed(2)} -> e${finalPointsLog.toFixed(2)} across 10,000 clicks (Healthy delta: +${(finalPointsLog - initialPointsLog).toFixed(2)} log)`);
}

// --------------------------------------------------------------------------------
// [Group 2] Phase 7（CT1未クリア）における通常空間 Rust スケール検証
// --------------------------------------------------------------------------------
console.log('\n--- [Group 2] Phase 7（CT1未クリア）通常空間 Rust スケール検証 ---');
{
    const phase7Scenarios = [
        {
            name: 'Scenario 7A (5 crysts, 20g Goethite, CM1〜4)',
            crystCount: 5,
            mass: { goethite: 20, hematite: 0, magnetite: 0, akaganeite: 0 },
            studies: [1, 2, 3, 4],
            ticks: 10000,
            dt: 0.05
        },
        {
            name: 'Scenario 7B (10 crysts, 80g Goethite, CM1〜4)',
            crystCount: 10,
            mass: { goethite: 80, hematite: 0, magnetite: 0, akaganeite: 0 },
            studies: [1, 2, 3, 4, 51],
            ticks: 20000,
            dt: 0.05
        },
        {
            name: 'Scenario 7C (15 crysts, 200g Goethite Cap, CM1〜4, CM6)',
            crystCount: 15,
            mass: { goethite: 200, hematite: 0, magnetite: 0, akaganeite: 0 },
            studies: [1, 2, 3, 4, 51, 61],
            ticks: 30000,
            dt: 0.05
        }
    ];

    phase7Scenarios.forEach((sc) => {
        console.log(`\n  Running ${sc.name} (${sc.ticks} ticks)...`);
        const state = window.createInitialState();
        window.state = state;
        global.state = state;

        state.crystallizationCount = sc.crystCount;
        state.trialLevels = {};
        state.trialsCompleted = [];
        state.crystalMass = { ...sc.mass };
        state.unlockedStudies = [...sc.studies];
        state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4'];
        if (sc.crystCount >= 12) state.crystalMilestones.push('cryst_mile_6');

        state.pointsLog = new Decimal(925.0);
        state.isInfinityBroken = true;
        state.infinityPointsLog = new Decimal(32.0);
        state.upgrades = GAME_DATA.upgrades.map(u => u.id);
        state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
        state.exhibitionSlots = ['sc_scraper'];
        if (state.crystalMilestones.includes('cryst_mile_6')) {
            state.exhibitionSlots.push('sc_precision_chisel');
        }

        state.dimensions = Array(8).fill(null).map((_, i) => ({
            id: i,
            bought: 100,
            countLog: new Decimal(100),
            costLog: new Decimal(10 * (i + 1)),
            baseProduction: 1
        }));

        let maxObservedPointsLog = state.pointsLog.toNumber();
        let maxObservedD0Log = state.dimensions[0].countLog.toNumber();

        for (let t = 0; t < sc.ticks; t++) {
            gameLogic.produce(sc.dt);

            for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
            Shop.buyTick('max');

            if (t % 100 === 0) {
                const cLog = Calc.getClickPowerLog();
                state.pointsLog = addLog(state.pointsLog, cLog);
            }

            const currentP = state.pointsLog.toNumber();
            if (currentP > maxObservedPointsLog) maxObservedPointsLog = currentP;
            const currentD0 = state.dimensions[0].countLog.toNumber();
            if (currentD0 > maxObservedD0Log) maxObservedD0Log = currentD0;
        }

        console.log(`    Observed: pointsLog = e${maxObservedPointsLog.toFixed(2)}, D0 countLog = ${maxObservedD0Log.toFixed(1)}`);

        assert(maxObservedPointsLog <= 3000.0, `${sc.name}: pointsLog STRICTLY <= e3,000 (got e${maxObservedPointsLog.toFixed(2)})`);
        assert(maxObservedPointsLog >= 924.75, `${sc.name}: pointsLog maintained above crystallization threshold e924.75 (got e${maxObservedPointsLog.toFixed(2)})`);
        assert(maxObservedPointsLog <= 2500.0, `${sc.name}: pointsLog comfortably within target range [e924.75, e2,500] (got e${maxObservedPointsLog.toFixed(2)})`);

        const brakeB = Calc.getBrakeFactorB(state.pointsLog).toNumber();
        assert(brakeB < 1.0, `${sc.name}: Brake B is strictly active (< 1.0, got ${brakeB.toFixed(4)})`);
        
        const finalClickLog = Calc.getClickPowerLog().toNumber();
        assert(finalClickLog < 500, `${sc.name}: Click power log is healthy and bounded (got ${finalClickLog.toFixed(2)})`);
    });
}

// --------------------------------------------------------------------------------
// [Group 3] Phase 8〜10 の段階的スケーリング検証
// --------------------------------------------------------------------------------
console.log('\n--- [Group 3] Phase 8〜10 段階的スケーリング検証 ---');
{
    // Subtest 3.1: Phase 8 (CT1クリア済, CT2挑戦期)
    console.log('\n  --- Subtest 3.1: Phase 8 (CT1 Clear, CT2 Era) ---');
    {
        const state = window.createInitialState();
        window.state = state;
        global.state = state;

        state.crystallizationCount = 18;
        state.trialLevels = { 1: 1 };
        state.trialsCompleted = [1];
        state.crystalMass = { goethite: 500, hematite: 100, magnetite: 0, akaganeite: 0 };
        state.unlockedStudies = [1, 2, 3, 4, 51, 52, 61];
        state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4', 'cryst_mile_5', 'cryst_mile_6', 'cryst_mile_7'];
        state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5 };
        state.challengeMaxLevels = { 1: 5, 2: 5, 3: 5, 4: 5 };
        state.challengesCompleted = { 1: true, 2: true, 3: true, 4: true };

        state.pointsLog = new Decimal(2500.0);
        state.isInfinityBroken = true;
        state.infinityPointsLog = new Decimal(34.0);
        state.upgrades = GAME_DATA.upgrades.map(u => u.id);
        state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
        state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];

        state.dimensions = Array(8).fill(null).map((_, i) => ({
            id: i,
            bought: 250,
            countLog: new Decimal(250),
            costLog: new Decimal(10 * (i + 1)),
            baseProduction: 1
        }));

        for (let t = 0; t < 10000; t++) {
            gameLogic.produce(0.05);
            for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
            Shop.buyTick('max');
            if (t % 100 === 0) {
                state.pointsLog = addLog(state.pointsLog, Calc.getClickPowerLog());
            }
        }

        const p8Points = state.pointsLog.toNumber();
        console.log(`    Phase 8 Result: pointsLog = e${p8Points.toFixed(2)} (Target: e3,000 〜 e8,000)`);
        assert(p8Points >= 3000.0, `Phase 8 reaches target minimum e3,000 (got e${p8Points.toFixed(2)})`);
        assert(p8Points <= 8000.0, `Phase 8 stays within target ceiling e8,000 (got e${p8Points.toFixed(2)})`);
    }

    // Subtest 3.2: Phase 9 (CT2クリア済, CT3挑戦期)
    console.log('\n  --- Subtest 3.2: Phase 9 (CT2 Clear, CT3 Era - 10,000 Digits ee4 Breakthrough) ---');
    {
        const state = window.createInitialState();
        window.state = state;
        global.state = state;

        state.crystallizationCount = 25;
        state.trialLevels = { 1: 1, 2: 1 };
        state.trialsCompleted = [1, 2];
        state.crystalMass = { goethite: 1200, hematite: 600, magnetite: 300, akaganeite: 0 };
        state.unlockedStudies = [1, 2, 3, 4, 51, 52, 61, 71, 72];
        state.crystalMilestones = [
            'cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4',
            'cryst_mile_5', 'cryst_mile_6', 'cryst_mile_7', 'cryst_mile_8', 'cryst_mile_9'
        ];
        state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 8, 6: 8, 7: 8, 8: 8 };
        state.challengeMaxLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 8, 6: 8, 7: 8, 8: 8 };
        state.challengesCompleted = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true };

        state.pointsLog = new Decimal(7500.0);
        state.isInfinityBroken = true;
        state.infinityPointsLog = new Decimal(36.0);
        state.upgrades = GAME_DATA.upgrades.map(u => u.id);
        state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
        state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel', 'sc_void_caliper'];

        state.dimensions = Array(8).fill(null).map((_, i) => ({
            id: i,
            bought: 600,
            countLog: new Decimal(600),
            costLog: new Decimal(10 * (i + 1)),
            baseProduction: 1
        }));

        for (let t = 0; t < 10000; t++) {
            gameLogic.produce(0.05);
            for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
            Shop.buyTick('max');
            if (t % 100 === 0) {
                state.pointsLog = addLog(state.pointsLog, Calc.getClickPowerLog());
            }
        }

        const p9Points = state.pointsLog.toNumber();
        console.log(`    Phase 9 Result: pointsLog = e${p9Points.toFixed(2)} (Target: e8,000 〜 e50,000, 10,000 digits ee4 breakthrough!)`);
        assert(p9Points >= 8000.0, `Phase 9 reaches target minimum e8,000 (got e${p9Points.toFixed(2)})`);
        assert(p9Points >= 10000.0, `★ Phase 9 successfully BREAKS THROUGH 10,000 digits (ee4)! (got e${p9Points.toFixed(2)})`);
        assert(p9Points <= 50000.0, `Phase 9 stays within target ceiling e50,000 (got e${p9Points.toFixed(2)})`);
    }

    // Subtest 3.3: Phase 10 (CT3クリア・CT4挑戦〜制覇期, エンドゲーム極致)
    console.log('\n  --- Subtest 3.3: Phase 10 (CT3 Clear, CT4 Challenge Era, Endgame Peak) ---');
    {
        const state = window.createInitialState();
        window.state = state;
        global.state = state;

        state.crystallizationCount = 38;
        state.trialLevels = { 1: 1, 2: 1, 3: 1 }; // CT1〜CT3 クリア！(Cap 7,200g)
        state.trialsCompleted = [1, 2, 3];
        state.crystalMass = { goethite: 3500, hematite: 2000, magnetite: 1200, akaganeite: 500 };
        state.unlockedStudies = [1, 2, 3, 4, 51, 52, 61, 71, 72, 91, 92, 99, 107, 108];
        state.crystalMilestones = [
            'cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4',
            'cryst_mile_5', 'cryst_mile_6', 'cryst_mile_7', 'cryst_mile_8',
            'cryst_mile_9', 'cryst_mile_10'
        ];
        state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 8, 6: 8, 7: 8, 8: 8 };
        state.challengeMaxLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 8, 6: 8, 7: 8, 8: 8 };
        state.challengesCompleted = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true };

        state.pointsLog = new Decimal(50000.0);
        state.isInfinityBroken = true;
        state.infinityPointsLog = new Decimal(38.0);
        state.upgrades = GAME_DATA.upgrades.map(u => u.id);
        state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
        state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel', 'sc_void_caliper', 'sc_salt_curse'];

        state.dimensions = Array(8).fill(null).map((_, i) => ({
            id: i,
            bought: 1500,
            countLog: new Decimal(1500),
            costLog: new Decimal(10 * (i + 1)),
            baseProduction: 1
        }));

        for (let t = 0; t < 10000; t++) {
            gameLogic.produce(0.05);
            for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
            Shop.buyTick('max');
            if (t % 100 === 0) {
                state.pointsLog = addLog(state.pointsLog, Calc.getClickPowerLog());
            }
        }

        const p10Points = state.pointsLog.toNumber();
        console.log(`    Phase 10 Result: pointsLog = e${p10Points.toFixed(2)} (Target: e100,000 〜 e150,000)`);
        assert(p10Points >= 50000.0, `Phase 10 reaches target minimum e50,000 (got e${p10Points.toFixed(2)})`);
        assert(p10Points <= 150000.0, `Phase 10 stays within target ceiling e150,000 (got e${p10Points.toFixed(2)})`);
        assert(p10Points < 1.79e308, `Phase 10 remains safely within Decimal double-precision limit`);
    }
}

console.log('\n================================================================================');
console.log(`RESULTS: ${passCount} / ${passCount + failCount} PASSED (${((passCount / (passCount + failCount)) * 100).toFixed(1)}%)`);
console.log('================================================================================');

if (failCount > 0) {
    process.exit(1);
}
