/**
 * scratch/sim_step3_pacing.js
 * 
 * Step 3: 周回ペーシング（Run 1〜Run 6+）の実測・検証シミュレーター
 * 仕様書 docs/PROGRESSION_PACING_SPEC.md 第9.1項に基づく到達時間の測定
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Mock browser environment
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

const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

function getPreCrystallizationAchievements() {
    return [
        'rust_10', 'rust_100', 'rust_1000', 'all_10',
        't8_1', 'pre_100', 'inf_100', 'inf_1k',
        'ch_1_clr', 'broken_limit', 'reach_e1e5',
        'all_auto_on', 'offline_active', 'afk_1h', 'news_20', 'help_all',
        'no_click_pre', 'break_inf_act', 'ach_20', 'ach_40',
        'ach_61', 'ach_62', 'ach_65', 'ach_67', 'ach_68', 'ach_71', 'ach_72', 'ach_74',
        'ach_77', 'ach_78', 'ach_79', 'ach_80', 'ach_81', 'ach_86', 'ach_87', 'ach_88'
    ];
}

/**
 * Runごとのシミュレーション関数
 * @param {number} runNumber 周回番号 (2, 3, 4, 5, 6, ...)
 * @param {object} options 初期条件（所持CP, 習得研究, 結晶質量, 彫刻など）
 */
