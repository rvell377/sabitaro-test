/**
 * Headless simulation of Crystallization Run 1 -> Run 2 -> Run 3 recovery pacing
 * Measures exact game-seconds to reach Prestige (e20), 1st BC (e308.25), Break Infinity (5e5/1e6 IP), and next Crystallization (e924.75).
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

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
        LZString: { compressToEncodedURIComponent: s => s, decompressFromEncodedURIComponent: s => s },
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
        'core/state_migrations.js',
        'core/state_manager.js',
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

function simulateRun(label, setupFn, maxSec = 3600) {
    const ctx = createEnv();
    setupFn(ctx);

    let now = Date.now();
    ctx.state.lastCrunchTime = now;
    ctx.state.lastPrestigeTime = now;

    const milestones = {
        prestige: null,
        firstBC: null,
        breakInf: null,
        cryst: null
    };

    const dt = 0.5;
    for (let t = dt; t <= maxSec; t += dt) {
        now += dt * 1000;
        const s = ctx.state;

        // Simulate realistic player: buy dims, tick, normal upgrades, inf upgrades, click 2/s early
        if (s.pointsLog.lt(10)) {
            const pL = ctx.gameLogic.getClickPowerLog();
            s.pointsLog = ctx.addLog(s.pointsLog, pL);
        }

        // Player/auto buys dims & tick
        for (let i = 7; i >= 0; i--) {
            ctx.Shop.buyDimension(i, 'max');
        }
        ctx.Shop.buyTick('max');

        // Buy affordable normal upgrades
        for (const u of ctx.GAME_DATA.upgrades) {
            if (!s.upgrades.includes(u.id)) {
                const c = ctx.Calc.getUpgradeCostLog(u, 'upg');
                if (ctx.decGte(s.pointsLog, c)) ctx.Shop.buyUpgrade(u, 'upg', 'pointsLog');
            }
        }
        // Buy affordable infinity upgrades
        for (const u of ctx.GAME_DATA.infinityUpgrades) {
            if (!s.infinityUpgrades.includes(u.id)) {
                const c = ctx.Calc.getUpgradeCostLog(u, 'inf');
                if (ctx.decGte(s.infinityPointsLog, c)) ctx.Shop.buyUpgrade(u, 'inf', 'infinityPointsLog');
            }
        }

        // Break Infinity as soon as affordable
        if (!s.isInfinityBroken) {
            const biCost = ctx.Action.getBreakInfinityCostLog();
            if (ctx.decGte(s.infinityPointsLog, biCost)) {
                ctx.Action.breakInfinity();
                if (milestones.breakInf === null) milestones.breakInf = t;
            }
        }

        // Prestige when gain > current PP + 1 (or first prestige >= 1)
        const pGain = ctx.Calc.getPrestigeGainLog();
        if (ctx.decGte(pGain, 0)) {
            const shouldP = ctx.decLt(s.prestigePointsLog, 0) || ctx.decGt(pGain, ctx.Decimal.add(s.prestigePointsLog, 1.0));
            if (shouldP && (now - s.lastPrestigeTime >= 2000)) {
                s.prestigePointsLog = ctx.addLog(s.prestigePointsLog, pGain);
                ctx.Action.applyReset('prestige', false, true, now);
                if (milestones.prestige === null) milestones.prestige = t;
            }
        }

        // Sacrifice when beneficial (+0.5 log)
        if (s.dimensions[7].bought > 0) {
            const nextSac = ctx.decGt(s.dimensions[0].countLog, -Infinity) ? ctx.Decimal.mul(s.dimensions[0].countLog, 0.2) : new ctx.Decimal(0);
            if (ctx.decGt(nextSac, ctx.Decimal.add(s.sacrificeMultiplierLog, 0.5))) {
                ctx.Action.sacrifice();
            }
        }

        // Crunch when pre-BI at e308.25 OR post-BI when IP gain > current IP + 1.5
        const iGain = ctx.Calc.getInfGainLog();
        if (ctx.decGte(iGain, 0)) {
            const shouldC = !s.isInfinityBroken || (ctx.decLt(s.pointsLog, 924.75) && ctx.decGt(iGain, ctx.Decimal.add(s.infinityPointsLog, 1.5)) && (now - s.lastCrunchTime >= 3000));
            if (shouldC) {
                s.infinityPointsLog = ctx.addLog(s.infinityPointsLog, iGain);
                ctx.Action.applyReset('infinity', false, true, now);
                if (milestones.firstBC === null) milestones.firstBC = t;
            }
        }

        // Produce & check milestones
        ctx.gameLogic.produce(dt);
        if (ctx.gameLogic.checkMilestones) ctx.gameLogic.checkMilestones();

        if (ctx.decGte(s.pointsLog, 924.75)) {
            milestones.cryst = t;
            break;
        }
    }

    const fmt = v => v === null ? `>${maxSec}s` : (v < 60 ? `${v.toFixed(1)}s` : `${(v / 60).toFixed(1)}m`);
    console.log(`[${label}]`);
    console.log(`  Prestige: ${fmt(milestones.prestige)} | 1st BC: ${fmt(milestones.firstBC)} | BreakInf: ${fmt(milestones.breakInf)} | Next Cryst(e924.75): ${fmt(milestones.cryst)}`);
    console.log(`  End State -> Rust: e${ctx.state.pointsLog.toNumber().toFixed(1)}, IP: e${ctx.state.infinityPointsLog.toNumber().toFixed(1)}, BC: ${ctx.state.infinityCount}, IMs: ${ctx.state.infinityMilestones.length}`);
}

// Helper: prepare state right at 1st Crystallization and execute applyCrystallizationReset
function prepAfterCryst1(ctx, opts = {}) {
    const s = ctx.state;
    s.pointsLog = new ctx.Decimal(925);
    s.isInfinityBroken = true;
    s.infinityCount = 100;
    s.totalInfinityCount = 100;
    s.prestigeCount = 50;
    s.totalPrestigeCount = 50;
    s.prestigeMilestones = ctx.GAME_DATA.prestigeMilestones.map(m => m.id);
    s.infinityMilestones = ctx.GAME_DATA.infinityMilestones.map(m => m.id);
    s.infinityUpgrades = ctx.GAME_DATA.infinityUpgrades.map(u => u.id);
    s.upgrades = ctx.GAME_DATA.upgrades.map(u => u.id);
    // Execute actual Crystallization #1 reset
    ctx.Action.applyCrystallizationReset(925);

    if (opts.crystCount) {
        s.crystallizationCount = opts.crystCount;
        s.totalCrystallizationCount = opts.crystCount;
    }
    if (opts.mass) {
        Object.assign(s.crystalMass, opts.mass);
    }
    if (opts.sculptures) {
        s.unlockedSculptures = [...opts.sculptures];
        s.exhibitionSlots = [...opts.sculptures];
    }
    if (opts.crystMilestones) {
        s.crystalMilestones = [...opts.crystMilestones];
    }
    if (opts.stripKeptMilestones) {
        s.prestigeMilestones = [];
        s.infinityMilestones = [];
    }
}

console.log('=== Crystallization 2nd+ Run Recovery Pacing Simulation ===\n');

simulateRun('Case 1: 現行仕様・1回目結晶化直後 (彫刻なし・質量0g)', (ctx) => {
    prepAfterCryst1(ctx, {});
});

simulateRun('Case 2: 現行仕様・2周目 (sc_scraper展示 + 針10g/赤10g)', (ctx) => {
    prepAfterCryst1(ctx, {
        sculptures: ['sc_scraper'],
        mass: { goethite: 10, hematite: 10 },
        crystMilestones: ['cryst_mile_1']
    });
});

simulateRun('Case 3: 現行仕様・2周目 (sc_salt_curse展示 + 針15g/赤15g/アカ5g)', (ctx) => {
    prepAfterCryst1(ctx, {
        sculptures: ['sc_salt_curse'],
        mass: { goethite: 15, hematite: 15, akaganeite: 5 },
        crystMilestones: ['cryst_mile_1', 'cryst_mile_2']
    });
});

simulateRun('Case 4: 現行仕様・3周目 (展示2枠: sc_scraper + sc_salt_curse, 針30g/赤30g)', (ctx) => {
    prepAfterCryst1(ctx, {
        crystCount: 2,
        sculptures: ['sc_scraper', 'sc_salt_curse'],
        mass: { goethite: 30, hematite: 30, akaganeite: 5 },
        crystMilestones: ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3']
    });
});

simulateRun('Case 5: 現行仕様・2周目でIM/PM保持を全削除した場合 (彫刻なし・質量0g)', (ctx) => {
    prepAfterCryst1(ctx, {
        stripKeptMilestones: true
    });
});

simulateRun('Case 6: 現行仕様・2周目でIM/PM保持を全削除 + sc_salt_curse & 針15g/赤15g', (ctx) => {
    prepAfterCryst1(ctx, {
        stripKeptMilestones: true,
        sculptures: ['sc_salt_curse'],
        mass: { goethite: 15, hematite: 15, akaganeite: 5 },
        crystMilestones: ['cryst_mile_1']
    });
});
