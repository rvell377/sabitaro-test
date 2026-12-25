const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
global.window = global;
global.localStorage = {
    setItem: () => {},
    getItem: () => null,
    removeItem: () => {}
};
global.document = {
    getElementById: (id) => ({
        textContent: '',
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} },
        setAttribute: () => {},
        removeAttribute: () => {},
        querySelector: () => ({ style: {} }),
        parentElement: { style: {} }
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

const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function initDimensions() {
    state.dimensions = [];
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i,
            name: `Dim ${i+1}`,
            bought: 0,
            countLog: new Decimal(0),
            costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
            baseProduction: (i === 0 ? 1 : 0.1)
        });
    }
}

function assert(condition, message) {
    if (!condition) {
        throw new Error("Assertion failed: " + message);
    }
}

console.log("=== 🏛️ Masterpiece Sculptures & Polishing Test Suite ===");

// TEST 1: Database verification
console.log("[TEST 1] Verifying 6 Masterpiece Sculptures & Synergy Sets...");
const masterpieceIds = [
    'sc_precision_chisel',
    'sc_chronos_dial',
    'sc_transmutation_furnace',
    'sc_astrolabe_resonance',
    'sc_void_caliper',
    'sc_monument_sabi'
];
masterpieceIds.forEach(id => {
    const sc = GAME_DATA.sculptures.find(s => s.id === id);
    assert(sc !== undefined, `Sculpture ${id} should exist in GAME_DATA.sculptures`);
    assert(sc.cost && Object.keys(sc.cost).length > 0, `Sculpture ${id} must have material costs`);
});

assert(Array.isArray(GAME_DATA.sculptureSynergies), "GAME_DATA.sculptureSynergies should be an array");
assert(GAME_DATA.sculptureSynergies.length >= 4, "Must have at least 4 synergy sets");
const synergyIds = ['master_workshop', 'perpetual_chrono', 'metallurgical_trinity', 'grand_symphony'];
synergyIds.forEach(id => {
    const syn = GAME_DATA.sculptureSynergies.find(s => s.id === id);
    assert(syn !== undefined, `Synergy set ${id} should exist`);
    assert(Array.isArray(syn.req) && syn.req.length >= 1, `Synergy set ${id} must have req array`);
});

// TEST 2: Crystal Studies cost balance adjustment
console.log("[TEST 2] Verifying Crystal Studies Cost Balance Adjustment...");
const expectedCosts = {
    2: 1,
    3: 2,
    4: 2,
    51: 3,
    52: 3,
    53: 3,
    61: 5,
    62: 5,
    63: 5,
    71: 8,
    72: 8,
    81: 12
};
for (const [id, expectedCost] of Object.entries(expectedCosts)) {
    const study = GAME_DATA.crystalStudies.find(s => s.id === parseInt(id));
    assert(study !== undefined, `Study ${id} should exist`);
    assert(study.cost === expectedCost, `Study ${id} cost should be ${expectedCost}, got ${study.cost}`);
}

// TEST 3: Balance adjustment for Raw Crystallon gain & ceiling limits
console.log("[TEST 3] Verifying getCrystallonGain formula & ceilings...");
state = createInitialState();
state.pointsLog = new Decimal(924.75 + 50); // diff = 50
state.crystallizationCount = 0;
let gain0 = Calc.getCrystallonGain().toNumber();
assert(gain0 === 12, `First crystallization with diff=50 should grant baseGrant 12, got ${gain0}`);

state.pointsLog = new Decimal(924.75 + 100); // diff = 100, capped at CRYST_LIMITS[0] = 15. sqrt(15)*0.12 = 0.464, 10^0.464 = 2.91 -> baseGrant 12 or 15
state.crystallizationCount = 0;
let gainCap0 = Calc.getCrystallonGain().toNumber();
assert(gainCap0 === 12, `Count 0 with diff=100 (capped at diff=15) gives max(12, 2) = 12, got ${gainCap0}`);