function simulateRun(runNumber, options = {}) {
    const newState = stateManager.createInitialState();
    window.state = newState;
    global.state = newState;
    state = newState;
    state.version = "0.1.7.00";

    // 永続要素（Tier 3）の初期化
    state.achievements = getPreCrystallizationAchievements();
    if (runNumber >= 4) {
        state.achievements.push('ach_89', 'ach_93', 'ach_94', 'ach_95');
    }

    // 周回ごとのデフォルト設定（未指定時の自動プロファイル）
    if (runNumber === 2) {
        if (!options.crystalMass) options.crystalMass = { goethite: 0.5 };
        if (!options.studies) options.studies = [2];
        if (options.cp === undefined) options.cp = 1;
        if (!options.rawCrystallon) options.rawCrystallon = 12;
    } else if (runNumber === 3) {
        if (!options.crystalMass) options.crystalMass = { goethite: 40.0 };
        if (!options.studies) options.studies = [1, 2];
        if (options.cp === undefined) options.cp = 4;
        if (!options.rawCrystallon) options.rawCrystallon = 15;
        if (!options.sculptures) options.sculptures = ['sc_scraper'];
        if (!options.exhibitionSlots) options.exhibitionSlots = ['sc_scraper'];
    } else if (runNumber === 4) {
        if (!options.crystalMass) options.crystalMass = { goethite: 60.0 };
        if (!options.studies) options.studies = [1, 2, 3];
        if (options.cp === undefined) options.cp = 7;
        if (!options.rawCrystallon) options.rawCrystallon = 20;
        if (!options.sculptures) options.sculptures = ['sc_scraper', 'sc_precision_chisel'];
        if (!options.exhibitionSlots) options.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel'];
    } else if (runNumber === 5) {
        if (!options.crystalMass) options.crystalMass = { goethite: 150.0 };
        if (!options.studies) options.studies = [1, 2, 3, 4, 51];
        if (options.cp === undefined) options.cp = 10;
        if (!options.rawCrystallon) options.rawCrystallon = 25;
        if (!options.sculptures) options.sculptures = ['sc_scraper', 'sc_precision_chisel', 'sc_void_caliper'];
        if (!options.exhibitionSlots) options.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel', 'sc_void_caliper'];
    } else if (runNumber >= 6) {
        if (!options.crystalMass) options.crystalMass = { goethite: 500.0, hematite: 50.0 };
        if (!options.studies) options.studies = [1, 2, 3, 4, 51, 52];
        if (options.cp === undefined) options.cp = 25;
        if (!options.rawCrystallon) options.rawCrystallon = 50;
        if (!options.sculptures) options.sculptures = ['sc_scraper', 'sc_precision_chisel', 'sc_void_caliper'];
        if (!options.exhibitionSlots) options.exhibitionSlots = ['sc_scraper', 'sc_precision_chisel', 'sc_void_caliper'];
        state.trialLevels = { 1: 1 }; // CT1 クリア
    }

    // 結晶化回数 & マイルストーン
    state.crystallizationCount = runNumber - 1;
    state.crystalPoints = options.cp || 0;
    state.rawCrystallon = options.rawCrystallon || 12;
    state.crystalMass = Object.assign({ goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 }, options.crystalMass || {});
    state.unlockedStudies = [...(options.studies || [])];
    state.unlockedSculptures = [...(options.sculptures || [])];
    state.exhibitionSlots = [...(options.exhibitionSlots || [])];

    // 次元初期化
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

    // 結晶化リセットの適用（実ゲームコードと同じ）
    Action.applyCrystallizationReset(925.0);

    // 周回ごとの永続結晶質量・研究・彫刻・CMを再適用
    state.crystalMass = Object.assign({ goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 }, options.crystalMass || {});
    state.unlockedStudies = [...(options.studies || [])];
    state.unlockedSculptures = [...(options.sculptures || [])];
    state.exhibitionSlots = [...(options.exhibitionSlots || [])];
    state.rawCrystallon = options.rawCrystallon || 12;

    // CM（結晶化マイルストーン）の付与
    state.crystalMilestones = [];
    const totalMass = Object.values(state.crystalMass).reduce((a, b) => a + b, 0);
    GAME_DATA.crystalMilestones.forEach(cm => {
        if (state.crystallizationCount >= cm.goalCrystCount || totalMass >= cm.goalMass) {
            state.crystalMilestones.push(cm.id);
        }
    });

    // CM3所持時は通常アップグレードを全所持状態にする
    if (state.crystalMilestones.includes('cryst_mile_3')) {
        state.upgrades = GAME_DATA.upgrades.map(u => u.id);
    }
    // CM7所持時は無限アップグレードを全所持状態にする
    if (state.crystalMilestones.includes('cryst_mile_7')) {
        state.infinityUpgrades = GAME_DATA.infinityUpgrades.map(u => u.id);
    }
    // CM5所持時は IC 1〜4 を Lv.5 クリア済みにする
    if (state.crystalMilestones.includes('cryst_mile_5')) {
        if (!state.challengeLevels) state.challengeLevels = {};
        if (!state.challengeMaxLevels) state.challengeMaxLevels = {};
        if (!state.challengesCompleted) state.challengesCompleted = {};
        for (let icId = 1; icId <= 4; icId++) {
            state.challengeLevels[icId] = 5;
            state.challengeMaxLevels[icId] = 5;
            state.challengesCompleted[icId] = true;
        }
    }

    // 初回Rust & 初手購入
    if (state.infinityMilestones && state.infinityMilestones.includes('inf_mile_4')) {
        state.pointsLog = new Decimal(10);
        Shop.buyDimension(0, 'max');
    } else {
        // 自力登頂: 初回クリック/手動購入で D0 を購入 (10 Rust)
        state.pointsLog = new Decimal(1.5);
        Shop.buyDimension(0, '1');
    }

    // リアクター環境の初期設定 (Goethite 最適: T=30, H=92.5, pH=6.0, aeration=+50)
    state.reactorSettings = {
        phase: 'goethite',
        temperature: 30,
        humidity: 92.5,
        ph: 6.0,
        aeration: 50
    };

    let simTime = 0;
    const maxSimTime = options.maxTime || 172800; // 最長48時間 (172800s)
    let dt = 1.0;
    let lastCrunchCheck = 0;
    let lastAutobuyerCheck = 0;
    let lastSacrificeCheck = 0;

    // オートバイヤー間隔の設定
    const hasCM2 = state.crystalMilestones.includes('cryst_mile_2');
    const hasCM3 = state.crystalMilestones.includes('cryst_mile_3');
    const hasCM4 = state.crystalMilestones.includes('cryst_mile_4');
    const hasCM5 = state.crystalMilestones.includes('cryst_mile_5');
    const autobuyerInterval = hasCM4 ? 0 : (hasCM2 ? 0.25 : 0.5);

    const origDateNow = Date.now;
    try {
    while (simTime < maxSimTime) {
        simTime += dt;
        const virtualNow = state.startTime + Math.floor(simTime * 1000);
        Date.now = () => virtualNow;

        // 1. リアクターチック（結晶成長 & ハーモニックエネルギー蓄積）
        gameLogic.tickCrystallization(dt);
        if (state.reactorSupersaturation >= 100.0 && typeof Action.triggerCrystalSurge === 'function') {
            Action.triggerCrystalSurge();
        }

        // 2. CM1 による PP 自動獲得 (毎秒 10%)
        if (state.crystalMilestones.includes('cryst_mile_1')) {
            const currentGainLog = Calc.getPrestigeGainLog();
            if (decGte(currentGainLog, 0)) {
                const autoGainLog = Decimal.add(currentGainLog, Math.log10(0.10 * dt));
                state.prestigePointsLog = addLog(state.prestigePointsLog, autoGainLog);
            }
        }

        // 3. 通常生産
        gameLogic.produce(dt);

        // 4. 購入処理（結晶化経験者はオートバイヤー常時稼働）
        let canBuy = false;
        if (hasCM4 || (simTime - lastAutobuyerCheck >= autobuyerInterval)) {
            canBuy = true;
            lastAutobuyerCheck = simTime;
        }

        if (canBuy) {
            // 次元・チックの購入
            for (let i = 7; i >= 0; i--) Shop.buyDimension(i, hasCM4 ? 'max' : 10);
            Shop.buyTick(hasCM4 ? 'max' : 10);

            // 通常アップグレードの購入
            GAME_DATA.upgrades.forEach(u => {
                Shop.buyUpgrade(u, 'upg', 'pointsLog');
            });
        }

        // 4.5. マイルストーン更新チェック
        if (typeof Challenge !== 'undefined') {
            if (Challenge.checkPrestigeMilestones) Challenge.checkPrestigeMilestones();
            if (Challenge.checkInfinityMilestones) Challenge.checkInfinityMilestones();
        }

        // 5. 転生判定 (自力転生：序盤のみ、PPが現在より大幅に増える場合)
        const pGain = Calc.getPrestigeGainLog();
        if (decGte(pGain, 0)) {
            let shouldP = false;
            if (state.prestigePointsLog.toString() === "-Infinity") {
                shouldP = true;
            } else if (decLt(state.pointsLog, 50) && decGt(pGain, state.prestigePointsLog.add(1.0))) {
                shouldP = true;
            }
            if (shouldP) {
                state.prestigePointsLog = addLog(state.prestigePointsLog, pGain);
                Action.applyReset('prestige', false, false, virtualNow);
            }
        }

        // 6. チャレンジクリア判定 (挑戦中の場合)
        if (state.activeChallenge) {
            const chId = state.activeChallenge;
            const ch = GAME_DATA.challenges.find(c => c.id === chId);
            if (ch) {
                const goalLog = Calc.getChallengeGoalLog(chId);
                const currentLvl = (state.challengeLevels && state.challengeLevels[chId]) || 0;
                if (decGte(state.pointsLog, goalLog - 1e-12)) {
                    if (options.verbose) {
                        const sac = (state.sacrificeMultiplierLog && state.sacrificeMultiplierLog.toNumber) ? state.sacrificeMultiplierLog.toNumber() : Number(state.sacrificeMultiplierLog || 0);
                        console.log(`[t=${simTime.toFixed(0)}s] 🏆 IC${chId} Lv.${currentLvl + 1} Cleared! (Reached P=${state.pointsLog.toFixed(1)} / goal=${goalLog.toFixed(1)}, sac=10^${sac.toFixed(1)}, IP=${state.infinityPointsLog.toFixed(1)})`);
                    }
                    if (!state.challengeLevels) state.challengeLevels = {};
                    state.challengeLevels[chId] = currentLvl + 1;
                    if (!state.challengeMaxLevels) state.challengeMaxLevels = {};
                    state.challengeMaxLevels[chId] = Math.max(state.challengeMaxLevels[chId] || 0, state.challengeLevels[chId]);
                    state.challengesCompleted[chId] = true;
                    state.activeChallenge = null;
                    if (state.failedChallenges) delete state.failedChallenges[chId];
                    Action.applyReset('infinity', true, false, virtualNow);
                } else if (virtualNow - (state.challengeStartTime || virtualNow) > 30000) {
                    // 30秒でクリアできなければ諦めて通常へ戻る（1時間再挑戦しない）
                    if (!state.failedChallenges) state.failedChallenges = {};
                    state.failedChallenges[chId] = virtualNow + 3600000;
                    Action.exitChallenge(true);
                    if (options.verbose) {
                        console.log(`[t=${simTime.toFixed(0)}s] ⚠️ IC${chId} aborted (timeout, cooldown 1h)`);
                    }
                }
            }
        }
        if (state.activeChallenge && options.verbose) {
            console.log(`  [IC${state.activeChallenge} t=${simTime}s] P=${state.pointsLog.toFixed(2)}, D0_cnt=${state.dimensions[0].countLog.toFixed(2)}, D0_mult=${Calc.getDimMultLog(0).toFixed(2)}, D7_cnt=${state.dimensions[7].countLog.toFixed(2)}, D7_mult=${Calc.getDimMultLog(7).toFixed(2)}`);
        }
        // 7. 供犠 (Sacrifice) 判定 (D7所持時にD0を消費してD7倍率を跳ね上げる)
        if (state.dimensions && state.dimensions[7] && decGt(state.dimensions[7].countLog, 0) && decGt(state.dimensions[0].countLog, 10)) {
            const hasAutoSac = (typeof Calc !== 'undefined' && typeof Calc.getChallengeReward === 'function') && Calc.getChallengeReward(8) === 'auto';
            const factor = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
            const nextSac = Decimal.mul(state.dimensions[0].countLog, factor);
            const currentSac = state.sacrificeMultiplierLog || new Decimal(0);
            
            let shouldSac = false;
            if (hasAutoSac) {
                // 自動供犠バイヤー: 毎秒判定、わずかでも倍率が伸びれば実行
                if (decGt(nextSac, currentSac.add(0.2))) shouldSac = true;
            } else {
                // 手動供犠: 最低30秒経過かつ倍率が大きく（1.0 log10 = 10倍以上）伸びる場合のみ
                if (simTime - lastSacrificeCheck >= 30 && decGt(nextSac, currentSac.add(1.0))) {
                    shouldSac = true;
                }
            }

            if (shouldSac) {
                Action.sacrifice();
                lastSacrificeCheck = simTime;
                if (options.verbose && simTime % 300 === 0) {
                    console.log(`[t=${simTime.toFixed(0)}s] 🩸 Sacrifice executed! SacMult = 10^${nextSac.toFixed(1)} (Auto: ${hasAutoSac})`);
                }
            }
        }

        // 7.5. プレステージ (Prestige) 判定
        if (!state.activeChallenge && decLt(state.pointsLog, 300)) {
            const pGain = Calc.getPrestigeGainLog();
            if (decGte(pGain, 0)) {
                let shouldP = false;
                if (state.prestigePointsLog.toString() === "-Infinity" || decLt(state.prestigePointsLog, 0)) {
                    shouldP = true;
                } else if (decGt(pGain, state.prestigePointsLog.add(0.3))) {
                    shouldP = true;
                } else if (state.prestigeCount < 200 && (virtualNow - (state.lastPrestigeTime || 0) >= 10000) && decGte(pGain, Decimal.sub(state.prestigePointsLog, 0.5))) {
                    shouldP = true;
                }

                if (shouldP) {
                    state.prestigePointsLog = addLog(state.prestigePointsLog, pGain);
                    Action.applyReset('prestige', false, false, virtualNow);
                }
            }
        }

        // 8. ビッグクランチ (BC) 判定
        if (decGte(state.pointsLog, 308.25) && !state.activeChallenge) {
            const iGain = Calc.getInfGainLog();
            let shouldC = false;
            if (!state.isInfinityBroken) {
                // 未限界突破時は 308.25 到達で即クランチ
                shouldC = true;
            } else {
                // 限界突破後:
                // Rust が 350 を超えて伸びている時は、e924.75 への登頂プッシュ
                const isPushingRust = decGt(state.pointsLog, 350);
                const elapsedCrunch = virtualNow - state.lastCrunchTime;

                if (!isPushingRust) {
                    if (state.infinityPointsLog.toString() === "-Infinity") {
                        shouldC = true;
                    } else if (decGt(iGain, state.infinityPointsLog.add(0.2))) {
                        shouldC = true;
                    } else if (elapsedCrunch >= 30000 && decGte(iGain, state.infinityPointsLog.sub(0.3))) {
                        shouldC = true;
                    }
                } else {
                    // 登頂プッシュ中: IP が 0.3 log10 (約2倍) 以上増える場合、
                    // または 300秒以上経過して IP が増える場合はクランチして上位無限強化を取得
                    if (decGt(iGain, state.infinityPointsLog.add(0.3))) {
                        shouldC = true;
                    } else if (elapsedCrunch >= 300000 && decGt(iGain, state.infinityPointsLog)) {
                        shouldC = true;
                    }
                }
            }
            if (shouldC && decGte(iGain, 0)) {
                state.infinityPointsLog = addLog(state.infinityPointsLog, iGain);
                Action.applyReset('infinity', false, false, virtualNow);
            }
        }

        // 9. チャレンジ挑戦判定 (初回BC後、通常時に未クリアICがあれば挑戦)
        if (state.infinityCount >= 1 && !state.activeChallenge && (virtualNow - state.lastCrunchTime >= 5000)) {
            // IC 1〜10 の順で未クリアのものを探す
            for (let ic = 1; ic <= 10; ic++) {
                const ch = GAME_DATA.challenges.find(c => c.id === ic);
                const maxLvl = ch ? ch.goalLogs.length : 5;
                const lvl = (state.challengeLevels && state.challengeLevels[ic]) || 0;
                const isFailedCooldown = state.failedChallenges && state.failedChallenges[ic] && (virtualNow < state.failedChallenges[ic]);
                const targetGoal = ch ? ch.goalLogs[lvl] : 308.25;

                // 登頂プッシュ中 (P > 350) は、即クリア可能な目標 (<= 308.25) のICのみ挑戦を許可
                const isPushing = state.isInfinityBroken && decGt(state.pointsLog, 350);
                if (isPushing && targetGoal > 308.25) {
                    continue;
                }

                if (lvl < maxLvl && !Action.isChallengeOnCooldown(ic, virtualNow) && !isFailedCooldown) {
                    Action.startChallenge(ic);
                    if (options.verbose) {
                        console.log(`[t=${simTime.toFixed(0)}s] ⚔️ Starting IC${ic} (Current Lv.${lvl}/${maxLvl}) - After start: P=${state.pointsLog.toFixed(1)}, D0=${state.dimensions[0].countLog.toFixed(1)}`);
                    }
                    break;
                }
            }
        }

        // 10. 無限アップグレード & 限界突破 (Break Infinity)
        if (state.infinityCount >= 1) {
            const biCost = Action.getBreakInfinityCostLog();
            if (!state.isInfinityBroken && decGte(state.infinityPointsLog, biCost)) {
                Action.breakInfinity();
                brokeInf = true;
                if (options.verbose) console.log(`[t=${simTime.toFixed(0)}s] 🌌 INFINITY BROKEN!`);
            }
            GAME_DATA.infinityUpgrades.forEach(u => {
                // 未限界突破時は Break Infinity 資金(5e5 IP)を温存
                if (!state.isInfinityBroken && u.cost >= 1e5) return;
                Shop.buyUpgrade(u, 'inf', 'infinityPointsLog');
            });
        }

        // 目標到達判定 (e924.75 Rust 通常空間)
        if (decGte(state.pointsLog, 924.75) && !state.activeChallenge && !state.activeCrystalTrial) {
            return {
                cleared: true,
                time: simTime,
                pointsLog: state.pointsLog.toNumber(),
                crystalMass: { ...state.crystalMass },
                prestigeCount: state.prestigeCount,
                infinityCount: state.infinityCount
            };
        }

        if (options.verbose && (simTime <= 60 || Math.floor(simTime) % (options.logInterval || 1800) < dt)) {
            const gMass = state.crystalMass ? state.crystalMass.goethite.toFixed(2) : '0';
            const sac = (state.sacrificeMultiplierLog && state.sacrificeMultiplierLog.toNumber) ? state.sacrificeMultiplierLog.toNumber() : Number(state.sacrificeMultiplierLog || 0);
            console.log(`[t=${simTime.toFixed(0)}s (${(simTime/3600).toFixed(1)}h)] P=${state.pointsLog.toFixed(1)} | mass=${gMass}g (raw=${(state.rawCrystallon||0).toFixed(1)}) | sac=10^${sac.toFixed(1)} | IP=${state.infinityPointsLog.toFixed(1)} | D0=${state.dimensions[0].countLog.toFixed(1)} | D7=${state.dimensions[7].countLog.toFixed(1)}`);
        }

        // シミュレーション高速化のための動的 dt 調整
        // 挑戦中やBreak前は dt=1.0、定常状態は dt=5.0
        if (!state.isInfinityBroken || state.activeChallenge) {
            dt = 1.0;
        } else {
            dt = 5.0;
        }
    }
    } finally {
        Date.now = origDateNow;
    }

    return {
        cleared: false,
        time: simTime,
        pointsLog: state.pointsLog.toNumber(),
        crystalMass: { ...state.crystalMass },
        prestigeCount: state.prestigeCount,
        infinityCount: state.infinityCount
    };
}

