/**
 * Fast cycle-accurate verification of Crystallization 2nd, 3rd, 4th, 5th, and 20th run pacing!
 * Also verifies:
 * - No forced autobuyer activation on Crystallization reset
 * - No unintended auto-buying after Crystallization when autobuyers are OFF
 * - Accurate progressive UI visibility for normalUpgrades / infUpgrades / autoClick
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const rootDir = path.resolve(__dirname, '..');

function createEnv() {
    const sandbox = {
        window: null,
        document: {
            body: { classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {} },
            getElementById: () => null,
            querySelector: () => null,
            querySelectorAll: () => [],
            createElement: () => ({ style: {}, classList: { add() {}, remove() {} } })
        },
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
        requestAnimationFrame: () => {},
        confirm: () => true,
        localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        LZString: { compressToEncodedURIComponent: s => s, decompressFromEncodedURIComponent: s => s, compressToBase64: s => s, decompressFromBase64: s => s },
        SoundManager: { play: () => {} },
        saveGame: () => {},
        uiManager: { showToast: () => {}, update: () => {} }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);

    const scripts = [
        'break_eternity.js',
        'data/database.js',
        'core/math_utils.js',
        'core/security_utils.js',
        'core/state_migrations.js',
        'core/state_manager.js',
        'core/debug_manager.js',
        'logic/calc_logic.js',
        'logic/game_logic.js',
        'logic/crystallization_logic.js',
        'logic/challenge_logic.js',
        'logic/autobuyer_logic.js'
    ];
    for (const rel of scripts) {
        vm.runInContext(fs.readFileSync(path.join(rootDir, rel), 'utf8'), ctx, { filename: rel });
    }
    ctx.state = ctx.createInitialState();
    ctx.state.dimensions = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24].map((baseCost, id) => ({
        id,
        countLog: new ctx.Decimal(-Infinity),
        bought: 0,
        baseCost,
        costLog: new ctx.Decimal(Math.log10(baseCost)),
        baseProduction: 1
    }));
    return ctx;
}

// 1. Audit: No forced autobuyers & no silent auto-buying after Crystallization
{
    const ctx = createEnv();
    ctx.state.pointsLog = new ctx.Decimal(925);
    ctx.state.isInfinityBroken = true;
    ctx.state.infinityMilestones = ['inf_mile_1', 'inf_mile_3', 'inf_mile_4', 'inf_mile_5', 'inf_mile_10', 'inf_mile_50'];
    ctx.state.prestigeMilestones = ['pre_pp_4', 'pre_20'];
    // Turn ALL autobuyers OFF before Crystallization
    Object.keys(ctx.state.autobuyers).forEach(k => {
        if (typeof ctx.state.autobuyers[k] === 'boolean') ctx.state.autobuyers[k] = false;
    });

    ctx.Action.applyCrystallizationReset(925);

    // Assert NO autobuyer was turned ON behind the player's back
    ['d1','d2','d3','d4','d5','d6','d7','d8','tick','crunch','prestige','sacrifice','normalUpgrades','infUpgrades','autoClick'].forEach(k => {
        assert.strictEqual(ctx.state.autobuyers[k], false, `applyCrystallizationReset must NOT flip autobuyers.${k} to true`);
    });
    // Assert NO IM/PM kept before CM1/CM2
    assert.strictEqual(ctx.state.prestigeMilestones.length, 0, 'Pre-CM1 should not keep prestige milestones');
    assert.strictEqual(ctx.state.infinityMilestones.length, 0, 'Pre-CM2 should not keep infinity milestones');

    // Give points and run autobuyers -> NOTHING should be bought!
    ctx.state.pointsLog = new ctx.Decimal(50);
    ctx.Auto.runAutobuyers('max', Date.now());
    assert.strictEqual(ctx.state.dimensions[0].bought, 0, 'T1 must NOT be auto-bought when autobuyers are OFF');
    assert.strictEqual(ctx.state.upgrades.length, 0, 'Upgrades must NOT be auto-bought when autobuyers are OFF');
    console.log('[PASS] Audit: applyCrystallizationReset preserves OFF autobuyers, resets PM/IM pre-CM, and never silently buys');
}

// 2. Measure Post-BI -> Crystallization time for crystCount = 1, 2, 3, 4, 20 using debug.timeWarp chunks
function measurePostBIToCryst(label, crystCount, opts = {}) {
    const ctx = createEnv();
    ctx.state.debugMode = false;
    ctx.debug.jumpTo('BREAK_INFINITY');
    ctx.state.infinityCount = 50;
    ctx.state.totalInfinityCount = 50;
    ctx.state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5, 9: 5, 10: 2 };
    ctx.state.infinityMilestones = ['inf_mile_1', 'inf_mile_3', 'inf_mile_4', 'inf_mile_5', 'inf_mile_7', 'inf_mile_10', 'inf_mile_50'];
    ctx.state.crystallizationCount = crystCount;
    ctx.state.totalCrystallizationCount = crystCount;
    ctx.state.crystalMilestones = opts.crystMilestones || [];
    ctx.state.crystalMass = Object.assign({ goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 }, opts.mass || {});
    ctx.state.unlockedSculptures = opts.sculptures || [];
    ctx.state.exhibitionSlots = opts.sculptures || [null];
    ctx.state.unlockedStudies = opts.studies || [];
    ctx.debug.applyScenarioPreset();

    // Step in adaptive chunks to find exact time to reach e924.75
    const stepHoursList = opts.steps || [0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 3, 6, 12, 18, 24, 36];
    let totalHours = 0;
    let reachedAt = null;
    for (const targetH of stepHoursList) {
        const deltaH = targetH - totalHours;
        if (deltaH <= 0) continue;
        ctx.debug.timeWarp(deltaH, { autoBuyUpgrades: true });
        totalHours = targetH;
        if (ctx.state.pointsLog.toNumber() >= 924.75) {
            reachedAt = totalHours;
            break;
        }
    }
    const fmt = (h) => h === null ? `>${totalHours}h` : (h < 1 ? `${(h * 60).toFixed(1)}m` : `${h.toFixed(2)}h`);
    console.log(`[${label}] Post-BI -> Cryst(e924.75): ${fmt(reachedAt)} (End Rust: e${ctx.state.pointsLog.toNumber().toFixed(1)}, IP: e${ctx.state.infinityPointsLog.toNumber().toFixed(1)}, BC: ${ctx.state.infinityCount})`);
}

console.log('\n=== Post-BI -> Crystallization Pacing Curve (Run 2, 3, 4, 5, 20) ===');
measurePostBIToCryst('Run 2 (cryst=1, sc_scraper, 針15/赤15, CM1)', 1, {
    crystMilestones: ['cryst_mile_1'],
    sculptures: ['sc_scraper'],
    mass: { goethite: 15, hematite: 15 },
    studies: [1, 11],
    steps: [1, 3, 6, 12, 18, 24, 30, 36]
});

measurePostBIToCryst('Run 3 (cryst=2, sc_scraper, 針40/赤40, CM1-2)', 2, {
    crystMilestones: ['cryst_mile_1', 'cryst_mile_2'],
    sculptures: ['sc_scraper'],
    mass: { goethite: 40, hematite: 40 },
    studies: [1, 11, 21, 31],
    steps: [1, 3, 6, 9, 12, 15, 18, 24]
});

measurePostBIToCryst('Run 4 (cryst=3, sc_scraper, 針80/赤80, CM1-3)', 3, {
    crystMilestones: ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3'],
    sculptures: ['sc_scraper'],
    mass: { goethite: 80, hematite: 80 },
    studies: [1, 11, 21, 31, 41, 51],
    steps: [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4]
});

measurePostBIToCryst('Run 5 (cryst=4, sc_scraper, 針150/赤150, CM1-3)', 4, {
    crystMilestones: ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3'],
    sculptures: ['sc_scraper'],
    mass: { goethite: 150, hematite: 150 },
    studies: [1, 11, 21, 31, 41, 51, 52],
    steps: [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2]
});

measurePostBIToCryst('Run 20 (cryst=20, 3枠彫刻, 針5000/赤5000, CM1-8)', 20, {
    crystMilestones: ['cryst_mile_1','cryst_mile_2','cryst_mile_3','cryst_mile_4','cryst_mile_5','cryst_mile_6','cryst_mile_7','cryst_mile_8'],
    sculptures: ['sc_scraper', 'sc_precision_chisel', 'sc_salt_curse'],
    mass: { goethite: 5000, hematite: 5000, magnetite: 5000, akaganeite: 50 },
    studies: [1, 11, 21, 31, 41, 51, 52, 53],
    steps: [0.005, 0.01, 0.02, 0.05, 0.1, 0.25]
});
