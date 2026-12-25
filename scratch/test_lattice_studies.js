const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- Mock Browser Environment ---
global.window = global;
global.document = {
    getElementById: (id) => ({
        textContent: '',
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} },
        setAttribute: () => {},
        removeAttribute: () => {}
    }),
    querySelectorAll: () => []
};
global.document.body = {
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {},
    removeAttribute: () => {}
};

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;
global.localStorage = {
    setItem: () => {},
    getItem: () => null,
    removeItem: () => {}
};
global.saveGame = () => {};

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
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

function assert(condition, message) {
    if (!condition) {
        throw new Error("Assertion failed: " + message);
    }
}

// Reset state
state.unlockedStudies = [];
state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
state.trialLevels = {};
state.exhibitionSlots = [null];
state.rawCrystallon = 0;
state.crystalPoints = 100;
state.pointsLog = new Decimal(100);
state.crystalMassCap = 10000;
state.dimensions = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    bought: 0,
    countLog: new Decimal(-Infinity),
    costLog: new Decimal(1),
    baseProduction: 1
}));

console.log("Starting new studies logic tests...");

// 1. Test Study 63 (Magnetite fitness bonus 1.3x)
{
    const baseFitness = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5);
    state.unlockedStudies = [63];
    const boostedFitness = Calc.getCrystalFitness('magnetite', 70, 95.0, 10.5);
    console.log(`Study 63: Base=${baseFitness.toFixed(4)}, Boosted=${boostedFitness.toFixed(4)}`);
    assert(Math.abs(boostedFitness - baseFitness * 1.3) < 1e-9, "Study 63 fitness should be 1.3x base");
}

// 2. Test Study 61 (Goethite Oversaturation: Cap * 1.2)
{
    state.unlockedStudies = [];
    const baseCap = Calc.getMaxCrystalMassCap();
    state.unlockedStudies = [61];
    const boostedCap = Calc.getMaxCrystalMassCap();
    console.log(`Study 61: BaseCap=${baseCap}, BoostedCap=${boostedCap}`);
    assert(Math.abs(boostedCap - baseCap * 1.2) < 1e-9, "Study 61 cap should be 1.2x base cap");
}

// 3. Test Study 72 (Cleared trials CP multiplier)
{
    state.unlockedStudies = [4]; // For base CP = 2
    state.trialLevels = { 1: 1, 2: 1 }; // 2 cleared trials
    state.pointsLog = new Decimal(1000); // points log > 924.75
    const baseCPGain = Calc.getCPGain();
    state.unlockedStudies = [4, 72];
    const boostedCPGain = Calc.getCPGain();
    console.log(`Study 72: BaseCP=${baseCPGain}, BoostedCP=${boostedCPGain} (with 2 trials cleared)`);
    assert(Math.abs(boostedCPGain - baseCPGain * 1.4) < 1e-9, "Study 72 CP gain should be multiplied by 1.4 for 2 trials");
}

// 4. Test Study 81 (Quantum Superposition: Exclusion bypass)
{
    state.unlockedStudies = [4, 51];
    state.crystalPoints = 100;
    // Attempting to buy Study 52, which is excluded by 51
    const resultNoSuper = Action.buyStudy(52);
    assert(!resultNoSuper, "Should not be able to buy Study 52 when 51 is unlocked due to exclusion");
    
    // Unlock 81 (Quantum Superposition)
    state.unlockedStudies.push(81);
    const resultWithSuper = Action.buyStudy(52);
    assert(resultWithSuper, "Should be able to buy Study 52 with Study 81 unlocked");
    assert(state.unlockedStudies.includes(52), "Study 52 should be unlocked");
}

// 5. Test Study 92 (Tri-Phase slots expansion and sync)
{
    state.unlockedStudies = [1];
    assert(Calc.getMaxExhibitionSlots() === 2, "Max slots should be 2 with Study 1");
    
    state.unlockedStudies = [1, 92];
    assert(Calc.getMaxExhibitionSlots() === 3, "Max slots should be 3 with Study 1 and 92");
    
    // Slot sync testing in Action.buyStudy
    state.unlockedStudies = [1, 81];
    state.exhibitionSlots = [null, null];
    state.crystalPoints = 100;
    Action.buyStudy(92);
    assert(state.exhibitionSlots.length === 3, "Exhibition slots should automatically sync to 3 upon buying Study 92");
}

const origSim = Calc.simulateReactorTick;

