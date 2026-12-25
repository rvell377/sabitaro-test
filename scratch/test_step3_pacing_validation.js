/**
 * test_step3_pacing_validation.js
 * 
 * 難易度調整 Step 3：周回ペーシング（Run 1〜Run 6+）の実測・検証および微調整
 * 仕様書 (docs/PROGRESSION_PACING_SPEC.md 第9.1項) に基づく自動回帰テストスイート
 */

const {
    simulateRun,
    state,
    Calc,
    Action,
    gameLogic,
    Decimal
} = require('./sim_step3_pacing.js');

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

console.log('====================================================');
console.log('🧪 STEP 3 PROGRESSION PACING VERIFICATION SUITE');
console.log('====================================================');

// --- [Group 1] Reactor Base Passive Growth & Mass Cap ---
console.log('\n--- [Group 1] Reactor Base Passive Growth & Mass Cap ---');
{
    // 初期 Cap が 200g
    state.trialLevels = {};
    const baseCap = Calc.getMaxCrystalMassCap();
    assert(baseCap === 200.0, `Base crystalMassCap should be 200g (got ${baseCap}g)`);

    // CT1 クリア時は +500g で 700g
    state.trialLevels = { 1: 1 };
    const ct1Cap = Calc.getMaxCrystalMassCap();
    assert(ct1Cap === 700.0, `CT1 clear boosts crystalMassCap to 700g (got ${ct1Cap}g)`);
    state.trialLevels = {};

    // 粗結晶が 0 の場合でもリアクターが基礎自然成長すること
    state.crystallizationCount = 1;
    state.rawCrystallon = 0;
    state.crystalMass = { goethite: 10.0, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.reactorSettings = { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 };
    state.unlockedStudies = [2]; // Study 2 (growth x2)
    state.exhibitionSlots = [];

    const preMass = state.crystalMass.goethite;
    gameLogic.tickCrystallization(100.0); // 100秒経過
    const postMass = state.crystalMass.goethite;
    const gained = postMass - preMass;

    // 0.00035 * 100 * 2 = 0.07g
    assert(gained > 0.065 && gained < 0.075, `Passive growth occurs with 0 rawCrystallon (expected ~0.07g, got ${gained.toFixed(4)}g)`);
    assert(state.rawCrystallon === 0, `rawCrystallon remains 0 and does not become negative (got ${state.rawCrystallon})`);

    // 粗結晶がある場合: 急速成長し、粗結晶から変換分のみ引かれること
    state.rawCrystallon = 10.0;
    const preRaw = state.rawCrystallon;
    const preMass2 = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1.0); // 1秒経過
    const postRaw = state.rawCrystallon;
    const postMass2 = state.crystalMass.goethite;

    assert(postRaw < preRaw, `rawCrystallon is consumed on growth (from ${preRaw} to ${postRaw.toFixed(4)})`);
    assert(postMass2 > preMass2, `Mass increases rapidly with rawCrystallon present`);
}

// --- [Group 2] Sacrifice Mechanics Integrity ---
console.log('\n--- [Group 2] Sacrifice Mechanics Integrity ---');
{
    // 供犠実行時に pointsLog が保持され、各次元の countLog のみリセットされること
    state.dimensions = [];
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i,
            bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(i + 1),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
    state.pointsLog = new Decimal(50);
    state.dimensions[0].bought = 15;
    state.dimensions[0].countLog = new Decimal(25);
    state.dimensions[0].costLog = new Decimal(10);
    state.dimensions[1].bought = 10;
    state.dimensions[1].countLog = new Decimal(15);
    state.dimensions[7].bought = 5;
    state.dimensions[7].countLog = new Decimal(8);

    let sacrificeError = null;
    try {
        Action.sacrifice();
    } catch (e) {
        sacrificeError = e;
    }

    assert(sacrificeError === null, `Action.sacrifice executes without error`);
    assert(state.pointsLog.toNumber() === 50, `Sacrifice preserves pointsLog (got ${state.pointsLog.toNumber()})`);
    assert(state.dimensions[0].bought === 15, `Sacrifice preserves dimension 0 bought count`);
    assert(state.dimensions[0].costLog.toNumber() === 10, `Sacrifice preserves dimension 0 costLog`);
    assert(state.dimensions[0].countLog.toNumber() === -Infinity, `Sacrifice resets dimension 0 countLog to -Infinity`);
    assert(state.dimensions[1].countLog.toNumber() === -Infinity, `Sacrifice resets dimension 1 countLog to -Infinity`);
    assert(state.dimensions[7].bought === 5, `Sacrifice preserves dimension 7 bought count`);
}

