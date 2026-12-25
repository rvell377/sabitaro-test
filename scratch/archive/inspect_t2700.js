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
const res = simulateRun(2, {
    cp: 0,
    studies: [1],
    crystalMass: { goethite: 0.5, hematite: 0, magnetite: 0, akaganeite: 0 },
    rawCrystallon: 12,
    maxTime: 2750,
    verbose: false
});

console.log('--- At t=2750s ---');
console.log('pointsLog:', state.pointsLog.toString());
console.log('infinityPointsLog:', state.infinityPointsLog.toString());
console.log('infinityCount:', state.infinityCount);
console.log('infinityUpgrades:', state.infinityUpgrades);
console.log('challengesCompleted:', state.challengesCompleted);
console.log('challengeLevels:', state.challengeLevels);
console.log('D0 mult:', Calc.getDimMultLog(0).toString());
console.log('D7 mult:', Calc.getDimMultLog(7).toString());
console.log('sacrificeMultiplierLog:', state.sacrificeMultiplierLog.toString());