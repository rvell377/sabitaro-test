/**
 * scratch/sim_crystallization_pacing.js
 * 
 * Comprehensive Progression Pacing & Mathematical Balance Simulation for Sabitaro Crystallization.
 * Simulates:
 * 1. Player reaching e924.75 Rust (1st crystallization unlock).
 * 2. 1st Crystallization Reset: rawCrystallon gain, CP gain, state reset behavior.
 * 3. Reactor crystal growth (Goethite, Hematite, Magnetite) over 60s, 300s, 1800s.
 * 4. Harmonic Energy (HE) and Crystal Resonance mechanics.
 * 5. Sculpture crafting feasibility (sc_scraper, sc_gear, sc_tablet).
 * 6. Early Lattice Studies economy (1, 2, 3, 4, 51/52/53).
 * 7. Pacing & Time to reach 2nd, 3rd, and 4th crystallization resets.
 * 8. Crystal Trials (1, 2, 3, 4) feasibility & balance analysis.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
const windowMock = {
    location: { reload: () => {} },
    localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
    },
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

console.log("================================================================================");
console.log("💎 SABITARO CRYSTALLIZATION PACING & BALANCE SIMULATION 💎");
console.log("================================================================================\n");

// --- Helper: Setup Endgame Pre-Crystallization State ---
function setupPreCrystState() {
    window.state = stateManager.createInitialState();
    state.version = "0.1.7.00";
    state.pointsLog = new Decimal(900); // Near e924.75 Rust
    state.prestigePointsLog = new Decimal(300);
    state.infinityPointsLog = new Decimal(50);
    state.eternityPointsLog = new Decimal(2); // 2 EP
    state.eternalCount = 2;
    state.isInfinityBroken = true;
    state.isEternityBroken = true;
    state.totalClicks = 500000;
    state.clickCount = 500000;
    state.prestigeCount = 1000;
    state.totalPrestigeCount = 10000;
    state.infinityCount = 1000;
    state.activeChallenge = null;
    
    // Clear Infinite Challenges
    state.challengeLevels = { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 5, 7: 5, 8: 5, 9: 5, 10: 5 };
    state.challengeMaxLevels = { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 5, 7: 5, 8: 5, 9: 5, 10: 5 };
    state.challengesCompleted = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true };
    
    // Upgrades
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    state.eternalUpgrades = ['et_mult1', 'et_keep_inf'];
    
    // Milestones & Achievements
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);
    state.achievements = GAME_DATA.achievements
        .filter(a => !a.id.startsWith('cryst_') && !a.id.startsWith('sc_') && !a.id.startsWith('study_'))
        .map(a => a.id);
        
    state.dimensions = [];
    for (let i = 0; i < 8; i++) {
        state.dimensions.push({
            id: i,
            name: DIMENSION_NAMES[i],
            bought: 1000,
            countLog: new Decimal(1000),
            costLog: new Decimal(1200 + i * 100),
            baseProduction: (i === 0 ? 1 : 0.01)
        });
    }
    state.tickCostLog = new Decimal(500);
    state.tickReductionCount = 1500;
    state.sacrificeMultiplierLog = new Decimal(150);
    
    state.autobuyers = {
        d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true,
        tick: true, crunch: true, prestige: true,
        crunchSettings: { mode: 'peak', peakThreshold: 0.85, minTimeLimit: 10, peakEffLog: new Decimal(-Infinity) }
    };
}

// =============================================================================
// TEST PART 1: Simulate Reaching e924.75 Rust
// =============================================================================
console.log("--- PART 1: Reaching e924.75 Rust ---");
setupPreCrystState();
let tSim = 0;
let dt = 0.5;
while (decLt(state.pointsLog, 924.75) && tSim < 3600) {
    tSim += dt;
    virtualNow += dt * 1000;
    gameLogic.produce(dt);
    for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
    Shop.buyTick('max');
}

console.log(`[Reaching Unlock] Reached pointsLog: ${state.pointsLog.toFixed(4)} in ${tSim.toFixed(1)}s`);
console.log(`[Crystallon Gain Potential] Calc.getCrystallonGain(): ${Calc.getCrystallonGain().toString()}`);
console.log(`[CP Gain Potential] Calc.getCPGain(): ${Calc.getCPGain()}`);

const gainCrystallonAtUnlock = Calc.getCrystallonGain().toNumber();
const gainCPAtUnlock = Calc.getCPGain();

// =============================================================================
// TEST PART 2: Simulate 1st Crystallization Reset
// =============================================================================
console.log("\n--- PART 2: Executing 1st Crystallization Reset ---");
const preResetPointsLog = state.pointsLog.toNumber();
Action.applyCrystallizationReset(preResetPointsLog);

console.log(`[State Post-Reset 1]`);
console.log(`  crystallizationCount: ${state.crystallizationCount}`);
console.log(`  rawCrystallon: ${state.rawCrystallon} (Expected: 1)`);
console.log(`  crystalPoints (CP): ${state.crystalPoints} (Expected: 1)`);
console.log(`  pointsLog: ${state.pointsLog.toString()} (Expected: 1)`);
console.log(`  prestigePointsLog: ${state.prestigePointsLog.toString()}`);
console.log(`  infinityPointsLog: ${state.infinityPointsLog.toString()}`);
console.log(`  isInfinityBroken: ${state.isInfinityBroken}`);
console.log(`  prestigeCount: ${state.prestigeCount}`);
console.log(`  infinityCount: ${state.infinityCount}`);
console.log(`  challengeLevels keys: ${Object.keys(state.challengeLevels).length}`);
console.log(`  upgrades: ${state.upgrades.length}`);
console.log(`  infinityUpgrades: ${state.infinityUpgrades.length}`);
console.log(`  eternalUpgrades: ${state.eternalUpgrades.length}`);
console.log(`  prestigeMilestones: ${state.prestigeMilestones.join(', ')}`);
console.log(`  infinityMilestones: ${state.infinityMilestones.join(', ')}`);
console.log(`  crystalMass: ${JSON.stringify(state.crystalMass)}`);
console.log(`  crystalResonance: ${JSON.stringify(state.crystalResonance)}`);

// =============================================================================
// TEST PART 3: Reactor Growth & Resonance over 60s, 300s, 1800s
// =============================================================================
console.log("\n--- PART 3: Reactor Growth & Resonance over 60s, 300s, 1800s ---");

function testReactorGrowth(label, reactorSettingsFunc) {
    console.log(`\n[Testing Reactor Setup: ${label}]`);
    // Restore state right after reset 1
    state.rawCrystallon = 1;
    state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
    state.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
    
    const checkpoints = [60, 300, 1800];
    let curTime = 0;
    let nextCpIdx = 0;
    const simStep = 0.5;

    while (curTime < 1800) {
        curTime += simStep;
        reactorSettingsFunc(curTime);
        gameLogic.tickCrystallization(simStep);

        if (nextCpIdx < checkpoints.length && Math.abs(curTime - checkpoints[nextCpIdx]) < 1e-4) {
            const cp = checkpoints[nextCpIdx];
            const mG = state.crystalMass.goethite;
            const mH = state.crystalMass.hematite;
            const mM = state.crystalMass.magnetite;
            const mA = state.crystalMass.akaganeite;
            const totalM = mG + mH + mM;
            const harmony = Calc.getCrystalHarmony();
            const heGainRate = Calc.getHarmonicEnergyGainPerSec();
            const he = state.crystalResonance.harmonicEnergy;
            
            console.log(`  Checkpoint ${cp}s:`);
            console.log(`    rawCrystallon remaining: ${state.rawCrystallon.toFixed(4)}`);
            console.log(`    Crystal Mass: G=${mG.toFixed(4)}g, H=${mH.toFixed(4)}g, M=${mM.toFixed(4)}g, Akag=${mA.toFixed(4)}g (Total: ${totalM.toFixed(4)}g)`);
            console.log(`    Harmony: ${harmony.toFixed(4)} | HE Rate: ${heGainRate.toFixed(4)}/s | Total HE: ${he.toFixed(2)}`);
            console.log(`    Resonance Multipliers: Needle=${Calc.getResonanceBonus('needle').toFixed(3)}x, Plate=${Calc.getResonanceBonus('plate').toFixed(3)}x, Octa=${Calc.getResonanceBonus('octa').toFixed(3)}x, Symphony=${Calc.getResonanceBonus('symphony').toFixed(3)}x`);
            nextCpIdx++;
        }
    }
    return {
        mass: { ...state.crystalMass },
        he: state.crystalResonance.harmonicEnergy
    };
}

// Case A: Single-phase focus (100% Goethite: T=30, H=92.5, pH=6.0)
const resSingle = testReactorGrowth("100% Goethite Focus (T=30, H=92.5, pH=6.0)", (t) => {
    state.reactorSettings = { temperature: 30, humidity: 92.5, ph: 6.0 };
});

// Case B: Balanced resonance focus (Splitting growth 1/3 each: G then H then M)
const resBalanced = testReactorGrowth("Balanced 1:1:1 Rotation Focus", (t) => {
    // fast rotation every 10s among optimal conditions
    const phase = Math.floor(t / 10) % 3;
    if (phase === 0) {
        state.reactorSettings = { temperature: 30, humidity: 92.5, ph: 6.0 };
    } else if (phase === 1) {
        state.reactorSettings = { temperature: 125, humidity: 5.0, ph: 4.0 };
    } else {
        state.reactorSettings = { temperature: 70, humidity: 95.0, ph: 10.5 };
    }
});

// =============================================================================
// TEST PART 4: Sculpture Crafting Feasibility
// =============================================================================
console.log("\n--- PART 4: Sculpture Crafting Feasibility ---");
const sculpturesToTest = [
    { id: 'sc_scraper', name: '錆喰らいの彫像 (sc_scraper)', cost: { goethite: 10 } },
    { id: 'sc_gear', name: '永久機関の残骸 (sc_gear)', cost: { magnetite: 15 } },
    { id: 'sc_tablet', name: '沈黙の石板 (sc_tablet)', cost: { goethite: 50, hematite: 50, magnetite: 50 } }
];

sculpturesToTest.forEach(sc => {
    console.log(`[Sculpture Check: ${sc.name}]`);
    console.log(`  Required: ${JSON.stringify(sc.cost)}`);
    const canCraftSingle = Action.craftSculpture(sc.id);
    console.log(`  Craftable after 1800s Single-Phase? ${canCraftSingle} (Current G=${state.crystalMass.goethite.toFixed(2)}g, M=${state.crystalMass.magnetite.toFixed(2)}g)`);
    
    let totalReq = 0;
    Object.values(sc.cost).forEach(v => totalReq += v);
    console.log(`  Mass Deficit: ${(totalReq - 1).toFixed(2)}g rawCrystallon (Needs at least ${totalReq} rawCrystallon)`);
});

// =============================================================================
// TEST PART 5: Early Lattice Studies Economy (1, 2, 3, 4, 51/52/53)
// =============================================================================
console.log("\n--- PART 5: Early Lattice Studies Economy ---");
state.crystalPoints = 1; // Reset 1 gives 1 CP
state.unlockedStudies = [];

const studiesToTest = [1, 2, 3, 4, 51, 52, 53];
studiesToTest.forEach(id => {
    const sDef = GAME_DATA.crystalStudies.find(s => s.id === id);
    const canBuy = Action.buyStudy(id);
    console.log(`  Study ${id} (${sDef.name}, Cost: ${sDef.cost} CP, Req: [${sDef.req.join(',')}]): Bought? ${canBuy} | Remaining CP: ${state.crystalPoints}`);
});

console.log(`\n  Lattice Path Cost Analysis:`);
let cumulativeCP = 0;
[1, 2, 3, 4].forEach(id => {
    const sDef = GAME_DATA.crystalStudies.find(s => s.id === id);
    cumulativeCP += sDef.cost;
    console.log(`    Through Study ${id}: Cumulative CP = ${cumulativeCP}`);
});
console.log(`    To unlock branch 51/52/53 (each 6 CP): Cumulative CP = ${cumulativeCP + 6}`);

// =============================================================================
// TEST PART 6: Resets 1 -> 2 -> 3 -> 4 Progression Loop & Deadlock Audit
// =============================================================================
console.log("\n--- PART 6: Simulating Progression Loop to 2nd, 3rd, 4th Crystallization ---");

// Helper function to simulate a run from post-crystallization reset to next crystallization threshold
function simulateCrystallizationRun(runNumber, startingCrystals, startingStudies, startingSculptures) {
    console.log(`\n========================================================`);
    console.log(`Starting Run ${runNumber} Simulation`);
    console.log(`  Starting Crystal Mass: ${JSON.stringify(startingCrystals)}`);
    console.log(`  Starting Studies: ${startingStudies.join(', ')}`);
    console.log(`  Starting Sculptures: ${startingSculptures.join(', ')}`);
    
    // Set up state post-crystallization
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
    state.infinityMilestones = ['inf_mile_1', 'inf_mile_3', 'inf_mile_4', 'inf_mile_5', 'inf_mile_10', 'inf_mile_50'];
    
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
    
    state.crystalMass = { ...startingCrystals };
    state.unlockedStudies = [...startingStudies];
    state.unlockedSculptures = [...startingSculptures];
    state.exhibitionSlots = [...startingSculptures];
    state.crystalResonance = { harmonicEnergy: 100, activeMode: 'symphony' }; // Player cultivated HE
    
    // Active player simulation
    let simTime = 0;
    let dt = 0.5;
    let brokeInf = false;
    let milestonePrestige = false;
    let milestoneInf = false;
    let reachedGoal = false;
    
    // First kickstart: player buys D0
    state.pointsLog = new Decimal(10); // Start with inf_mile_4 initial rust
    Shop.buyDimension(0, 'max');

    while (simTime < 7200) { // Max 2 hours per run
        simTime += dt;
        virtualNow += dt * 1000;
        
        // 1. Tick reactor and resonance
        gameLogic.tickCrystallization(dt);
        
        // 2. Produce
        gameLogic.produce(dt);
        
        // 3. Autobuy / Manual buy dimensions & ticks
        for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
        Shop.buyTick('max');
        
        // 4. Buy normal upgrades
        GAME_DATA.upgrades.forEach(u => {
            Shop.buyUpgrade(u, 'upg', 'pointsLog');
        });
        
        // 5. Prestige logic
        const pGain = Calc.getPrestigeGainLog();
        if (decGte(pGain, 0)) {
            let shouldP = false;
            if (state.prestigePointsLog.toString() === "-Infinity") shouldP = true;
            else if (decGt(pGain, state.prestigePointsLog.add(0.5))) shouldP = true;
            else if (state.prestigeCount < 20 && Date.now() - state.lastPrestigeTime >= 5000) shouldP = true;
            
            if (shouldP) {
                state.prestigePointsLog = addLog(state.prestigePointsLog, pGain);
                Action.applyReset('prestige', false, false, virtualNow);
                if (!milestonePrestige) {
                    milestonePrestige = true;
                }
            }
        }
        
        // 6. Crunch logic
        if (decGte(state.pointsLog, 308.25)) {
            const iGain = Calc.getInfGainLog();
            let shouldC = false;
            if (!state.isInfinityBroken) {
                shouldC = true;
            } else {
                if (state.infinityPointsLog.toString() === "-Infinity") shouldC = true;
                else if (decGt(iGain, state.infinityPointsLog.add(0.5))) shouldC = true;
            }
            
            if (shouldC && decGte(iGain, 0)) {
                state.infinityPointsLog = addLog(state.infinityPointsLog, iGain);
                Action.applyReset('infinity', false, false, virtualNow);
                if (!milestoneInf) {
                    milestoneInf = true;
                }
            }
        }
        
        // 7. Infinity upgrades & Break Infinity
        if (state.infinityCount >= 1) {
            GAME_DATA.infinityUpgrades.forEach(u => {
                Shop.buyUpgrade(u, 'inf', 'infinityPointsLog');
            });
            if (!state.isInfinityBroken && decGte(state.infinityPointsLog, Action.getBreakInfinityCostLog())) {
                Action.breakInfinity();
                brokeInf = true;
            }
        }
        
        // 8. Re-clearing challenges once Infinity is broken to regain autobuyers
        if (state.isInfinityBroken) {
            // Check if we can quick-clear IC 1 to 5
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
        
        // 9. Check if target 924.75 Rust is reached
        if (decGte(state.pointsLog, 924.75)) {
            reachedGoal = true;
            console.log(`  ✅ [Run ${runNumber}] Reached e924.75 Rust in ${simTime.toFixed(1)}s (${(simTime/60).toFixed(2)} min)! Final PointsLog: ${state.pointsLog.toFixed(2)}`);
            break;
        }
    }
    
    if (!reachedGoal) {
        console.log(`  ❌ [Run ${runNumber}] Stalled! Reached PointsLog: ${state.pointsLog.toFixed(2)} in ${simTime.toFixed(1)}s`);
    }
    
    const crystallonGain = Calc.getCrystallonGain().toNumber();
    const cpGain = Calc.getCPGain();
    console.log(`  Reset Rewards: Crystallon = ${crystallonGain}, CP = ${cpGain}`);
    return {
        cleared: reachedGoal,
        time: simTime,
        crystallonGain,
        cpGain
    };
}

// Simulating Run 2 (after Reset 1: player has 1g mass, Study 1, 0 sculptures)
const run2 = simulateCrystallizationRun(2, { goethite: 0.33, hematite: 0.33, magnetite: 0.33, akaganeite: 0 }, [1], []);

// Simulating Run 3 (after Reset 2: player has 2g mass, Study 1, 0 sculptures, 1 CP)
const run3 = simulateCrystallizationRun(3, { goethite: 0.66, hematite: 0.66, magnetite: 0.66, akaganeite: 0 }, [1], []);

// Simulating Run 4 (after Reset 3: player has 5g mass, Study 1, Study 2, 0 sculptures, 0 CP)
const run4 = simulateCrystallizationRun(4, { goethite: 1.66, hematite: 1.66, magnetite: 1.66, akaganeite: 0 }, [1, 2], []);

// =============================================================================
// TEST PART 7: Crystal Trials Evaluation (Trials 1, 2, 3, 4)
// =============================================================================
console.log("\n--- PART 7: Crystal Trials Feasibility & Balance Evaluation ---");

GAME_DATA.crystalTrials.forEach(trial => {
    console.log(`\n[Evaluating Trial ${trial.id}: ${trial.name}]`);
    console.log(`  Goal: e${trial.goalLog} Rust`);
    console.log(`  Restriction: ${trial.desc}`);
    console.log(`  Reward: Max Crystal Mass Cap +${trial.capBonus}`);
    
    let verdict = "";
    if (trial.goalLog <= 500) {
        verdict = "EASY / IMMEDIATE: Reachable in Run 1 or 2 as soon as Infinity is broken.";
    } else if (trial.goalLog <= 1000) {
        verdict = "MODERATE: Reachable around Run 3-4 once pointsLog pushes past e1000.";
    } else if (trial.goalLog <= 2000) {
        verdict = "HARSH / LATE: Requires Run 7+ or high-tier Lattice studies to push pointsLog to e2000.";
    } else {
        verdict = "EXTREMELY HARSH / LOCKED: Mathematically gated behind Study 99 or endgame uncapped rawCrystallon multipliers.";
    }
    console.log(`  Audit Verdict: ${verdict}`);
});

// =============================================================================
// TEST PART 8: Long-Term Multi-Reset Progression Table (Resets 1 to 15)
// =============================================================================
console.log("\n--- PART 8: Long-Term Multi-Reset Progression Table (Resets 1 to 15) ---");

const CRYST_LIMITS = [5, 5, 35, 100, 250, 550, 1000, 2000];
let simState = {
    crystCount: 0,
    totalCrystallon: 0,
    totalCP: 0,
    currentCP: 0,
    unlockedStudies: [],
    unlockedSculptures: [],
    exhibitionSlots: [],
    trialLevels: {}
};

console.log(`Reset | CrystLimit | Diff | GainCryst | TotCryst | GainCP | TotCP | Feasible Purchases`);
console.log(`------+------------+------+-----------+----------+--------+-------+-------------------`);

for (let r = 1; r <= 15; r++) {
    const count = r - 1;
    let limit = (count < CRYST_LIMITS.length) ? CRYST_LIMITS[count] : "None";
    let diff = (count < CRYST_LIMITS.length) ? CRYST_LIMITS[count] : 3000;
    let gainCryst = Math.floor(Math.pow(10, Math.pow(diff, 0.5) * 0.1));
    simState.totalCrystallon += gainCryst;
    
    // CP gain logic
    let baseCP = 1;
    if (simState.unlockedStudies.includes(4)) baseCP += 1;
    let cpGain = baseCP;
    if (simState.exhibitionSlots.includes('sc_tablet')) cpGain *= 2;
    if (simState.unlockedStudies.includes(72)) {
        let cleared = Object.values(simState.trialLevels).filter(lvl => lvl >= 1).length;
        cpGain *= (1 + cleared * 0.2);
    }
    if (simState.unlockedStudies.includes(101)) cpGain *= 1.5;
    if (simState.unlockedStudies.includes(109)) cpGain *= (1 + simState.unlockedStudies.length * 0.05);
    if (simState.unlockedStudies.includes(112)) cpGain += Math.floor(Math.pow(simState.totalCrystallon, 0.25));
    cpGain = Math.floor(cpGain);
    
    simState.totalCP += cpGain;
    simState.currentCP += cpGain;
    
    // Check what studies can be afforded
    let boughtThisStep = [];
    GAME_DATA.crystalStudies.forEach(s => {
        if (!simState.unlockedStudies.includes(s.id) && s.req.every(reqId => simState.unlockedStudies.includes(reqId))) {
            if (simState.currentCP >= s.cost) {
                simState.currentCP -= s.cost;
                simState.unlockedStudies.push(s.id);
                boughtThisStep.push(`Study ${s.id}`);
            }
        }
    });
    
    // Check sculptures craftable
    GAME_DATA.sculptures.forEach(sc => {
        if (!simState.unlockedSculptures.includes(sc.id)) {
            let canCraft = true;
            let totalCost = 0;
            Object.values(sc.cost).forEach(c => totalCost += c);
            if (simState.totalCrystallon >= totalCost) {
                simState.unlockedSculptures.push(sc.id);
                if (simState.exhibitionSlots.length < (simState.unlockedStudies.includes(1) ? 2 : 1)) {
                    simState.exhibitionSlots.push(sc.id);
                }
                boughtThisStep.push(`Craft ${sc.id}`);
            }
        }
    });
    
    // Check trials clearable
    GAME_DATA.crystalTrials.forEach(tr => {
        if (!simState.trialLevels[tr.id]) {
            // Can clear if pointsLog ceiling allows it
            if (diff >= (tr.goalLog - 924.75) || tr.goalLog <= 1000) {
                simState.trialLevels[tr.id] = 1;
                boughtThisStep.push(`Clear Trial ${tr.id}`);
            }
        }
    });
    
    console.log(`${String(r).padStart(5)} | ${String(limit).padStart(10)} | ${String(diff).padStart(4)} | ${String(gainCryst).padStart(9)} | ${String(simState.totalCrystallon).padStart(8)} | ${String(cpGain).padStart(6)} | ${String(simState.totalCP).padStart(5)} | ${boughtThisStep.join(', ') || 'None'}`);
}

// =============================================================================
// TEST PART 9: Live Trial Simulation Execution
// =============================================================================
console.log("\n--- PART 9: Live Trial Simulation Execution ---");

function runLiveTrialTest(trialId) {
    const trial = GAME_DATA.crystalTrials.find(t => t.id === trialId);
    console.log(`\n[Executing Live Test for Trial ${trialId}: ${trial.name} (Goal: e${trial.goalLog})]`);
    
    // Start trial
    state.activeCrystalTrial = trialId;
    state.trialLevels = {};
    state.pointsLog = new Decimal(10);
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(20);
    state.isInfinityBroken = true;
    state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    state.eternalUpgrades = ['et_mult1', 'et_keep_inf'];
    state.infinityMilestones = ['inf_mile_1', 'inf_mile_3', 'inf_mile_4', 'inf_mile_5', 'inf_mile_10', 'inf_mile_50'];
    state.prestigeMilestones = ['pre_pp_4', 'pre_20'];
    state.challengeLevels = { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 5, 7: 5, 8: 5, 9: 5, 10: 5 };
    
    // Reset dimensions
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
    
    Shop.buyDimension(0, 'max');
    
    let t = 0;
    let dt = 1.0;
    let cleared = false;
    
    while (t < 300) {
        t += dt;
        gameLogic.tickCrystallization(dt);
        gameLogic.produce(dt);
        for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
        Shop.buyTick('max');
        GAME_DATA.upgrades.forEach(u => Shop.buyUpgrade(u, 'upg', 'pointsLog'));
        
        if (state.trialLevels && state.trialLevels[trialId] >= 1) {
            cleared = true;
            console.log(`  🎉 Trial ${trialId} CLEARED in ${t.toFixed(1)}s! Final pointsLog: ${state.pointsLog.toFixed(2)}`);
            break;
        }
    }
    if (!cleared) {
        console.log(`  ⏱️ Trial ${trialId} NOT CLEARED after 300s. Current pointsLog: ${state.pointsLog.toFixed(2)} / ${trial.goalLog}`);
    }
}

runLiveTrialTest(1);
runLiveTrialTest(2);
runLiveTrialTest(3);
runLiveTrialTest(4);

function initStandardCrystallizationState() {
    setupPreCrystState();
    Action.applyCrystallizationReset(925);
    if (!state.crystalMass) {
        state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
    }
    state.crystals = state.crystalMass;
    if (!state.latticeStudies) {
        state.latticeStudies = state.unlockedStudies || [];
    }
    if (!state.sculptures) {
        state.sculptures = {};
    }
    if (!state.exhibitionSlots) {
        state.exhibitionSlots = [null];
    }
    state.isInfinityBroken = true;
}

if (!gameLogic.getRpsLog) {
    gameLogic.getRpsLog = function() {
        if (!state.dimensions || !state.dimensions[0]) return new Decimal(-Infinity);
        const d0 = state.dimensions[0];
        if (!decGt(d0.countLog, -Infinity)) return new Decimal(-Infinity);
        return Decimal.add(d0.countLog, Math.log10(d0.baseProduction || 1)).add(gameLogic.getDimMultLog(0));
    };
}

if (!Action.clickRust) {
    Action.clickRust = function() {
        const pL = gameLogic.getClickPowerLog();
        state.pointsLog = addLog(state.pointsLog, pL);
        state.totalClicks = (state.totalClicks || 0) + 1;
        return pL;
    };
}

// --- PART 10: Bug Diagnostic Checks (BUG_REPORTS.md Verification) ---
console.log("\n--- PART 10: Bug Diagnostic Checks (BUG_REPORTS.md Verification) ---");
const bugDiagnostics = {};

// 1. Check Trial RPS Drop
initStandardCrystallizationState();
state.pointsLog = new Decimal(100);
// Player has D1 (countLog: 2, bought: 100)
state.dimensions[0] = { id: 0, name: DIMENSION_NAMES[0], bought: 100, countLog: new Decimal(2), costLog: new Decimal(10), baseProduction: 1 };
const preTrialRps = gameLogic.getRpsLog();
const preTrialD0Mult = gameLogic.getDimMultLog(0);
if (typeof Action.startTrial === 'function') {
    Action.startTrial(1);
    const immediatePostTrialRps = gameLogic.getRpsLog();
    // Simulate player buying D1 back with 100 countLog:
    state.dimensions[0] = { id: 0, name: DIMENSION_NAMES[0], bought: 100, countLog: new Decimal(2), costLog: new Decimal(10), baseProduction: 1 };
    const postTrialRpsWithD1 = gameLogic.getRpsLog();
    const postTrialD0Mult = gameLogic.getDimMultLog(0);
    console.log(`[Bug Check: Trial RPS] Pre-Trial RPS Log: ${preTrialRps.toFixed(2)} (D0 Mult: ${preTrialD0Mult.toFixed(2)})`);
    console.log(`[Bug Check: Trial RPS] Immediate Post-Trial 1 RPS Log: ${immediatePostTrialRps.toFixed(2)}`);
    console.log(`[Bug Check: Trial RPS] Post-Trial 1 RPS Log (with same D1): ${postTrialRpsWithD1.toFixed(2)} (D0 Mult: ${postTrialD0Mult.toFixed(2)})`);
    bugDiagnostics.trialRps = {
        preTrialRps: preTrialRps.toNumber(),
        preTrialD0Mult: preTrialD0Mult.toNumber(),
        immediatePostTrialRps: immediatePostTrialRps.toNumber(),
        postTrialRpsWithD1: postTrialRpsWithD1.toNumber(),
        postTrialD0Mult: postTrialD0Mult.toNumber(),
        dimMultDrop: preTrialD0Mult.toNumber() - postTrialD0Mult.toNumber(),
        isZeroOrNegInf: postTrialRpsWithD1.toNumber() <= -100 || postTrialRpsWithD1.toString() === '-Infinity'
    };
    if (typeof Action.exitTrial === 'function') Action.exitTrial();
} else {
    console.log("[Bug Check: Trial RPS] Action.startTrial is not a function in current scope");
    bugDiagnostics.trialRps = { error: "Action.startTrial not found" };
}

// 2. Check Click Power Scaling with High Points
initStandardCrystallizationState();
state.pointsLog = new Decimal(40000);
for (let i = 7; i >= 0; i--) Shop.buyDimension(i, 'max');
const d0Bought = state.dimensions[0].bought;
const d0Count = state.dimensions[0].countLog.toNumber();
const initialClickPower = gameLogic.getClickPowerLog();
console.log(`[Bug Check: Click at e40000] D0 Bought: ${d0Bought}, D0 countLog: ${d0Count.toFixed(2)}, Initial Click Power Log: ${initialClickPower.toFixed(2)}`);
let clickLogs = [];
for (let c = 1; c <= 10; c++) {
    Action.clickRust();
    gameLogic.produce(0.1);
    clickLogs.push({ click: c, pointsLog: state.pointsLog.toFixed(2), clickPower: gameLogic.getClickPowerLog().toFixed(2) });
}
console.log(`[Bug Check: Click at e40000] After 10 clicks, pointsLog: ${state.pointsLog.toFixed(2)}, clickPower: ${gameLogic.getClickPowerLog().toFixed(2)}`);
bugDiagnostics.highPointsClick = {
    initialPointsLog: 40000,
    d0Bought,
    d0Count,
    initialClickPower: initialClickPower.toNumber(),
    finalPointsLog: state.pointsLog.toNumber(),
    finalClickPower: gameLogic.getClickPowerLog().toNumber(),
    jumpScale: state.pointsLog.toNumber() - 40000,
    clickHistory: clickLogs
};

// 3. Check Sculpture Exhibition Slot
initStandardCrystallizationState();
state.crystalMass.goethite = 100;
state.crystalMass.magnetite = 100;
state.crystals.goethite = 100;
state.crystals.magnetite = 100;
if (typeof Action.craftSculpture === 'function') {
    Action.craftSculpture('sc_scraper');
    console.log(`[Bug Check: Sculpture Craft] sc_scraper crafted? ${state.sculptures.sc_scraper && state.sculptures.sc_scraper.crafted}, unlockedSculptures: [${state.unlockedSculptures.join(', ')}]`);
}
if (typeof Action.equipSculpture === 'function') {
    const equipResult = Action.equipSculpture(0, 'sc_scraper');
    console.log(`[Bug Check: Sculpture Equip] Slot 0 equipped with sc_scraper? ${state.exhibitionSlots && state.exhibitionSlots[0] === 'sc_scraper'}, result: ${equipResult}`);
    bugDiagnostics.sculptureEquip = {
        equipped: state.exhibitionSlots && state.exhibitionSlots[0] === 'sc_scraper',
        slot0: state.exhibitionSlots ? state.exhibitionSlots[0] : null
    };
} else {
    console.log("[Bug Check: Sculpture Equip] Action.equipSculpture is not defined");
    bugDiagnostics.sculptureEquip = { error: "Action.equipSculpture not found" };
}
if (typeof Action.exhibitSculpture === 'function') {
    const exhibitResult = Action.exhibitSculpture('sc_scraper');
    console.log(`[Bug Check: Sculpture Exhibit] Action.exhibitSculpture('sc_scraper') result: ${exhibitResult}, exhibitionSlots: [${state.exhibitionSlots.join(', ')}]`);
    bugDiagnostics.sculptureExhibitActual = {
        exhibitResult,
        exhibitionSlots: state.exhibitionSlots,
        unlockedSculptures: state.unlockedSculptures
    };
} else {
    bugDiagnostics.sculptureExhibitActual = { error: "Action.exhibitSculpture not found" };
}

// 4. Check Lattice Study No.2 Purchase
initStandardCrystallizationState();
state.crystallizationPoints = 10;
state.crystalPoints = 10;
state.latticeStudies = [1];
state.unlockedStudies = [1];
let study2Bought = false;
if (typeof Action.buyLatticeStudy === 'function') {
    study2Bought = Action.buyLatticeStudy(2);
    console.log(`[Bug Check: Lattice Study 2] buyLatticeStudy(2) result: ${study2Bought}, latticeStudies: [${state.latticeStudies.join(', ')}]`);
    bugDiagnostics.latticeStudy2 = {
        success: study2Bought,
        studies: state.latticeStudies
    };
} else {
    console.log("[Bug Check: Lattice Study 2] Action.buyLatticeStudy is not defined");
    bugDiagnostics.latticeStudy2 = { error: "Action.buyLatticeStudy not found" };
}
if (typeof Action.buyStudy === 'function') {
    const buyStudyResult = Action.buyStudy(2);
    console.log(`[Bug Check: Lattice Study 2 Actual] Action.buyStudy(2) result: ${buyStudyResult}, unlockedStudies: [${state.unlockedStudies.join(', ')}], remaining CP: ${state.crystalPoints}`);
    bugDiagnostics.buyStudy2Actual = {
        success: buyStudyResult,
        unlockedStudies: state.unlockedStudies,
        remainingCP: state.crystalPoints
    };
} else {
    bugDiagnostics.buyStudy2Actual = { error: "Action.buyStudy not found" };
}

// Write JSON output
fs.writeFileSync(path.join(__dirname, 'qa_sub2_results.json'), JSON.stringify(bugDiagnostics, null, 2), 'utf8');
console.log("Subagent 2 JSON output written to scratch/qa_sub2_results.json");

console.log("\n================================================================================");
console.log("SIMULATION RUN COMPLETE.");
console.log("================================================================================\n");