if (typeof module !== 'undefined') {
    module.exports = {
        simulateRun,
        getPreCrystallizationAchievements,
        state: global.state,
        Calc: global.Calc,
        Action: global.Action,
        gameLogic: global.gameLogic,
        Decimal: global.Decimal
    };
}

if (require.main === module) {
console.log("================================================================================");
console.log("🚀 STEP 3 PACING SIMULATION: RUNS 2 TO 6+ BENCHMARK");
console.log("================================================================================\n");

// --- Run 2 Benchmark ---
console.log("--- Testing Run 2 (Goal: ~24h / ~86,400s) ---");
console.log("Condition: 1st cryst reset, 1 CP (Study 1), initial Goethite ~0.5g, CM1 (10%/s PP), rawCrystallon 12");
const resRun2 = simulateRun(2, {
    cp: 0, // 1 CP spent on Study 1
    studies: [1],
    crystalMass: { goethite: 0.5, hematite: 0, magnetite: 0, akaganeite: 0 },
    rawCrystallon: 12,
    maxTime: 86400,
    verbose: true,
    logInterval: 1800
});
console.log(`Run 2 Result: Cleared? ${resRun2.cleared} | Time: ${resRun2.time.toFixed(1)}s (${(resRun2.time / 3600).toFixed(2)}h) | PointsLog: ${resRun2.pointsLog.toFixed(2)}`);

/*
// --- Run 3 Benchmark ---
console.log("\n--- Testing Run 3 (Goal: ~3〜6h / ~10,000〜20,000s) ---");
console.log("Condition: 2nd cryst reset, Study 1+2, initial mass ~30g, CM1+CM2 (Auto 50% cut)");
const resRun3 = simulateRun(3, {
    cp: 0,
    studies: [1, 2],
    crystalMass: { goethite: 30, hematite: 10, magnetite: 10, akaganeite: 0 },
    rawCrystallon: 5,
    maxTime: 300
});
console.log(`Run 3 Result: Cleared? ${resRun3.cleared} | Time: ${resRun3.time.toFixed(1)}s (${(resRun3.time / 3600).toFixed(2)}h) | PointsLog: ${resRun3.pointsLog.toFixed(2)}`);

// --- Run 4-5 Benchmark ---
console.log("\n--- Testing Run 4 (Goal: ~1h / ~3,600s) ---");
console.log("Condition: 3rd cryst reset, Study 1,2,3, initial mass ~150g, CM1+CM2+CM3 (Keep Normal Upgrades)");
const resRun4 = simulateRun(4, {
    cp: 0,
    studies: [1, 2, 3],
    crystalMass: { goethite: 80, hematite: 40, magnetite: 30, akaganeite: 0 },
    rawCrystallon: 15,
    maxTime: 300
});
console.log(`Run 4 Result: Cleared? ${resRun4.cleared} | Time: ${resRun4.time.toFixed(1)}s (${(resRun4.time / 60).toFixed(1)} min) | PointsLog: ${resRun4.pointsLog.toFixed(2)}`);

// --- Run 6+ Benchmark ---
console.log("\n--- Testing Run 6+ (Goal: 数分〜数十秒 / ~60〜300s) ---");
console.log("Condition: 5th cryst reset, Study 1,2,3,4,51, mass ~500g, CM1〜CM4 (0ms Auto)");
const resRun6 = simulateRun(6, {
    cp: 0,
    studies: [1, 2, 3, 4, 51],
    crystalMass: { goethite: 300, hematite: 150, magnetite: 100, akaganeite: 0 },
    rawCrystallon: 50,
    maxTime: 300
});
console.log(`Run 6+ Result: Cleared? ${resRun6.cleared} | Time: ${resRun6.time.toFixed(1)}s (${(resRun6.time / 60).toFixed(1)} min) | PointsLog: ${resRun6.pointsLog.toFixed(2)}`);
*/
}
