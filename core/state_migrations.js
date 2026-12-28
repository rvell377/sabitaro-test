/**
 * 超次元・錆び落とし職人・錆太郎 - state_migrations.js
 * ゲーム状態（State）のバージョン移行および互換性保持 of 処理を管理します。
 */

(function(window) {
    const stateMigrations = {
        /**
         * 旧バージョン（v0.1.3以前）からのIC移行処理
         */
        migrateChallenges: function(loaded) {
            if (!loaded.challengeLevels) loaded.challengeLevels = {};
            
            // v0.1.4 以前の challengesCompleted (ID配列) を challengeLevels (ID:Lv1) へ移行
            if (Array.isArray(loaded.challengesCompleted) && loaded.challengesCompleted.length > 0) {
                // 旧ID -> 新ID のマッピング
                const mapping = {
                    2: 1, // 旧2 (Tick無効) -> 新1
                    5: 2, // 旧5 (減衰) -> 新2
                    3: 3, // 旧3 (1-2次元) -> 新3
                    1: 4, // 旧1 (1次元) -> 新4
                    9: 5, // 旧9 (コスト) -> 新5
                    10: 6, // 旧10 (実績無効) -> 新6
                    8: 7, // 旧8 (激減) -> 新7
                    6: 9, // 旧6 (8次元) -> 新9
                    7: 10 // 旧7 (全無効) -> 新10
                };

                loaded.challengesCompleted.forEach(oldId => {
                    const newId = mapping[oldId];
                    if (newId) {
                        // 移行済みでなければ Lv.1 クリアとして設定
                        if (!loaded.challengeLevels[newId]) loaded.challengeLevels[newId] = 1;
                    }
                });
                
                // 移行後は配列を空にする（新システムへの完全移行）
                loaded.challengesCompleted = [];
                console.log("v0.1.4 Migration: Challenges remapped and converted to level-based system.");
            }
        },

        /**
         * セーブデータ全体のマイグレーションと互換性の確保
         */
        migrate: function(loaded, initialState) {
            if (!loaded) return;

            // 1. 各種配列やQoL機能のデフォルト充填
            if (!loaded.autobuyers) {
                loaded.autobuyers = JSON.parse(JSON.stringify((initialState && initialState.autobuyers) || {}));
                if (loaded.autobuyers.crunchSettings) {
                    loaded.autobuyers.crunchSettings.peakEffLog = new Decimal(-Infinity);
                }
                if (!loaded.autobuyers.sacrificeSettings) {
                    loaded.autobuyers.sacrificeSettings = { multiplier: "1.1" };
                }
            } else {
                if (!loaded.autobuyers.crunchSettings) {
                    if (initialState && initialState.autobuyers && initialState.autobuyers.crunchSettings) {
                        loaded.autobuyers.crunchSettings = JSON.parse(JSON.stringify(initialState.autobuyers.crunchSettings));
                        loaded.autobuyers.crunchSettings.peakEffLog = new Decimal(-Infinity);
                    }
                } else {
                    const cs = loaded.autobuyers.crunchSettings;
                    const ics = (initialState && initialState.autobuyers && initialState.autobuyers.crunchSettings) || {};
                    if (cs.mode === undefined && ics.mode !== undefined) cs.mode = ics.mode;
                    if (cs.peakThreshold === undefined && ics.peakThreshold !== undefined) cs.peakThreshold = ics.peakThreshold;
                    if (cs.minTimeLimit === undefined && ics.minTimeLimit !== undefined) cs.minTimeLimit = ics.minTimeLimit;
                    if (cs.peakEffLog === undefined || cs.peakEffLog === null || cs.peakEffLog === "-Infinity") {
                        cs.peakEffLog = new Decimal(-Infinity);
                    } else if (!(cs.peakEffLog instanceof Decimal)) {
                        try {
                            const d = new Decimal(cs.peakEffLog);
                            cs.peakEffLog = (isNaN(d.mag) || isNaN(d.layer)) ? new Decimal(-Infinity) : d;
                        } catch (e) {
                            cs.peakEffLog = new Decimal(-Infinity);
                        }
                    }
                }
                if (!loaded.autobuyers.prestigeSettings && initialState && initialState.autobuyers && initialState.autobuyers.prestigeSettings) {
                    loaded.autobuyers.prestigeSettings = JSON.parse(JSON.stringify(initialState.autobuyers.prestigeSettings));
                }
                if (!loaded.autobuyers.sacrificeSettings) {
                    loaded.autobuyers.sacrificeSettings = (initialState && initialState.autobuyers && initialState.autobuyers.sacrificeSettings)
                        ? JSON.parse(JSON.stringify(initialState.autobuyers.sacrificeSettings))
                        : { multiplier: "1.1" };
                } else if (loaded.autobuyers.sacrificeSettings.multiplier === undefined || loaded.autobuyers.sacrificeSettings.multiplier === null || String(loaded.autobuyers.sacrificeSettings.multiplier).trim() === '') {
                    loaded.autobuyers.sacrificeSettings.multiplier = "1.1";
                }
            }

            if (!loaded.helpItemsViewed) loaded.helpItemsViewed = [];
            loaded.newsSeen = Math.max(0, Math.floor(Number(loaded.newsSeen) || 0));
            if (!Array.isArray(loaded.seenNewsIds)) {
                loaded.seenNewsIds = [];
            } else {
                loaded.seenNewsIds = [...new Set(loaded.seenNewsIds.map(id => Number(id)).filter(id => Number.isInteger(id) && id >= 0))];
            }
            loaded.newsDisplayCount = Math.max(0, Math.floor(Number(loaded.newsDisplayCount) || 0), loaded.newsSeen);
            loaded.newspaperReadCount = Math.max(0, Math.floor(Number(loaded.newspaperReadCount) || 0), loaded.seenNewsIds.length);
            if (!['classic', 'horizontal', 'modern', 'mobile'].includes(loaded.uiMode)) {
                loaded.uiMode = initialState.uiMode;
            }
            
            // 主要状態配列の存在と型を保証 (TypeErrorの発生を防止)
            if (!Array.isArray(loaded.prestigeMilestones)) loaded.prestigeMilestones = [];
            if (!Array.isArray(loaded.infinityMilestones)) loaded.infinityMilestones = [];
            if (!Array.isArray(loaded.achievements)) loaded.achievements = [];
            if (!Array.isArray(loaded.upgrades)) loaded.upgrades = [];
            if (!Array.isArray(loaded.infinityUpgrades)) loaded.infinityUpgrades = [];
            if (!Array.isArray(loaded.eternalUpgrades)) loaded.eternalUpgrades = [];
            
            // v0.1.4 新規項目の保証
            if (loaded.uiFocusLayer === undefined) loaded.uiFocusLayer = initialState.uiFocusLayer;
            if (loaded.showSidePanel === undefined) loaded.showSidePanel = initialState.showSidePanel;
            if (loaded.hasExplicitlySetUiMode === undefined) loaded.hasExplicitlySetUiMode = initialState.hasExplicitlySetUiMode;
            if (loaded.totalPrestigeCount === undefined) loaded.totalPrestigeCount = loaded.prestigeCount || 0;
            if (loaded.totalInfinityCount === undefined) loaded.totalInfinityCount = loaded.infinityCount || 0;
            const isInvalidHistoryLog = !loaded.historyLog
                || typeof loaded.historyLog !== 'object'
                || Array.isArray(loaded.historyLog)
                || (typeof Decimal !== 'undefined' && loaded.historyLog instanceof Decimal);
            if (isInvalidHistoryLog) {
                loaded.historyLog = initialState.historyLog
                    ? JSON.parse(JSON.stringify(initialState.historyLog))
                    : { prestige: [], infinity: [], eternity: [], crystallization: [] };
            } else {
                if (!Array.isArray(loaded.historyLog.prestige)) loaded.historyLog.prestige = [];
                if (!Array.isArray(loaded.historyLog.infinity)) loaded.historyLog.infinity = [];
                if (!Array.isArray(loaded.historyLog.eternity)) loaded.historyLog.eternity = [];
                if (!Array.isArray(loaded.historyLog.crystallization)) loaded.historyLog.crystallization = [];
            }
            if (!loaded.settings) {
                loaded.settings = {
                    soundEnabled: true,
                    autoSoundEnabled: false,
                    bgmEnabled: true,
                    seVolumePercent: 50,
                    bgmVolumePercent: 50,
                    resetTransformEffect: true,
                    holdToConfirmReset: true
                };
            } else {
                if (loaded.settings.soundEnabled === undefined) loaded.settings.soundEnabled = true;
                if (loaded.settings.autoSoundEnabled === undefined) loaded.settings.autoSoundEnabled = false;
                if (loaded.settings.bgmEnabled === undefined) loaded.settings.bgmEnabled = true;
                if (loaded.settings.seVolumePercent === undefined) loaded.settings.seVolumePercent = 50;
                if (loaded.settings.bgmVolumePercent === undefined) loaded.settings.bgmVolumePercent = 50;
                if (loaded.settings.resetTransformEffect === undefined) loaded.settings.resetTransformEffect = true;
                if (loaded.settings.holdToConfirmReset === undefined) loaded.settings.holdToConfirmReset = true;
            }

            // v0.1.6.01 Crystallization state migration & QoL check
            if (loaded.crystallizationCount === undefined) loaded.crystallizationCount = initialState.crystallizationCount !== undefined ? initialState.crystallizationCount : 0;
            if (loaded.rawCrystallon === undefined) loaded.rawCrystallon = initialState.rawCrystallon !== undefined ? initialState.rawCrystallon : 0;

            if (!loaded.crystalMass) {
                loaded.crystalMass = JSON.parse(JSON.stringify(initialState.crystalMass || { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 }));
            } else {
                if (loaded.crystalMass.goethite === undefined) loaded.crystalMass.goethite = 0;
                if (loaded.crystalMass.hematite === undefined) loaded.crystalMass.hematite = 0;
                if (loaded.crystalMass.magnetite === undefined) loaded.crystalMass.magnetite = 0;
                if (loaded.crystalMass.akaganeite === undefined) loaded.crystalMass.akaganeite = 0;
            }

            if (!loaded.reactorSettings) {
                loaded.reactorSettings = JSON.parse(JSON.stringify(initialState.reactorSettings || {
                    temperature: 20,
                    humidity: 50,
                    ph: 7.0,
                    aeration: 0,
                    topotaxyEnabled: false,
                    autoSafeVent: false,
                    autoSurgeEnabled: false,
                    autoSurgeThreshold: 145,
                    phaseCapRatios: { goethite: 100, hematite: 100, magnetite: 100 }
                }));
            } else {
                if (loaded.reactorSettings.temperature === undefined) loaded.reactorSettings.temperature = 20;
                if (loaded.reactorSettings.humidity === undefined) loaded.reactorSettings.humidity = 50;
                if (loaded.reactorSettings.ph === undefined) loaded.reactorSettings.ph = 7.0;
                if (loaded.reactorSettings.aeration === undefined) loaded.reactorSettings.aeration = 0;
                if (typeof loaded.reactorSettings.topotaxyEnabled !== 'boolean') loaded.reactorSettings.topotaxyEnabled = false;
                if (typeof loaded.reactorSettings.autoSafeVent !== 'boolean') loaded.reactorSettings.autoSafeVent = false;
                if (typeof loaded.reactorSettings.autoSurgeEnabled !== 'boolean') loaded.reactorSettings.autoSurgeEnabled = false;
                if (![100, 145, 195].includes(loaded.reactorSettings.autoSurgeThreshold)) {
                    loaded.reactorSettings.autoSurgeThreshold = 145;
                }
                if (!loaded.reactorSettings.phaseCapRatios || typeof loaded.reactorSettings.phaseCapRatios !== 'object' || Array.isArray(loaded.reactorSettings.phaseCapRatios)) {
                    loaded.reactorSettings.phaseCapRatios = { goethite: 100, hematite: 100, magnetite: 100 };
                } else {
                    ['goethite', 'hematite', 'magnetite'].forEach(phase => {
                        const val = loaded.reactorSettings.phaseCapRatios[phase];
                        if (typeof val !== 'number' || !Number.isFinite(val)) {
                            loaded.reactorSettings.phaseCapRatios[phase] = 100;
                        } else {
                            loaded.reactorSettings.phaseCapRatios[phase] = Math.min(100, Math.max(0, val));
                        }
                    });
                }
            }

            // v0.1.6.02 Crystallization Gallery state migration
            if (loaded.unlockedSculptures === undefined) loaded.unlockedSculptures = [];
            if (loaded.exhibitionSlots === undefined) loaded.exhibitionSlots = [null];
            if (loaded.crystalMassCap === undefined) loaded.crystalMassCap = 200.0;

            // v0.1.6.03 Crystallization Studies & Trials state migration
            if (loaded.crystalPoints === undefined) loaded.crystalPoints = 0;

            // 課題④: 旧プロパティ名 latticeStudies からの移行および研究IDの型正規化・重複排除
            if (loaded.latticeStudies !== undefined) {
                if (!loaded.unlockedStudies) {
                    loaded.unlockedStudies = Array.isArray(loaded.latticeStudies) ? loaded.latticeStudies : [];
                } else if (Array.isArray(loaded.latticeStudies)) {
                    loaded.unlockedStudies = loaded.unlockedStudies.concat(loaded.latticeStudies);
                }
                delete loaded.latticeStudies;
            }
            if (loaded.unlockedStudies === undefined || !Array.isArray(loaded.unlockedStudies)) {
                loaded.unlockedStudies = [];
            }
            // IDを数値型に変換、NaNおよび非正数を排除し重複削除
            loaded.unlockedStudies = [...new Set(
                loaded.unlockedStudies
                    .map(id => Number(id))
                    .filter(id => !isNaN(id) && id > 0)
            )];

            if (loaded.trialLevels === undefined) loaded.trialLevels = {};
            if (loaded.activeCrystalTrial === undefined) loaded.activeCrystalTrial = null;

            // v0.1.6.04 Crystallization Reset state migration
            if (loaded.respecCrystalStudies === undefined) loaded.respecCrystalStudies = false;
            if (loaded.crystallizationRealTime === undefined) loaded.crystallizationRealTime = 0;
            if (loaded.crystallizationGameTime === undefined) loaded.crystallizationGameTime = 0;
            if (loaded.lastCrystallizationTime === undefined) loaded.lastCrystallizationTime = Date.now();

            // v0.1.6.08 Crystallization Presets state migration
            if (!Array.isArray(loaded.crystalPresets) || loaded.crystalPresets.length !== 3) {
                if (Array.isArray(loaded.crystalPresets)) {
                    while (loaded.crystalPresets.length < 3) loaded.crystalPresets.push(null);
                    loaded.crystalPresets = loaded.crystalPresets.slice(0, 3);
                } else {
                    loaded.crystalPresets = [null, null, null];
                }
            }
            // 課題④: プリセットスロット内の各研究IDも数値型に正規化・重複排除
            loaded.crystalPresets = loaded.crystalPresets.map(preset => {
                if (!Array.isArray(preset)) return null;
                return [...new Set(
                    preset
                        .map(id => Number(id))
                        .filter(id => !isNaN(id) && id > 0)
                )];
            });

            // 課題⑧: 不正なゴーストキー dim1〜dim8 の完全クリーンアップ
            if (loaded.autobuyers && typeof loaded.autobuyers === 'object') {
                for (let i = 1; i <= 8; i++) {
                    delete loaded.autobuyers[`dim${i}`];
                }
            }

            // 課題⑨: IC6〜10 の上限整合性維持（未結晶化時は上限5、結晶化後は上限8）
            const ic610Cap = ((loaded.crystallizationCount || 0) === 0 && (loaded.totalCrystallizationCount || 0) === 0) ? 5 : 8;
            if (loaded.challengeLevels && typeof loaded.challengeLevels === 'object') {
                for (let ic = 6; ic <= 10; ic++) {
                    if (loaded.challengeLevels[ic] > ic610Cap) {
                        loaded.challengeLevels[ic] = ic610Cap;
                    }
                }
            }
            if (loaded.challengeMaxLevels && typeof loaded.challengeMaxLevels === 'object') {
                for (let ic = 6; ic <= 10; ic++) {
                    if (loaded.challengeMaxLevels[ic] > ic610Cap) {
                        loaded.challengeMaxLevels[ic] = ic610Cap;
                    }
                }
            }
            
            // v0.1.6.05 Crystallization Phase 3.2
            if (loaded.reactorSettings) {
                if (typeof loaded.reactorSettings.temperature !== 'number' || isNaN(loaded.reactorSettings.temperature)) loaded.reactorSettings.temperature = 20;
                if (typeof loaded.reactorSettings.humidity !== 'number' || isNaN(loaded.reactorSettings.humidity)) loaded.reactorSettings.humidity = 50;
                if (typeof loaded.reactorSettings.ph !== 'number' || isNaN(loaded.reactorSettings.ph)) loaded.reactorSettings.ph = 7.0;
                if (typeof loaded.reactorSettings.aeration !== 'number' || isNaN(loaded.reactorSettings.aeration)) loaded.reactorSettings.aeration = 0;
            }
            
            // pointsLog が 0 以下の場合は 0 に補正
            const isPointsLogNegative = (loaded.pointsLog && typeof loaded.pointsLog.lt === 'function') 
                ? loaded.pointsLog.lt(0) 
                : (Number(loaded.pointsLog) < 0);
            if (isPointsLogNegative) {
                loaded.pointsLog = new Decimal(0);
            }

            // 2. チャレンジ移行
            this.migrateChallenges(loaded);

            // v0.1.6.06 challengeMaxLevels migration
            if (loaded.challengeMaxLevels === undefined) {
                loaded.challengeMaxLevels = {};
                if (loaded.challengeLevels) {
                    for (const chId in loaded.challengeLevels) {
                        loaded.challengeMaxLevels[chId] = loaded.challengeLevels[chId];
                    }
                }
            }

            // v0.1.6.08 achievementDates migration
            if (!loaded.achievementDates) {
                loaded.achievementDates = {};
                if (Array.isArray(loaded.achievements)) {
                    loaded.achievements.forEach(achId => {
                        loaded.achievementDates[achId] = Date.now();
                    });
                }
            }

            // v0.1.6.09 Crystal Resonance migration
            if (!loaded.crystalResonance) {
                loaded.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
            } else {
                if (typeof loaded.crystalResonance.harmonicEnergy !== 'number' || isNaN(loaded.crystalResonance.harmonicEnergy) || loaded.crystalResonance.harmonicEnergy < 0) {
                    loaded.crystalResonance.harmonicEnergy = 0;
                }
                if (!['needle', 'plate', 'octa', 'symphony'].includes(loaded.crystalResonance.activeMode)) {
                    loaded.crystalResonance.activeMode = 'needle';
                }
            }

            // v0.1.7.00 Crystal Polishing & Masterpiece Sculptures migration
            if (!loaded.sculpturePolish || typeof loaded.sculpturePolish !== 'object' || Array.isArray(loaded.sculpturePolish)) {
                loaded.sculpturePolish = {};
            }
            if (typeof loaded.topotaxySteam !== 'number' || isNaN(loaded.topotaxySteam) || loaded.topotaxySteam < 0) {
                loaded.topotaxySteam = 0;
            }

            // v0.1.7.01 Step 1: Supersaturation & Crystal Surge migration
            if (typeof loaded.reactorSupersaturation !== 'number' || isNaN(loaded.reactorSupersaturation) || loaded.reactorSupersaturation < 0) {
                loaded.reactorSupersaturation = 0.0;
            } else {
                loaded.reactorSupersaturation = Math.min(200.0, Math.max(0.0, loaded.reactorSupersaturation));
            }
            if (typeof loaded.reactorDissolvedSolute !== 'number' || isNaN(loaded.reactorDissolvedSolute) || loaded.reactorDissolvedSolute < 0) {
                loaded.reactorDissolvedSolute = 0.0;
            }
            if (typeof loaded.crystalPolishingPowder !== 'number' || isNaN(loaded.crystalPolishingPowder) || loaded.crystalPolishingPowder < 0) {
                loaded.crystalPolishingPowder = 0.0;
            }

            // v0.1.7.01 Step 2: Aeration Valve migration
            if (loaded.reactorSettings) {
                if (typeof loaded.reactorSettings.aeration !== 'number' || isNaN(loaded.reactorSettings.aeration)) {
                    loaded.reactorSettings.aeration = 0;
                } else {
                    loaded.reactorSettings.aeration = Math.min(100, Math.max(-100, Math.round(loaded.reactorSettings.aeration)));
                }
            }

            // v0.1.7.02 Step 3: Hydrothermal Overclock & Vent Valve migration (strict finite checks)
            if (typeof loaded.reactorPressure !== 'number' || !Number.isFinite(loaded.reactorPressure) || loaded.reactorPressure < 0) {
                loaded.reactorPressure = 0.0;
            } else {
                loaded.reactorPressure = Math.min(100.0, Math.max(0.0, loaded.reactorPressure));
            }

            if (typeof loaded.reactorBlowoutPenalty !== 'number' || !Number.isFinite(loaded.reactorBlowoutPenalty) || loaded.reactorBlowoutPenalty < 0) {
                loaded.reactorBlowoutPenalty = 0.0;
            } else {
                loaded.reactorBlowoutPenalty = Math.min(60.0, Math.max(0.0, loaded.reactorBlowoutPenalty));
            }

            loaded.crystalReactorBlowouts = Math.max(0, Math.floor(Number(loaded.crystalReactorBlowouts) || 0));

            if (typeof loaded.reactorSteamBoostTimer !== 'number' || !Number.isFinite(loaded.reactorSteamBoostTimer) || loaded.reactorSteamBoostTimer < 0) {
                loaded.reactorSteamBoostTimer = 0.0;
            } else {
                loaded.reactorSteamBoostTimer = Math.min(60.0, Math.max(0.0, loaded.reactorSteamBoostTimer));
            }

            if (typeof loaded.reactorVentCooldown !== 'number' || !Number.isFinite(loaded.reactorVentCooldown) || loaded.reactorVentCooldown < 0) {
                loaded.reactorVentCooldown = 0.0;
            } else {
                loaded.reactorVentCooldown = Math.min(60.0, Math.max(0.0, loaded.reactorVentCooldown));
            }

            // v0.1.7.03 Step 4: Ostwald Warm-Bath Ripening & Seed Bedrock migration
            loaded.reactorRipeningActive = Boolean(loaded.reactorRipeningActive);

            // v0.1.6.11 Crystal Achievement Tracking Flags migration (preserved across resets)
            loaded.reactorEverSurged = Boolean(loaded.reactorEverSurged);
            if (typeof loaded.reactorMaxSurgeSigma !== 'number' || !Number.isFinite(loaded.reactorMaxSurgeSigma) || loaded.reactorMaxSurgeSigma < 0) {
                loaded.reactorMaxSurgeSigma = 0;
            } else {
                loaded.reactorMaxSurgeSigma = Math.min(200.0, Math.max(0, loaded.reactorMaxSurgeSigma));
            }
            loaded.reactorEverSupercritical = Boolean(loaded.reactorEverSupercritical);
            loaded.reactorEverRipened = Boolean(loaded.reactorEverRipened);
            loaded.reactorEverImprinted = Boolean(loaded.reactorEverImprinted);

            if (!loaded.reactorSeedBedrock || typeof loaded.reactorSeedBedrock !== 'object' || Array.isArray(loaded.reactorSeedBedrock)) {
                loaded.reactorSeedBedrock = { goethite: 0.0, hematite: 0.0, magnetite: 0.0 };
            } else {
                ['goethite', 'hematite', 'magnetite'].forEach(phase => {
                    const val = loaded.reactorSeedBedrock[phase];
                    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
                        loaded.reactorSeedBedrock[phase] = 0.0;
                    } else {
                        loaded.reactorSeedBedrock[phase] = Math.min(1000.0, Math.max(0.0, val));
                    }
                });
            }

            // v0.1.7.04 Phase 1: Offline Progress & Infinite Click Scaling migration
            if (loaded.lastOfflineSummary === undefined) loaded.lastOfflineSummary = null;
            if (typeof loaded.lastOfflineSeconds !== 'number' || !Number.isFinite(loaded.lastOfflineSeconds) || loaded.lastOfflineSeconds < 0) {
                loaded.lastOfflineSeconds = 0;
            }

            // v0.1.7.05 Phase 2: Crystal Milestones migration
            if (!Array.isArray(loaded.crystalMilestones)) {
                loaded.crystalMilestones = [];
            }

            // v0.1.7.06 Phase 3: Tutorial Architecture migration
            if (loaded.hasSeenCrystallizationTutorial === undefined) {
                loaded.hasSeenCrystallizationTutorial = Boolean(loaded.crystallizationCount > 0);
            } else {
                loaded.hasSeenCrystallizationTutorial = Boolean(loaded.hasSeenCrystallizationTutorial);
            }

            // v0.1.7.07 Phase 4: Automation progressive disclosure migration
            if (loaded.hasUnlockedAutomation === undefined) {
                const hasICClear = loaded.challengeLevels && Object.values(loaded.challengeLevels).some(lvl => lvl > 0);
                const hasBC = (loaded.infinityCount > 0) || (loaded.totalInfinityCount > 0);
                const hasCryst = (loaded.crystallizationCount > 0) || (loaded.totalCrystallizationCount > 0);
                loaded.hasUnlockedAutomation = Boolean(hasICClear || hasBC || hasCryst);
            } else {
                loaded.hasUnlockedAutomation = Boolean(loaded.hasUnlockedAutomation);
            }

            // Total crystallization count migration & synchronization
            if (loaded.totalCrystallizationCount === undefined) {
                loaded.totalCrystallizationCount = Number(loaded.crystallizationCount || 0);
            } else {
                loaded.totalCrystallizationCount = Math.max(Number(loaded.totalCrystallizationCount || 0), Number(loaded.crystallizationCount || 0));
            }

            // Max & Cumulative Rust tracking migration
            const curPts = (loaded.pointsLog instanceof Decimal) ? loaded.pointsLog : new Decimal(loaded.pointsLog !== undefined ? loaded.pointsLog : 1);
            if (loaded.maxPointsLog === undefined || loaded.maxPointsLog === null) {
                loaded.maxPointsLog = curPts;
            } else {
                const mp = (loaded.maxPointsLog instanceof Decimal) ? loaded.maxPointsLog : new Decimal(loaded.maxPointsLog);
                loaded.maxPointsLog = decGt(curPts, mp) ? curPts : mp;
            }
            if (loaded.totalRustLog === undefined || loaded.totalRustLog === null) {
                loaded.totalRustLog = loaded.maxPointsLog;
            } else {
                const tr = (loaded.totalRustLog instanceof Decimal) ? loaded.totalRustLog : new Decimal(loaded.totalRustLog);
                loaded.totalRustLog = decGt(loaded.maxPointsLog, tr) ? loaded.maxPointsLog : tr;
            }

            // Automation toggles & stats migration
            if (loaded.autobuyers && typeof loaded.autobuyers === 'object') {
                if (loaded.autobuyers.autoClick === undefined) loaded.autobuyers.autoClick = true;
                if (loaded.autobuyers.normalUpgrades === undefined) loaded.autobuyers.normalUpgrades = true;
                if (loaded.autobuyers.infUpgrades === undefined) loaded.autobuyers.infUpgrades = false;
            }
            if (!loaded.autoStats || typeof loaded.autoStats !== 'object') {
                loaded.autoStats = { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
            } else {
                ['dimBuys', 'tickBuys', 'upgradeBuys', 'crunches', 'prestiges', 'sacrifices', 'autoClicks'].forEach(k => {
                    const v = Number(loaded.autoStats[k]);
                    loaded.autoStats[k] = (Number.isFinite(v) && v >= 0) ? v : 0;
                });
            }

            // Migrate legacy duplicate top-level crystal aliases into canonical fields and delete stale duplicates
            if (loaded.polishingPowder !== undefined) {
                const legacyVal = Number(loaded.polishingPowder);
                if (Number.isFinite(legacyVal) && legacyVal > 0 && (!loaded.crystalPolishingPowder || loaded.crystalPolishingPowder === 0)) {
                    loaded.crystalPolishingPowder = legacyVal;
                }
                delete loaded.polishingPowder;
            }
            if (loaded.harmonicEnergy !== undefined) {
                const legacyVal = Number(loaded.harmonicEnergy);
                if (Number.isFinite(legacyVal) && legacyVal > 0 && loaded.crystalResonance && (!loaded.crystalResonance.harmonicEnergy || loaded.crystalResonance.harmonicEnergy === 0)) {
                    loaded.crystalResonance.harmonicEnergy = legacyVal;
                }
                delete loaded.harmonicEnergy;
            }
            if (loaded.crystalMass) {
                const aliasMap = [
                    ['goethiteMass', 'goethite'],
                    ['hematiteMass', 'hematite'],
                    ['magnetiteMass', 'magnetite'],
                    ['akaganeite', 'akaganeite']
                ];
                aliasMap.forEach(([legacyKey, canonicalKey]) => {
                    if (loaded[legacyKey] !== undefined) {
                        const legacyVal = Number(loaded[legacyKey]);
                        if (Number.isFinite(legacyVal) && legacyVal > 0 && (!loaded.crystalMass[canonicalKey] || loaded.crystalMass[canonicalKey] === 0)) {
                            loaded.crystalMass[canonicalKey] = legacyVal;
                        }
                        delete loaded[legacyKey];
                    }
                });
            } else {
                delete loaded.goethiteMass;
                delete loaded.hematiteMass;
                delete loaded.magnetiteMass;
                delete loaded.akaganeite;
            }

            // v0.1.7 Phase 1: Onboarding & Communication System (Major Update & Changelog)
            if (loaded.lastSeenMajorUpdateVersion === undefined) {
                loaded.lastSeenMajorUpdateVersion = null;
            }

            // v0.1.6.09 Phase 2: Dynamic Apprenticeship Guide Tutorial (見習い職人動的チュートリアル)
            const isVeteran = (Number(loaded.totalPrestigeCount || 0) > 0) ||
                              (Number(loaded.prestigeCount || 0) > 0) ||
                              (Number(loaded.infinityCount || 0) > 0) ||
                              (Number(loaded.totalInfinityCount || 0) > 0) ||
                              (Number(loaded.crystallizationCount || 0) > 0) ||
                              (Number(loaded.totalCrystallizationCount || 0) > 0);

            if (!loaded.tutorialGuide || typeof loaded.tutorialGuide !== 'object') {
                loaded.tutorialGuide = isVeteran
                    ? { step: 5, completed: true, enabled: true, dismissed: false }
                    : { step: 0, completed: false, enabled: true, dismissed: false };
            } else {
                if (typeof loaded.tutorialGuide.step !== 'number' || isNaN(loaded.tutorialGuide.step) || loaded.tutorialGuide.step < 0) {
                    loaded.tutorialGuide.step = isVeteran ? 5 : 0;
                } else {
                    loaded.tutorialGuide.step = Math.min(5, Math.max(0, Math.floor(loaded.tutorialGuide.step)));
                }
                loaded.tutorialGuide.completed = Boolean(loaded.tutorialGuide.completed !== undefined ? loaded.tutorialGuide.completed : isVeteran);
                loaded.tutorialGuide.enabled = loaded.tutorialGuide.enabled !== undefined ? Boolean(loaded.tutorialGuide.enabled) : true;
                loaded.tutorialGuide.dismissed = Boolean(loaded.tutorialGuide.dismissed);
            }
        }
    };

    window.stateMigrations = stateMigrations;
})(window);
