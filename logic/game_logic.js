/**
 * 超次元・錆び落とし職人・錆太郎 - game_logic.js (Modular Edition v2)
 */

(function(window) {
    // --- 内部定数 ---
    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
    const DIMENSION_COST_MULTIPLIERS = [15, 150, 1500, 1.5e4, 2e5, 2e6, 2e8, 2e10];
    const NUMBER_LIMIT_LOG = 308.25; 

    // 安全数値パースヘルパー (NaN をガードし、デフォルト値を返す)
    function safeParseFloat(val, def = 1) {
        let parsed = parseFloat(val);
        if (isNaN(parsed) || !isFinite(parsed)) return def;
        return parsed;
    }

    const Calc = window.Calc;


    // ==========================================
    // 2. リセット・アクションサブモジュール (Action)
    // ==========================================
    const Action = {
        sacrifice: function() {
            const factor = state.upgrades.includes('bi_rust_upg_4') ? 0.22 : 0.2;
            const nextSac = (decGt(state.dimensions[0].countLog, -Infinity)) ? Decimal.mul(state.dimensions[0].countLog, factor) : new Decimal(0);
            if (decGt(nextSac, state.sacrificeMultiplierLog)) {
                state.sacrificeMultiplierLog = nextSac;
                if (typeof window !== 'undefined' && window.Action && typeof window.Action.applyReset === 'function') {
                    window.Action.applyReset('sacrifice');
                } else if (typeof Challenge !== 'undefined' && typeof Challenge.applyReset === 'function') {
                    Challenge.applyReset('sacrifice');
                } else if (typeof Action !== 'undefined' && typeof Action.applyReset === 'function') {
                    Action.applyReset('sacrifice');
                } else if (typeof gameLogic !== 'undefined' && typeof gameLogic.applyReset === 'function') {
                    gameLogic.applyReset('sacrifice');
                }
                return true;
            }
            return false;
        },

        getBreakInfinityCostLog: function() {
            let costLog = new Decimal(6); // 1.00e6 IP
            if (Calc.hasInfinityMilestone('inf_mile_50')) costLog = costLog.add(Math.log10(0.5));
            return costLog;
        },

        breakInfinity: function() {
            if (state.isInfinityBroken) return false;
            const costLog = this.getBreakInfinityCostLog();
            if (decGte(state.infinityPointsLog, costLog)) {
                state.infinityPointsLog = subLog(state.infinityPointsLog, costLog);
                state.isInfinityBroken = true;
                if (window.uiManager?.showToast) uiManager.showToast({ name: '限界突破', icon: '🌌', desc: '数値の壁を越え、無限の先へ。', effect: '1.79e308 の制限を解除' });
                return true;
            }
            return false;
        },

        getBreakEternityCostLog: function() { return new Decimal(1); },

        breakEternity: function() {
            if (state.isEternityBroken) return false;
            const costLog = this.getBreakEternityCostLog();
            if (decGte(state.eternityPointsLog, costLog)) {
                state.eternityPointsLog = subLog(state.eternityPointsLog, costLog);
                state.isEternityBroken = true;
                if (window.uiManager?.showToast) uiManager.showToast({ name: '永久限界突破', icon: '💎', desc: '永遠の理すらも書き換える。', effect: 'EP獲得量がIPに応じて増加' });
                return true;
            }
            return false;
        }
    };

    // ==========================================
    // 3. 購入サブモジュール (Shop)
    // ==========================================
    const Shop = {
        getAffordable: function(id, buyQuantity) {
            const d = state.dimensions[id];
            if (!d || (decGte(d.costLog, NUMBER_LIMIT_LOG) && !state.isInfinityBroken)) return 0;
            if (state.activeChallenge === 3 && id > 3) return 0; if (state.activeChallenge === 4 && id > 0) return 0; if (state.activeChallenge === 9 && id < 7) return 0;
            if (state.activeChallenge === 10 && id % 2 !== 0 && ((state.challengeLevels && state.challengeLevels[10]) || 0) >= 5) return 0;
            let mult = DIMENSION_COST_MULTIPLIERS[id];
            if (state.upgrades.includes('eff_invest')) mult = Math.pow(mult, 0.9);
            if (state.upgrades.includes('rusty_gear')) mult = Math.pow(mult, 0.95);
            if (id === 0 && state.achievements.includes('t1_100')) mult = Math.pow(mult, 0.9);
            if (state.activeChallenge === 5) mult = Math.pow(mult, 2.0); 
            if (state.activeChallenge === 9) {
                const power = ((state.challengeLevels && state.challengeLevels[9]) || 0) >= 5 ? 3.0 : 2.0;
                mult = Math.pow(mult, power);
            } 
            const ic5Reward = Calc.getChallengeReward(5);
            if (Calc.isPostBC() && typeof ic5Reward === 'number') mult = Math.pow(mult, ic5Reward);
            let m = Math.log10(mult);
            if (state.upgrades.includes('bi_rust_upg_2')) m *= 0.95;
            if (decLt(state.pointsLog, Decimal.sub(d.costLog, 1e-12))) return 0;
            const logSum = safeLog10AddOffset(Decimal.sub(state.pointsLog, d.costLog), Math.pow(10, m) - 1, 1);
            let maxN = Decimal.div(logSum, m).floor().toNumber();
            if (!state.isInfinityBroken) maxN = Math.min(maxN, Math.floor((NUMBER_LIMIT_LOG - Decimal.fromValue_noAlloc(d.costLog).toNumber() + 1e-12) / m) + 1);
            maxN = Math.max(1, maxN);
            if (buyQuantity === 'max') return maxN;

            let targetQty = 1;
            if (typeof buyQuantity === 'number') targetQty = Math.max(0, Math.floor(buyQuantity));
            else targetQty = parseInt(buyQuantity, 10) || 1;

            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_gear')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_gear') : 1.0;
                targetQty = Math.round(targetQty * (2 * pMult));
            }
            return Math.min(maxN, Math.max(0, targetQty));
        },

        getTickAffordable: function(buyQuantity) {
            const cL = state.tickCostLog;
            if ((decGte(cL, NUMBER_LIMIT_LOG) && !state.isInfinityBroken) || state.activeChallenge === 1) return 0;
            let mult = 10; if (state.upgrades.includes('eff_invest')) mult = 8; if (state.upgrades.includes('rusty_gear')) mult = 7;
            const ic5Reward = Calc.getChallengeReward(5);
            if (Calc.isPostBC() && typeof ic5Reward === 'number') mult = Math.pow(mult, ic5Reward);
            let m = Math.log10(mult);
            if (state.upgrades.includes('bi_rust_upg_2')) m *= 0.95;
            if (decLt(state.pointsLog, Decimal.sub(cL, 1e-12))) return 0;
            if (buyQuantity === '1') return 1;
            const logSum = safeLog10AddOffset(Decimal.sub(state.pointsLog, cL), Math.pow(10, m) - 1, 1);
            let n = Decimal.div(logSum, m).floor().toNumber();
            if (buyQuantity === '10') n = Math.min(n, 10);
            if (!state.isInfinityBroken) n = Math.min(n, Math.floor((NUMBER_LIMIT_LOG - Decimal.fromValue_noAlloc(cL).toNumber() + 1e-12) / m) + 1);
            return Math.max(0, n);
        },

        getTickBuyCostLog: function(n) {
            if (n <= 0) return new Decimal(-Infinity);
            let mult = 10; if (state.upgrades.includes('eff_invest')) mult = 8; if (state.upgrades.includes('rusty_gear')) mult = 7;
            const ic5Reward = Calc.getChallengeReward(5);
            if (Calc.isPostBC() && typeof ic5Reward === 'number') mult = Math.pow(mult, ic5Reward);
            let m = Math.log10(mult);
            if (state.upgrades.includes('bi_rust_upg_2')) m *= 0.95;
            const nm = n * m;
            return Decimal.add(state.tickCostLog, (nm > 16 ? nm - Math.log10(Math.pow(10, m) - 1) : Math.log10((Math.pow(10, nm) - 1) / (Math.pow(10, m) - 1))));
        },

        getBuyCostLog: function(id, n) {
            if (n <= 0) return new Decimal(-Infinity);
            const d = state.dimensions[id];
            let mult = DIMENSION_COST_MULTIPLIERS[id];
            if (state.upgrades.includes('eff_invest')) mult = Math.pow(mult, 0.9);
            if (state.upgrades.includes('rusty_gear')) mult = Math.pow(mult, 0.95);
            if (id === 0 && state.achievements.includes('t1_100')) mult = Math.pow(mult, 0.9);
            if (state.activeChallenge === 5) mult = Math.pow(mult, 2.0);
            if (state.activeChallenge === 9) {
                const power = ((state.challengeLevels && state.challengeLevels[9]) || 0) >= 5 ? 3.0 : 2.0;
                mult = Math.pow(mult, power);
            }
            const ic5Reward = Calc.getChallengeReward(5);
            if (Calc.isPostBC() && typeof ic5Reward === 'number') mult = Math.pow(mult, ic5Reward);
            let m = Math.log10(mult);
            if (state.upgrades.includes('bi_rust_upg_2')) m *= 0.95;
            const nm = n * m;
            let tL = Decimal.add(d.costLog, (nm > 16 ? nm - Math.log10(Math.pow(10, m) - 1) : Math.log10((Math.pow(10, nm) - 1) / (Math.pow(10, m) - 1))));
            if (state.upgrades.includes('bulk_dist') && n >= 10) tL = tL.sub(Math.log10(1.11));
            if (state.eternalUpgrades.includes('rust_cau')) tL = tL.sub(safeLog10AddOffset(state.infinityPointsLog, 0.1, 1));
            return tL;
        },

        buyDimension: function(id, buyQuantity) {
            if (typeof Calc !== 'undefined' && typeof Calc.canBuyDimension === 'function' && !Calc.canBuyDimension(id)) return;
            const d = state.dimensions[id];
            if (!d || decLt(state.pointsLog, Decimal.sub(d.costLog, 1e-12))) return;
            const n = this.getAffordable(id, buyQuantity);
            if (n <= 0) return;
            const cL = this.getBuyCostLog(id, n);
            if (decLt(state.pointsLog, Decimal.sub(cL, 1e-12))) return;
            state.pointsLog = subLog(state.pointsLog, cL);
            if (typeof Calc !== 'undefined' && typeof Calc.syncTrialRawPoints === 'function') Calc.syncTrialRawPoints();
            state.dimensions[id].bought += n; state.dimensions[id].countLog = addLog(state.dimensions[id].countLog, Math.log10(n));
            let mult = DIMENSION_COST_MULTIPLIERS[id];
            if (state.upgrades.includes('eff_invest')) mult = Math.pow(mult, 0.9);
            if (state.upgrades.includes('rusty_gear')) mult = Math.pow(mult, 0.95);
            if (id === 0 && state.achievements.includes('t1_100')) mult = Math.pow(mult, 0.9);
            if (state.activeChallenge === 5) mult = Math.pow(mult, 2.0);
            if (state.activeChallenge === 9) {
                const power = ((state.challengeLevels && state.challengeLevels[9]) || 0) >= 5 ? 3.0 : 2.0;
                mult = Math.pow(mult, power);
            }
            const ic5Reward = Calc.getChallengeReward(5);
            if (Calc.isPostBC() && typeof ic5Reward === 'number') mult = Math.pow(mult, ic5Reward);
            let m = Math.log10(mult);
            if (state.upgrades.includes('bi_rust_upg_2')) m *= 0.95;
            state.dimensions[id].costLog = Decimal.add(state.dimensions[id].costLog, Decimal.mul(m, n));
        },

        buyTick: function(buyQuantity) {
            const cL_base = state.tickCostLog;
            if (decLt(state.pointsLog, Decimal.sub(cL_base, 1e-12))) return;
            const n = this.getTickAffordable(buyQuantity);
            const actualN = Math.min(n, (buyQuantity === 'max' ? n : (buyQuantity === '10' ? 10 : 1)));
            if (actualN <= 0) return;
            const cL = this.getTickBuyCostLog(actualN);
            if (decLt(state.pointsLog, Decimal.sub(cL, 1e-12))) return;
            state.pointsLog = subLog(state.pointsLog, cL);
            if (typeof Calc !== 'undefined' && typeof Calc.syncTrialRawPoints === 'function') Calc.syncTrialRawPoints();
            state.tickReductionCount += actualN;
            let mult = 10; if (state.upgrades.includes('eff_invest')) mult = 8; if (state.upgrades.includes('rusty_gear')) mult = 7;
            const ic5Reward = Calc.getChallengeReward(5);
            if (Calc.isPostBC() && typeof ic5Reward === 'number') mult = Math.pow(mult, ic5Reward);
            let m = Math.log10(mult);
            if (state.upgrades.includes('bi_rust_upg_2')) m *= 0.95;
            state.tickCostLog = Decimal.add(state.tickCostLog, Decimal.mul(m, actualN));
        },

        buyUpgrade: function(u, prefix, pointsKey) {
            let costLog = Calc.getUpgradeCostLog(u, prefix);
            let arr = prefix.includes('inf') ? state.infinityUpgrades : (prefix.includes('et') ? state.eternalUpgrades : state.upgrades);
            
            if (decGte(state[pointsKey], Decimal.sub(costLog, 1e-12)) && !arr.includes(u.id)) {
                state[pointsKey] = subLog(state[pointsKey], costLog);
                if (pointsKey === 'pointsLog' && typeof Calc !== 'undefined' && typeof Calc.syncTrialRawPoints === 'function') {
                    Calc.syncTrialRawPoints();
                }
                arr.push(u.id);
                return true;
            }
            return false;
        }
    };

    // ==========================================
    // 4. オフライン進行サブモジュール (OfflineSim)
    // ==========================================
    const OfflineSim = {
        simulateOffline: function(seconds) {
            if (seconds <= 0) return;
            const simSeconds = Math.min(seconds, 86400), steps = 500, dt = simSeconds / steps;
            let efficiency = state.upgrades.includes('offline_gear') ? 0.8 : 0.5;
            if (state.upgrades.includes('auto_refine')) efficiency += 0.15;
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_chronos_dial')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_chronos_dial') : 1.0;
                efficiency += 0.30 * pMult;
            }
            const effectiveDt = dt * efficiency;
            
            // 仮想時刻の同期 (実時間の経過に依存せず、シミュレーション内での経過時間を追跡)
            let simulatedTime = Date.now() - (simSeconds * 1000);
            
            // 初期状態を仮想時刻に合わせて補正
            this.autobuyerLastRuns = {
                d1: simulatedTime, d2: simulatedTime, d3: simulatedTime, d4: simulatedTime,
                d5: simulatedTime, d6: simulatedTime, d7: simulatedTime, d8: simulatedTime,
                tick: simulatedTime, crunch: simulatedTime
            };
            if (state.lastCrunchTime > simulatedTime) {
                state.lastCrunchTime = simulatedTime;
            }
            if (state.lastPrestigeTime > simulatedTime) {
                state.lastPrestigeTime = simulatedTime;
            }
            if (state.autobuyers && state.autobuyers.crunchSettings) {
                state.autobuyers.crunchSettings.peakEffLog = new Decimal(-Infinity);
            }
            
            for (let i = 0; i < steps; i++) {
                simulatedTime += effectiveDt * 1000;
                gameLogic.produce(effectiveDt);
                this.runAutobuyers('max', simulatedTime); // 仮想時刻を渡してオートバイヤーを正常稼働させる
                
                // オフライン中のパッシブIP獲得の適用 (10%)
                if (state.infinityUpgrades.includes('passive_crunch')) {
                    const gain = Calc.getInfGainLog();
                    if (decGt(gain, -Infinity)) {
                        const passiveMult = state.achievements.includes('ach_84') ? 0.3 : 0.1;
                        state.infinityPointsLog = addLog(state.infinityPointsLog, gain.add(Math.log10(passiveMult)).add(Math.log10(effectiveDt)));
                    }
                }
            }
            state.hasOfflineTime = true; state.offlineSeconds = seconds; state.offlinePointsLog = state.pointsLog; 
            const totalAdd = seconds, effectiveAdd = simSeconds * efficiency;
            state.totalRealTime += totalAdd; state.totalGameTime += effectiveAdd; state.prestigeRealTime += totalAdd; state.prestigeGameTime += effectiveAdd; state.infinityRealTime += totalAdd; state.infinityGameTime += effectiveAdd; state.eternityRealTime += totalAdd; state.eternityGameTime += effectiveAdd; state.crystallizationRealTime = (state.crystallizationRealTime || 0) + totalAdd; state.crystallizationGameTime = (state.crystallizationGameTime || 0) + effectiveAdd;
        }
    };

    // ==========================================
    // 5. メインロジック統合 (Main)
    // ==========================================
    const gameLogic = {
        NUMBER_LIMIT_LOG,
        ...Calc,
        ...Action,
        ...Shop,
        ...OfflineSim,



        applyRustGain: function(gainLog) {
            if (!decGt(gainLog, -Infinity)) return;
            if (state.activeCrystalTrial) {
                if (state.trialRawPointsLog === undefined || state.trialRawPointsLog === null) {
                    state.trialRawPointsLog = (typeof Calc !== 'undefined' && typeof Calc.invertTrialLogCompression === 'function')
                        ? Calc.invertTrialLogCompression(state.pointsLog, state.activeCrystalTrial)
                        : Decimal.fromValue_noAlloc(state.pointsLog);
                }
                state.trialRawPointsLog = addLog(state.trialRawPointsLog, gainLog);
                state.pointsLog = (typeof Calc !== 'undefined' && typeof Calc.applyTrialLogCompression === 'function')
                    ? Calc.applyTrialLogCompression(state.trialRawPointsLog, state.activeCrystalTrial)
                    : state.trialRawPointsLog;
            } else {
                if (decGt(Decimal.sub(state.pointsLog, gainLog), 14)) state.pendingPointsLog = addLog(state.pendingPointsLog, gainLog);
                else state.pointsLog = addLog(state.pointsLog, gainLog);
            }
            state.totalRustLog = addLog(state.totalRustLog !== undefined ? state.totalRustLog : new Decimal(-Infinity), gainLog);
        },

        produce: function(dt) {
            if (dt <= 0) return;

            // Sync exhibition slots size
            if (typeof Calc !== 'undefined' && typeof Calc.ensureExhibitionSlots === 'function') {
                Calc.ensureExhibitionSlots();
            } else {
                if (!state.exhibitionSlots) state.exhibitionSlots = [null];
                const maxSlots = Calc.getMaxExhibitionSlots();
                while (state.exhibitionSlots.length < maxSlots) state.exhibitionSlots.push(null);
                while (state.exhibitionSlots.length > maxSlots) state.exhibitionSlots.pop();
            }

            // Magnetite game speed multiplier
            const mM = (state.crystalMass && state.crystalMass.magnetite) || 0;
            if (mM > 0) {
                let magnetiteMult = Math.log10(1 + mM) * 0.05;
                if (state.unlockedStudies && state.unlockedStudies.includes(53)) {
                    magnetiteMult *= 1.5;
                }
                if (state.unlockedStudies && state.unlockedStudies.includes(106)) {
                    magnetiteMult *= 1.1;
                }
                // CT3 クリア恒久報酬: 磁鉄鉱速度効果 +15%
                if (state.trialLevels && state.trialLevels[3] >= 1) {
                    magnetiteMult *= 1.15;
                }
                dt *= (1 + magnetiteMult);
            }

            // sc_chronos_dial: Game speed +40%
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_chronos_dial')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_chronos_dial') : 1.0;
                dt *= (1 + 0.40 * pMult);
            }

            // perpetual_chrono synergy: Game speed x1.25
            if (typeof Calc !== 'undefined' && typeof Calc.hasExhibitionSynergy === 'function' && Calc.hasExhibitionSynergy('perpetual_chrono')) {
                dt *= 1.25;
            }

            // Steam pressure game speed boost: 1 + Math.log10(1 + steam) * 0.05
            if (state.topotaxySteam && state.topotaxySteam > 0) {
                dt *= (1 + Math.log10(1 + state.topotaxySteam) * 0.05);
            }

            if (state.eternalUpgrades.includes('time_dil')) dt *= 1.2;
            if (state.achievements.includes('time_master')) dt *= 1.1;
            if (state.achievements.includes('tick_1k')) dt *= 1.1;
            if (state.achievements.includes('ach_78')) dt *= 1.05;
            if (state.achievements.includes('ach_96')) dt *= 2.7;
            
            const currentVirtualTime = state.isProcessingOfflineTime ? (state.startTime + state.totalGameTime * 1000) : Date.now();
            if (state.achievements.includes('ach_87') && state.ach87BoostEndTime && currentVirtualTime < state.ach87BoostEndTime) {
                dt *= 1.1;
            }
            if (state.reactorSteamBoostTimer && state.reactorSteamBoostTimer > 0) {
                dt *= 1.5;
            }
            const dtLog = Math.log10(dt);
            
            // 自動クリック生産 (Eternity Upgrade / Scraper Sculpture / Precision Chisel)
            const clicksPerSec = (typeof Calc !== 'undefined' && typeof Calc.getAutoClickRate === 'function')
                ? Calc.getAutoClickRate()
                : 0;
            if (clicksPerSec > 0) {
                const autoClickLog = this.getClickPowerLog().add(Math.log10(clicksPerSec)).add(dtLog);
                this.applyRustGain(autoClickLog);
                if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                state.autoStats.autoClicks = (state.autoStats.autoClicks || 0) + (clicksPerSec * dt);
            }

            // 次次元による生産 (T8 -> T1)
            for (let i = 7; i > 0; i--) { 
                const isIC10_Lv6 = state.activeChallenge === 10 && ((state.challengeLevels && state.challengeLevels[10]) || 0) >= 5;
                if (isIC10_Lv6 && i % 2 !== 0) continue;

                // 試練制約: 停止次元は生産しない
                if (typeof Calc !== 'undefined' && typeof Calc.isDimensionActive === 'function' && !Calc.isDimensionActive(i)) {
                    continue;
                }

                // CT3制約: T5 (i=4) は Rust (pointsLog) を生産するため、T4 (i-1=3) は生産しない
                if (state.activeCrystalTrial === 3 && i === 4) {
                    continue;
                }

                if (decGt(state.dimensions[i].countLog, -Infinity)) {
                    const prodLog = Decimal.add(state.dimensions[i].countLog, Math.log10(state.dimensions[i].baseProduction)).add(this.getDimMultLog(i)).add(dtLog);
                    state.dimensions[i-1].countLog = addLog(state.dimensions[i-1].countLog, prodLog); 
                }
            }

            // Rust生産 (単一ソース: Calc.getEffectiveRawRustRateLog)
            const effRateLog = (typeof Calc !== 'undefined' && typeof Calc.getEffectiveRawRustRateLog === 'function')
                ? Calc.getEffectiveRawRustRateLog()
                : new Decimal(-Infinity);

            if (decGt(effRateLog, -Infinity)) {
                const prodLog = Decimal.add(effRateLog, dtLog);

                if (state.activeCrystalTrial) {
                    // 試練中: 内部的には生対数 state.trialRawPointsLog を積算し、表示・判定用 pointsLog は圧縮関数を通して更新
                    if (state.trialRawPointsLog === undefined || state.trialRawPointsLog === null) {
                        state.trialRawPointsLog = (typeof Calc !== 'undefined' && typeof Calc.invertTrialLogCompression === 'function')
                            ? Calc.invertTrialLogCompression(state.pointsLog, state.activeCrystalTrial)
                            : Decimal.fromValue_noAlloc(state.pointsLog);
                    }
                    state.trialRawPointsLog = addLog(state.trialRawPointsLog, prodLog);
                    state.pointsLog = (typeof Calc !== 'undefined' && typeof Calc.applyTrialLogCompression === 'function')
                        ? Calc.applyTrialLogCompression(state.trialRawPointsLog, state.activeCrystalTrial)
                        : state.trialRawPointsLog;
                } else {
                    if (decGt(Decimal.sub(state.pointsLog, prodLog), 14)) state.pendingPointsLog = addLog(state.pendingPointsLog, prodLog);
                    else state.pointsLog = addLog(state.pointsLog, prodLog);
                }
                state.totalRustLog = addLog(state.totalRustLog !== undefined ? state.totalRustLog : new Decimal(-Infinity), prodLog);
            }

            // バッファ合算 (低生産量時の精度維持)
            if (decGt(state.pendingPointsLog, -Infinity) && decLt(Decimal.sub(state.pointsLog, state.pendingPointsLog), 14.5)) { 
                state.pointsLog = addLog(state.pointsLog, state.pendingPointsLog); 
                state.pendingPointsLog = new Decimal(-Infinity); 
            }

            // 無限未到達時のキャップ
            if (!state.isInfinityBroken && decGte(state.pointsLog, NUMBER_LIMIT_LOG)) state.pointsLog = new Decimal(NUMBER_LIMIT_LOG);

            // 最大保有錆・累計獲得錆の整合性維持
            if (state.maxPointsLog === undefined || state.maxPointsLog === null || decGt(state.pointsLog, state.maxPointsLog)) {
                state.maxPointsLog = Decimal.fromValue_noAlloc(state.pointsLog);
            }
            if (state.totalRustLog === undefined || state.totalRustLog === null || decLt(state.totalRustLog, state.maxPointsLog)) {
                state.totalRustLog = Decimal.fromValue_noAlloc(state.maxPointsLog);
            }
            
            // パッシブIP獲得 (10% ＝ 対数で -1.0)
            if (state.infinityUpgrades.includes('passive_crunch')) {
                const gain = this.getInfGainLog();
                if (decGt(gain, -Infinity)) {
                    const passiveMult = state.achievements.includes('ach_84') ? 0.3 : 0.1;
                    state.infinityPointsLog = addLog(state.infinityPointsLog, gain.add(Math.log10(passiveMult)).add(dtLog));
                }
            }

            // CM1: パッシブPP獲得 (cryst_mile_1: 毎秒10%のPP獲得)
            if (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_1')) {
                const ppGain = this.getPrestigeGainLog();
                if (decGt(ppGain, -Infinity)) {
                    state.prestigePointsLog = addLog(state.prestigePointsLog, ppGain.add(Math.log10(0.1)).add(dtLog));
                }
            }

            // Sync crystalMassCap
            state.crystalMassCap = Calc.getMaxCrystalMassCap();

            // Run crystallization conversion and active trial checks
            if (typeof window.gameLogic.tickCrystallization === 'function') {
                window.gameLogic.tickCrystallization(dt);
            }
        },

        getTotalIPPerSecLog: function() {
            if (window.debugSpeed === 0) return new Decimal(-Infinity);

            const gainLog = this.getInfGainLog();
            let ipsPassiveLog = new Decimal(-Infinity);
            if (state.infinityUpgrades.includes('passive_crunch') && decGt(gainLog, -Infinity)) {
                const passiveMult = state.achievements.includes('ach_84') ? 0.3 : 0.1;
                ipsPassiveLog = gainLog.add(Math.log10(passiveMult));
            }

            let ipsActiveLog = new Decimal(-Infinity);
            const crunchAutobuyerActive = state.autobuyers && state.autobuyers.crunch && ((state.challengeLevels && state.challengeLevels[6] >= 1) || state.eternalUpgrades.includes('et_auto_inf'));
            if (crunchAutobuyerActive) {
                const reward = (typeof Calc !== 'undefined' && Calc.getChallengeReward) ? Calc.getChallengeReward(6) : 30;
                const settings = (state.autobuyers && state.autobuyers.crunchSettings) || { mode: 'fixed', value: '308', minTimeLimit: 5 };

                // 最小サイクル時間の下限を実仕様に合わせて設定 (0.001s除算による1000倍水増しバグを防止)
                let minCycleSec = 1.0;
                if (reward === 'precision') {
                    if (settings.mode === 'peak') {
                        minCycleSec = Math.max(1.0, Number(settings.minTimeLimit) || 5);
                    } else if (settings.mode === 'time') {
                        const tRes = (typeof validatePrecisionInput === 'function') ? validatePrecisionInput(settings.value, 'time') : { valid: true, seconds: Number(settings.value) || 1 };
                        minCycleSec = Math.max(1.0, tRes.valid ? tRes.seconds : 1.0);
                    }
                } else if (typeof reward === 'number') {
                    minCycleSec = Math.max(1.0, reward);
                }

                // 1) 現周回の実経過時間ベースの効率
                if (decGt(gainLog, -Infinity)) {
                    const now = Date.now();
                    const lastCrunch = state.lastCrunchTime || now;
                    const elapsedSec = Math.max(
                        minCycleSec,
                        Number(state.infinityRealTime) || 0,
                        (now - lastCrunch) / 1000
                    );
                    ipsActiveLog = gainLog.sub(Math.log10(elapsedSec));
                }

                // 2) クランチ直後 (gainLog が -Infinity) のみ直近履歴の平均レートを参照して表示のちらつきを防止
                if (!decGt(ipsActiveLog, -Infinity) && state.historyLog && Array.isArray(state.historyLog.infinity) && state.historyLog.infinity.length > 0) {
                    const latest = state.historyLog.infinity[0];
                    if (latest && latest.gainLog !== undefined && latest.realTime > 0) {
                        const histGain = new Decimal(latest.gainLog);
                        if (decGt(histGain, -Infinity)) {
                            const histSec = Math.max(minCycleSec, Number(latest.realTime));
                            ipsActiveLog = histGain.sub(Math.log10(histSec));
                        }
                    }
                }
            }

            if (!decGt(ipsActiveLog, -Infinity) && !decGt(ipsPassiveLog, -Infinity)) {
                return new Decimal(-Infinity);
            }
            return addLog(ipsActiveLog, ipsPassiveLog);
        },

        getIPPerSecLog: function() {
            return this.getTotalIPPerSecLog();
        }
    };

    window.Calc = Calc;
    window.Action = Action;
    window.Shop = Shop;

    Object.assign(window, gameLogic);
    window.gameLogic = gameLogic;
})(window);
