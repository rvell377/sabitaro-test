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

global.state = createInitialState();
window.state = global.state;

state.crystallizationCount = 1;
state.crystalMilestones = ['cryst_mile_1'];
state.crystalMass = { goethite: 2.0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.rawCrystallon = 12;
state.unlockedStudies = [1];
state.isInfinityBroken = true;
state.infinityPointsLog = new Decimal(6.0);
state.upgrades = GAME_DATA.upgrades.map(u => u.id);
state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
state.challengeLevels = { 1: 5, 2: 5, 3: 5, 4: 5 };
state.challengesCompleted = { 1: true, 2: true, 3: true, 4: true };

state.pointsLog = new Decimal(308.25);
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

// Override applyReset('sacrifice') to correct sacrifice logic
Challenge.applyReset = function(layer) {
    if (layer === 'sacrifice') {
        // Only reset countLog for D0-D6. Keep pointsLog, bought, costLog, and D7 count!
        state.dimensions.forEach((d, i) => {
            if (i < 7) {
                d.countLog = new Decimal(-Infinity);
            }
        });
    }
};

console.log("=== Testing Correct Sacrifice Mechanics ===");
for (let s = 1; s <= 60; s++) {
    gameLogic.produce(1.0);
    for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
    Shop.buyTick('max');
    
    // Sacrifice at s=10
    if (s === 10) {
        console.log(`[Before Sac] P=${state.pointsLog.toFixed(1)}, D0_cnt=${state.dimensions[0].countLog.toFixed(1)}, D7_cnt=${state.dimensions[7].countLog.toFixed(1)}`);
        const factor = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
        const nextSac = Decimal.mul(state.dimensions[0].countLog, factor);
        state.sacrificeMultiplierLog = nextSac;
        Challenge.applyReset('sacrifice');
        console.log(`[After Sac] P=${state.pointsLog.toFixed(1)}, D0_cnt=${state.dimensions[0].countLog.toFixed(1)}, D7_cnt=${state.dimensions[7].countLog.toFixed(1)}, sacMult=10^${nextSac.toFixed(1)}`);
    }
    if (s % 5 === 0) {
        console.log(`[t=${s}s] P=${state.pointsLog.toFixed(1)}, D0_cnt=${state.dimensions[0].countLog.toFixed(1)}, D7_cnt=${state.dimensions[7].countLog.toFixed(1)}, sacMult=10^${state.sacrificeMultiplierLog.toFixed(1)}`);
    }
}