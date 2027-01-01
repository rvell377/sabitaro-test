/**
 * 超次元・錆び落とし職人・錆太郎 - autobuyer_logic.js
 * 自動購入機（オートバイヤー）の制御ロジックを管理します。
 */

(function(window) {
    const gameLogic = window.gameLogic || {};

    // 安全数値パースヘルパー (NaN をガードし、デフォルト値を返す)
    function safeParseFloat(val, def = 1) {
        let parsed = parseFloat(val);
        if (isNaN(parsed) || !isFinite(parsed)) return def;
        return parsed;
    }

    const Auto = {
        autobuyerLastRuns: {},
        runAutobuyers: function(buyQuantity, currentTime) {
            const isIC9_Lv6 = state.activeChallenge === 9 && ((state.challengeLevels && state.challengeLevels[9]) || 0) >= 5;
            if (isIC9_Lv6) return;
            if (state.infinityCount <= 0 && !state.eternalUpgrades.includes('inf_echo_2') && state.eternalCount <= 0 && (state.crystallizationCount || 0) <= 0) return;
            const now = currentTime || Date.now();
            
            // auto_speed ("自動購入効率2倍") is applied by dividing interval by 2.
            const hasAutoSpeed = state.infinityUpgrades.includes('auto_speed');
            let biRustUpg3Scale = 1;
            if (state.upgrades.includes('bi_rust_upg_3')) {
                const ipVal = (typeof state.infinityPointsLog.toNumber === 'function') ? state.infinityPointsLog.toNumber() : Number(state.infinityPointsLog);
                biRustUpg3Scale = 1 - 0.2 * Math.tanh(ipVal / 100);
            }

            let sculptureAutobuyerMult = 1.0;
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_chronos_dial')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_chronos_dial') : 1.0;
                sculptureAutobuyerMult *= Math.max(0.1, 1 - 0.35 * pMult);
            }
            if (typeof Calc !== 'undefined' && typeof Calc.hasExhibitionSynergy === 'function' && Calc.hasExhibitionSynergy('perpetual_chrono')) {
                sculptureAutobuyerMult *= 0.8;
            }

            // Early exit optimization: Convert pointsLog to primitive number once
            const pointsLogNum = (typeof state.pointsLog.toNumber === 'function') ? state.pointsLog.toNumber() : Number(state.pointsLog);

            // CM2 & CM4 checks
            const hasCM2 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_2');
            const hasCM4 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_4');

            for (let i = 0; i < 8; i++) { 
                const chId = (i === 0) ? 4 : (i === 1 ? 3 : 9);
                if (state.autobuyers[`d${i + 1}`] && ((state.challengeLevels && state.challengeLevels[chId] >= 1) || state.eternalUpgrades.includes('inf_echo_2'))) {
                    // Early exit check for dimension cost
                    const costLog = state.dimensions[i] ? state.dimensions[i].costLog : null;
                    if (costLog) {
                        const costLogNum = (typeof costLog.toNumber === 'function') ? costLog.toNumber() : Number(costLog);
                        if (costLogNum - pointsLogNum > 10) continue;
                    }

                    const reward = Calc.getChallengeReward(chId);
                    let interval = (typeof reward === 'number') ? reward * 1000 : (reward === 'max' ? 0 : 1000);
                    if (hasAutoSpeed) interval /= 2;
                    if (state.achievements.includes('inf_5')) interval *= 0.8;
                    if (state.achievements.includes('ach_63')) interval *= 0.95;
                    if (state.achievements.includes('ach_101')) interval /= 2.5;
                    interval *= (biRustUpg3Scale * sculptureAutobuyerMult);
                    if (hasCM2) interval *= 0.5;
                    if (hasCM4) interval = 0;
                    const dimKey = `d${i + 1}`;
                    const dimMode = (state.autobuyers && state.autobuyers.dimBuyModes && state.autobuyers.dimBuyModes[dimKey])
                        || (state.autobuyers && state.autobuyers.dimBuyMode)
                        || 'max';
                    let effectiveBuyQty;
                    if (reward === 'max' || hasCM4) {
                        effectiveBuyQty = (dimMode === 'single') ? 1 : 'max';
                    } else {
                        effectiveBuyQty = (dimMode === 'single') ? 1 : buyQuantity;
                    }
                    if (interval === 0 || now - (this.autobuyerLastRuns[`d${i+1}`] || 0) >= interval) {
                        const prevBought = state.dimensions[i].bought;
                        Shop.buyDimension(i, effectiveBuyQty);
                        if (state.dimensions[i].bought > prevBought) {
                            if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                            state.autoStats.dimBuys += (state.dimensions[i].bought - prevBought);
                        }
                        this.autobuyerLastRuns[`d${i+1}`] = now;
                    }
                }
            }
            if (state.autobuyers.tick && ((state.challengeLevels && state.challengeLevels[1] >= 1) || state.eternalUpgrades.includes('inf_echo_2'))) {
                // Early exit check for tick cost
                const tickCostLog = state.tickCostLog;
                const tickCostLogNum = (typeof tickCostLog.toNumber === 'function') ? tickCostLog.toNumber() : Number(tickCostLog);
                if (tickCostLogNum - pointsLogNum <= 10) {
                    const reward = Calc.getChallengeReward(1);
                    let interval = (typeof reward === 'number') ? reward * 1000 : (reward === 'max' ? 0 : 1000);
                    if (hasAutoSpeed) interval /= 2;
                    if (state.achievements.includes('inf_5')) interval *= 0.8;
                    if (state.achievements.includes('ach_63')) interval *= 0.95;
                    if (state.achievements.includes('ach_101')) interval /= 2.5;
                    interval *= (biRustUpg3Scale * sculptureAutobuyerMult);
                    if (hasCM2) interval *= 0.5;
                    if (hasCM4) interval = 0;
                    const effectiveBuyQty = (reward === 'max' || hasCM4) ? 'max' : buyQuantity;
                    if (interval === 0 || now - (this.autobuyerLastRuns.tick || 0) >= interval) {
                        const prevTick = state.tickReductionCount || 0;
                        Shop.buyTick(effectiveBuyQty);
                        if ((state.tickReductionCount || 0) > prevTick) {
                            if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                            state.autoStats.tickBuys += ((state.tickReductionCount || 0) - prevTick);
                        }
                        this.autobuyerLastRuns.tick = now;
                    }
                }
            }
            const canAutoNormalUpg = state.infinityUpgrades.includes('inf_auto_upg');
            if (canAutoNormalUpg && state.autobuyers.normalUpgrades !== false) {
                const totalUpgradesCount = (window.GAME_DATA && GAME_DATA.upgrades) ? GAME_DATA.upgrades.length : 0;
                if (state.allUpgradesBought && state.upgrades.length < totalUpgradesCount) {
                    state.allUpgradesBought = false;
                }
                if (!state.allUpgradesBought && totalUpgradesCount > 0) {
                    let allBought = true;
                    GAME_DATA.upgrades.forEach(u => {
                        if (!state.upgrades.includes(u.id)) {
                            allBought = false;
                            const cost = Calc.getUpgradeCostLog(u, 'upg');
                            if (decGte(state.pointsLog, cost)) {
                                const beforeLen = state.upgrades.length;
                                Shop.buyUpgrade(u, 'upg', 'pointsLog');
                                if (state.upgrades.length > beforeLen) {
                                    if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                                    state.autoStats.upgradeBuys++;
                                }
                            }
                        }
                    });
                    if (allBought) {
                        state.allUpgradesBought = true;
                    }
                }
            }
            const canAutoInfUpg = !!state.isInfinityBroken || (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_7'));
            if (canAutoInfUpg && state.autobuyers.infUpgrades === true && window.GAME_DATA && Array.isArray(GAME_DATA.infinityUpgrades)) {
                GAME_DATA.infinityUpgrades.forEach(u => {
                    if (!state.infinityUpgrades.includes(u.id)) {
                        const cost = Calc.getUpgradeCostLog(u, 'inf');
                        if (decGte(state.infinityPointsLog, cost)) {
                            const beforeLen = state.infinityUpgrades.length;
                            Shop.buyUpgrade(u, 'inf', 'infinityPointsLog');
                            if (state.infinityUpgrades.length > beforeLen) {
                                if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                                state.autoStats.upgradeBuys++;
                            }
                        }
                    }
                });
            }
            
            // Crunch Autobuyer (無限挑戦・結晶化の試練中は e308 で自動リセットされて目標達成やクリア判定を阻害しないよう一時停止)
            if (!state.activeCrystalTrial && !state.activeChallenge && state.autobuyers.crunch && ((state.challengeLevels && state.challengeLevels[6] >= 1) || state.eternalUpgrades.includes('et_auto_inf'))) {
                const reward = Calc.getChallengeReward(6);
                const settings = state.autobuyers.crunchSettings || { mode: "fixed", value: "308", peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) };
                const gain = Calc.getInfGainLog();
                let shouldCrunch = false;

                // 2-second / 0-IP trap check: gain must be >= 0 (IP >= 1) and not NaN/Infinity
                let ipGainValid = true;
                if (gain.toString() === "-Infinity" || !isFinite(gain.toNumber()) || gain.toString().includes("NaN") || decLt(gain, 0)) {
                    ipGainValid = false;
                }

                if (ipGainValid) {
                    if (reward === 'precision') {
                        if (settings.mode === "fixed") { 
                            const targetLog = parsePrecisionInputLog(settings.value, 'fixed', 308);
                            if (decGte(state.pointsLog, targetLog)) shouldCrunch = true; 
                        }
                        else if (settings.mode === "relative") { 
                            const relLog = parsePrecisionInputLog(settings.value, 'relative', Math.log10(2));
                            if (decGte(gain, Decimal.add(settings.lastCrunchGainLog || 0, relLog))) shouldCrunch = true; 
                        }
                        else if (settings.mode === "time") { 
                            const timeRes = validatePrecisionInput(settings.value, 'time');
                            const targetSec = (timeRes.valid && timeRes.seconds !== null) ? timeRes.seconds : 1;
                            if ((now - (state.lastCrunchTime || now)) / 1000 >= targetSec) shouldCrunch = true; 
                        }
                        else if (settings.mode === "peak") {
                            const T = Math.max(0.001, (now - (state.lastCrunchTime || now)) / 1000);
                            const minTime = settings.minTimeLimit !== undefined ? settings.minTimeLimit : 5;
                            if (T >= minTime) {
                                const ipsLog = gain.sub(Math.log10(T));
                                if (!(settings.peakEffLog instanceof Decimal)) {
                                    settings.peakEffLog = new Decimal(settings.peakEffLog || -Infinity);
                                }
                                if (decGt(ipsLog, settings.peakEffLog)) {
                                    settings.peakEffLog = ipsLog;
                                }
                                const threshold = settings.peakThreshold !== undefined ? settings.peakThreshold : 0.8;
                                const thresholdLog = Math.log10(threshold);
                                if (decLt(ipsLog, Decimal.add(settings.peakEffLog, thresholdLog))) {
                                    shouldCrunch = true;
                                }
                            }
                        }
                    } else {
                        let interval = (typeof reward === 'number') ? reward * 1000 : 30000;
                        if (hasAutoSpeed) interval /= 2;
                        if (state.achievements.includes('inf_5')) interval *= 0.8;
                        if (state.achievements.includes('ach_63')) interval *= 0.95;
                        if (state.achievements.includes('ach_85')) interval *= 0.9;
                        if (state.achievements.includes('ach_101')) interval /= 2.5;
                        interval *= (biRustUpg3Scale * sculptureAutobuyerMult);
                        if (hasCM2) interval *= 0.5;
                        if (hasCM4) interval = 0;
                        if (interval === 0 || now - (this.autobuyerLastRuns.crunch || 0) >= interval) shouldCrunch = true;
                    }
                }

                if (shouldCrunch) { 
                    if (settings) {
                        settings.lastCrunchGainLog = gain.toString(); 
                        settings.peakEffLog = new Decimal(-Infinity);
                        if (settings.mode === "peak") {
                            if (!state.lastPeakCrunches) state.lastPeakCrunches = [];
                            state.lastPeakCrunches.push(now);
                            state.lastPeakCrunches = state.lastPeakCrunches.filter(t => now - t <= 60000);
                            if (state.lastPeakCrunches.length >= 3 && !state.achievements.includes('ach_85')) {
                                state.achievements.push('ach_85');
                                if (window.uiManager?.showToast) {
                                    const ach = GAME_DATA.achievements.find(a => a.id === 'ach_85');
                                    if (ach) window.uiManager.showToast(ach);
                                }
                            }
                        }
                    }
                    state.infinityPointsLog = addLog(state.infinityPointsLog, gain); 
                    if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                    state.autoStats.crunches++;
                    Action.applyReset('infinity', false, true, now); 
                    this.autobuyerLastRuns.crunch = now;
                    // 高速BC最適化: リセット直後の初期錆で新周の次元・Tick・通常強化を即時購入し1ティック空費を解消
                    this.buyPostResetBasics(buyQuantity, now);
                }
            }

            // Prestige Autobuyer (moved to core loop runAutobuyers for headless evaluation)
            if (Calc.hasInfinityMilestone('inf_mile_10') && state.autobuyers.prestige) {
                const settings = state.autobuyers.prestigeSettings || { mode: "fixed", value: "20" };
                const gain = Calc.getPrestigeGainLog();
                let shouldPrestige = false;

                // Fix the Auto-Prestige loop
                let tooSmall = false;
                if (decLt(gain, 0) || !isFinite(gain.toNumber()) || gain.toString().includes("NaN")) {
                    tooSmall = true;
                } else {
                    // Enforce a 1-second interval guard instead of a strict gain percentage ceiling check
                    if (now - state.lastPrestigeTime < 1000) {
                        tooSmall = true;
                    }
                }

                if (!tooSmall && decGte(gain, 0)) {
                    if (settings.mode === "fixed") { 
                        const targetLog = parsePrecisionInputLog(settings.value, 'fixed', 20);
                        if (decGte(gain, targetLog)) shouldPrestige = true;
                    }
                    else if (settings.mode === "relative") { 
                        const relLog = parsePrecisionInputLog(settings.value, 'relative', Math.log10(2));
                        if (decGte(gain, Decimal.add(settings.lastPrestigeGainLog || 0, relLog))) shouldPrestige = true; 
                    }
                    else if (settings.mode === "time") { 
                        const timeRes = validatePrecisionInput(settings.value, 'time');
                        let val = (timeRes.valid && timeRes.seconds !== null) ? timeRes.seconds : 1;
                        if (state.achievements.includes('ach_101')) val /= 2.5;
                        if ((now - state.lastPrestigeTime) / 1000 >= val) shouldPrestige = true; 
                    }
                }

                if (shouldPrestige) {
                    if (settings) settings.lastPrestigeGainLog = gain.toString();
                    state.prestigePointsLog = addLog(state.prestigePointsLog, gain);
                    if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                    state.autoStats.prestiges++;
                    Action.applyReset('prestige', false, true, now);
                    // 高速転生最適化: リセット直後の初期錆で新周の次元・Tick・通常強化を即時購入し1ティック空費を解消
                    this.buyPostResetBasics(buyQuantity, now);
                }
            }

            if (Calc.getChallengeReward(8) === 'auto' && state.autobuyers.sacrifice) {
                const sacSettings = (state.autobuyers && state.autobuyers.sacrificeSettings) || { multiplier: "1.1" };
                const parsedSacLog = parsePrecisionInputLog(sacSettings.multiplier, 'relative', 0.04);
                const parsedSacNum = (parsedSacLog && typeof parsedSacLog.toNumber === 'function') ? parsedSacLog.toNumber() : 0.04;
                const sacThresholdLog = isNaN(parsedSacNum) ? 0.04 : Math.max(0.001, parsedSacNum);
                const sacFactor = (state.upgrades && state.upgrades.includes('bi_rust_upg_4')) ? 0.22 : 0.2;
                if (decGt(Decimal.mul(state.dimensions[0].countLog, sacFactor), Decimal.add(state.sacrificeMultiplierLog, sacThresholdLog))) {
                    if (Action.sacrifice()) {
                        if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                        state.autoStats.sacrifices++;
                    }
                }
            }
        },

        // リセット（自動BC・自動転生）直後に新周の初期錆で次元・Tick・通常強化を即時1回購入し、次ティックから即座に生産開始させる
        buyPostResetBasics: function(buyQuantity, now) {
            const hasCM4 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_4');
            const pointsLogNum = (typeof state.pointsLog.toNumber === 'function') ? state.pointsLog.toNumber() : Number(state.pointsLog);
            if (!Number.isFinite(pointsLogNum)) return;

            for (let i = 0; i < 8; i++) {
                const chId = (i === 0) ? 4 : (i === 1 ? 3 : 9);
                if (!state.autobuyers[`d${i + 1}`]) continue;
                if (!((state.challengeLevels && state.challengeLevels[chId] >= 1) || state.eternalUpgrades.includes('inf_echo_2'))) continue;
                const reward = Calc.getChallengeReward(chId);
                if (reward !== 'max' && !hasCM4) continue;
                const costLog = state.dimensions[i] ? state.dimensions[i].costLog : null;
                if (costLog) {
                    const costLogNum = (typeof costLog.toNumber === 'function') ? costLog.toNumber() : Number(costLog);
                    if (costLogNum - pointsLogNum > 10) continue;
                }
                const dimKey = `d${i + 1}`;
                const dimMode = (state.autobuyers && state.autobuyers.dimBuyModes && state.autobuyers.dimBuyModes[dimKey])
                    || (state.autobuyers && state.autobuyers.dimBuyMode)
                    || 'max';
                const effectiveBuyQty = (dimMode === 'single') ? 1 : 'max';
                const prevBought = state.dimensions[i].bought;
                Shop.buyDimension(i, effectiveBuyQty);
                if (state.dimensions[i].bought > prevBought) {
                    if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                    state.autoStats.dimBuys += (state.dimensions[i].bought - prevBought);
                }
                this.autobuyerLastRuns[dimKey] = now;
            }

            if (state.autobuyers.tick && ((state.challengeLevels && state.challengeLevels[1] >= 1) || state.eternalUpgrades.includes('inf_echo_2'))) {
                const reward = Calc.getChallengeReward(1);
                if (reward === 'max' || hasCM4) {
                    const prevTick = state.tickReductionCount || 0;
                    Shop.buyTick('max');
                    if ((state.tickReductionCount || 0) > prevTick) {
                        if (!state.autoStats) state.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                        state.autoStats.tickBuys += ((state.tickReductionCount || 0) - prevTick);
                    }
                    this.autobuyerLastRuns.tick = now;
                }
            }
        }
    };

    Object.assign(gameLogic, Auto);
    window.gameLogic = gameLogic;
    window.Auto = Auto;
})(window);
