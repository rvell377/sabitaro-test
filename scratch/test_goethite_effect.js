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
Object.assign(global, window);

const masses = [1.0, 5.0, 10.0, 20.0, 50.0, 100.0, 200.0];

masses.forEach(mG => {
    global.state = createInitialState();
    window.state = global.state;
    state.crystallizationCount = 1;
    state.crystalMilestones = ['cryst_mile_1'];
    state.crystalMass = { goethite: mG, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.unlockedStudies = [1];
    state.isInfinityBroken = true;
    state.infinityPointsLog = new Decimal(8.0); // 1e8 IP
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5 };
    state.challengesCompleted = { 1: true, 2: true, 3: true, 4: true };
    
    const DIMENSION_NAMES = ['第1次元', '第2次元', '第3次元', '第4次元', '第5次元', '第6次元', '第7次元', '第8次元'];
    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
    state.dimensions = [];
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i,
            name: DIMENSION_NAMES[i],
            bought: 0,
            countLog: new Decimal(-Infinity),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }

    // Run for 120 simulated seconds
    for (let s = 1; s <= 120; s++) {
        gameLogic.produce(1.0);
        for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
        Shop.buyTick('max');
        if (s % 30 === 0 && state.dimensions[7] && decGt(state.dimensions[7].countLog, 0)) {
            const factor = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
            const nextSac = Decimal.mul(state.dimensions[0].countLog, factor);
            if (decGt(nextSac, state.sacrificeMultiplierLog.add(0.5))) {
                state.sacrificeMultiplierLog = nextSac;
                Challenge.applyReset('sacrifice');
            }
        }
    }
    console.log(`Goethite Mass: ${mG.toFixed(0)}g => Final PointsLog: ${state.pointsLog.toFixed(1)}, D0_mult: ${Calc.getDimMultLog(0).toFixed(1)}`);
});