state.crystallizationCount = 1;
state.pointsLog = new Decimal(924.75 + 20); // diff = 20, small diff
let gain1 = Calc.getCrystallonGain().toNumber();
assert(gain1 === 15, `Count 1 baseGrant should be 15, got ${gain1}`);

state.crystallizationCount = 2;
state.pointsLog = new Decimal(924.75 + 20);
let gain2 = Calc.getCrystallonGain().toNumber();
assert(gain2 === 10, `Count 2+ baseGrant should be 10, got ${gain2}`);

// TEST 4: Base CP Gain
console.log("[TEST 4] Verifying getCPGain baseCP = 2...");
state = createInitialState();
state.pointsLog = new Decimal(925); // barely passes 924.75
let cpGain = Calc.getCPGain();
assert(cpGain >= 2, `Base CP gain should be at least 2, got ${cpGain}`);

// TEST 5: Sculpture Polishing mechanics
console.log("[TEST 5] Verifying Sculpture Polishing & Multipliers...");
state = createInitialState();
assert(Calc.getMaxPolishLevel() === 10, "Base max polish level should be 10");
assert(Calc.getSculpturePolishMultiplier('sc_scraper') === 1.0, "Lv 0 polish mult should be 1.0");

Calc.addSculptureXp('sc_scraper', 60); // level 0 req is 60 -> level 1
assert(state.sculpturePolish.sc_scraper.level === 1, `Level should be 1, got ${state.sculpturePolish.sc_scraper.level}`);
const multLvl1 = Calc.getSculpturePolishMultiplier('sc_scraper');
assert(Math.abs(multLvl1 - 1.17) < 0.01, `Lv 1 polish mult should be ~1.17, got ${multLvl1}`);

// Level cap test without monument
state.sculpturePolish.sc_scraper.level = 10;
state.sculpturePolish.sc_scraper.xp = 0;
Calc.addSculptureXp('sc_scraper', 10000);
assert(state.sculpturePolish.sc_scraper.level === 10, "Level should cap at 10 without sc_monument_sabi");

// Level cap test with sc_monument_sabi exhibited
state.exhibitionSlots = ['sc_monument_sabi'];
assert(Calc.getMaxPolishLevel() === 25, "Max polish level should be 25 when sc_monument_sabi exhibited");
Calc.addSculptureXp('sc_scraper', 5000);
assert(state.sculpturePolish.sc_scraper.level > 10, "Should level up past 10 with sc_monument_sabi");

// Manual Polish Cooldown test
console.log("[TEST 6] Verifying Action.manualPolishClick...");
state.unlockedSculptures = ['sc_scraper'];
state.sculpturePolish = { sc_scraper: { level: 0, xp: 0 } };
Action.lastManualPolishTimes = {};
let manualOk = Action.manualPolishClick('sc_scraper');
assert(manualOk === true, "First manual polish should succeed");
assert(state.sculpturePolish.sc_scraper.xp === 30, "Should have gained 30 XP");
let manualCooldown = Action.manualPolishClick('sc_scraper');
assert(manualCooldown === false, "Immediate second manual polish should fail due to cooldown");

// Material Polish test
console.log("[TEST 7] Verifying Action.polishSculptureWithMaterial...");
state.crystalMass = { goethite: 100, hematite: 100, magnetite: 100, akaganeite: 100 };
let polishMatOk = Action.polishSculptureWithMaterial('sc_scraper');
assert(polishMatOk === true, "Material polish should succeed with enough materials");
assert(state.crystalMass.goethite < 100, "Materials should have been consumed");
assert(state.sculpturePolish.sc_scraper.level === 1, "Should have leveled up to Lv.1 from material polish");

// TEST 8: Exhibition Synergies
console.log("[TEST 8] Verifying Exhibition Synergies...");
state = createInitialState();
state.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel', 'sc_tablet'];
assert(Calc.hasExhibitionSynergy('master_workshop') === true, "master_workshop should be active");
assert(Calc.hasExhibitionSynergy('perpetual_chrono') === false, "perpetual_chrono should not be active");

state.exhibitionSlots = ['sc_gear', 'sc_chronos_dial', 'sc_astrolabe_resonance'];
assert(Calc.hasExhibitionSynergy('perpetual_chrono') === true, "perpetual_chrono should be active");

