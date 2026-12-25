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

const runsToTest = [
    { run: 2, cp: 0, studies: [1], crystalMass: { goethite: 0.5, hematite: 0, magnetite: 0, akaganeite: 0 }, rawCrystallon: 12, maxTime: 100000 },
    { run: 3, cp: 2, studies: [1, 2], crystalMass: { goethite: 15, hematite: 0, magnetite: 0, akaganeite: 0 }, rawCrystallon: 24, maxTime: 100000 },
    { run: 4, cp: 4, studies: [1, 2, 3], crystalMass: { goethite: 50, hematite: 0, magnetite: 0, akaganeite: 0 }, rawCrystallon: 36, maxTime: 100000 },
    { run: 5, cp: 6, studies: [1, 2, 3, 4], crystalMass: { goethite: 150, hematite: 0, magnetite: 0, akaganeite: 0 }, rawCrystallon: 48, maxTime: 100000 },
    { run: 6, cp: 10, studies: [1, 2, 3, 4, 51], crystalMass: { goethite: 500, hematite: 50, magnetite: 0, akaganeite: 0 }, rawCrystallon: 60, maxTime: 100000 },
];

console.log("=== Measuring Current Pacing for Runs 2 to 6 ===");
runsToTest.forEach(cfg => {
    const res = simulateRun(cfg.run, {
        cp: cfg.cp,
        studies: cfg.studies,
        crystalMass: cfg.crystalMass,
        rawCrystallon: cfg.rawCrystallon,
        maxTime: cfg.maxTime,
        verbose: false
    });
    console.log(`Run ${cfg.run}: Cleared=${res.cleared}, Time=${res.time}s (${(res.time / 3600).toFixed(2)}h / ${(res.time / 60).toFixed(1)}m), PointsLog=${res.pointsLog.toFixed(1)}, Mass=${res.crystalMass.goethite.toFixed(1)}g`);
});