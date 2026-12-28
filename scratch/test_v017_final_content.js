/**
 * Regression Test Suite: v0.1.7 Final Selected Content (Internal ver 0.1.6.11)
 * Covers:
 * 1. 24 new achievements (4 news + 20 crystallization -> 131 total) & multipliers
 * 2. IC 6-10 Lv.6-8 two-stage unlock (Lv.5 pre-cryst, Lv.8 post-cryst)
 * 3. Auto-Surge (100/145/195% threshold, fires before 150% nucleation, respects Cap)
 * 4. Crystal achievement tracking flags (everSurged, maxSurgeSigma, supercritical, ripened, imprinted)
 * 5. 24 new crystallization news items (368 -> 392)
 * 6. Crystallization special reset flash/shard CSS & main.js maxAllowedLvl integration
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
    createElement: () => ({ style: {}, classList: { add(){}, remove(){}, toggle(){}, contains:()=>false }, addEventListener(){}, appendChild(){}, remove(){} }),
    addEventListener: () => {},
    body: { classList: { add(){}, remove(){}, toggle(){}, contains:()=>false }, appendChild(){} }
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
console.log('  v0.1.7 Final Selected Content Regression Suite (ver 0.1.6.11)');
console.log('========================================================================');

// 1. Counts & unique IDs
assert(GAME_DATA.achievements.length === 131, `Total achievements === 131 (got ${GAME_DATA.achievements.length})`);
const achIds = new Set(GAME_DATA.achievements.map(a => a.id));
assert(achIds.size === 131, `All 131 achievement IDs are unique (got ${achIds.size})`);
assert(GAME_DATA.news.length === 392, `Total news items === 392 (got ${GAME_DATA.news.length})`);

// 2. News achievements (ach_news_10/30/50/100)
const newsAchs = ['ach_news_10', 'ach_news_30', 'ach_news_50', 'ach_news_100'];
assert(newsAchs.every(id => achIds.has(id)), 'All 4 news achievements exist');
const achN10 = GAME_DATA.achievements.find(a => a.id === 'ach_news_10');
assert(achN10.check({ seenNewsIds: Array.from({ length: 9 }, (_, i) => i) }) === false, 'ach_news_10 false at 9');
assert(achN10.check({ seenNewsIds: Array.from({ length: 10 }, (_, i) => i) }) === true, 'ach_news_10 true at 10');

resetState();
const baseD0 = Calc.getDimMultLog(0).toNumber();
const baseClick = Calc.getClickPowerLog().toNumber();
state.achievements = ['ach_news_10', 'ach_news_30', 'ach_news_50', 'ach_news_100'];
const boostedD0 = Calc.getDimMultLog(0).toNumber();
const boostedClick = Calc.getClickPowerLog().toNumber();
assert(boostedD0 > baseD0 + 0.09, `News achievements boost dim mult (${baseD0.toFixed(3)} -> ${boostedD0.toFixed(3)})`);
assert(boostedClick > baseClick + 0.09, `ach_news_100 boosts click power (${baseClick.toFixed(3)} -> ${boostedClick.toFixed(3)})`);

// 3. 20 Crystallization achievements + growth bonus
const crystAchs = Array.from({ length: 20 }, (_, i) => `ach_cryst_${i + 1}`);
assert(crystAchs.every(id => achIds.has(id)), 'All 20 ach_cryst_1..20 exist');
resetState();
state.crystallizationCount = 1;
const baseGrowth = gameLogic.getCrystalGrowthMultiplier();
state.achievements = crystAchs.slice(0, 10);
const boostedGrowth = gameLogic.getCrystalGrowthMultiplier();
assert(Math.abs(boostedGrowth / baseGrowth - 1.2) < 1e-6, `10 crystal achievements grant +20% crystal growth (${baseGrowth} -> ${boostedGrowth})`);

// 4. IC 6-10 Two-stage unlock (5 pre-cryst, 8 post-cryst)
resetState();
const ic6 = GAME_DATA.challenges.find(c => c.id === 6);
const ic10 = GAME_DATA.challenges.find(c => c.id === 10);
assert(Calc.getChallengeMaxLevel(ic6) === 5 && Calc.getChallengeMaxLevel(ic10) === 5, 'IC 6-10 maxLevel === 5 pre-crystallization');
state.crystallizationCount = 1;
assert(Calc.getChallengeMaxLevel(ic6) === 8 && Calc.getChallengeMaxLevel(ic10) === 8, 'IC 6-10 maxLevel === 8 post-crystallization');

// Migration preserves Lv.7 post-cryst but clamps to 5 pre-cryst
const preSave = { version: '0.1.6.10', crystallizationCount: 0, totalCrystallizationCount: 0, challengeLevels: { 6: 7, 10: 8 } };
stateMigrations.migrate(preSave, createInitialState());
assert(preSave.challengeLevels[6] === 5 && preSave.challengeLevels[10] === 5, 'Migration clamps IC 6-10 to 5 pre-crystallization');
const postSave = { version: '0.1.6.10', crystallizationCount: 2, totalCrystallizationCount: 2, challengeLevels: { 6: 7, 10: 9 } };
stateMigrations.migrate(postSave, createInitialState());
assert(postSave.challengeLevels[6] === 7 && postSave.challengeLevels[10] === 8, 'Migration allows IC 6-10 up to 8 post-crystallization');

// 5. Auto-Surge & achievement flags
resetState();
state.crystallizationCount = 1;
state.crystalMassCap = 200;
state.rawCrystallon = 0;
state.reactorDissolvedSolute = 14.6; // 146% >= 145%, < 150%
state.reactorSettings.autoSurgeEnabled = true;
state.reactorSettings.autoSurgeThreshold = 145;
Calc.simulateReactorTick(0.1);
assert(state.reactorEverSurged === true, 'Auto-Surge triggers at 146% (>= 145%) before 150% spontaneous nucleation');
assert(state.reactorMaxSurgeSigma >= 145, `reactorMaxSurgeSigma recorded (${state.reactorMaxSurgeSigma.toFixed(1)}%)`);
assert(state.reactorDissolvedSolute === 0, 'Auto-Surge consumed dissolved solute');

// 6. Special reset effect CSS & main.js integration
const css = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8');
const mainJs = fs.readFileSync(path.join(rootDir, 'main.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
assert(css.includes('.cryst-reset-flash-overlay') && css.includes('.cryst-reset-shard'), 'style.css defines crystallization reset flash and shard animations');
assert(mainJs.includes('getChallengeMaxLevel'), 'main.js uses Calc.getChallengeMaxLevel for IC clear clamping');
assert(indexHtml.includes('?v=20261228k'), 'index.html updated cache-bust to ?v=20261228k');

// 7. IC 6-10 Lv.6-8 Rewards & UI descriptions
resetState();
state.crystallizationCount = 1;
state.infinityCount = 100;
state.isInfinityBroken = true;
state.pointsLog = new Decimal(1000);
state.challengeLevels = { 6: 5, 7: 5, 8: 5, 9: 5, 10: 5 };
const icBaseIp = Calc.getInfGainLog().toNumber();
const icBaseD0 = Calc.getDimMultLog(0).toNumber();
const icBaseD7 = Calc.getDimMultLog(7).toNumber();
const icBaseCp = Calc.getCPGain();
state.challengeLevels = { 6: 8, 7: 8, 8: 8, 9: 8, 10: 8 };
const icBoostIp = Calc.getInfGainLog().toNumber();
const icBoostD0 = Calc.getDimMultLog(0).toNumber();
const icBoostD7 = Calc.getDimMultLog(7).toNumber();
const icBoostCp = Calc.getCPGain();
assert((icBoostIp - icBaseIp) >= 5.0, `IC6 Lv.8 strongly boosts IP gain under IP brake (${icBaseIp.toFixed(2)} -> ${icBoostIp.toFixed(2)})`);
assert(icBoostD0 > icBaseD0 + 15, `IC7 Lv.8 boosts global dim mult (${icBaseD0.toFixed(1)} -> ${icBoostD0.toFixed(1)})`);
assert(icBoostD7 > icBaseD7 + 50, `IC7+IC8+IC9 Lv.8 boost T8 mult (${icBaseD7.toFixed(1)} -> ${icBoostD7.toFixed(1)})`);
assert(Math.abs(icBoostCp / icBaseCp - 2.2) < 0.01, `IC10 Lv.8 boosts CP gain by +120% (x2.2: ${icBaseCp} -> ${icBoostCp})`);
const uiMgrJs = fs.readFileSync(path.join(rootDir, 'ui/ui_manager.js'), 'utf8');
assert(uiMgrJs.includes('精密自動クランチ ＋ IP獲得 x') && uiMgrJs.includes('結晶化CP +'), 'ui_manager.js displays IC 6-10 Lv.6-8 reward text');

console.log('========================================================================');
console.log(`RESULTS: ${passed} / ${passed + failed} PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log('========================================================================');
if (failed > 0) process.exit(1);