state.exhibitionSlots = ['sc_tablet', 'sc_transmutation_furnace', 'sc_monument_sabi'];
assert(Calc.hasExhibitionSynergy('metallurgical_trinity') === true, "metallurgical_trinity should be active");

state.exhibitionSlots = ['sc_salt_curse', 'sc_astrolabe_resonance', 'sc_void_caliper'];
state.sculpturePolish = {
    sc_salt_curse: { level: 5, xp: 0 },
    sc_void_caliper: { level: 5, xp: 0 }
};
assert(Calc.hasExhibitionSynergy('grand_symphony') === true, "grand_symphony should be active");

// TEST 9: Grand Symphony synergy on Harmony and Resonance
console.log("[TEST 9] Verifying grand_symphony synergy effects...");
state.crystalMass = { goethite: 10, hematite: 10, magnetite: 10, akaganeite: 0 };
state.crystalResonance = { harmonicEnergy: 1000, activeMode: 'symphony' };
let baseHarmony = Calc.getCrystalHarmony();
assert(baseHarmony === 1.0, "Equal masses should give 100% harmony base + 15% synergy capped at 100%");

state.crystalMass = { goethite: 100, hematite: 0, magnetite: 0, akaganeite: 0 };
state.exhibitionSlots = [];
let unbuffedHarm = Calc.getCrystalHarmony();
assert(unbuffedHarm === 0, "Single mineral should have 0% base harmony");

state.exhibitionSlots = ['sc_salt_curse', 'sc_astrolabe_resonance', 'sc_void_caliper'];
state.sculpturePolish = {
    sc_salt_curse: { level: 5, xp: 0 },
    sc_void_caliper: { level: 5, xp: 0 }
};
let buffedHarm = Calc.getCrystalHarmony();
assert(buffedHarm === 0.60, `grand_symphony should raise harmony floor to 60% (0.60): got ${buffedHarm}`);

let resBonus = Calc.getResonanceBonus('symphony');
assert(resBonus > 1.0, "Resonance bonus should be active and boosted by grand_symphony");

// TEST 10: Thermal Topotaxy and Bedrock Protection
console.log("[TEST 10] Verifying Thermal Topotaxy & Bedrock Protection...");
state = createInitialState();
state.crystalMass = { goethite: 100.0, hematite: 0.0, magnetite: 0.0, akaganeite: 0.0 };
state.reactorSettings = { temperature: 125, humidity: 50, ph: 7.0 }; // below 130°C
gameLogic.tickCrystallization(1.0);
assert(state.crystalMass.hematite === 0, "No topotaxy conversion below 130°C");

state.reactorSettings.temperature = 135; // above 130°C
gameLogic.tickCrystallization(1.0);
assert(state.crystalMass.hematite > 0, `Topotaxy should convert Goethite to Hematite at 135°C: hematite=${state.crystalMass.hematite}`);
assert(state.topotaxySteam > 0, `Steam should be generated during topotaxy: steam=${state.topotaxySteam}`);

// Bedrock protection test: goethite mass = 5.0 (the protected floor)
state.crystalMass.goethite = 5.0;
const prevHematite = state.crystalMass.hematite;
gameLogic.tickCrystallization(1.0);
assert(state.crystalMass.goethite === 5.0, "Bedrock goethite (5.0g) should NOT be converted!");
assert(state.crystalMass.hematite === prevHematite, "No hematite should be generated from protected bedrock");

// TEST 11: Topotaxy steam decay
console.log("[TEST 11] Verifying Topotaxy Steam Decay...");
state.reactorSettings.temperature = 20; // stop topotaxy
let curSteam = state.topotaxySteam;
gameLogic.tickCrystallization(1.0);
assert(state.topotaxySteam < curSteam, `Steam should decay when topotaxy is inactive: was ${curSteam}, now ${state.topotaxySteam}`);