// --- [Group 3] Fast Run Benchmarks (Run 4, Run 5, Run 6) ---
console.log('\n--- [Group 3] Fast Run Benchmarks (Run 4, Run 5, Run 6) ---');
{
    console.log('  Simulating Run 6+ (Target: 60〜300s)...');
    const r6 = simulateRun(6, { maxTime: 1200, verbose: false });
    assert(r6.cleared, `Run 6 reaches e924.75 Rust`);
    assert(r6.time >= 60 && r6.time <= 600, `Run 6 time is within target range [60s, 600s] (got ${r6.time.toFixed(0)}s = ${(r6.time/60).toFixed(2)}m)`);

    console.log('  Simulating Run 5 (Target: ~30m / 600〜2,400s)...');
    const r5 = simulateRun(5, { maxTime: 5000, verbose: false });
    assert(r5.cleared, `Run 5 reaches e924.75 Rust`);
    assert(r5.time >= 600 && r5.time <= 2400, `Run 5 time is within target range [10m, 40m] (got ${r5.time.toFixed(0)}s = ${(r5.time/60).toFixed(2)}m)`);

    console.log('  Simulating Run 4 (Target: ~1h / 1,000〜3,600s)...');
    const r4 = simulateRun(4, { maxTime: 10000, verbose: false });
    assert(r4.cleared, `Run 4 reaches e924.75 Rust`);
    assert(r4.time >= 1000 && r4.time <= 3600, `Run 4 time is within target range [15m, 60m] (got ${r4.time.toFixed(0)}s = ${(r4.time/60).toFixed(2)}m)`);
}

// --- [Group 4] Middle Run Benchmark (Run 3) ---
console.log('\n--- [Group 4] Middle Run Benchmark (Run 3) ---');
{
    console.log('  Simulating Run 3 (Target: 3〜6h / 10,000〜25,000s)...');
    const r3 = simulateRun(3, { maxTime: 35000, verbose: false });
    assert(r3.cleared, `Run 3 reaches e924.75 Rust`);
    assert(r3.time >= 10000 && r3.time <= 30000, `Run 3 time is within target range [3h, 8h] (got ${r3.time.toFixed(0)}s = ${(r3.time/3600).toFixed(2)}h)`);
}

// --- [Group 5] Day-long Run Benchmark (Run 2) ---
console.log('\n--- [Group 5] Day-long Run Benchmark (Run 2) ---');
{
    console.log('  Simulating Run 2 (Target: ~24h / 50,000〜100,000s)...');
    const r2 = simulateRun(2, { maxTime: 110000, verbose: false });
    assert(r2.cleared, `Run 2 reaches e924.75 Rust`);
    assert(r2.time >= 50000 && r2.time <= 100000, `Run 2 time is within target range [15h, 28h] (got ${r2.time.toFixed(0)}s = ${(r2.time/3600).toFixed(2)}h)`);
}

console.log('\n====================================================');
console.log(`RESULTS: ${passCount} / ${passCount + failCount} PASSED (${((passCount / (passCount + failCount)) * 100).toFixed(1)}%)`);
console.log('====================================================');

if (failCount > 0) {
    process.exit(1);
}
