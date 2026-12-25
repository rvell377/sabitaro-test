/**
 * Headless Automated Progression Simulator for Sabitaro
 * File: scratch/qa_progression_sim.js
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
            domElements[id] = {
                textContent: '',
                style: {},
                classList: {
                    add: () => {},
                    remove: () => {},
                    toggle: () => {}
                },
                setAttribute: () => {},
                removeAttribute: () => {}
            };
        }
        return domElements[id];
    },
    querySelectorAll: () => []
};
global.document.body = {
    classList: {
        add: () => {},
        remove: () => {},
        toggle: () => {},
        contains: () => false
    },
    setAttribute: () => {},
    removeAttribute: () => {}
};
global.domElements = domElements;
global.localStorage = windowMock.localStorage;
global.confirm = windowMock.confirm;
global.alert = windowMock.alert;
global.location = windowMock.location;

// --- 2. Load break_eternity.js ---
const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

const originalDateNow = Date.now;
let currentSimTime = originalDateNow();
Date.now = () => currentSimTime;

// --- 3. Load game core scripts ---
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

// Mock UI Manager methods
global.uiManager = {
    elements: {},
    applyUIMode: () => {},
    updateDebugVisibility: () => {},
    updateModeContext: () => {},
    updateAutobuyerUI: () => {},
    updateAchievementUI: () => {},
    updateStatUI: () => {},
    updateHistoryUI: () => {},
    updateMilestoneUI: () => {},
    updateChallengeUI: () => {},
    updateDashboardSlot: () => {},
    updatePermanentSidebar: () => {},
    updateMobileSubNav: () => {},
    update: () => {},
    showToast: () => {}
};

console.log("Mock environment loaded. Initializing dimensions...");

// --- Initialize Dimensions ---
const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function initCleanState() {
    state.version = "0.1.6.00";
    state.pointsLog = new Decimal(1); // 10 rust
    state.prestigePointsLog = new Decimal(-Infinity);
    state.infinityPointsLog = new Decimal(-Infinity);
    state.eternityPointsLog = new Decimal(-Infinity);
    state.isInfinityBroken = false;
    state.isEternityBroken = false;
    state.totalClicks = 0;
    state.prestigeCount = 0;
    state.totalPrestigeCount = 0;
    state.infinityCount = 0;
    state.eternalCount = 0;
    state.activeChallenge = null;
    state.challengesCompleted = [];
    state.challengeLevels = {};
    state.upgrades = [];
    state.infinityUpgrades = [];
    state.eternalUpgrades = [];
    state.achievements = [];
    state.prestigeMilestones = [];
    state.infinityMilestones = [];
    state.tickCostLog = new Decimal(3);
    state.tickReductionCount = 0;
    state.sacrificeMultiplierLog = new Decimal(0);
    state.newsSeen = 0;
    state.helpItemsViewed = [];
    state.hasOfflineTime = false;
    state.pendingPointsLog = new Decimal(-Infinity);
    
    state.totalRealTime = 0;
    state.totalGameTime = 0;
    state.prestigeRealTime = 0;
    state.prestigeGameTime = 0;
    state.infinityRealTime = 0;
    state.infinityGameTime = 0;
    state.eternityRealTime = 0;
    state.eternityGameTime = 0;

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

    state.autobuyers = {
        d1: false, d2: false, d3: false, d4: false, d5: false, d6: false, d7: false, d8: false,
        tick: false, crunch: false, sacrifice: false, prestige: false,
        crunchSettings: {
            mode: "fixed",
            value: "308",
            lastCrunchGainLog: "0",
            peakThreshold: 0.8,
            minTimeLimit: 5,
            peakEffLog: new Decimal(-Infinity)
        },
        prestigeSettings: {
            mode: "time",
            value: "15",
            lastPrestigeGainLog: "0"
        }
    };
    
    state.lastUpdate = Date.now();
    state.startTime = Date.now();
    state.lastPrestigeTime = Date.now();
    state.lastCrunchTime = Date.now();
    state.lastEternityTime = Date.now();
    state.challengeStartTime = Date.now();
}

// --- Player Simulation Core ---
let challengeAttemptQueue = [];
let challengeStatus = {}; // { 'ch_lvl': { status: 'unlocked'|'cleared'|'failed', timeSpent: 0 } }

// Build the challenge queue (IC 1-5: lvl 1-8, IC 6-10: lvl 1-5)
for (let lvl = 1; lvl <= 8; lvl++) {
    for (let chId = 1; chId <= 10; chId++) {
        if (lvl > 5 && chId > 5) continue;
        challengeAttemptQueue.push({ chId, lvl });
        challengeStatus[`${chId}_${lvl}`] = { status: 'locked', timeSpent: 0, clearTime: null };
    }
}

let activeChallengeTimer = 0;
let lastDecisionTime = 0;
const DECISION_INTERVAL = 0.5; // simulated seconds between active player decisions
let lastPrestigeCheckTime = 0;

function runSimulation(maxGameHours = 48) {
    currentSimTime = originalDateNow();
    initCleanState();
    
    const maxGameSeconds = maxGameHours * 3600;
    const dt = 0.5; // 0.5s per tick
    
    console.log(`Starting simulation for ${maxGameHours} hours of game time (dt = ${dt}s)...`);
    
    let simLogs = [];
    let nextLogTime = 0;
    
    // Track milestones for logs
    let prestigeUnlocked = false;
    let infinityReached = false;
    let brokeInfinity = false;
    let crystallizationReached = false;

    const benchmarkMilestones = {
        'e3': { target: 3, time: null, label: '1.00e3 Rust' },
        'e6': { target: 6, time: null, label: '1.00e6 Rust' },
        'e9': { target: 9, time: null, label: '1.00e9 Rust' },
        'e25': { target: 25, time: null, label: '1.00e25 Rust (初回転生目安)' },
        'e50': { target: 50, time: null, label: '1.00e50 Rust' },
        'e180': { target: 180, time: null, label: '1.00e180 Rust' },
        'e308': { target: 308.25, time: null, label: '初回 BC (1.79e308 Rust)' },
        'bi': { target: 6, isIp: true, time: null, label: '限界突破 (BI: 1e6 IP)' },
        'e924': { target: 924.75, time: null, label: '初回結晶化解禁 (5.74e924 Rust)' }
    };

    for (let simTime = 0; simTime < maxGameSeconds; simTime += dt) {
        currentSimTime += dt * 1000;
        state.totalRealTime += dt;
        state.totalGameTime += dt;
        state.prestigeRealTime += dt;
        state.prestigeGameTime += dt;
        state.infinityRealTime += dt;
        state.infinityGameTime += dt;
        state.eternityRealTime += dt;
        state.eternityGameTime += dt;

        // Track benchmarks
        for (const [key, bm] of Object.entries(benchmarkMilestones)) {
            if (bm.time === null) {
                if (bm.isIp) {
                    if (decGte(state.infinityPointsLog, bm.target)) {
                        bm.time = state.totalGameTime;
                    }
                } else {
                    if (decGte(state.pointsLog, bm.target)) {
                        bm.time = state.totalGameTime;
                    }
                }
            }
        }

        // Check crystallization unlock
        if (!crystallizationReached && decGte(state.pointsLog, 924.75)) {
            crystallizationReached = true;
            simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] Crystallization Unlocked! (Rust >= e924.75)`);
            console.log(`[Time: ${formatSimTime(state.totalGameTime)}] Crystallization Unlocked! (Rust >= e924.75)`);
        }

        // 1. Production
        gameLogic.produce(dt);
        gameLogic.checkMilestones();

        // 2. Click in very early game or inside challenges
        if (state.activeChallenge === 9 && state.totalClicks % 100 === 0) {
            console.log(`[DEBUG IC9] pointsLog: ${state.pointsLog.toString()} | clickPower: ${gameLogic.getClickPowerLog().toString()} | prestigeCount: ${state.prestigeCount} | totalClicks: ${state.totalClicks}`);
        }
        if ((state.prestigeCount === 0 && decLt(state.pointsLog, 6)) || state.activeChallenge) {
            // click 10 times per simulated second
            const clickPower = gameLogic.getClickPowerLog();
            for (let c = 0; c < 10 * dt; c++) {
                state.pointsLog = addLog(state.pointsLog, clickPower);
                state.totalClicks++;
            }
        }

        // 3. Challenge Active Logic
        if (state.activeChallenge) {
            activeChallengeTimer += dt;
            const chId = state.activeChallenge;
            const currentLvl = state.challengeLevels[chId] || 0;
            const goalLog = gameLogic.getChallengeGoalLog(chId);

            // Check if goal reached
            if (decGte(state.pointsLog, goalLog - 1e-12)) {
                const targetLvl = currentLvl + 1;
                state.challengeLevels[chId] = targetLvl;
                challengeStatus[`${chId}_${targetLvl}`].status = 'cleared';
                challengeStatus[`${chId}_${targetLvl}`].clearTime = state.totalGameTime;
                challengeStatus[`${chId}_${targetLvl}`].timeSpent = activeChallengeTimer;

                simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] Clear Challenge IC ${chId} Lv.${targetLvl} in ${activeChallengeTimer.toFixed(1)}s!`);
                console.log(`[Time: ${formatSimTime(state.totalGameTime)}] Clear Challenge IC ${chId} Lv.${targetLvl} in ${activeChallengeTimer.toFixed(1)}s!`);

                state.activeChallenge = null;
                gameLogic.applyReset('infinity', true, false);
                activeChallengeTimer = 0;
            } else if (activeChallengeTimer > 900) { // 15 minutes max per challenge attempt
                const targetLvl = currentLvl + 1;
                challengeStatus[`${chId}_${targetLvl}`].status = 'failed';
                challengeStatus[`${chId}_${targetLvl}`].timeSpent += activeChallengeTimer;
                
                simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] ABORTED Challenge IC ${chId} Lv.${targetLvl} (Stalled for 15 mins)`);
                console.log(`[Time: ${formatSimTime(state.totalGameTime)}] ABORTED Challenge IC ${chId} Lv.${targetLvl} (Stalled for 15 mins)`);

                state.activeChallenge = null;
                gameLogic.applyReset('infinity', true, false);
                activeChallengeTimer = 0;
            }
        }

        // 4. Player Decision Loop (Autobuyers and Manual resets)
        if (state.totalGameTime - lastDecisionTime >= DECISION_INTERVAL) {
            lastDecisionTime = state.totalGameTime;

            // Buy Dimensions
            for (let i = 7; i >= 0; i--) {
                Shop.buyDimension(i, 'max');
            }
            // Buy Tickspeed
            Shop.buyTick('max');

            // Buy Upgrades
            GAME_DATA.upgrades.forEach(u => {
                Shop.buyUpgrade(u, 'upg', 'pointsLog');
            });

            // Post-Infinity Upgrades
            if (state.infinityCount >= 1) {
                // Enable autobuyers if we have infinity
                for (let i = 1; i <= 8; i++) {
                    state.autobuyers[`d${i}`] = true;
                }
                state.autobuyers.tick = true;
                state.autobuyers.prestige = true;
                state.autobuyers.crunch = true;

                // Buy Infinity Upgrades
                GAME_DATA.infinityUpgrades.forEach(u => {
                    Shop.buyUpgrade(u, 'inf', 'infinityPointsLog');
                });

                // Buy Break Infinity if affordable
                if (!state.isInfinityBroken && decGte(state.infinityPointsLog, Action.getBreakInfinityCostLog())) {
                    Action.breakInfinity();
                    brokeInfinity = true;
                    simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] Broke Infinity!`);
                    console.log(`[Time: ${formatSimTime(state.totalGameTime)}] Broke Infinity!`);
                    // Switch crunch settings to peak mode to optimize progression
                    state.autobuyers.crunchSettings.mode = "peak";
                    state.autobuyers.crunchSettings.peakThreshold = 0.85;
                    state.autobuyers.crunchSettings.minTimeLimit = 10;
                }
            }

            // Manual Prestige Logic (pre-automation or fail-safe)
            if (decGte(state.pointsLog, 20)) {
                if (!prestigeUnlocked) {
                    prestigeUnlocked = true;
                    simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] Prestige Unlocked!`);
                    console.log(`[Time: ${formatSimTime(state.totalGameTime)}] Prestige Unlocked!`);
                }

                if (!state.infinityMilestones.includes('inf_mile_10') || !state.autobuyers.prestige) {
                    const gain = gameLogic.getPrestigeGainLog();
                    let shouldPrestige = false;
                    
                    if (state.prestigePointsLog.toString() === "-Infinity") {
                        if (decGte(gain, 0)) shouldPrestige = true;
                    } else if (state.prestigeCount < 20) {
                        // Get prestige count to 20 fast
                        if (decGte(gain, 0) && (Date.now() - state.lastPrestigeTime >= 15000)) {
                            shouldPrestige = true;
                        }
                    } else {
                        // Double PP
                        if (decGt(gain, state.prestigePointsLog.add(0.3))) {
                            shouldPrestige = true;
                        }
                    }

                    if (shouldPrestige) {
                        state.prestigePointsLog = addLog(state.prestigePointsLog, gain);
                        gameLogic.applyReset('prestige', false, false);
                    }
                }
            }

            // Manual Sacrifice Logic
            const nextSac = (decGt(state.dimensions[0].countLog, -Infinity)) ? Decimal.mul(state.dimensions[0].countLog, 0.2) : new Decimal(0);
            if (decGt(nextSac, state.sacrificeMultiplierLog.add(1.0)) && (Date.now() - state.lastPrestigeTime >= 10000)) {
                Action.sacrifice();
            }

            // Manual Crunch Logic
            if (decGte(state.pointsLog, 308.25) && !state.activeChallenge) {
                if (!infinityReached) {
                    infinityReached = true;
                    simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] Infinity Reached!`);
                    console.log(`[Time: ${formatSimTime(state.totalGameTime)}] Infinity Reached!`);
                }
                if (!state.achievements.includes('ach_77')) {
                    state.achievements.push('ach_77');
                }

                let shouldCrunch = false;
                if (!state.isInfinityBroken) {
                    shouldCrunch = true;
                } else {
                    const gain = gameLogic.getInfGainLog();
                    if (state.infinityPointsLog.toString() === "-Infinity") {
                        if (decGte(gain, 0)) shouldCrunch = true;
                    } else if (decGt(gain, state.infinityPointsLog.add(0.3))) {
                        shouldCrunch = true;
                    } else if (Date.now() - state.lastCrunchTime >= 180000) { // 3 min maximum crunch run
                        shouldCrunch = true;
                    }
                }

                if (shouldCrunch) {
                    const gain = gameLogic.getInfGainLog();
                    state.infinityPointsLog = addLog(state.infinityPointsLog, gain);
                    gameLogic.applyReset('infinity', false, false);
                }
            }

            // Challenge Trigger Scheduler
            if (state.infinityCount >= 1 && !state.activeChallenge) {
                // Find first challenge we can run
                let nextCh = null;
                for (let i = 0; i < challengeAttemptQueue.length; i++) {
                    const item = challengeAttemptQueue[i];
                    const chStatus = challengeStatus[`${item.chId}_${item.lvl}`];
                    
                    if (chStatus.status === 'locked' || chStatus.status === 'failed') {
                        // We can run if:
                        // 1. Goal is <= 308.25 OR we have broken infinity
                        const goalLog = gameLogic.getChallengeGoalLog(item.chId);
                        if (goalLog <= 308.25 || state.isInfinityBroken) {
                            // Check game state requirements (IP / Infinity Count) to avoid running too early
                            const infCount = state.infinityCount;
                            const ipLog = state.infinityPointsLog.toNumber();
                            let canRun = true;
                            
                            const reqsMap = {
                                1: [{ ip: 0, inf: 1 }, { ip: 1, inf: 3 }, { ip: 2, inf: 5 }, { ip: 3, inf: 8 }, { ip: 4, inf: 12 }, { ip: 10, inf: 30 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                2: [{ ip: 1, inf: 3 }, { ip: 3.5, inf: 15 }, { ip: 8, inf: 20 }, { ip: 12, inf: 35 }, { ip: 18, inf: 50 }, { ip: 28, inf: 80 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                3: [{ ip: 1.5, inf: 5 }, { ip: 4.5, inf: 20 }, { ip: 8.0, inf: 35 }, { ip: 12.0, inf: 50 }, { ip: 16.0, inf: 80 }, { ip: 20.0, inf: 120 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                4: [{ ip: 2, inf: 10 }, { ip: 9.0, inf: 45 }, { ip: 12.0, inf: 60 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                5: [{ ip: 3, inf: 12 }, { ip: 5, inf: 20 }, { ip: 9, inf: 35 }, { ip: 14, inf: 55 }, { ip: 20, inf: 80 }, { ip: 28, inf: 120 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                6: [{ ip: 2, inf: 8 }, { ip: 5, inf: 20 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                7: [{ ip: 2, inf: 8 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                8: [{ ip: 2, inf: 8 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                9: [{ ip: 9.0, inf: 40 }, { ip: 13.0, inf: 60 }, { ip: 18, inf: 70 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }],
                                10: [{ ip: 7.0, inf: 30 }, { ip: 10, inf: 45 }, { ip: 18, inf: 75 }, { ip: 999, inf: 999 }, { ip: 999, inf: 999 }]
                            };
                            const reqList = reqsMap[item.chId];
                            const req = (reqList && reqList[item.lvl - 1]) ? reqList[item.lvl - 1] : { ip: 0, inf: 1 };
                            
                            if (infCount < req.inf || ipLog < req.ip) {
                                canRun = false;
                            }
                            if (goalLog > 308.25 && !state.isInfinityBroken) {
                                canRun = false;
                            }
                            
                            if (!canRun) continue;

                            // And if it's failed, only retry after some game time has passed (e.g. we accumulated more IP)
                            if (chStatus.status === 'failed' && (state.totalGameTime - chStatus.clearTime < 600)) {
                                continue;
                            }
                            nextCh = item;
                            break;
                        }
                    }
                }

                // If found next challenge, enter it!
                if (nextCh) {
                    const statusKey = `${nextCh.chId}_${nextCh.lvl}`;
                    challengeStatus[statusKey].status = 'attempting';
                    challengeStatus[statusKey].clearTime = state.totalGameTime; // last attempt timestamp
                    
                    state.activeChallenge = nextCh.chId;
                    gameLogic.applyReset('infinity', true, false);
                    activeChallengeTimer = 0;
                    
                    simLogs.push(`[Time: ${formatSimTime(state.totalGameTime)}] ENTERING Challenge IC ${nextCh.chId} Lv.${nextCh.lvl}`);
                    console.log(`[Time: ${formatSimTime(state.totalGameTime)}] ENTERING Challenge IC ${nextCh.chId} Lv.${nextCh.lvl}`);
                }
            }
        }

        // 5. Run standard autobuyers logic (mimics main.js tick)
        if (state.infinityCount >= 1) {
            gameLogic.runAutobuyers('max', Date.now());
        }

        // Print stats periodic
        if (state.totalGameTime >= nextLogTime) {
            nextLogTime += 3600 * 4; // every 4 hours
            console.log(`Simulated time: ${formatSimTime(state.totalGameTime)} | Rust: e${state.pointsLog.toNumber().toFixed(2)} | IP: e${state.infinityPointsLog.toNumber().toFixed(2)} | Prestige Count: ${state.prestigeCount} | Infinity Count: ${state.infinityCount}`);
        }
    }

    console.log("Simulation complete. Writing report...");
    generateReport(simLogs, benchmarkMilestones);
}

function formatSimTime(seconds) {
    if (seconds === null || seconds === undefined) return 'Unreached';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hrs}h ${mins}m ${secs}s`;
}

function generateReport(simLogs, benchmarkMilestones) {
    let milestoneTable = `| 到達目標 | 経過時間 (実時間) | 状態 |
| :--- | :---: | :---: |
`;
    for (const [key, bm] of Object.entries(benchmarkMilestones)) {
        const timeStr = bm.time !== null ? formatSimTime(bm.time) : '**未到達 (48h超過)**';
        const statusStr = bm.time !== null ? '✅ 達成' : '❌ 未達';
        milestoneTable += `| **${bm.label}** | ${timeStr} | ${statusStr} |\n`;
    }

    // Collect challenge summary
    let reportContent = `# QA Infinity Challenges & Progression Benchmark Report (2026-09-07)

本レポートは、**超次元・錆太郎 (内部バージョン: 0.1.6.09 / 公開: v0.1.6)** における新規開始（New Game）からの完全ヘッドレス自動進行シミュレーション結果を記録したものです。
クリーン・セパレーション・ポリシー（初回BCまでの聖域保護）、限界突破（BI）、IC 1〜10 の到達度、および結晶化解禁（e924.75 Rust）までの進行難易度カーブを検証しました。

## ⚙️ Simulation Parameters
- **Simulated Duration**: 最大 48 時間（ゲーム内実時間）
- **Simulation Time Step (dt)**: 0.5 秒
- **Click Speed (Pre-Prestige)**: 10 clicks/秒（序盤立ち上げ）、自動化解禁後はオートバイヤー・自動転生主体の標準効率進行
- **AI Decision Logic**: 自動次元購入、Tickspeed購入、通常・無限アップグレード自動購入、最適供犠、自動Crunch（Peakモード）、IC自動挑戦キュー（15分スタック検知で自動離脱）

---

## 📊 Key Milestones Benchmark Comparison

${milestoneTable}

---

## 🏆 Challenge Reachability Matrix

| Challenge | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 | Level 8 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
`;

    for (let chId = 1; chId <= 10; chId++) {
        let row = `| **IC ${chId}** | `;
        const maxLvl = chId <= 5 ? 8 : 5;
        for (let lvl = 1; lvl <= 8; lvl++) {
            if (lvl > maxLvl) {
                row += `N/A | `;
                continue;
            }
            const statusObj = challengeStatus[`${chId}_${lvl}`];
            if (statusObj.status === 'cleared') {
                row += `Clear (${formatSimTime(statusObj.clearTime)}) | `;
            } else if (statusObj.status === 'failed') {
                row += `Failed (Stall) | `;
            } else {
                row += `Locked / Unreachable | `;
            }
        }
        reportContent += row + "\n";
    }

    reportContent += `
## 🔍 Progression Bottlenecks & Audit Verdict

1. **初回BC到達 (1.79e308 Rust)**: 約11〜16時間の聖域設計が維持されているかを検証。
2. **限界突破 (1e6 IP) 到達**: 無限マイルストーンおよびオートバイヤーによる加速推移。
3. **初回結晶化 (5.74e924 Rust)**: e500付近での停滞状況および48時間以内の到達可否。

---

## 📜 Log of Key Simulation Milestones
\`\`\`text
${simLogs.join('\n')}
\`\`\`
`;

    // Make sure report dir exists
    const reportDir = path.join(__dirname, '../docs/past_logs/reports');
    fs.mkdirSync(reportDir, { recursive: true });
    fs.writeFileSync(path.join(reportDir, 'QA_CURRENT_PROGRESSION_REPORT_20260907.md'), reportContent, 'utf8');
    
    // Save JSON results for summary
    const jsonResult = {
        benchmarkMilestones,
        challengeStatus,
        simLogs
    };
    fs.writeFileSync(path.join(__dirname, 'qa_sub1_results.json'), JSON.stringify(jsonResult, null, 2), 'utf8');
    console.log("Report generated successfully at docs/past_logs/reports/QA_CURRENT_PROGRESSION_REPORT_20260907.md");
}

// Run simulation
runSimulation(48);