// TEST 12: Crystallization Reset retention (IC 1-5 & Autobuyers)
console.log("[TEST 12] Verifying Autobuyer and IC retention on reset...");
state = createInitialState();
state.crystallizationCount = 0;
state.rawCrystallon = 100;
state.pointsLog = new Decimal(950);
state.topotaxySteam = 50;

Action.applyCrystallizationReset();

assert(state.crystallizationCount === 1, "Crystallization count should increment to 1");
assert(state.topotaxySteam === 0, "Steam should reset to 0");
assert(state.challengeLevels && state.challengeLevels[1] === 5, "IC 1 Lv.5 should be retained for veteran");
assert(state.challengeLevels[5] === 5, "IC 5 Lv.5 should be retained for veteran");
assert(state.challengesCompleted && state.challengesCompleted[1] === true, "IC 1 completion should be true");
assert(state.autobuyers && (state.autobuyers.dim1 === true || (state.autobuyers.d1 && state.autobuyers.d1.unlocked)), "D1 autobuyer should be unlocked");
assert(state.autobuyers.tick === true || (state.autobuyers.tick && state.autobuyers.tick.unlocked), "Tick autobuyer should be unlocked");
assert(state.autobuyers.crunch === true || (state.autobuyers.crunch && state.autobuyers.crunch.unlocked), "Crunch autobuyer should be unlocked");

// TEST 13: Raw crystallon retention with monument & metallurgical_trinity
console.log("[TEST 13] Verifying Raw Crystallon Retention with Monument & Synergy...");
state = createInitialState();
state.crystallizationCount = 1;
state.rawCrystallon = 1000;
state.pointsLog = new Decimal(950);
state.exhibitionSlots = ['sc_monument_sabi'];
Action.applyCrystallizationReset();
assert(state.rawCrystallon >= 150, `sc_monument_sabi should retain 15% raw crystallon (>=150): got ${state.rawCrystallon}`);

state.rawCrystallon = 1000;
state.pointsLog = new Decimal(950);
state.exhibitionSlots = ['sc_tablet', 'sc_transmutation_furnace', 'sc_monument_sabi']; // metallurgical_trinity
Action.applyCrystallizationReset();
assert(state.rawCrystallon >= 250, `metallurgical_trinity should retain 25% raw crystallon (>=250): got ${state.rawCrystallon}`);

// TEST 14: Crystal Trial Debuffs and DimMultLog
console.log("[TEST 14] Verifying Crystal Trial Debuffs & Bonuses in getDimMultLog...");
state = createInitialState();
initDimensions();
state.activeCrystalTrial = 1;
state.crystalMass = { goethite: 50 }; // thaw bonus: min(150, 50 * 1.5) = +75. Debuff: -150 + 75 = -75
let dimMultTrial1 = Calc.getDimMultLog(0).toNumber();
assert(dimMultTrial1 <= -70, `Trial 1 debuff should apply: dimMult=${dimMultTrial1}`);

state.activeCrystalTrial = null; // inactive
let normalDimMult = Calc.getDimMultLog(0).toNumber();
assert(normalDimMult > dimMultTrial1, "Normal dim mult should not have trial 1 debuff");

// TEST 15: Clean Separation Policy (Pre-BC verification)
console.log("[TEST 15] Verifying Clean Separation Policy for Pre-BC...");
state = createInitialState();
initDimensions();
assert(state.crystallizationCount === 0, "Initial crystallization count is 0");
assert(state.unlockedSculptures.length === 0, "Initial sculptures empty");
assert(state.topotaxySteam === 0, "Initial steam is 0");

const preBcClickPower = Calc.getClickPowerLog().toNumber();
const preBcDimMult = Calc.getDimMultLog(0).toNumber();
const preBcInfGainLog = Calc.getInfGainLog().toNumber();

assert(preBcClickPower === 0, "Pre-BC click power log is base 0");
assert(preBcDimMult === 0, "Pre-BC dim mult log is base 0");
assert(preBcInfGainLog === -Infinity, "Pre-BC inf gain log before crunch is -Infinity");

console.log("=================================================");
console.log("🎉 ALL 15 TESTS PASSED SUCCESFULLY! 🎉");
console.log("=================================================");
