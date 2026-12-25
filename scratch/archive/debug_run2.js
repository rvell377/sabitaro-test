const fs = require('fs');
const path = require('path');
const vm = require('vm');

const windowMock = {
    location: { reload: () => {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    confirm: () => true,
    alert: () => {},
};
global.window = global;
const domElements = {};
global.document = {
    getElementById: (id) => {
        if (!domElements[id]) {
            domElements[id] = { textContent: '', innerHTML: '', value: '', style: {}, classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false } };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = { classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false } };
global.domElements = domElements;
global.localStorage = windowMock.localStorage;
global.confirm = windowMock.confirm;
global.alert = windowMock.alert;
global.location = windowMock.location;

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

let virtualNow = 1700000000000;
Date.now = () => virtualNow;

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    let code = fs.readFileSync(fullPath, 'utf8');
    if (relativePath.includes('game_logic.js')) {
        code = code
            .replace('const Calc = {', 'global.Calc = {')
            .replace('const Action = {', 'global.Action = {')
            .replace('const Shop = {', 'global.Shop = {')
            .replace('const Auto = {', 'global.Auto = {');
    }
    if (relativePath.includes('state_manager.js')) {
        code = code
            .replace('const createInitialState = () => ({', 'global.createInitialState = () => ({')
            .replace('window.stateManager = stateManager;', 'stateManager.createInitialState = createInitialState; window.stateManager = stateManager;');
    }
    vm.runInThisContext(code);
};

loadScript('../core/math_utils.js');
loadScript('../core/security_utils.js');
loadScript('../core/state_migrations.js');
loadScript('../data/database.js');
loadScript('../core/state_manager.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../logic/crystallization_logic.js');
loadScript('../logic/challenge_logic.js');
loadScript('../logic/autobuyer_logic.js');

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

global.uiManager = {
    showToast: () => {},
    flashScreen: () => {},
    updateAutobuyerUI: () => {},
    updateChallengeUI: () => {},
    update: () => {},
    renderCrystallizationUI: () => {},
    renderLatticeUI: () => {},
    renderGalleryUI: () => {},
    renderReactorUI: () => {},
    renderTrialUI: () => {}
};

window.state = stateManager.createInitialState();
state.version = "0.1.7.00";
// Apply reset as in actual crystallization reset
state.pointsLog = new Decimal(1);
state.pendingPointsLog = new Decimal(-Infinity);
state.prestigePointsLog = new Decimal(-Infinity);
state.infinityPointsLog = new Decimal(-Infinity);
state.isInfinityBroken = false;
state.isEternityBroken = false;
state.prestigeCount = 0;
state.totalPrestigeCount = 0;
state.infinityCount = 0;
state.challengeLevels = {};
state.challengeMaxLevels = {};
state.challengesCompleted = {};
state.upgrades = [];
state.infinityUpgrades = [];
state.eternalUpgrades = [];
state.prestigeMilestones = ['pre_pp_4', 'pre_20'];
state.achievements = GAME_DATA.achievements
    .filter(a => !a.id.startsWith('cryst_') && !a.id.startsWith('sc_') && !a.id.startsWith('study_'))
    .map(a => a.id);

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
state.tickCostLog = new Decimal(3);
state.tickReductionCount = 0;
state.sacrificeMultiplierLog = new Decimal(0);

// Run 2: 1 CP used for Study 1, crystalMass: goethite ~0.33g
state.crystalResonance = { harmonicEnergy: 100, activeMode: 'symphony' };
state.crystalMass = { goethite: 0.33, hematite: 0.33, magnetite: 0.33, akaganeite: 0 };
state.crystallizationCount = 1;
state.crystalMilestones = ['cryst_mile_1'];

// First kickstart: player buys D0
state.pointsLog = new Decimal(10);
Shop.buyDimension(0, 'max');

console.log("=== RUN 2 TRACE ===");
let simTime = 0;
let dt = 0.5;
while (simTime < 120) {
    simTime += dt;
    virtualNow += dt * 1000;
    
    gameLogic.produce(dt);
    for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
    Shop.buyTick('max');
    
    GAME_DATA.upgrades.forEach(u => Shop.buyUpgrade(u, 'upg', 'pointsLog'));
    
    const pGain = Calc.getPrestigeGainLog();
    if (decGte(pGain, 0)) {
        state.prestigePointsLog = addLog(state.prestigePointsLog, pGain);
        Action.applyReset('prestige', false, false, virtualNow);
    }
    
    if (decGte(state.pointsLog, 308.25)) {
        const iGain = Calc.getInfGainLog();
        if (!state.isInfinityBroken || decGt(iGain, state.infinityPointsLog.add(0.5))) {
            state.infinityPointsLog = addLog(state.infinityPointsLog, iGain);
            Action.applyReset('infinity', false, false, virtualNow);
        }
    }
    
    if (state.infinityCount >= 1) {
        GAME_DATA.infinityUpgrades.forEach(u => Shop.buyUpgrade(u, 'inf', 'infinityPointsLog'));
        if (!state.isInfinityBroken && decGte(state.infinityPointsLog, Action.getBreakInfinityCostLog())) {
            Action.breakInfinity();
            console.log(`[${simTime.toFixed(1)}s] Infinity BROKEN!`);
        }
    }
    
    if (state.isInfinityBroken) {
        [1, 2, 3, 4, 5].forEach(chId => {
            const curLvl = state.challengeLevels[chId] || 0;
            if (curLvl < 5) {
                const goal = gameLogic.getChallengeGoalLog(chId);
                if (decGte(state.pointsLog, goal)) {
                    state.challengeLevels[chId] = curLvl + 1;
                }
            }
        });
    }
    
    if (Math.floor(simTime) % 10 === 0 && (simTime % 1 === 0)) {
        console.log(`t=${simTime}s | pointsLog=${state.pointsLog.toFixed(2)} | PPLog=${state.prestigePointsLog.toFixed(2)} | IPLog=${state.infinityPointsLog.toFixed(2)} | d0Count=${state.dimensions[0].countLog.toFixed(1)} | d0MultLog=${Calc.getDimMultLog(0).toFixed(1)}`);
    }
    
    if (decGte(state.pointsLog, 924.75)) {
        console.log(`🎉 REACHED e924.75 at t=${simTime}s! Final pointsLog=${state.pointsLog.toFixed(2)}`);
        break;
    }
}
