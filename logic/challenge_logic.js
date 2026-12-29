/**
 * 超次元・錆び落とし職人・錆太郎 - challenge_logic.js
 * チャレンジクリア判定、実績解除判定、マイルストーン判定、およびリセット処理の管理を行います。
 */

(function(window) {
    const gameLogic = window.gameLogic || {};

    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

    const Challenge = {
        recordHistory: (type, gainLog) => {
            if (!state.historyLog[type]) return;
            const lastRecord = state.historyLog[type][0];
            if (lastRecord && (Date.now() - lastRecord.timestamp < 1000)) return;
            const realTime = (type === 'prestige' ? state.prestigeRealTime : (type === 'infinity' ? state.infinityRealTime : state.eternityRealTime));
            const gameTime = (type === 'prestige' ? state.prestigeGameTime : (type === 'infinity' ? state.infinityGameTime : state.eternityGameTime));
            const efficiencyLog = decGt(gainLog, -Infinity) && realTime > 0 ? Decimal.sub(gainLog, Math.log10(realTime)) : new Decimal(-Infinity);
            state.historyLog[type].unshift({ gainLog: gainLog.toString(), realTime, gameTime, efficiencyLog: efficiencyLog.toString(), timestamp: Date.now() });
            if (state.historyLog[type].length > 5) state.historyLog[type].pop();
        },

        applyReset: function(layer, isChallengeStart = false, isAuto = false, virtualTime = null) {
            if (typeof window !== 'undefined') window.resetOccurredThisTick = true;
            const originalPointsLogNum = (typeof state.pointsLog.toNumber === 'function')
                ? state.pointsLog.toNumber()
                : Number(state.pointsLog);
            const nowTime = virtualTime || Date.now();
            if (layer === 'prestige') {
                const elapsed = nowTime - state.lastPrestigeTime;
                if (isAuto && elapsed <= 1500) {
                    state.fastPrestigeStreak = (state.fastPrestigeStreak || 0) + 1;
                    if (state.fastPrestigeStreak >= 10 && !state.achievements.includes('ach_77')) {
                        state.achievements.push('ach_77');
                        if (window.uiManager?.showToast) {
                            const ach = GAME_DATA.achievements.find(a => a.id === 'ach_77');
                            if (ach) window.uiManager.showToast(ach);
                        }
                    }
                } else {
                    state.fastPrestigeStreak = 0;
                }
            } else if (layer === 'infinity' && !isChallengeStart) {
                const elapsed = nowTime - state.lastCrunchTime;
                const gainLog = Calc.getInfGainLog();
                if (state.infinityCount >= 1 && elapsed <= 1000 && decGte(gainLog, 5.0) && !state.achievements.includes('ach_87')) {
                    state.achievements.push('ach_87');
                    if (window.uiManager?.showToast) {
                        const ach = GAME_DATA.achievements.find(a => a.id === 'ach_87');
                        if (ach) window.uiManager.showToast(ach);
                    }
                }
                if (state.achievements.includes('ach_87')) {
                    state.ach87BoostEndTime = nowTime + 15000;
                }
            } else if (layer === 'eternity') {
                if (Calc.hasInfinityMilestone('inf_mile_50') &&
                    !state.upgrades.includes('mem_echo') &&
                    !state.upgrades.includes('mem_refine') &&
                    !state.upgrades.includes('dim_resonance') &&
                    !state.upgrades.includes('rust_trans') &&
                    !state.achievements.includes('ach_76')) {
                    state.achievements.push('ach_76');
                    if (window.uiManager?.showToast) {
                        const ach = GAME_DATA.achievements.find(a => a.id === 'ach_76');
                        if (ach) window.uiManager.showToast(ach);
                    }
                }
                const elapsed = nowTime - state.lastEternityTime;
                if (state.eternalCount >= 1 && elapsed <= 3000 && !state.achievements.includes('ach_103')) {
                    state.achievements.push('ach_103');
                    if (window.uiManager?.showToast) {
                        const ach = GAME_DATA.achievements.find(a => a.id === 'ach_103');
                        if (ach) window.uiManager.showToast(ach);
                    }
                }
            }

            if (!isChallengeStart) {
                const shouldPlay = isAuto 
                    ? (state.settings && state.settings.soundEnabled && state.settings.autoSoundEnabled)
                    : (state.settings && state.settings.soundEnabled);

                if (layer === 'prestige') {
                    Challenge.recordHistory('prestige', Calc.getPrestigeGainLog());
                    if (shouldPlay && window.SoundManager) SoundManager.play('prestige');
                } else if (layer === 'infinity') {
                    Challenge.recordHistory('infinity', Calc.getInfGainLog());
                    if (shouldPlay && window.SoundManager) SoundManager.play('crunch');
                } else if (layer === 'eternity') {
                    Challenge.recordHistory('eternity', Calc.getEternalGainLog());
                    if (shouldPlay && window.SoundManager) SoundManager.play('eternity');
                }
            }
            let startPointsLog = new Decimal(1); 
            if (state.prestigeMilestones.includes('pre_pp_4')) startPointsLog = new Decimal(6);
            if (Calc.isPostBC() && Calc.hasInfinityMilestone('inf_mile_1')) startPointsLog = new Decimal(6);
            if (Calc.isPostBC() && Calc.hasInfinityMilestone('inf_mile_4')) startPointsLog = new Decimal(10);
            if (state.achievements.includes('ach_77')) startPointsLog = startPointsLog.add(5);

            if (!state.activeChallenge && !isChallengeStart) {
                if (state.upgrades.includes('polish_mem') && layer === 'prestige') {
                    const keepLog = Decimal.mul(state.pointsLog, 0.05);
                    startPointsLog = Decimal.max(startPointsLog, keepLog);
                }
            }
            if (layer !== 'sacrifice' && layer !== 'crystallization') {
                state.pointsLog = startPointsLog;
                state.pendingPointsLog = new Decimal(-Infinity);
                if (typeof Calc !== 'undefined' && typeof Calc.syncTrialRawPoints === 'function') {
                    Calc.syncTrialRawPoints();
                }
                state.sacrificeMultiplierLog = new Decimal(0);
                if (layer === 'infinity' || layer === 'eternity') state.tickReductionCount = 0;
            } else if (layer === 'sacrifice') {
                // sacrifice（供犠）リセット時は保留中の生産量バッファのみ初期化（保有錆および次元購入数は維持）
                state.pendingPointsLog = new Decimal(-Infinity);
            }
            if (virtualTime === null && !state.isProcessingOfflineTime) {
                state.lastUpdate = nowTime;
            }
            if (layer === 'prestige' || layer === 'emergency_prestige') {
                if (layer === 'prestige') { state.prestigeCount++; state.totalPrestigeCount++; state.lastPrestigeTime = nowTime; }
                state.prestigeRealTime = 0; state.prestigeGameTime = 0; state.maxPrestigeGainLog = new Decimal(-Infinity); state.tickReductionCount = 0; state.tickCostLog = new Decimal(3);
                const hasCM3 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_3');
                if (!state.prestigeMilestones.includes('pre_20') && !hasCM3) state.upgrades = [];
                state.dimensions.forEach((d, i) => { if (!state.infinityUpgrades.includes('inf_keep') || i >= 4) { d.countLog = new Decimal(-Infinity); d.bought = 0; d.costLog = new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])); } });
            } else if (layer === 'infinity') {
                state.hasUnlockedAutomation = true;
                if (!isChallengeStart) { 
                    state.infinityCount++; 
                    state.totalInfinityCount = (state.totalInfinityCount || 0) + 1;
                    if (state.achievements.includes('ach_67') && Math.random() < 0.15) {
                        state.infinityCount++;
                        state.totalInfinityCount = (state.totalInfinityCount || 0) + 1;
                    }
                    state.lastCrunchTime = nowTime; 
                } else { 
                    state.challengeStartTime = nowTime; 
                }
                if (state.autobuyers && state.autobuyers.crunchSettings) {
                    state.autobuyers.crunchSettings.peakEffLog = new Decimal(-Infinity);
                }
                if (!state.eternalUpgrades.includes('et_keep_pp')) {
                    state.prestigePointsLog = new Decimal(-Infinity);
                    state.prestigeCount = 0;
                    if (state.autobuyers && state.autobuyers.prestigeSettings) {
                        state.autobuyers.prestigeSettings.lastPrestigeGainLog = "0";
                    }
                }
                if (!state.infinityMilestones.includes('inf_mile_3') && !state.eternalUpgrades.includes('et_keep_pp')) {
                    state.prestigeMilestones = [];
                } else {
                    gameLogic.checkPrestigeMilestones();
                }
                state.prestigeRealTime = 0; state.prestigeGameTime = 0; state.infinityRealTime = 0; state.infinityGameTime = 0;
                state.dimensions.forEach((d, i) => { d.countLog = new Decimal(-Infinity); d.bought = 0; d.costLog = new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])); });
                state.tickCostLog = new Decimal(3);
                const hasCM3 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_3');
                if (!state.eternalUpgrades.includes('et_keep_inf') && !hasCM3) state.upgrades = (state.eternalCount >= 50) ? state.upgrades : [];
            } else if (layer === 'eternity') {
                state.eternalCount++; state.lastEternityTime = nowTime;
                state.prestigePointsLog = new Decimal(-Infinity);
                state.prestigeCount = 0;
                if (state.autobuyers && state.autobuyers.prestigeSettings) {
                    state.autobuyers.prestigeSettings.lastPrestigeGainLog = "0";
                }
                state.infinityPointsLog = state.achievements.includes('ach_103') ? new Decimal(5) : new Decimal(-Infinity); state.infinityCount = 0; state.isInfinityBroken = Boolean(state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_5'));
                state.prestigeRealTime = 0; state.prestigeGameTime = 0; state.infinityRealTime = 0; state.infinityGameTime = 0; state.eternityRealTime = 0; state.eternityGameTime = 0;
                state.dimensions.forEach((d, i) => { d.countLog = new Decimal(-Infinity); d.bought = 0; d.costLog = new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])); });
                state.tickCostLog = new Decimal(3);
                const hasCM3Et = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_3');
                if (!hasCM3Et) state.upgrades = [];
                if (state.autobuyers && state.autobuyers.crunchSettings) {
                    state.autobuyers.crunchSettings.peakEffLog = new Decimal(-Infinity);
                }
                if (!state.eternalUpgrades.includes('et_keep_inf')) state.infinityUpgrades = state.infinityUpgrades.filter(uId => uId === 'inf_keep_2');
                state.achievements = state.achievements.filter(aId => !['rust_10', 'rust_100', 'all_10', 'pre_1'].includes(aId)); 
            } else if (layer === 'crystallization') {
                if (window.Action && typeof Action.applyCrystallizationReset === 'function') {
                    Action.applyCrystallizationReset(originalPointsLogNum);
                }
            } else if (layer === 'sacrifice') {
                const isIC8_Lv6 = state.activeChallenge === 8 && ((state.challengeLevels && state.challengeLevels[8]) || 0) >= 5;
                if (isIC8_Lv6) {
                    state.dimensions.forEach((d, i) => {
                        if (i < 7) {
                            d.countLog = new Decimal(-Infinity);
                        } else if (i === 7) {
                            if (decGt(d.countLog, -Infinity)) {
                                d.countLog = d.countLog.sub(Math.log10(2));
                                d.bought = Math.floor(d.bought / 2);
                            }
                        }
                    });
                } else {
                    state.dimensions.forEach((d, i) => {
                        if (i < 7) {
                            d.countLog = new Decimal(-Infinity);
                        }
                    });
                }
            }
        },

        checkMilestones: function() {
            let updated = false;
            if (Challenge.checkPrestigeMilestones()) updated = true;
            if (Challenge.checkInfinityMilestones()) updated = true;
            if (Challenge.checkCrystalMilestones()) updated = true;
            if (Challenge.checkAchievements()) updated = true;
            return updated;
        },

        checkAchievements: function() {
            if (!window.GAME_DATA || !GAME_DATA.achievements) return false;
            let updated = false;
            GAME_DATA.achievements.forEach(a => {
                if (!state.achievements.includes(a.id) && a.check(state)) {
                    state.achievements.push(a.id);
                    updated = true;
                    if (window.uiManager && window.uiManager.showToast) {
                        window.uiManager.showToast(a);
                    }
                }
            });
            return updated;
        },

        checkPrestigeMilestones: function() {
            if (!window.GAME_DATA || !window.GAME_DATA.prestigeMilestones) return false;
            let updated = false;
            const canUseTotalPrestige = (Calc.isPostBC() && state.infinityMilestones.includes('inf_mile_3')) || state.eternalUpgrades.includes('et_keep_pp');
            GAME_DATA.prestigeMilestones.forEach(m => {
                if (state.prestigeMilestones.includes(m.id)) return;
                let met = false;
                if (m.goal !== undefined) {
                    if (m.id === 'pre_180' || m.id === 'pre_cnt_250') {
                        const countToCompare = canUseTotalPrestige ? state.totalPrestigeCount : state.prestigeCount;
                        if (countToCompare >= m.goal) met = true;
                    } else {
                        if (state.prestigeCount >= m.goal) met = true;
                    }
                }
                if (m.goalPP !== undefined) { if (decGte(Decimal.fromValue_noAlloc(state.prestigePointsLog), Math.log10(m.goalPP)) || decGte(Calc.getPrestigeGainLog(), Math.log10(m.goalPP))) met = true; }
                if (m.goalRust !== undefined && decGte(state.pointsLog, m.goalRust)) met = true;
                if (met) { state.prestigeMilestones.push(m.id); updated = true; if (window.uiManager?.showToast) uiManager.showToast({ name: m.name, icon: '🚩', desc: m.desc, effect: 'マイルストーン達成！' }); }
            });
            return updated;
        },

        checkInfinityMilestones: function() {
            if (!window.GAME_DATA || !window.GAME_DATA.infinityMilestones || !Calc.isPostBC()) return false;
            let updated = false;
            GAME_DATA.infinityMilestones.forEach(m => {
                if (!state.infinityMilestones.includes(m.id) && m.goal !== undefined && state.infinityCount >= m.goal) { state.infinityMilestones.push(m.id); updated = true; if (window.uiManager?.showToast) uiManager.showToast({ name: m.name, icon: '♾️', desc: m.desc, effect: '無限マイルストーン達成！' }); }
            });
            return updated;
        },

        checkCrystalMilestones: function() {
            if (!window.GAME_DATA || !window.GAME_DATA.crystalMilestones) return false;
            if (!Array.isArray(state.crystalMilestones)) state.crystalMilestones = [];

            // Clean separation guard: Only evaluate if player has unlocked or experienced crystallization
            const isCrystActive = (state.crystallizationCount > 0) ||
                                  (state.pointsLog && typeof Decimal !== 'undefined' && Decimal.gte(state.pointsLog, 924.75)) ||
                                  ((state.rawCrystallon || 0) > 0) ||
                                  ((state.totalCrystallizationCount || 0) > 0) ||
                                  (state.crystalMilestones.length > 0);
            if (!isCrystActive) return false;

            let updated = false;
            const currentCrystCount = state.crystallizationCount || 0;
            const totalMass = (typeof Calc !== 'undefined' && typeof Calc.getTotalCrystalMass === 'function')
                ? Calc.getTotalCrystalMass()
                : (state.crystalMass ? ((state.crystalMass.goethite || 0) + (state.crystalMass.hematite || 0) + (state.crystalMass.magnetite || 0) + (state.crystalMass.akaganeite || 0)) : 0);

            GAME_DATA.crystalMilestones.forEach(m => {
                if (state.crystalMilestones.includes(m.id)) return;
                const countMet = (m.goalCrystCount !== undefined) && (currentCrystCount >= m.goalCrystCount);
                const massMet = (m.goalMass !== undefined) && (totalMass >= m.goalMass);
                let trialMet = true;
                if (m.trialReq !== undefined) {
                    const levelCleared = !!(state.trialLevels && state.trialLevels[m.trialReq] >= 1);
                    const completedCleared = !!(state.trialsCompleted && (
                        Array.isArray(state.trialsCompleted) ? state.trialsCompleted.includes(m.trialReq) : state.trialsCompleted[m.trialReq]
                    ));
                    trialMet = levelCleared || completedCleared;
                }

                if ((countMet || massMet) && trialMet) {
                    state.crystalMilestones.push(m.id);
                    updated = true;

                    // CM5: 通常無限挑戦（IC Lv.1〜4）を一括クリア扱い（Lv.5）＋ 常に無限限界突破(BI)状態を維持
                    if (m.id === 'cryst_mile_5') {
                        state.isInfinityBroken = true;
                        if (!state.challengeLevels) state.challengeLevels = {};
                        if (!state.challengeMaxLevels) state.challengeMaxLevels = {};
                        if (!state.challengesCompleted) state.challengesCompleted = {};
                        for (let ic = 1; ic <= 4; ic++) {
                            state.challengeLevels[ic] = Math.max(state.challengeLevels[ic] || 0, 5);
                            state.challengeMaxLevels[ic] = Math.max(state.challengeMaxLevels[ic] || 0, 5);
                            state.challengesCompleted[ic] = true;
                        }
                    }

                    // CM8: 通常無限挑戦（IC Lv.5〜8）を一括クリア扱いに設定（各挑戦の maxLevel に準拠）
                    if (m.id === 'cryst_mile_8') {
                        if (!state.challengeLevels) state.challengeLevels = {};
                        if (!state.challengeMaxLevels) state.challengeMaxLevels = {};
                        if (!state.challengesCompleted) state.challengesCompleted = {};
                        for (let ic = 5; ic <= 8; ic++) {
                            const chObj = (window.GAME_DATA && GAME_DATA.challenges) ? GAME_DATA.challenges.find(c => c.id === ic) : null;
                            const targetLvl = (typeof Calc !== 'undefined' && typeof Calc.getChallengeMaxLevel === 'function' && chObj)
                                ? Calc.getChallengeMaxLevel(chObj)
                                : (chObj ? (chObj.postCrystMaxLevel || chObj.maxLevel || 8) : (ic === 5 ? 8 : 5));
                            state.challengeLevels[ic] = Math.max(state.challengeLevels[ic] || 0, targetLvl);
                            state.challengeMaxLevels[ic] = Math.max(state.challengeMaxLevels[ic] || 0, targetLvl);
                            state.challengesCompleted[ic] = true;
                        }
                    }

                    // CM6, CM8, CM10: 展示スロット拡張の即時反映
                    if (m.id === 'cryst_mile_6' || m.id === 'cryst_mile_8' || m.id === 'cryst_mile_10') {
                        if (typeof Calc !== 'undefined' && typeof Calc.getMaxExhibitionSlots === 'function') {
                            const maxSlots = Calc.getMaxExhibitionSlots();
                            if (!state.exhibitionSlots) state.exhibitionSlots = [null];
                            while (state.exhibitionSlots.length < maxSlots) state.exhibitionSlots.push(null);
                        }
                    }

                    if (window.uiManager?.showToast) {
                        uiManager.showToast({ name: m.name, icon: '🔮', desc: m.desc, effect: '結晶化マイルストーン達成！' });
                    }
                }
            });
            // CM5 所持時は既存セーブも含め常に無限限界突破(BI)状態を維持
            if (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_5') && !state.isInfinityBroken) {
                state.isInfinityBroken = true;
            }
            return updated;
        },

        startChallenge: function(chId) {
            if (!chId) return false;
            const now = Date.now();
            if (state.challengeCooldowns && state.challengeCooldowns[chId]) {
                if (now < state.challengeCooldowns[chId]) {
                    const remainSec = Math.ceil((state.challengeCooldowns[chId] - now) / 1000);
                    if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                        window.uiManager.showToast({
                            name: '⏳ クールダウン中',
                            icon: '⏳',
                            desc: `この挑戦は中断されたためクールダウン中です（残り ${remainSec}秒）。`,
                            tier: 'warning'
                        });
                    }
                    return false;
                } else {
                    delete state.challengeCooldowns[chId];
                }
            }

            if (state.activeCrystalTrial !== null && state.activeCrystalTrial !== undefined) {
                state.activeCrystalTrial = null;
                state.trialRawPointsLog = null;
            }
            state.activeChallenge = chId;
            state.challengeStartTime = now;
            Challenge.applyReset('infinity', true, false);
            if (typeof saveGame === 'function') saveGame();
            return true;
        },

        exitChallenge: function(isAbort = true) {
            const chId = state.activeChallenge;
            if (!chId) return false;

            if (isAbort) {
                if (!state.challengeCooldowns) state.challengeCooldowns = {};
                state.challengeCooldowns[chId] = Date.now() + 180000; // 3分間 (180,000ms)
            }

            state.activeChallenge = null;
            Challenge.applyReset('infinity', true, false);
            if (typeof saveGame === 'function') saveGame();
            return true;
        },

        abortChallenge: function() {
            return Challenge.exitChallenge(true);
        },

        isChallengeOnCooldown: function(chId, nowTime = Date.now()) {
            if (!state.challengeCooldowns || !state.challengeCooldowns[chId]) return false;
            if (nowTime < state.challengeCooldowns[chId]) return true;
            delete state.challengeCooldowns[chId];
            return false;
        },

        getChallengeCooldownRemaining: function(chId, nowTime = Date.now()) {
            if (!state.challengeCooldowns || !state.challengeCooldowns[chId]) return 0;
            const remain = state.challengeCooldowns[chId] - nowTime;
            if (remain <= 0) {
                delete state.challengeCooldowns[chId];
                return 0;
            }
            return remain;
        }
    };

    Object.assign(gameLogic, Challenge);
    window.gameLogic = gameLogic;
    window.Challenge = Challenge;

    // Ensure backward compatibility for Action module references
    if (window.Action) {
        window.Action.applyReset = Challenge.applyReset;
        window.Action.recordHistory = Challenge.recordHistory;
        window.Action.startChallenge = Challenge.startChallenge;
        window.Action.exitChallenge = Challenge.exitChallenge;
        window.Action.abortChallenge = Challenge.abortChallenge;
        window.Action.isChallengeOnCooldown = Challenge.isChallengeOnCooldown;
        window.Action.getChallengeCooldownRemaining = Challenge.getChallengeCooldownRemaining;
    }
})(window);