// 6. Test Study 82 (Loopback A: Study 2 effect is 20x instead of 2x)
{
    Calc.simulateReactorTick = () => {};
    state.unlockedStudies = [2];
    state.rawCrystallon = 1000;
    state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
    state.reactorSettings = { temperature: 30, humidity: 92.5, ph: 6.0 };
    
    // Tick base
    const startMass = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1);
    const gainBase = state.crystalMass.goethite - startMass;
    
    // With Loopback A (Study 82)
    state.unlockedStudies = [2, 82];
    state.rawCrystallon = 1000;
    state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
    const startMassLoop = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1);
    const gainLoop = state.crystalMass.goethite - startMassLoop;
    
    console.log(`Study 82: GainBase=${gainBase.toFixed(4)}, GainLoop=${gainLoop.toFixed(4)}`);
    assert(Math.abs(gainLoop - gainBase * 10) < 1e-3, "Study 82 should increase growth rate by 10x");
}

// 7. Test Study 71 (Sculpture growth boost)
{
    state.unlockedStudies = [71];
    state.exhibitionSlots = ['sc_scraper', 'sc_gear', null]; // 2 exhibited sculptures
    state.rawCrystallon = 1000;
    state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
    
    const startMass = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1);
    const gain71 = state.crystalMass.goethite - startMass;
    
    // No sculptures
    state.unlockedStudies = [71];
    state.exhibitionSlots = [null, null, null];
    state.rawCrystallon = 1000;
    state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
    
    const startMassNoSculpt = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1);
    const gainNoSculpt = state.crystalMass.goethite - startMassNoSculpt;
    
    console.log(`Study 71: GainWithSculpts=${gain71.toFixed(4)}, GainNoSculpts=${gainNoSculpt.toFixed(4)}`);
    assert(Math.abs(gain71 - gainNoSculpt * 1.30) < 1e-3, "Study 71 should give +30% growth for 2 sculptures");
}

// 8. Test Study 91 (Akaganeite Curse debuff coefficient reduced by 15%)
{
    state.unlockedStudies = [];
    state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 100 }; // high Akaganeite debuff
    state.rawCrystallon = 1000;
    const startMass = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1);
    const gainBase = state.crystalMass.goethite - startMass;
    
    // With 91
    state.unlockedStudies = [91];
    state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 100 };
    state.rawCrystallon = 1000;
    const startMass91 = state.crystalMass.goethite;
    gameLogic.tickCrystallization(1);
    const gain91 = state.crystalMass.goethite - startMass91;
    
    console.log(`Study 91: GainBase=${gainBase.toFixed(4)}, Gain91=${gain91.toFixed(4)}`);
    assert(gain91 > gainBase, "Study 91 should reduce Akaganeite debuff, increasing growth rate");
    Calc.simulateReactorTick = origSim;
}

// 9. Test Study 62 (Hematite Catalyst: 5% off upgrade costs)
{
    state.unlockedStudies = [];
    const baseUpgCost = Calc.getUpgradeCostLog(GAME_DATA.upgrades[0], 'upg');
    state.unlockedStudies = [62];
    const discUpgCost = Calc.getUpgradeCostLog(GAME_DATA.upgrades[0], 'upg');
    
    console.log(`Study 62: Base=${baseUpgCost.toString()}, Discounted=${discUpgCost.toString()}`);
    assert(Decimal.eq(discUpgCost, baseUpgCost.add(Math.log10(0.95))), "Study 62 should reduce normal upgrade cost by 5%");
}

// 10. Test Study 99 (Transdimensional Singularity: Bypassing Crystallon cap & adding rawCrystallon production boost)
{
    // Capped gain testing
    state.unlockedStudies = [];
    state.crystallizationCount = 0; // limit at count=0 is CRYST_LIMITS[0] = 15
    state.pointsLog = new Decimal(1200); // 1200 - 924.75 = 275.25. Capped to 15
    const cappedGain = Calc.getCrystallonGain();
    
    state.unlockedStudies = [99];
    const uncappedGain = Calc.getCrystallonGain();
    console.log(`Study 99: CappedGain=${cappedGain.toString()}, UncappedGain=${uncappedGain.toString()}`);
    assert(uncappedGain.gt(cappedGain), "Study 99 should bypass conversion limits, resulting in higher Crystallon gain");
    
    // Dimension production boost testing
    state.rawCrystallon = 100;
    state.dimensions[0].bought = 0;
    state.dimensions[0].countLog = new Decimal(1);
    state.unlockedStudies = [];
    const baseProd = Calc.getDimMultLog(0);
    
    state.unlockedStudies = [99];
    const boostedProd = Calc.getDimMultLog(0);
    console.log(`Study 99 Production: BaseLog=${baseProd.toString()}, BoostedLog=${boostedProd.toString()}`);
    assert(boostedProd.gt(baseProd), "Study 99 should boost dimension production based on raw Crystallon");
}

console.log("🎉 ALL NEW STUDIES LOGIC TESTS PASSED!");
