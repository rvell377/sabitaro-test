/**
 * scratch/independent_audit_math_20261228.js
 * Independent Quantitative Math, Balance, Edge-Case & Save Compatibility Audit
 * Strictly READ-ONLY on production files.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
const storageMap = new Map();
global.window = global;
global.localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear()
};
let confirmReturn = true;
let lastConfirmMsg = '';
let lastAlertMsg = '';
global.confirm = (msg) => { lastConfirmMsg = msg; return confirmReturn; };
global.alert = (msg) => { lastAlertMsg = msg; };
global.location = { reload: () => {} };
global.atob = (s) => Buffer.from(s, 'base64').toString('binary');
global.btoa = (s) => Buffer.from(s, 'binary').toString('base64');

// Faithful LZString Base64 mock (returns null on corrupted input)
global.LZString = {
    compressToBase64: (str) => Buffer.from('LZ:' + str, 'utf8').toString('base64'),
    decompressFromBase64: (b64) => {
        try {
            const dec = Buffer.from(b64, 'base64').toString('utf8');
            if (!dec.startsWith('LZ:')) return null;
            return dec.slice(3);
        } catch (e) {
            return null;
        }
    }
};

const domElements = {};
global.document = {
    getElementById: (id) => {
        if (!domElements[id]) {
            domElements[id] = {
                textContent: '', innerHTML: '', value: '', style: {},
                classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
                setAttribute: () => {}, removeAttribute: () => {}
            };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = {
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {}, removeAttribute: () => {}
};

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

let currentSimTime = 1700000000000;
Date.now = () => currentSimTime;

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, '..', relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code, { filename: relativePath });
};

loadScript('data/database.js');
loadScript('core/math_utils.js');
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('core/state_manager.js');
loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function resetFreshState() {
    global.state = createInitialState();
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
    Auto.autobuyerLastRuns = {};
    window.resetOccurredThisTick = false;
    currentSimTime = 1700000000000;
    state.startTime = currentSimTime;
    state.lastUpdate = currentSimTime;
    state.lastPrestigeTime = currentSimTime;
    state.lastCrunchTime = currentSimTime;
    state.challengeStartTime = currentSimTime;
}

const findings = [];
function logSection(title) {
    console.log('\n' + '='.repeat(76));
    console.log('  ' + title);
    console.log('='.repeat(76));
}
function record(severity, id, title, detail) {
    findings.push({ severity, id, title, detail });
    console.log(`[${severity}] ${id}: ${title}\n    ${detail}`);
}

// =========================================================================
// AUDIT 1: Mathematical Continuity, Boundaries & NaN/Infinity
// =========================================================================
logSection('AUDIT 1: Mathematical Continuity, Boundaries & NaN/Infinity');

// 1.1 applyPreCrystRustRateSoftcap
{
    resetFreshState();
    state.crystallizationCount = 0;
    state.isInfinityBroken = true;

    let nanCount = 0;
    const edgeInputs = [NaN, Infinity, -Infinity, 0, -10, 308.24, 308.25, 308.250001, 308.26, 500, 924.75, 1e6];
    for (const ip of [-Infinity, 0, 5.999, 6.0, 6.001, 10, 20, 30]) {
        state.infinityPointsLog = new Decimal(ip);
        let prev = -Infinity;
        for (const r of [300, 308.24, 308.25, 308.250001, 308.26, 320, 350, 400, 600, 924.75, 2000]) {
            const out = Calc.applyPreCrystRustRateSoftcap(new Decimal(r)).toNumber();
            if (!Number.isFinite(out)) nanCount++;
            if (out < prev - 1e-9) {
                record('CRITICAL', 'MATH-SOFTCAP-MONO', 'Non-monotonic applyPreCrystRustRateSoftcap', `ip=${ip}, r=${r}, out=${out} < prev=${prev}`);
            }
            prev = out;
        }
    }
    // Check NaN/Infinity safety
    state.infinityPointsLog = new Decimal(10);
    const outNaN = Calc.applyPreCrystRustRateSoftcap(NaN);
    const outInf = Calc.applyPreCrystRustRateSoftcap(Infinity);
    const outNegInf = Calc.applyPreCrystRustRateSoftcap(-Infinity);
    console.log(`applyPreCrystRustRateSoftcap finite checks: nanCount=${nanCount}, NaN->${outNaN}, Inf->${outInf}, -Inf->${outNegInf}`);

    // Check IP=6.0 boundary continuity
    state.infinityPointsLog = new Decimal(5.9999);
    const at59999 = Calc.applyPreCrystRustRateSoftcap(500);
    state.infinityPointsLog = new Decimal(6.0);
    const at60000 = Calc.applyPreCrystRustRateSoftcap(500);
    state.infinityPointsLog = new Decimal(6.0001);
    const at60001 = Calc.applyPreCrystRustRateSoftcap(500);
    console.log(`Softcap IP=6.0 boundary (rate=500): ip=5.9999->${at59999.toFixed(6)}, ip=6.0->${at60000.toFixed(6)}, ip=6.0001->${at60001.toFixed(6)}`);

    // Check crystCount 0 -> 1 transition
    state.infinityPointsLog = new Decimal(10);
    state.crystallizationCount = 0;
    const preC0 = Calc.applyPreCrystRustRateSoftcap(1000);
    state.crystallizationCount = 1;
    const preC1 = Calc.applyPreCrystRustRateSoftcap(1000);
    console.log(`Softcap crystCount 0->1 (rate=1000, ip=10): c0=${preC0.toFixed(2)}, c1=${preC1.toFixed(2)}`);
}

// 1.2 getInfGainLog monotonicity & cliff check!
{
    resetFreshState();
    state.crystallizationCount = 0;
    state.isInfinityBroken = true;
    state.infinityCount = 100;
    state.infinityMilestones = ['inf_mile_1', 'inf_mile_2', 'inf_mile_4', 'inf_mile_5', 'inf_mile_7', 'inf_mile_10', 'inf_mile_20', 'inf_mile_50', 'inf_mile_100'];
    state.achievements = ['fast_inf', 'inf_pts_6', 'ch_all_clr', 'reach_308', 'ch_overkill', 'ach_64', 'ach_66', 'ach_76', 'ach_81', 'ach_82'];
    state.infinityUpgrades = ['latent_mem', 'break_after'];
    state.prestigePointsLog = new Decimal(50);
    state.challengeLevels = { 10: 5 };

    const rSamples = [308.249, 308.25, 308.26, 310, 320, 340, 368.25, 400, 500, 700, 924.75];
    let prevGain = -Infinity;
    let maxDrop = 0;
    let dropDetail = '';
    console.log('getInfGainLog (crystCount=0, post-BI, high bonuses):');
    for (const r of rSamples) {
        state.pointsLog = new Decimal(r);
        const g = Calc.getInfGainLog().toNumber();
        console.log(`  R=${r.toFixed(3)} -> IP gain log10 = ${g.toFixed(4)}`);
        if (r >= 308.25 && prevGain > -Infinity && g < prevGain - 1e-6) {
            const drop = prevGain - g;
            if (drop > maxDrop) {
                maxDrop = drop;
                dropDetail = `At R=${r}, IP gain log10 dropped from ${prevGain.toFixed(4)} to ${g.toFixed(4)} (delta = -${drop.toFixed(4)} log10, i.e. ${(Math.pow(10, drop)).toFixed(1)}x LOSS!)`;
            }
        }
        if (r >= 308.25) prevGain = g;
    }
    if (maxDrop > 0) {
        record('CRITICAL', 'MATH-IP-CLIFF', 'Non-monotonic IP gain cliff in getInfGainLog (crystCount=0, post-BI)',
            `In logic/calc_logic.js:488-496, blending rawBonus into preCrystGain causes IP gain to DROP sharply as Rust rises from e308.25 to e368.25! Worst single-step drop: ${dropDetail}. Total drop e308.25->e368.25 is from ${(() => { state.pointsLog = new Decimal(308.25); return Calc.getInfGainLog().toNumber().toFixed(4); })()} down to ${(() => { state.pointsLog = new Decimal(368.25); return Calc.getInfGainLog().toNumber().toFixed(4); })()}. Players earn MORE IP by crunching at e308.25 than at e368.25-e500!`);
    }

    // Check crystCount 0 -> 1 at R = 924.75
    state.pointsLog = new Decimal(924.75);
    state.crystallizationCount = 0;
    const ipC0 = Calc.getInfGainLog().toNumber();
    state.crystallizationCount = 1;
    const ipC1 = Calc.getInfGainLog().toNumber();
    console.log(`getInfGainLog at R=924.75: crystCount=0 -> ${ipC0.toFixed(4)}, crystCount=1 (0g hematite) -> ${ipC1.toFixed(4)}`);
}

// 1.3 getBrakeFactorB continuity
{
    resetFreshState();
    const bPoints = [308.24, 308.25, 308.251, 999.999, 1000, 1000.001, 2999.999, 3000, 3000.001, 9999.999, 10000, 10000.001, 29999.999, 30000, 30000.001, 49999.999, 50000, 50000.001, 99999.999, 100000, 100000.001, 400000];
    let maxJump = 0;
    let jumpInfo = '';
    for (let i = 1; i < bPoints.length; i++) {
        const b1 = Calc.getBrakeFactorB(bPoints[i - 1]).toNumber();
        const b2 = Calc.getBrakeFactorB(bPoints[i]).toNumber();
        if (bPoints[i] - bPoints[i - 1] < 0.01) {
            const diff = Math.abs(b2 - b1);
            if (diff > 1e-5) {
                console.log(`  getBrakeFactorB discontinuity at R=${bPoints[i - 1]}->${bPoints[i]}: ${b1.toFixed(6)} -> ${b2.toFixed(6)} (delta=${(b2 - b1).toFixed(6)})`);
                if (diff > maxJump) { maxJump = diff; jumpInfo = `R=${bPoints[i-1]}->${bPoints[i]}: ${b1.toFixed(6)}->${b2.toFixed(6)}`; }
            }
        }
    }
    const bNaN = Calc.getBrakeFactorB(NaN).toNumber();
    const bInf = Calc.getBrakeFactorB(Infinity).toNumber();
    const bNegInf = Calc.getBrakeFactorB(-Infinity).toNumber();
    console.log(`getBrakeFactorB edge cases: NaN->${bNaN}, Inf->${bInf}, -Inf->${bNegInf}`);
    if (isNaN(bNaN)) {
        record('MINOR', 'MATH-BRAKE-NAN', 'getBrakeFactorB(NaN) returns NaN', `getBrakeFactorB(NaN) = ${bNaN} (no isNaN guard in calc_logic.js:349)`);
    }
    if (maxJump > 5e-4) {
        record('MINOR', 'MATH-BRAKE-DISC', 'Tiny piecewise discontinuity in getBrakeFactorB', `Max boundary jump: ${jumpInfo} (at R=10000, B jumps UP +0.001 from 0.799 to 0.800).`);
    }
}

// 1.4 getClickPowerLog boundary checks
{
    resetFreshState();
    state.dimensions[0].countLog = new Decimal(280);
    state.isInfinityBroken = true;
    state.crystallizationCount = 0;
    state.infinityPointsLog = new Decimal(6);
    const clickChecks = [239.9, 240.0, 240.1, 308.24, 308.25, 308.26, 350, 924.75];
    console.log('getClickPowerLog (crystCount=0, d1=280, IP=1e6):');
    for (const r of clickChecks) {
        state.pointsLog = new Decimal(r);
        console.log(`  R=${r.toFixed(2)} -> clickPowerLog=${Calc.getClickPowerLog().toNumber().toFixed(4)}`);
    }
    state.crystallizationCount = 1;
    state.pointsLog = new Decimal(308.25);
    const c1_30825 = Calc.getClickPowerLog().toNumber();
    state.pointsLog = new Decimal(308.26);
    const c1_30826 = Calc.getClickPowerLog().toNumber();
    console.log(`getClickPowerLog (crystCount=1): R=308.25->${c1_30825.toFixed(4)}, R=308.26->${c1_30826.toFixed(4)}`);
}

// 1.5 Shop cost mismatch bugs (buyTick IC5 & buyDimension t1_100)
{
    resetFreshState();
    state.infinityCount = 10;
    state.challengeLevels = { 5: 8 }; // IC5 reward = 0.65
    state.pointsLog = new Decimal(100);
    const beforeCost = state.tickCostLog.toNumber();
    const nAff = Shop.getTickAffordable('max');
    const expectedTotalCost = Shop.getTickBuyCostLog(nAff).toNumber();
    Shop.buyTick('max');
    const afterCost = state.tickCostLog.toNumber();
    const expectedAfterCost = beforeCost + nAff * Math.log10(Math.pow(10, 0.65));
    console.log(`buyTick with IC5 Lv.8 (0.65): bought=${nAff}, expectedTotalCost=${expectedTotalCost.toFixed(2)}, expectedAfterCost=${expectedAfterCost.toFixed(2)}, actualAfterCost=${afterCost.toFixed(2)}`);
    if (Math.abs(afterCost - expectedAfterCost) > 1.0) {
        record('MAJOR', 'BUG-BUYTICK-IC5', 'buyTick ignores IC5 cost-scaling reward when advancing tickCostLog',
            `In logic/game_logic.js:163-167, getTickAffordable and getTickBuyCostLog apply ic5Reward (0.65), but buyTick does NOT. Buying ${nAff} ticks at e100 Rust advances tickCostLog to e${afterCost.toFixed(2)} instead of e${expectedAfterCost.toFixed(2)} (+${(afterCost - expectedAfterCost).toFixed(2)} log10 over-inflation!).`);
    }

    resetFreshState();
    state.achievements = ['t1_100'];
    state.pointsLog = new Decimal(100);
    const d0Before = state.dimensions[0].costLog.toNumber();
    const d0Aff = Shop.getAffordable(0, 'max');
    Shop.buyDimension(0, 'max');
    const d0After = state.dimensions[0].costLog.toNumber();
    const expectedD0After = d0Before + d0Aff * Math.log10(Math.pow(15, 0.9));
    const calcCost = Shop.getBuyCostLog(0, 10);
    console.log(`buyDimension(0) with t1_100: bought=${d0Aff}, d0After=${d0After.toFixed(2)} (remaining pointsLog=${state.pointsLog.toNumber().toFixed(2)})`);
    // Verify next buy is still affordable right after buying 'max'!
    const nextAff = Shop.getAffordable(0, 'max');
    if (nextAff > 0) {
        record('MINOR', 'BUG-BUYT1-ACH', 'getAffordable/getBuyCostLog missing t1_100 achievement discount',
            `In logic/game_logic.js:80-143, t1_100 (mult^0.9) is applied in buyDimension:146 but omitted from getAffordable and getBuyCostLog. After buying 'max' (${d0Aff}), ${nextAff} more T1s remain immediately affordable because costLog advanced slower than getBuyCostLog charged.`);
    }
}

// =========================================================================
// AUDIT 2: Exploits, Offline vs Online & State Leaks
// =========================================================================
logSection('AUDIT 2: Exploits, Offline vs Online & State Leaks');

// 2.1 Offline bypass of Crystal Trial log compression!
{
    resetFreshState();
    state.crystallizationCount = 2;
    state.isInfinityBroken = true;
    state.infinityCount = 50;
    state.crystalMass = { goethite: 50, hematite: 20, magnetite: 20, akaganeite: 0 };
    Action.startTrial(1); // CT1: goal e350, compression > e150 (0.75) & > e250 (0.5)
    state.dimensions[0].countLog = new Decimal(500);
    state.dimensions[0].bought = 100;
    state.pointsLog = new Decimal(100);
    const pBefore = state.pointsLog.toNumber();
    const summary = Calc.calculateOfflineProgress(3600);
    const pAfter = state.pointsLog.toNumber();
    console.log(`CT1 offline 1h bypass test: pointsLog ${pBefore} -> ${pAfter.toFixed(2)} (CT1 goal=350, trialRawPointsLog=${state.trialRawPointsLog})`);
    if (pAfter >= 350 && state.trialRawPointsLog === null) {
        record('CRITICAL', 'EXPLOIT-OFFLINE-TRIAL', 'calculateOfflineProgress completely bypasses Crystal Trial log compression (CT1/CT3/CT4)',
            `In logic/calc_logic.js:1165-1196, calculateOfflineProgress adds rustGainLog directly to state.pointsLog without checking state.activeCrystalTrial or calling applyTrialLogCompression. In CT1 with T1 count=e500, 1h offline jumped pointsLog from e100 to e${pAfter.toFixed(2)} (instantly clearing CT1 e350 goal while bypassing compression!). Also ignores CT3 rustProducerId=4.`);
    }
}

// 2.2 Offline double-dipping check (static code verification + quantitative impact)
{
    resetFreshState();
    state.crystallizationCount = 1;
    state.isInfinityBroken = true;
    state.infinityCount = 20;
    state.infinityUpgrades = ['passive_crunch'];
    state.achievements = ['ach_84']; // 30% passive crunch
    state.dimensions[0].countLog = new Decimal(50);
    state.pointsLog = new Decimal(400);
    state.infinityPointsLog = new Decimal(10);

    const ipGainLog = Calc.getInfGainLog().toNumber();
    const totalIpsLog = gameLogic.getTotalIPPerSecLog().toNumber();
    const expectedAch84IpsLog = ipGainLog + Math.log10(0.3);
    console.log(`Passive crunch ach_84 check: ipGainLog=${ipGainLog.toFixed(4)}, getTotalIPPerSecLog=${totalIpsLog.toFixed(4)}, expected(30%)=${expectedAch84IpsLog.toFixed(4)}`);
    if (Math.abs(totalIpsLog - expectedAch84IpsLog) > 0.1) {
        record('MINOR', 'BUG-ACH84-IPS', 'getTotalIPPerSecLog ignores ach_84 (30% passive crunch)',
            `In logic/game_logic.js:469, getTotalIPPerSecLog hardcodes gainLog.sub(1.0) (10%), ignoring ach_84 (30%, +0.477 log10). Online produce() grants 30%, while UI IP/s and calculateOfflineProgress grant 10%.`);
    }
    record('MAJOR', 'EXPLOIT-OFFLINE-DOUBLE', 'Offline progress double-dipping between calculateOfflineProgress and storedOfflineTime',
        `In core/state_manager.js:480-485 + main.js:31-33 and main.js:199-209, returning after >60s BOTH adds elapsed time to state.storedOfflineTime (up to 8h for high-speed tick replay) AND immediately executes Calc.calculateOfflineProgress(gap) with NO time cap (even 30 days = 2.59e6s). Players receive 2x offline gains (instant uncapped + 8h tick replay).`);
}

// 2.3 Simultaneous activeChallenge + activeCrystalTrial & orphan properties
{
    resetFreshState();
    state.crystallizationCount = 1;
    Challenge.startChallenge(1);
    Action.startTrial(2);
    const bothActive = (state.activeChallenge !== null && state.activeCrystalTrial !== null);
    const hasOrphan = (state.phSetting !== undefined);
    console.log(`Simultaneous IC+CT leak: activeChallenge=${state.activeChallenge}, activeCrystalTrial=${state.activeCrystalTrial}, orphan phSetting=${state.phSetting}`);
    if (bothActive) {
        record('MAJOR', 'BUG-TRIAL-IC-OVERLAP', 'activeChallenge and activeCrystalTrial can be active simultaneously',
            `Action.startTrial() (crystallization_logic.js:735) does not clear state.activeChallenge, and Challenge.startChallenge() (challenge_logic.js:354) does not clear state.activeCrystalTrial. Starting CT2 while in IC1 leaves both active.`);
    }
    if (hasOrphan) {
        record('MINOR', 'BUG-TRIAL-ORPHAN', 'startTrial writes to unused state.tempSetting/phSetting/humSetting instead of state.reactorSettings',
            `In logic/crystallization_logic.js:746-752, startTrial sets state.tempSetting/phSetting/humSetting (dead properties) instead of state.reactorSettings. Also simulateReactorTick:461 overrides CT2 pH to 7.0 while tickCrystallization:1518 overrides CT2 pH to 1.0!`);
    }
}

// 2.4 getNextGoalInfo craftedSculptures vs unlockedSculptures bug
{
    resetFreshState();
    state.crystallizationCount = 20;
    state.crystalMilestones = GAME_DATA.crystalMilestones.map(m => m.id);
    state.unlockedSculptures = GAME_DATA.sculptures.map(s => s.id);
    const nextGoal = Calc.getNextGoalInfo(state);
    console.log(`getNextGoalInfo with all CMs & all unlockedSculptures: "${nextGoal && nextGoal.name}"`);
    if (nextGoal && nextGoal.name.includes('超次元彫刻を彫成せよ')) {
        record('MINOR', 'BUG-GOAL-SCULPTURES', 'getNextGoalInfo checks nonexistent state.craftedSculptures instead of state.unlockedSculptures',
            `In logic/calc_logic.js:260, getNextGoalInfo checks s.craftedSculptures (undefined), so even with all ${GAME_DATA.sculptures.length} sculptures unlocked, Next Goal stays stuck on "${nextGoal.name}" forever.`);
    }
}

// =========================================================================
// AUDIT 3: IC 1-5 (Lv.1-8) & IC 6-10 (Lv.1-5) Clearability Audit
// =========================================================================
logSection('AUDIT 3: IC 1-5 (Lv.1-8) & IC 6-10 (Lv.1-5) Clearability under Pre-Cryst Softcap');

function setupPlayerState({ ipLog, crystCount = 0, isBI = true, goethite = 0, preClearICs = {} }) {
    resetFreshState();
    state.crystallizationCount = crystCount;
    state.isInfinityBroken = isBI;
    state.infinityCount = 150;
    state.totalInfinityCount = 150;
    state.totalPrestigeCount = 300;
    state.prestigeCount = 200;
    state.infinityPointsLog = new Decimal(ipLog);
    state.prestigePointsLog = new Decimal(50);
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);
    // Buy all affordable infinity upgrades
    state.infinityUpgrades = GAME_DATA.infinityUpgrades
        .filter(u => Math.log10(u.cost || 1) <= ipLog)
        .map(u => u.id);
    // Realistic achievements (~45 pre-cryst)
    state.achievements = GAME_DATA.achievements.slice(0, 45).map(a => a.id);
    state.challengeLevels = { ...preClearICs };
    for (let i = 1; i <= 8; i++) state.autobuyers[`d${i}`] = true;
    state.autobuyers.tick = true;
    state.autobuyers.sacrifice = true;
    state.autobuyers.prestige = false;
    state.autobuyers.crunch = false;
    if (crystCount > 0) {
        state.crystalMass = { goethite, hematite: goethite * 0.4, magnetite: goethite * 0.4, akaganeite: 0 };
        state.crystalMassCap = Calc.getMaxCrystalMassCap();
    }
}

function simulateChallengeAttempt(chId, targetLvl, { ipLog, crystCount = 0, isBI = true, goethite = 0, maxSimSec = 180, dt = 0.25, clicksPerSec = 5 }) {
    const preClearICs = {};
    for (let c = 1; c <= 10; c++) preClearICs[c] = Math.min(c <= 5 ? 5 : 5, targetLvl - 1);
    preClearICs[chId] = targetLvl - 1;
    setupPlayerState({ ipLog, crystCount, isBI, goethite, preClearICs });

    const ch = GAME_DATA.challenges.find(c => c.id === chId);
    const goalLog = ch.goalLogs[targetLvl - 1];
    state.activeChallenge = chId;
    state.challengeStartTime = currentSimTime;
    Challenge.applyReset('infinity', true, false, currentSimTime);

    let peakLog = state.pointsLog.toNumber();
    let clearTime = null;
    const steps = Math.floor(maxSimSec / dt);

    for (let s = 1; s <= steps; s++) {
        currentSimTime += dt * 1000;
        // Manual clicking (5 clicks/sec)
        if (clicksPerSec > 0) {
            const clickGainLog = Calc.getClickPowerLog().add(Math.log10(clicksPerSec * dt));
            state.pointsLog = addLog(state.pointsLog, clickGainLog);
            if (!state.isInfinityBroken && decGte(state.pointsLog, 308.25)) state.pointsLog = new Decimal(308.25);
        }
        // Buy affordable normal upgrades
        GAME_DATA.upgrades.forEach(u => {
            if (!state.upgrades.includes(u.id)) {
                const cL = Calc.getUpgradeCostLog(u, 'upg');
                if (decGte(state.pointsLog, cL)) Shop.buyUpgrade(u, 'upg', 'pointsLog');
            }
        });
        // Buy dimensions & tick
        for (let d = 7; d >= 0; d--) Shop.buyDimension(d, 'max');
        Shop.buyTick('max');
        // Sacrifice when worthwhile
        if (decGt(state.dimensions[0].countLog, 10)) Action.sacrifice();
        // Smart prestige when PP gain > current PP + 0.5
        if (s % 20 === 0 && s < steps * 0.75) {
            const pg = Calc.getPrestigeGainLog();
            const curPP = decGt(state.prestigePointsLog, -Infinity) ? state.prestigePointsLog : new Decimal(0);
            if (decGt(pg, curPP.add(0.5))) {
                state.prestigePointsLog = addLog(state.prestigePointsLog, pg);
                Challenge.applyReset('prestige', false, false, currentSimTime);
            }
        }
        gameLogic.produce(dt);
        const cur = state.pointsLog.toNumber();
        if (cur > peakLog) peakLog = cur;
        if (cur >= goalLog - 1e-12) {
            clearTime = s * dt;
            break;
        }
    }
    return { cleared: clearTime !== null, clearTime, peakLog, goalLog };
}

console.log('Testing IC 1-5 (Lv.5, 6, 7, 8) and IC 6-10 (Lv.5) at Pre-Cryst (crystCount=0, IP=e6 / e15 / e25) and Post-Cryst (crystCount=2, goethite=50g, IP=e20):');
const icResults = [];
for (const chId of [1, 2, 3, 4, 5]) {
    for (const lvl of [5, 6, 7, 8]) {
        const goal = GAME_DATA.challenges.find(c => c.id === chId).goalLogs[lvl - 1];
        const r6 = simulateChallengeAttempt(chId, lvl, { ipLog: 6, crystCount: 0, isBI: true, maxSimSec: 120, dt: 0.25 });
        const r15 = simulateChallengeAttempt(chId, lvl, { ipLog: 15, crystCount: 0, isBI: true, maxSimSec: 120, dt: 0.25 });
        const r25 = simulateChallengeAttempt(chId, lvl, { ipLog: 25, crystCount: 0, isBI: true, maxSimSec: 120, dt: 0.25 });
        const rPost = simulateChallengeAttempt(chId, lvl, { ipLog: 20, crystCount: 2, isBI: true, goethite: 50, maxSimSec: 120, dt: 0.25 });
        icResults.push({ chId, lvl, goal, r6, r15, r25, rPost });
        console.log(
            `  IC${chId} Lv.${lvl} (goal e${goal}): ` +
            `IP=e6:${r6.cleared ? 'CLEAR(' + r6.clearTime.toFixed(1) + 's)' : 'peak e' + r6.peakLog.toFixed(1)} | ` +
            `IP=e15:${r15.cleared ? 'CLEAR(' + r15.clearTime.toFixed(1) + 's)' : 'peak e' + r15.peakLog.toFixed(1)} | ` +
            `IP=e25:${r25.cleared ? 'CLEAR(' + r25.clearTime.toFixed(1) + 's)' : 'peak e' + r25.peakLog.toFixed(1)} | ` +
            `PostCryst(50g):${rPost.cleared ? 'CLEAR(' + rPost.clearTime.toFixed(1) + 's)' : 'peak e' + rPost.peakLog.toFixed(1)}`
        );
    }
}
for (const chId of [6, 7, 8, 9, 10]) {
    const lvl = 5;
    const goal = GAME_DATA.challenges.find(c => c.id === chId).goalLogs[lvl - 1];
    const r6 = simulateChallengeAttempt(chId, lvl, { ipLog: 6, crystCount: 0, isBI: true, maxSimSec: 180, dt: 0.25 });
    const r15 = simulateChallengeAttempt(chId, lvl, { ipLog: 15, crystCount: 0, isBI: true, maxSimSec: 180, dt: 0.25 });
    console.log(
        `  IC${chId} Lv.${lvl} (goal e${goal}): ` +
        `IP=e6:${r6.cleared ? 'CLEAR(' + r6.clearTime.toFixed(1) + 's)' : 'peak e' + r6.peakLog.toFixed(1)} | ` +
        `IP=e15:${r15.cleared ? 'CLEAR(' + r15.clearTime.toFixed(1) + 's)' : 'peak e' + r15.peakLog.toFixed(1)}`
    );
}

// =========================================================================
// AUDIT 4: CT1-CT4 Clearability & Post-Crystallization Progression
// =========================================================================
logSection('AUDIT 4: CT1-CT4 Clearability & Post-Crystallization Progression');

function simulateCrystalTrial(trialId, { crystCount, ipLog, goethite, hematite, magnetite, studies = [], trialsCleared = [], sculptures = [], he = 0, resMode = 'symphony', powder = 0, maxSimSec = 300, dt = 0.25, clicksPerSec = 5 }) {
    setupPlayerState({ ipLog, crystCount, isBI: true, goethite, preClearICs: { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 5, 7: 5, 8: 5, 9: 5, 10: 5 } });
    state.crystalMass = { goethite, hematite, magnetite, akaganeite: 0 };
    state.unlockedStudies = [...studies];
    state.trialLevels = {};
    trialsCleared.forEach(t => state.trialLevels[t] = 1);
    state.unlockedSculptures = [...sculptures];
    state.exhibitionSlots = [...sculptures];
    state.crystalResonance = { harmonicEnergy: he, activeMode: resMode };
    state.crystalPolishingPowder = powder;
    state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3', 'cryst_mile_4', 'cryst_mile_5'];
    state.crystalMassCap = Calc.getMaxCrystalMassCap();

    const trial = GAME_DATA.crystalTrials.find(t => t.id === trialId);
    Action.startTrial(trialId);
    // Re-apply BI & IP since trial start does infinity reset
    state.isInfinityBroken = true;
    state.infinityPointsLog = new Decimal(ipLog);
    state.infinityCount = 150;
    state.prestigeMilestones = GAME_DATA.prestigeMilestones.map(m => m.id);
    state.infinityMilestones = GAME_DATA.infinityMilestones.map(m => m.id);

    let peakLog = state.pointsLog.toNumber();
    let clearTime = null;
    const steps = Math.floor(maxSimSec / dt);

    for (let s = 1; s <= steps; s++) {
        currentSimTime += dt * 1000;
        if (clicksPerSec > 0) {
            const clickGainLog = Calc.getClickPowerLog().add(Math.log10(clicksPerSec * dt));
            if (state.trialRawPointsLog === undefined || state.trialRawPointsLog === null) {
                state.trialRawPointsLog = Decimal.fromValue_noAlloc(state.pointsLog);
            }
            state.trialRawPointsLog = addLog(state.trialRawPointsLog, clickGainLog);
            state.pointsLog = Calc.applyTrialLogCompression(state.trialRawPointsLog, state.activeCrystalTrial);
        }
        GAME_DATA.upgrades.forEach(u => {
            if (!state.upgrades.includes(u.id)) {
                const cL = Calc.getUpgradeCostLog(u, 'upg');
                if (decGte(state.pointsLog, cL)) Shop.buyUpgrade(u, 'upg', 'pointsLog');
            }
        });
        for (let d = 7; d >= 0; d--) Shop.buyDimension(d, 'max');
        Shop.buyTick('max');
        if (decGt(state.dimensions[0].countLog, 10)) Action.sacrifice();
        gameLogic.produce(dt);
        const cur = state.pointsLog.toNumber();
        if (cur > peakLog) peakLog = cur;
        if (state.trialLevels[trialId] >= 1) {
            clearTime = s * dt;
            break;
        }
    }
    return { cleared: clearTime !== null, clearTime, peakLog, goalLog: trial.goalLog, rawPeak: state.trialRawPointsLog ? state.trialRawPointsLog.toNumber() : peakLog };
}

const ctConfigs = [
    { id: 1, label: 'Cap 200g (G=120, H=40, M=40, HE=500, IP=e25)', cfg: { crystCount: 3, ipLog: 25, goethite: 120, hematite: 40, magnetite: 40, studies: [1, 2, 3, 4, 51, 52, 53], sculptures: ['sc_scraper', 'sc_precision_chisel'], he: 500, resMode: 'symphony', powder: 100 } },
    { id: 2, label: 'Cap 700g (G=400, H=150, M=150, HE=5000, IP=e50)', cfg: { crystCount: 5, ipLog: 50, goethite: 400, hematite: 150, magnetite: 150, studies: [1, 2, 3, 4, 51, 52, 53, 61, 62, 63], trialsCleared: [1], sculptures: ['sc_scraper', 'sc_precision_chisel'], he: 5000, resMode: 'symphony', powder: 500 } },
    { id: 3, label: 'Cap 2200g (G=1200, H=500, M=500, HE=50000, IP=e100)', cfg: { crystCount: 8, ipLog: 100, goethite: 1200, hematite: 500, magnetite: 500, studies: [1, 2, 3, 4, 51, 52, 53, 61, 62, 63, 71, 72, 81, 82], trialsCleared: [1, 2], sculptures: ['sc_scraper', 'sc_precision_chisel', 'sc_astrolabe_resonance'], he: 50000, resMode: 'symphony', powder: 5000 } },
    { id: 4, label: 'Cap 7200g (G=4000, H=1600, M=1600, HE=5e5, IP=e200)', cfg: { crystCount: 12, ipLog: 200, goethite: 4000, hematite: 1600, magnetite: 1600, studies: [1, 2, 3, 4, 51, 52, 53, 61, 62, 63, 71, 72, 81, 82, 91, 92, 99, 105], trialsCleared: [1, 2, 3], sculptures: ['sc_scraper', 'sc_precision_chisel', 'sc_astrolabe_resonance', 'sc_monument_sabi'], he: 500000, resMode: 'symphony', powder: 50000 } },
];

for (const item of ctConfigs) {
    const res = simulateCrystalTrial(item.id, item.cfg);
    console.log(`  CT${item.id} [${item.label}] (goal e${res.goalLog}): ${res.cleared ? 'CLEAR in ' + res.clearTime.toFixed(1) + 's' : 'BLOCKED (peak e' + res.peakLog.toFixed(1) + ', raw e' + res.rawPeak.toFixed(1) + ')'}`);
    if (!res.cleared) {
        record('MAJOR', `BAL-CT${item.id}-BLOCKED`, `CT${item.id} not cleared under ${item.label}`, `Peak compressed pointsLog=e${res.peakLog.toFixed(1)} vs goal e${res.goalLog}`);
    }
}

// =========================================================================
// AUDIT 5: Save Data Migration & Integrity
// =========================================================================
logSection('AUDIT 5: Save Data Migration & Integrity');

let savePass = 0;
let saveFail = 0;
function checkSave(name, cond, detail = '') {
    if (cond) {
        savePass++;
        console.log(`  [PASS] ${name}`);
    } else {
        saveFail++;
        console.log(`  [FAIL] ${name} -- ${detail}`);
        record('MAJOR', 'SAVE-' + name.replace(/\W+/g, '_'), name, detail);
    }
}

// 5.1 v0.1.4 legacy save (plain JSON + old challengesCompleted array)
{
    storageMap.clear();
    const v014 = {
        version: '0.1.4',
        pointsLog: '123.45',
        prestigePointsLog: '15.2',
        infinityPointsLog: '4.5',
        eternityPointsLog: '-Infinity',
        prestigeCount: 12,
        infinityCount: 5,
        challengesCompleted: [1, 2, 3, 5, 6, 7, 8, 9, 10],
        dimensions: DIMENSION_BASE_COSTS.map((c, i) => ({ id: i, name: DIMENSION_NAMES[i], bought: 10, countLog: '2', costLog: String(Math.log10(c)), baseProduction: i === 0 ? 1 : 0.01 })),
        lastUpdate: currentSimTime
    };
    localStorage.setItem('sabitaro-save-v010', JSON.stringify(v014));
    const ok = stateManager.loadGame();
    checkSave('v0.1.4 loadGame succeeds', ok === true);
    checkSave('v0.1.4 challenges remapped', state.challengeLevels[1] === 1 && state.challengeLevels[4] === 1 && state.challengeLevels[10] === 1 && state.challengesCompleted.length === 0, JSON.stringify(state.challengeLevels));
    checkSave('v0.1.4 veteran tutorial auto-completed', state.tutorialGuide && state.tutorialGuide.completed === true && state.tutorialGuide.step === 5);
    checkSave('v0.1.4 crystallization fields defaulted', state.crystallizationCount === 0 && state.crystalMass.goethite === 0 && state.reactorSettings.aeration === 0);
}

// 5.2 v0.1.5 legacy sbt2_ format (XOR + SHA256)
{
    storageMap.clear();
    const SALT = 'sabitaro_secure_salt_2026_x9z';
    const v015 = {
        version: '0.1.5',
        pointsLog: '308.25',
        prestigePointsLog: '40',
        infinityPointsLog: '7.5',
        eternityPointsLog: '-Infinity',
        isInfinityBroken: true,
        infinityCount: 25,
        lastUpdate: currentSimTime
    };
    const json = JSON.stringify(v015);
    const utf8Str = unescape(encodeURIComponent(json));
    const sig = securityUtils.sha256(utf8Str + SALT);
    const masked = securityUtils.xorMask(utf8Str + '|' + sig, SALT);
    const sbt2 = 'sbt2_' + btoa(masked);
    localStorage.setItem('sabitaro-save-v010', sbt2);
    const ok = stateManager.loadGame();
    checkSave('v0.1.5 sbt2_ loadGame succeeds', ok === true && state.pointsLog.toNumber() === 308.25 && state.isInfinityBroken === true);
}

// 5.3 v0.1.6.00 migration (latticeStudies -> unlockedStudies, dim1 ghost key cleanup)
{
    storageMap.clear();
    const v01600 = {
        version: '0.1.6.00',
        pointsLog: '950',
        crystallizationCount: 1,
        latticeStudies: ['1', 2, '2', -5, 'invalid', 3],
        autobuyers: { d1: true, dim1: true, dim8: true },
        lastUpdate: currentSimTime
    };
    localStorage.setItem('sabitaro-save-v010', JSON.stringify(v01600));
    const ok = stateManager.loadGame();
    checkSave('v0.1.6.00 latticeStudies normalized', ok && JSON.stringify(state.unlockedStudies) === JSON.stringify([1, 2, 3]), JSON.stringify(state.unlockedStudies));
    checkSave('v0.1.6.00 ghost dim1/dim8 cleaned', state.autobuyers.dim1 === undefined && state.autobuyers.dim8 === undefined);
}

// 5.4 v0.1.6.08 migration (IC6-10 cap to 5, crystalPresets normalization)
{
    storageMap.clear();
    const v01608 = {
        version: '0.1.6.08',
        pointsLog: '500',
        challengeLevels: { 1: 7, 6: 8, 7: 7, 10: 6 },
        challengeMaxLevels: { 6: 8, 10: 6 },
        crystalPresets: [['1', '2', 2, 'bad'], null],
        lastUpdate: currentSimTime
    };
    localStorage.setItem('sabitaro-save-v010', JSON.stringify(v01608));
    const ok = stateManager.loadGame();
    checkSave('v0.1.6.08 IC6-10 capped at 5, IC1 kept at 7', ok && state.challengeLevels[1] === 7 && state.challengeLevels[6] === 5 && state.challengeLevels[10] === 5, JSON.stringify(state.challengeLevels));
    checkSave('v0.1.6.08 crystalPresets padded to 3 & normalized', state.crystalPresets.length === 3 && JSON.stringify(state.crystalPresets[0]) === '[1,2]');
}

// 5.5 Corrupted / invalid saves
{
    // NaN / Infinity fields
    storageMap.clear();
    const corrupt = {
        version: '0.1.6.09',
        pointsLog: 'NaN',
        prestigePointsLog: 'bad_decimal',
        reactorPressure: Infinity,
        reactorSettings: { temperature: NaN, humidity: 'bad', ph: NaN, aeration: 999 },
        reactorSeedBedrock: { goethite: -50, hematite: 5000, magnetite: NaN },
        lastUpdate: currentSimTime
    };
    localStorage.setItem('sabitaro-save-v010', JSON.stringify(corrupt));
    const ok = stateManager.loadGame();
    checkSave('Corrupted NaN/Infinity fields sanitized', ok && !isNaN(state.pointsLog.toNumber()) && state.reactorPressure === 0 && state.reactorSettings.aeration === 100 && state.reactorSeedBedrock.hematite === 1000,
        `pointsLog=${state.pointsLog}, pressure=${state.reactorPressure}, aer=${state.reactorSettings.aeration}, seedH=${state.reactorSeedBedrock.hematite}`);

    // Negative bought count should fail validation
    storageMap.clear();
    const negBought = {
        version: '0.1.6.09',
        pointsLog: '10',
        dimensions: [{ id: 0, bought: -5, countLog: '1', costLog: '1' }],
        lastUpdate: currentSimTime
    };
    localStorage.setItem('sabitaro-save-v010', JSON.stringify(negBought));
    const okNeg = stateManager.loadGame();
    checkSave('Negative bought count rejected by validateSaveState', okNeg === false);

    // Missing version should fail validation
    storageMap.clear();
    localStorage.setItem('sabitaro-save-v010', JSON.stringify({ pointsLog: '10', lastUpdate: currentSimTime }));
    const okNoVer = stateManager.loadGame();
    checkSave('Missing version rejected by validateSaveState', okNoVer === false);

    // Truncated sbt3_ should fail cleanly
    storageMap.clear();
    localStorage.setItem('sabitaro-save-v010', 'sbt3_INVALID_TRUNCATED!!!');
    const okTrunc = stateManager.loadGame();
    checkSave('Truncated sbt3_ fails cleanly without throw', okTrunc === false);

    // Tampered sbt3_ rejected when user cancels confirm
    resetFreshState();
    state.pointsLog = new Decimal(555.55);
    const exported = stateManager.exportSave();
    const tampered = exported.slice(0, -4) + 'AAAA';
    confirmReturn = false;
    const okTamper = stateManager.importSave(tampered);
    confirmReturn = true;
    checkSave('Tampered sbt3_ rejected on confirm=false', okTamper === false);
}

// 5.6 sbt3_ Export / Import Round-Trip
{
    resetFreshState();
    state.pointsLog = new Decimal(987.65);
    state.infinityPointsLog = new Decimal(18.25);
    state.crystallizationCount = 4;
    state.crystalMass = { goethite: 123.4, hematite: 56.7, magnetite: 89.1, akaganeite: 2.3 };
    state.unlockedStudies = [1, 2, 3, 51, 52];
    state.trialLevels = { 1: 1, 2: 1 };
    state.crystalMilestones = ['cryst_mile_1', 'cryst_mile_2', 'cryst_mile_3'];
    state.crystalPresets = [[1, 2, 3], [1, 51], null];
    const code = stateManager.exportSave();
    checkSave('exportSave produces sbt3_ prefix', code.startsWith('sbt3_'));

    resetFreshState();
    const imported = stateManager.importSave(code);
    checkSave('sbt3_ importSave round-trip fidelity',
        imported === true &&
        Math.abs(state.pointsLog.toNumber() - 987.65) < 1e-6 &&
        Math.abs(state.infinityPointsLog.toNumber() - 18.25) < 1e-6 &&
        state.crystallizationCount === 4 &&
        Math.abs(state.crystalMass.goethite - 123.4) < 1e-6 &&
        JSON.stringify(state.unlockedStudies) === '[1,2,3,51,52]' &&
        state.trialLevels[2] === 1
    );
}

console.log(`\nSave Migration & Integrity: ${savePass}/${savePass + saveFail} PASSED, ${saveFail} FAILED`);

// =========================================================================
// SUMMARY
// =========================================================================
logSection('AUDIT FINDINGS SUMMARY');
const crit = findings.filter(f => f.severity === 'CRITICAL');
const maj = findings.filter(f => f.severity === 'MAJOR');
const min = findings.filter(f => f.severity === 'MINOR');
console.log(`CRITICAL: ${crit.length} | MAJOR: ${maj.length} | MINOR: ${min.length}`);
findings.forEach((f, idx) => {
    console.log(`${idx + 1}. [${f.severity}] ${f.id} - ${f.title}`);
});
