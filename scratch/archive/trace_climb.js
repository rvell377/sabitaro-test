const fs = require('fs');
const path = require('path');
const vm = require('vm');

const windowMock = { addEventListener: () => {}, removeEventListener: () => {}, document: { getElementById: () => null, querySelectorAll: () => [] }, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
global.window = windowMock;
global.document = windowMock.document;
global.localStorage = windowMock.localStorage;

const breakEternityPath = path.join(__dirname, '..', 'break_eternity.js');
const breakEternityCode = fs.readFileSync(breakEternityPath, 'utf8');
vm.runInThisContext(breakEternityCode);
const Decimal = window.Decimal || global.Decimal;
global.Decimal = Decimal;

const loadScript = (relativePath) => {
    let code = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
    if (relativePath.includes('game_logic.js')) {
        code = code.replace('const Calc = {', 'global.Calc = {').replace('const Action = {', 'global.Action = {').replace('const Shop = {', 'global.Shop = {').replace('const Auto = {', 'global.Auto = {');
    }
    if (relativePath.includes('state_manager.js')) {
        code = code.replace('const createInitialState = () => ({', 'global.createInitialState = () => ({').replace('window.stateManager = stateManager;', 'stateManager.createInitialState = createInitialState; window.stateManager = stateManager;');
    }
    vm.runInThisContext(code);
};

['core/math_utils.js', 'core/security_utils.js', 'core/state_migrations.js', 'data/database.js', 'core/state_manager.js', 'logic/calc_logic.js', 'logic/game_logic.js', 'logic/autobuyer_logic.js', 'logic/crystallization_logic.js', 'logic/challenge_logic.js'].forEach(loadScript);

const { simulateRun } = require('./sim_step3_pacing.js');
simulateRun(2, {
    cp: 0,
    studies: [1],
    crystalMass: { goethite: 0.5, hematite: 0, magnetite: 0, akaganeite: 0 },
    rawCrystallon: 12,
    maxTime: 2750,
    verbose: false
});

console.log("=== State at t=2750s ===");
console.log("pointsLog:", state.pointsLog.toString());
console.log("sacrificeMult:", state.sacrificeMultiplierLog.toString());
console.log("infinityPointsLog:", state.infinityPointsLog.toString());

// Now simulate step-by-step for 100 seconds
for (let step = 1; step <= 80; step++) {
    gameLogic.produce(1.0);
    for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
    Shop.buyTick('max');
    GAME_DATA.upgrades.forEach(u => Shop.buyUpgrade(u, 'upg', 'pointsLog'));
    if (typeof Challenge !== 'undefined') {
        if (Challenge.checkPrestigeMilestones) Challenge.checkPrestigeMilestones();
        if (Challenge.checkInfinityMilestones) Challenge.checkInfinityMilestones();
    }
    // Sacrifice
    if (state.dimensions && state.dimensions[7] && decGt(state.dimensions[7].countLog, 0) && decGt(state.dimensions[0].countLog, 10)) {
        const factor = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
        const nextSac = Decimal.mul(state.dimensions[0].countLog, factor);
        const currentSac = state.sacrificeMultiplierLog || new Decimal(0);
        if (decGt(nextSac, currentSac.add(0.5))) {
            Action.sacrifice();
            console.log(`[step ${step}] Sacrifice! sacMult=10^${nextSac.toFixed(1)}`);
        }
    }
    if (step % 5 === 0 || decGte(state.pointsLog, 924.75)) {
        console.log(`[step ${step}] P=${state.pointsLog.toFixed(1)}, D0_cnt=${state.dimensions[0].countLog.toFixed(1)}, D0_mult=${Calc.getDimMultLog(0).toFixed(1)}, D7_cnt=${state.dimensions[7].countLog.toFixed(1)}, D7_mult=${Calc.getDimMultLog(7).toFixed(1)}`);
    }
    if (decGte(state.pointsLog, 924.75)) break;
}