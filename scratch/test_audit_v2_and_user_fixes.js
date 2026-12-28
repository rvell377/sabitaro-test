/**
 * Regression Test Suite: 2026-12-28 Independent Audit v2 & User UX/Reactor Fixes
 * Covers:
 * 1. IC2/IC7 negative multiplier preservation (minL guard)
 * 2. Auto-sacrifice with bi_rust_upg_4 (0.22 factor)
 * 3. Post-Crystallization autobuyer execution before 1st BC
 * 4. Sculpture sc_gear 2x buy quantity in '1' and '10' modes
 * 5. Multi-crystal reactor coexistence (phaseCapRatios, reclaimCrystalMass, topotaxyEnabled, autoSafeVent, presets)
 * 6. Pre-Cryst strict guards on vent/ripening/imprint & SoundManager casing
 * 7. CM3 upgrade retention on Eternity reset
 * 8. help_all dynamic count (16/16), Reactor Help Modal markup, Changelog flex-shrink: 0, Eternity comingSoon guard
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function assert(cond, msg) {
    if (cond) {
        passed++;
        console.log(`  [PASS] ${msg}`);
    } else {
        failed++;
        console.error(`  [FAIL] ${msg}`);
    }
}

global.window = global;
global.document = {
    getElementById: () => null,
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: () => ({ style: {}, classList: { add(){}, remove(){}, toggle(){}, contains:()=>false }, addEventListener(){}, appendChild(){} }),
    addEventListener: () => {},
    body: { classList: { add(){}, remove(){}, toggle(){}, contains:()=>false } }
};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.confirm = () => true;
global.alert = () => {};
global.prompt = () => '';
global.location = { reload: () => {} };
global.Decimal = require(path.join(rootDir, 'break_eternity.js'));

const files = [
    'core/math_utils.js',
    'core/security_utils.js',
    'core/state_migrations.js',
    'data/database.js',
    'core/state_manager.js',
    'logic/calc_logic.js',
    'logic/game_logic.js',
    'logic/crystallization_logic.js',
    'logic/challenge_logic.js',
    'logic/autobuyer_logic.js'
];
for (const f of files) {
    let code = fs.readFileSync(path.join(rootDir, f), 'utf8');
    if (f === 'core/state_manager.js') {
        code = code.replace('const createInitialState = () => ({', 'global.createInitialState = () => ({');
    }
    vm.runInThisContext(code, { filename: f });
}

function resetState() {
    global.state = createInitialState();
    state.dimensions = Array.from({ length: 8 }, (_, i) => ({
        id: i,
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10([10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24][i])),
        baseProduction: i === 0 ? 1 : 0.01
    }));
}

console.log('========================================================================');
console.log('  Audit v2 & User UX/Reactor Fixes Regression Suite');
console.log('========================================================================');

// 1. IC2 negative multiplier preservation
resetState();
state.activeChallenge = 2;
state.pointsLog = new Decimal(260);
state.dimensions[0].countLog = new Decimal(250);
state.challengeStartTime = Date.now() - 120000;
const ic2Mult = Calc.getDimMultLog(0).toNumber();
assert(ic2Mult < 0, `IC2 time decay produces negative multiplier in (240, 308.25] (got ${ic2Mult.toFixed(2)})`);

// 2. Auto-sacrifice with bi_rust_upg_4 (0.22 factor)
resetState();
state.infinityCount = 1;
state.upgrades = ['bi_rust_upg_4'];
state.challengeLevels = { 8: 5 };
state.autobuyers.sacrifice = true;
state.autobuyers.sacrificeSettings = { multiplier: '1.1' };
state.dimensions[0].countLog = new Decimal(100);
state.dimensions[7].countLog = new Decimal(1);
state.sacrificeMultiplierLog = new Decimal(21.0); // 100 * 0.22 = 22.0 > 21.0 + log10(1.1) = 21.04 (would FAIL under old 0.2 -> 20.0)
gameLogic.runAutobuyers('max', Date.now() + 10000);
assert(state.sacrificeMultiplierLog.toNumber() >= 21.99, `Auto-sacrifice triggers with bi_rust_upg_4 0.22 factor (got ${state.sacrificeMultiplierLog.toNumber().toFixed(2)})`);

// 3. Post-Crystallization autobuyer execution before 1st BC
resetState();
state.crystallizationCount = 1;
state.infinityCount = 0;
state.infinityUpgrades = ['inf_auto_upg'];
state.autobuyers.upgrades = true;
state.pointsLog = new Decimal(50);
gameLogic.runAutobuyers('max', Date.now() + 10000);
assert(state.upgrades.length > 0, `Autobuyers run post-crystallization even when infinityCount === 0 (bought ${state.upgrades.length} upgrades)`);

// 4. Sculpture sc_gear 2x buy quantity in '1' and '10' modes
resetState();
state.pointsLog = new Decimal(500);
state.exhibitionSlots = ['sc_gear'];
Shop.buyDimension(0, '1');
assert(state.dimensions[0].bought === 2, `sc_gear buys 2 dimensions in '1' mode (got ${state.dimensions[0].bought})`);
Shop.buyDimension(1, '10');
assert(state.dimensions[1].bought === 20, `sc_gear buys 20 dimensions in '10' mode (got ${state.dimensions[1].bought})`);

// 5. Multi-crystal reactor coexistence
resetState();
state.crystallizationCount = 1;
state.crystalMassCap = 200;
state.rawCrystallon = 100;
state.crystalMass = { goethite: 200, hematite: 0, magnetite: 0, akaganeite: 0 };
const reclaimRes = Action.reclaimCrystalMass('goethite', 0.5);
assert(reclaimRes && reclaimRes.success === true, 'Action.reclaimCrystalMass succeeds when capped');
assert(Math.abs(state.crystalMass.goethite - 100) < 0.01, `Goethite mass reduced to 100g (got ${state.crystalMass.goethite})`);
assert(Math.abs(state.rawCrystallon - 180) < 0.01, `Raw crystallon gained 80% return (+80g -> 180g, got ${state.rawCrystallon})`);

Action.applyReactorPreset('balanced');
assert(state.reactorSettings.phaseCapRatios.goethite === 34 && state.reactorSettings.phaseCapRatios.hematite === 34 && state.reactorSettings.phaseCapRatios.magnetite === 34, 'balanced preset sets 34% per-phase caps');

// Topotaxy default OFF protects Goethite at 140C
state.reactorSettings.temperature = 140;
state.reactorSettings.topotaxyEnabled = false;
const gBefore = state.crystalMass.goethite;
gameLogic.tickCrystallization(2.0);
assert(state.crystalMass.goethite >= gBefore - 1e-6, `topotaxyEnabled=false protects Goethite at 140C (${gBefore} -> ${state.crystalMass.goethite})`);

// AutoSafeVent prevents blowout at 125C
state.reactorSettings.temperature = 125;
state.reactorSettings.autoSafeVent = true;
state.reactorPressure = 90;
state.reactorBlowoutPenalty = 0;
Calc.simulateReactorTick(1.0);
assert(state.reactorBlowoutPenalty === 0 && state.reactorPressure < 88, `autoSafeVent vents pressure cleanly without blowout (P=${state.reactorPressure.toFixed(1)}, penalty=${state.reactorBlowoutPenalty})`);

// 6. Pre-Cryst strict guards
resetState();
state.crystallizationCount = 0;
state.totalCrystallizationCount = 0;
state.pointsLog = new Decimal(930);
state.reactorPressure = 50;
state.crystalMass = { goethite: 50, hematite: 0, magnetite: 0, akaganeite: 0 };
assert(Action.ventReactorPressure().success === false, 'ventReactorPressure blocked pre-crystallization even at e930');
assert(Action.toggleReactorRipening(true) === false, 'toggleReactorRipening blocked pre-crystallization even at e930');
assert(Action.imprintSeedBedrock().success === false, 'imprintSeedBedrock blocked pre-crystallization even at e930');

// 7. CM3 retention on Eternity reset
resetState();
state.crystalMilestones = ['cryst_mile_3'];
state.upgrades = ['u1', 'u2', 'u3'];
Challenge.applyReset('eternity', true);
assert(state.upgrades.length === 3, `CM3 keeps state.upgrades across Eternity reset (got ${state.upgrades.length})`);

// 8. help_all dynamic count (16/16), Reactor Help Modal, Changelog CSS, Eternity comingSoon
const helpAch = GAME_DATA.achievements.find(a => a.id === 'help_all');
assert(GAME_DATA.help.length === 16, `GAME_DATA.help has 16 entries (got ${GAME_DATA.help.length})`);
assert(helpAch.check({ helpItemsViewed: Array.from({ length: 9 }, (_, i) => i) }) === false, 'help_all does NOT trigger at 9 viewed items');
assert(helpAch.check({ helpItemsViewed: Array.from({ length: 16 }, (_, i) => i) }) === true, 'help_all triggers at all 16 viewed items');

const comingSoonIds = ['et_mult1', 'dim_ext', 'sac_god', 'et_bulk', 'et_cat'];
assert(comingSoonIds.every(id => GAME_DATA.eternityUpgrades.find(u => u.id === id)?.comingSoon === true), 'All 5 unimplemented Eternity upgrades are flagged comingSoon: true');

const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8');
assert(html.includes('id="btn-reactor-help-modal"') && html.includes('id="reactor-help-modal"'), 'index.html includes clickable reactor help button and modal');
assert(css.includes('.changelog-entry') && css.includes('flex-shrink: 0'), 'style.css includes flex-shrink: 0 for .changelog-entry');

// 9. getNextGoalInfo skips maxed IC 6-10 and suggests IC 1-5 Lv.6
resetState();
state.infinityCount = 10;
state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);
state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5, 9: 5, 10: 5 };
const nextGoal = Calc.getNextGoalInfo();
assert(nextGoal && nextGoal.nextLevel === 6, `getNextGoalInfo suggests IC 1-5 Lv.6 after IC 6-10 reach max Lv.5 (got ${nextGoal ? nextGoal.name : 'null'})`);

console.log('========================================================================');
console.log(`RESULTS: ${passed} / ${passed + failed} PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log('========================================================================');
if (failed > 0) process.exit(1);
