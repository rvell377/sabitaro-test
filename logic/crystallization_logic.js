/**
 * 超次元・錆び落とし職人・錆太郎 - crystallization_logic.js
 * 結晶化ロジック（計算・アクション・リセット・チックシミュレーション）
 */

(function(window) {
    const Calc = window.Calc || {};
    const Action = window.Action || {};
    const gameLogic = window.gameLogic || {};

    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

    // ==========================================
    // 1. 計算関連 (Calc) の拡張
    // ==========================================
    Object.assign(Calc, {
        getCrystalFitness: function(phase, t, h, ph, aeration) {
            const p = (phase || '').toLowerCase();
            const hasStudy3 = state.unlockedStudies && state.unlockedStudies.includes(3);
            const marginMult = hasStudy3 ? 1.1 : 1.0;
            const aer = Math.max(-100, Math.min(100, aeration !== undefined ? Number(aeration) : (((state.reactorSettings && state.reactorSettings.aeration !== undefined) ? Number(state.reactorSettings.aeration) : 0) || 0)));

            if (p === 'goethite') {
                const f_T = Math.exp(-Math.pow(t - 30, 2) / (2 * Math.pow(5.0 * marginMult, 2)));
                const f_H = Math.exp(-Math.pow(h - 92.5, 2) / (2 * Math.pow(7.5 * marginMult, 2)));
                const f_pH = Math.exp(-Math.pow(ph - 6.0, 2) / (2 * Math.pow(0.5 * marginMult, 2)));
                let f_aer = 1.0;
                if (aer > 0) {
                    f_aer = 1.0 + (aer / 100.0) * 0.30; // Aerobic (+40~+100) bonus up to 1.30x
                } else if (aer < 0) {
                    f_aer = 1.0 + (aer / 100.0) * 0.40; // Deaerated (-50~-100) down to 0.60x
                }
                return f_T * f_H * f_pH * f_aer;
            } else if (p === 'hematite') {
                const f_T = Math.exp(-Math.pow(t - 125, 2) / (2 * Math.pow(15.0 * marginMult, 2)));
                const f_H = Math.exp(-Math.pow(h - 5.0, 2) / (2 * Math.pow(5.0 * marginMult, 2)));
                const f_pH = Math.exp(-Math.pow(ph - 4.0, 2) / (2 * Math.pow(1.0 * marginMult, 2)));
                let f_aer = 1.0;
                if (aer >= -20 && aer <= 40) {
                    f_aer = 1.15 - Math.pow((aer - 10) / 50.0, 2) * 0.10; // Peak ~1.15x in -20~+40
                } else if (aer < -20) {
                    f_aer = 1.114 - ((-aer - 20) / 80.0) * 0.35; // Down to ~0.76x at -100
                } else {
                    f_aer = 1.114 - ((aer - 40) / 60.0) * 0.25; // Down to ~0.86x at +100
                }
                return f_T * f_H * f_pH * f_aer;
            } else if (p === 'magnetite') {
                const f_T = Math.exp(-Math.pow(t - 70, 2) / (2 * Math.pow(10.0 * marginMult, 2)));
                const f_H = Math.exp(-Math.pow(h - 95.0, 2) / (2 * Math.pow(5.0 * marginMult, 2)));
                const f_pH = Math.exp(-Math.pow(ph - 10.5, 2) / (2 * Math.pow(1.0 * marginMult, 2)));
                let fit = f_T * f_H * f_pH;
                if (state.unlockedStudies && state.unlockedStudies.includes(63)) {
                    fit *= 1.3;
                }
                let f_aer = 1.0;
                if (aer <= 0) {
                    if (aer >= -60) {
                        f_aer = 1.0 + (-aer / 60.0) * 0.40; // -40~-80 bonus up to 1.40x (peak at -60)
                    } else {
                        f_aer = 1.40 - ((-aer - 60) / 40.0) * 0.10; // -80 -> 1.35x, -100 -> 1.30x
                    }
                } else {
                    f_aer = 1.0 - (aer / 100.0) * 0.75; // Strong oxidation drops down to 0.25x
                }
                return fit * f_aer;
            } else if (p === 'akaganeite') {
                const f_T = Math.exp(-Math.pow(t - 30, 2) / (2 * Math.pow(15.0 * marginMult, 2)));
                const f_H = Math.exp(-Math.pow(h - 90.0, 2) / (2 * Math.pow(10.0 * marginMult, 2)));
                const f_pH = 1 / (1 + Math.exp((ph - 3.0) * 2.0)); // Accelerated under low pH
                let f_aer = 1.0;
                if (aer > 0) {
                    f_aer = 1.0 + (aer / 100.0) * 0.50; // Strong oxidation accelerates up to 1.50x
                } else if (aer <= -50) {
                    // N2 deaeration (-50 or below) suppresses akaganeite generation by 80% (0.20x or lower)
                    f_aer = 0.20 - ((-aer - 50) / 50.0) * 0.10;
                } else {
                    f_aer = 1.0 - (-aer / 50.0) * 0.80;
                }
                return f_T * f_H * f_pH * f_aer;
            }
            return 0.0;
        },

        getMaxExhibitionSlots: function() {
            const hasStudy1 = state.unlockedStudies && state.unlockedStudies.includes(1);
            const hasStudy92 = state.unlockedStudies && state.unlockedStudies.includes(92);
            let slots = 1 + (hasStudy1 ? 1 : 0) + (hasStudy92 ? 1 : 0);
            if (state.crystalMilestones) {
                if (state.crystalMilestones.includes('cryst_mile_6')) {
                    slots += 1;
                }
                if (state.crystalMilestones.includes('cryst_mile_10')) {
                    slots = 4;
                } else if (state.crystalMilestones.includes('cryst_mile_8')) {
                    slots += 1;
                }
            }
            return Math.min(4, Math.max(1, slots));
        },

        getPhaseCapRatio: function(phase) {
            const ratios = state.reactorSettings && state.reactorSettings.phaseCapRatios;
            if (!ratios || typeof ratios !== 'object') return 100;
            const raw = ratios[phase];
            if (typeof raw !== 'number' || !Number.isFinite(raw)) return 100;
            return Math.min(100, Math.max(0, raw));
        },

        getMaxCrystalMassCap: function() {
            if (!state.trialLevels) state.trialLevels = {};
            let cap = 200.0;
            if (window.GAME_DATA && window.GAME_DATA.crystalTrials) {
                window.GAME_DATA.crystalTrials.forEach(t => {
                    if (state.trialLevels[t.id] >= 1) {
                        cap += (t.capBonus || 0);
                    }
                });
            } else {
                if (state.trialLevels[1] >= 1) cap += 500;
                if (state.trialLevels[2] >= 1) cap += 1500;
                if (state.trialLevels[3] >= 1) cap += 5000;
                if (state.trialLevels[4] >= 1) cap += 20000;
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(61)) {
                cap *= 1.2;
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(105)) {
                cap *= 1.5;
            }
            return cap;
        },

        getMaxPolishLevel: function() {
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_monument_sabi')) {
                return 25;
            }
            return 10;
        },

        getSculptureXpReq: function(level) {
            return Math.floor(60 * Math.pow(1.5, level || 0));
        },

        getSculpturePolishMultiplier: function(sculptureId) {
            const p = (state.sculpturePolish && state.sculpturePolish[sculptureId]) ? (state.sculpturePolish[sculptureId].level || 0) : 0;
            return 1 + 0.15 * p + 0.02 * Math.pow(p, 1.4);
        },

        addSculptureXp: function(sculptureId, amount) {
            if (!sculptureId || amount <= 0) return;
            if (!state.sculpturePolish) state.sculpturePolish = {};
            if (!state.sculpturePolish[sculptureId]) state.sculpturePolish[sculptureId] = { level: 0, xp: 0 };
            const maxLevel = this.getMaxPolishLevel();
            const p = state.sculpturePolish[sculptureId];
            if (p.level >= maxLevel) {
                p.xp = 0;
                return;
            }
            p.xp += amount;
            let req = this.getSculptureXpReq(p.level);
            while (p.xp >= req && p.level < maxLevel) {
                p.xp -= req;
                p.level += 1;
                req = this.getSculptureXpReq(p.level);
            }
            if (p.level >= maxLevel) {
                p.xp = 0;
            }
        },

        getActiveExhibitionSynergies: function() {
            if (!state.exhibitionSlots || !Array.isArray(state.exhibitionSlots)) return [];
            const active = [];
            const slots = state.exhibitionSlots;
            const polish = state.sculpturePolish || {};

            // Master Workshop: sc_scraper + sc_precision_chisel
            if (slots.includes('sc_scraper') && slots.includes('sc_precision_chisel')) {
                active.push('master_workshop');
            }
            // Perpetual Chrono: sc_gear + sc_chronos_dial
            if (slots.includes('sc_gear') && slots.includes('sc_chronos_dial')) {
                active.push('perpetual_chrono');
            }
            // Metallurgical Trinity: sc_tablet + sc_transmutation_furnace + sc_monument_sabi
            if (slots.includes('sc_tablet') && slots.includes('sc_transmutation_furnace') && slots.includes('sc_monument_sabi')) {
                active.push('metallurgical_trinity');
            }
            // Grand Symphony: sc_astrolabe_resonance + 2 sculptures with polish level >= 5
            if (slots.includes('sc_astrolabe_resonance')) {
                let lvl5Count = 0;
                slots.forEach(sId => {
                    if (sId && polish[sId] && polish[sId].level >= 5) {
                        lvl5Count++;
                    }
                });
                if (lvl5Count >= 2) {
                    active.push('grand_symphony');
                }
            }
            return active;
        },

        hasExhibitionSynergy: function(synergyId) {
            return this.getActiveExhibitionSynergies().includes(synergyId);
        },

        getCrystalHarmony: function() {
            const mG = (state.crystalMass && state.crystalMass.goethite) || 0;
            const mH = (state.crystalMass && state.crystalMass.hematite) || 0;
            const mM = (state.crystalMass && state.crystalMass.magnetite) || 0;
            const M = mG + mH + mM;
            if (M <= 0) return 0;
            const pG = mG / M;
            const pH = mH / M;
            const pM = mM / M;
            const dev = Math.pow(pG - 1/3, 2) + Math.pow(pH - 1/3, 2) + Math.pow(pM - 1/3, 2);
            // 均等比率(1:1:1)でdev=0 -> harmony=1.0、単一相でdev=2/3 -> harmony=0.0
            let harmony = Math.min(1.0, Math.max(0, 1 - Math.sqrt(dev / (2 / 3))));

            // sc_astrolabe_resonance: Minimum Harmony floor 0.40
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_astrolabe_resonance')) {
                harmony = Math.max(0.40, harmony);
            }
            if (this.hasExhibitionSynergy('grand_symphony')) {
                harmony = Math.max(0.60, harmony);
            }
            return harmony;
        },

        getHarmonicEnergyGainPerSec: function() {
            const harmony = this.getCrystalHarmony();
            if (harmony <= 0.01) return 0;
            const mG = (state.crystalMass && state.crystalMass.goethite) || 0;
            const mH = (state.crystalMass && state.crystalMass.hematite) || 0;
            const mM = (state.crystalMass && state.crystalMass.magnetite) || 0;
            const M = mG + mH + mM;
            if (M <= 0) return 0;
            let rate = Math.sqrt(M) * Math.pow(harmony, 2) * 0.1;
            if (state.unlockedStudies && state.unlockedStudies.includes(104)) rate *= 1.5;

            // sc_astrolabe_resonance: Harmonic Energy gain x3.5
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_astrolabe_resonance')) {
                const pMult = this.getSculpturePolishMultiplier('sc_astrolabe_resonance');
                rate *= (3.5 * pMult);
            }
            // Grand Symphony synergy: HE gain x2
            if (this.hasExhibitionSynergy('grand_symphony')) {
                rate *= 2.0;
            }
            return rate;
        },

        getResonanceBonus: function(mode) {
            if (!state.crystalResonance) return 1.0;
            const he = state.crystalResonance.harmonicEnergy || 0;
            if (he <= 0) return 1.0;
            const activeMode = state.crystalResonance.activeMode || 'needle';

            // sc_astrolabe_resonance: Resonance mode exponents +0.06
            let expBonus = 0;
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_astrolabe_resonance')) {
                const pMult = this.getSculpturePolishMultiplier('sc_astrolabe_resonance');
                expBonus = 0.06 * pMult;
            }

            const logHe = Math.log10(1 + he);
            const hasCT1 = (state.trialLevels && state.trialLevels[1] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(1));
            const hasCT2 = (state.trialLevels && state.trialLevels[2] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(2));
            const hasCT3 = (state.trialLevels && state.trialLevels[3] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(3));
            const hasCT4 = (state.trialLevels && state.trialLevels[4] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(4));
            const ctTier = hasCT4 ? 4 : (hasCT3 ? 3 : (hasCT2 ? 2 : (hasCT1 ? 1 : 0)));

            let bonus = 1.0;
            if (mode === 'needle' && activeMode === 'needle') {
                // CT段階連動キャップ (通常成長は維持しつつ、Pre-CT1および長期放置での指数暴走を上限で完全遮断)
                const needleCaps = [0.5, 5.5, 10.0, 20.0, 28.0];
                bonus = 1 + Math.min(needleCaps[ctTier], Math.pow(he, 0.35 + expBonus));
            } else if (mode === 'plate' && activeMode === 'plate') {
                const plateCaps = [0.4, 1.0, 2.0, 3.5, 5.0];
                bonus = 1 + Math.min(plateCaps[ctTier], Math.pow(he, 0.3 + expBonus));
            } else if (mode === 'octa' && activeMode === 'octa') {
                const octaCaps = [2.0, 3.0, 4.5, 6.5, 8.0];
                bonus = 1 + Math.min(octaCaps[ctTier], Math.pow(he, 0.25 + expBonus));
            } else if (mode === 'symphony' && activeMode === 'symphony') {
                // CT段階連動キャップ (Pre-CT1は最大1.25x、CT進行に応じて最大5.5xへ開放し放置暴走を防止)
                const symCaps = [0.25, 1.5, 2.5, 3.5, 4.5];
                bonus = 1 + Math.min(symCaps[ctTier], Math.pow(he, 0.2 + expBonus));
            }

            if (this.hasExhibitionSynergy('grand_symphony')) {
                bonus = 1 + (bonus - 1) * 1.25;
            }
            return bonus;
        },

        getCrystallonGain: function() {
            let pointsLogNum = typeof state.pointsLog === 'object' ? state.pointsLog.toNumber() : Number(state.pointsLog);
            if (pointsLogNum < 924.75) return new Decimal(0);
            
            let diff = pointsLogNum - 924.75;
            const count = state.crystallizationCount || 0;
            const CRYST_LIMITS = [15, 30, 80, 200, 450, 800, 1500, 2500];
            
            const hasStudy99 = state.unlockedStudies && state.unlockedStudies.includes(99);
            // 天井制限の適用
            if (!hasStudy99 && count < CRYST_LIMITS.length) {
                diff = Math.min(diff, CRYST_LIMITS[count]);
            }
            
            const baseGrant = (count === 0) ? 12 : (count === 1) ? 15 : 10;
            let calculated = Math.floor(Math.pow(10, Math.sqrt(diff) * 0.12));
            return new Decimal(Math.max(baseGrant, calculated));
        },

        getCPGain: function() {
            let pointsLogNum = typeof state.pointsLog === 'object' ? state.pointsLog.toNumber() : Number(state.pointsLog);
            if (pointsLogNum < 924.75) return 0;
            let baseCP = 2;
            if (state.unlockedStudies && state.unlockedStudies.includes(4)) baseCP += 1;
            let cpGain = baseCP;
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_tablet')) {
                const pMult = this.getSculpturePolishMultiplier('sc_tablet');
                cpGain *= (2 * pMult);
            }
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_monument_sabi')) {
                const pMult = this.getSculpturePolishMultiplier('sc_monument_sabi');
                cpGain *= (3 * pMult);
            }
            if (this.hasExhibitionSynergy('metallurgical_trinity')) {
                cpGain *= 1.5;
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(72)) {
                let clearedTrials = 0;
                if (state.trialLevels) {
                    Object.values(state.trialLevels).forEach(lvl => {
                        if (lvl >= 1) clearedTrials++;
                    });
                }
                cpGain *= (1 + clearedTrials * 0.2);
            }

            // 101: 首部中枢 (CP獲得量 1.5倍)
            if (state.unlockedStudies && state.unlockedStudies.includes(101)) {
                cpGain *= 1.5;
            }
            // 109: 胴体中部 (研究数につき +5%)
            if (state.unlockedStudies && state.unlockedStudies.includes(109)) {
                const studyCount = state.unlockedStudies.length;
                cpGain *= (1 + studyCount * 0.05);
            }
            // 112: 胴体下部 (結晶量ベースボーナスCP)
            if (state.unlockedStudies && state.unlockedStudies.includes(112)) {
                const rawC = Math.max(state.rawCrystallon || 0, (typeof Calc.getTotalCrystalMass === 'function') ? Calc.getTotalCrystalMass() : 0);
                const bonus = Math.floor(Math.pow(rawC, 0.25));
                cpGain += bonus;
            }

            // IC 10 Lv. 6-8: 結晶化CP獲得量ボーナス (+25% / +60% / +120%)
            const lvl10 = (state.challengeLevels && state.challengeLevels[10]) || 0;
            if (lvl10 >= 6) {
                const cpMults = [1.25, 1.60, 2.20];
                cpGain *= cpMults[Math.min(2, lvl10 - 6)];
            }

            return cpGain;
        },

        getSaturationThreshold: function() {
            return 10.0;
        },

        getHydrothermalOverclockMultiplier: function() {
            if (typeof state === 'undefined' || !state) return 1.0;
            if (state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0) {
                return 0.0;
            }
            const p = (typeof state.reactorPressure === 'number' && !isNaN(state.reactorPressure)) ? state.reactorPressure : 0.0;
            if (p >= 85.0 && p <= 98.0) {
                return 5.0 + ((p - 85.0) / 13.0) * 5.0;
            } else if (p > 98.0) {
                return 10.0;
            }
            return 1.0;
        },

        getSeedBedrockMass: function() {
            const bedrock = typeof state !== 'undefined' && state ? state.reactorSeedBedrock : null;
            return {
                goethite: typeof bedrock?.goethite === 'number' ? bedrock.goethite : 0,
                hematite: typeof bedrock?.hematite === 'number' ? bedrock.hematite : 0,
                magnetite: typeof bedrock?.magnetite === 'number' ? bedrock.magnetite : 0
            };
        },

        getNextCrystallizationCrystalMass: function() {
            const bedrock = this.getSeedBedrockMass();
            const seedStartRatio = 0.1;
            return {
                goethite: bedrock.goethite * seedStartRatio,
                hematite: bedrock.hematite * seedStartRatio,
                magnetite: bedrock.magnetite * seedStartRatio
            };
        },

        getSeedBedrockGrowthMultiplier: function() {
            const { goethite, hematite, magnetite } = this.getSeedBedrockMass();
            const total = Math.max(0.0, goethite + hematite + magnetite);
            if (total <= 0) return 1.0;
            return 1.0 + Math.log10(1.0 + total) * 0.15;
        },

        isRipeningActive: function() {
            if (typeof state === 'undefined' || !state || !state.reactorRipeningActive) return false;
            const akaMass = (state.crystalMass && state.crystalMass.akaganeite) || 0;
            if (akaMass <= 0.001) return false;
            let temp = (state.reactorSettings && state.reactorSettings.temperature !== undefined) ? state.reactorSettings.temperature : 20;
            if (state.activeCrystalTrial === 1) temp = 0;
            return temp >= 60 && temp <= 80;
        },

        getCrystalGrowthMultiplier: function() {
            if (typeof state === 'undefined' || !state) return 1.0;
            let growthMult = 1.0;
            if (state.unlockedStudies && state.unlockedStudies.includes(2)) {
                const hasStudy82 = state.unlockedStudies.includes(82);
                growthMult *= hasStudy82 ? 20.0 : 2.0;
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(3)) growthMult *= 1.1;

            if (state.unlockedStudies && state.unlockedStudies.includes(71)) {
                let exhibitedCount = 0;
                if (state.exhibitionSlots) {
                    state.exhibitionSlots.forEach(slot => {
                        if (slot !== null) exhibitedCount++;
                    });
                }
                growthMult *= (1 + exhibitedCount * 0.15);
            }

            if (state.unlockedStudies && state.unlockedStudies.includes(104)) {
                growthMult *= 1.5;
            }

            // Octa resonance bonus
            if (typeof this.getResonanceBonus === 'function') {
                growthMult *= this.getResonanceBonus('octa');
            } else if (typeof Calc !== 'undefined' && typeof Calc.getResonanceBonus === 'function') {
                growthMult *= Calc.getResonanceBonus('octa');
            }

            // Step 3: Hydrothermal Overclock Multiplier (0.0x during blowout, 5.0x~10.0x at 85%~98% pressure)
            const overclockMult = (typeof this.getHydrothermalOverclockMultiplier === 'function') ? this.getHydrothermalOverclockMultiplier() : 1.0;
            growthMult *= overclockMult;

            // Step 4: Seed Bedrock Permanent Passive Multiplier
            const seedBedrockMult = (typeof this.getSeedBedrockGrowthMultiplier === 'function') ? this.getSeedBedrockGrowthMultiplier() : 1.0;
            growthMult *= seedBedrockMult;

            // CM10: 全相の基礎成長速度が恒久的に 2.0 倍
            if (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_10')) {
                growthMult *= 2.0;
            }

            // Crystal Achievements bonus: +2% growth speed per owned ach_cryst_* achievement
            if (Array.isArray(state.achievements) && state.achievements.length > 0) {
                let crystAchCount = 0;
                for (let i = 0; i < state.achievements.length; i++) {
                    const id = state.achievements[i];
                    if (typeof id === 'string' && id.startsWith('ach_cryst_')) {
                        crystAchCount++;
                    }
                }
                if (crystAchCount > 0) {
                    growthMult *= (1 + 0.02 * crystAchCount);
                }
            }

            return growthMult;
        },

        simulateReactorTick: function(dt) {
            if (!dt || dt <= 0) return;
            // 最初の錆の結晶化を実行するまでリアクターを稼働させない（e924.75到達のみでは稼働しない）
            const isUnlocked = ((state.crystallizationCount || 0) > 0) ||
                               ((state.totalCrystallizationCount || 0) > 0);
            if (!isUnlocked) return;

            // Timer management
            if (typeof state.reactorBlowoutPenalty === 'number' && state.reactorBlowoutPenalty > 0) {
                state.reactorBlowoutPenalty = Math.max(0, state.reactorBlowoutPenalty - dt);
            } else {
                state.reactorBlowoutPenalty = 0;
            }
            if (typeof state.reactorSteamBoostTimer === 'number' && state.reactorSteamBoostTimer > 0) {
                state.reactorSteamBoostTimer = Math.max(0, state.reactorSteamBoostTimer - dt);
            } else {
                state.reactorSteamBoostTimer = 0;
            }
            if (typeof state.reactorVentCooldown === 'number' && state.reactorVentCooldown > 0) {
                state.reactorVentCooldown = Math.max(0, state.reactorVentCooldown - dt);
            } else {
                state.reactorVentCooldown = 0;
            }

            // Pressure dynamics
            if (typeof state.reactorPressure !== 'number' || isNaN(state.reactorPressure) || state.reactorPressure < 0) {
                state.reactorPressure = 0.0;
            }

            let calcTemp = (state.reactorSettings && state.reactorSettings.temperature) !== undefined ? state.reactorSettings.temperature : 20;
            let calcHum = (state.reactorSettings && state.reactorSettings.humidity) !== undefined ? state.reactorSettings.humidity : 50;

            if (state.activeCrystalTrial === 1) calcTemp = 0;
            if (state.activeCrystalTrial === 3) calcHum = 0;

            const hasStudy83 = state.unlockedStudies && state.unlockedStudies.includes(83);
            const tempMin = hasStudy83 ? -50 : 0;
            const tempMax = hasStudy83 ? 300 : 150;
            calcTemp = Math.max(tempMin, Math.min(tempMax, calcTemp));

            if (state.reactorBlowoutPenalty > 0) {
                // Emergency cooling during blowout penalty
                state.reactorPressure = 0.0;
                if (state.reactorSettings) {
                    state.reactorSettings.temperature = 20;
                }
            } else {
                if (calcTemp > 100) {
                    const pRate = Math.max(0, (calcTemp - 100) / 10) * (1 + calcHum / 100) * 1.5 * dt;
                    state.reactorPressure = Math.min(100.0, state.reactorPressure + pRate);
                } else if (calcTemp < 100) {
                    state.reactorPressure = Math.max(0.0, state.reactorPressure - 2.0 * dt);
                }

                // Track supercritical pressure achievement flag
                if (state.reactorPressure >= 85.0) {
                    state.reactorEverSupercritical = true;
                }

                // Auto Safe Vent: vent cleanly at >= 88% pressure without blowout penalty
                if (state.reactorSettings && state.reactorSettings.autoSafeVent === true && state.reactorPressure >= 88.0) {
                    state.reactorPressure = Math.max(0.0, state.reactorPressure - 35.0);
                    state.reactorSteamBoostTimer = Math.max(state.reactorSteamBoostTimer || 0, 5.0);
                }

                // Check BLOWOUT
                if (state.reactorPressure >= 100.0) {
                    state.reactorPressure = 0.0;
                    if (state.reactorSettings) {
                        state.reactorSettings.temperature = 20;
                    }
                    state.reactorBlowoutPenalty = 10.0;
                    state.crystalReactorBlowouts = (state.crystalReactorBlowouts || 0) + 1;
                    if (window.uiManager?.showToast) {
                        window.uiManager.showToast({
                            name: "⚠️ 限界吹鳴 (BLOWOUT)！",
                            description: "内圧限界到達！安全弁が吹鳴し強制急冷ペナルティ（10秒）が発動しました。",
                            tier: "warning"
                        });
                    }
                }
            }

            // Step 4: Ostwald Warm-Bath Ripening (60°C <= temp <= 80°C and reactorRipeningActive === true)
            if (state.reactorRipeningActive && calcTemp >= 60 && calcTemp <= 80 && state.crystalMass) {
                const currentAkaganeite = state.crystalMass.akaganeite || 0.0;
                if (currentAkaganeite > 0) {
                    const decay = Math.min(currentAkaganeite, currentAkaganeite * 0.05 * dt);
                    state.crystalMass.akaganeite = Math.max(0.0, currentAkaganeite - decay);

                    const converted = decay * 0.5;
                    if (converted > 0) {
                        let calcPh = (state.reactorSettings && state.reactorSettings.ph !== undefined) ? state.reactorSettings.ph : 7.0;
                        let calcAer = (state.reactorSettings && state.reactorSettings.aeration !== undefined) ? state.reactorSettings.aeration : 0;
                        if (state.activeCrystalTrial === 2) calcPh = 1.0;

                        const fitG = (typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer) : 1.0;
                        const fitH = (typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer) : 1.0;
                        const fitM = (typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer) : 1.0;

                        let bestPhase = 'goethite';
                        let maxFit = fitG;
                        if (fitH > maxFit) {
                            maxFit = fitH;
                            bestPhase = 'hematite';
                        }
                        if (fitM > maxFit) {
                            maxFit = fitM;
                            bestPhase = 'magnetite';
                        }
                        const cap = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
                        const curTotal = (state.crystalMass.goethite || 0) + (state.crystalMass.hematite || 0) + (state.crystalMass.magnetite || 0) + (state.crystalMass.akaganeite || 0);
                        const addMass = Math.min(converted, Math.max(0, cap - curTotal));
                        if (addMass > 0) {
                            state.crystalMass[bestPhase] = (state.crystalMass[bestPhase] || 0.0) + addMass;
                        }
                        state.reactorEverRipened = true;
                    }
                }
            }

            const overclockMult = Calc.getHydrothermalOverclockMultiplier();
            if (overclockMult === 0.0) {
                // Growth and dissolution paused during blowout penalty
                return;
            }

            if (typeof state.reactorDissolvedSolute !== 'number' || isNaN(state.reactorDissolvedSolute) || state.reactorDissolvedSolute < 0) {
                state.reactorDissolvedSolute = 0.0;
            }
            if (typeof state.reactorSupersaturation !== 'number' || isNaN(state.reactorSupersaturation) || state.reactorSupersaturation < 0) {
                state.reactorSupersaturation = 0.0;
            }

            const threshold = (typeof Calc.getSaturationThreshold === 'function') ? Calc.getSaturationThreshold() : 10.0;
            const maxSolute = threshold * 2.0;

            // Accumulate raw crystallon into state.reactorDissolvedSolute (boosted by overclock)
            const raw = state.rawCrystallon || 0;
            if (raw > 0 && state.reactorDissolvedSolute < maxSolute) {
                const room = Math.max(0, maxSolute - state.reactorDissolvedSolute);
                const desired = Math.max(0.5, raw * 0.05) * dt * overclockMult;
                const dissolveAmount = Math.min(raw, room, desired);
                if (dissolveAmount > 0) {
                    state.rawCrystallon = Math.max(0, raw - dissolveAmount);
                    state.reactorDissolvedSolute += dissolveAmount;
                }
            }

            // Calculate supersaturation percentage (0.0% to 200.0%)
            let sigma = (state.reactorDissolvedSolute / threshold) * 100.0;
            sigma = Math.min(200.0, Math.max(0.0, sigma));
            state.reactorSupersaturation = sigma;

            // Auto-Surge: trigger automatically before spontaneous nucleation if enabled and threshold reached
            let suppressSpontaneousForHighAutoSurge = false;
            if (state.reactorSettings && state.reactorSettings.autoSurgeEnabled === true) {
                const thresh = [100, 145, 195].includes(state.reactorSettings.autoSurgeThreshold)
                    ? state.reactorSettings.autoSurgeThreshold
                    : 145;
                const mG = (state.crystalMass && state.crystalMass.goethite) || 0;
                const mH = (state.crystalMass && state.crystalMass.hematite) || 0;
                const mM = (state.crystalMass && state.crystalMass.magnetite) || 0;
                const mA = (state.crystalMass && state.crystalMass.akaganeite) || 0;
                const totalMass = mG + mH + mM + mA;
                const cap = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
                const remainingCap = Math.max(0, cap - totalMass);
                let hasAutoSurgeRoom = false;
                if (remainingCap > 0) {
                    const capG = cap * ((typeof Calc.getPhaseCapRatio === 'function' ? Calc.getPhaseCapRatio('goethite') : 100) / 100);
                    const capH = cap * ((typeof Calc.getPhaseCapRatio === 'function' ? Calc.getPhaseCapRatio('hematite') : 100) / 100);
                    const capM = cap * ((typeof Calc.getPhaseCapRatio === 'function' ? Calc.getPhaseCapRatio('magnetite') : 100) / 100);
                    hasAutoSurgeRoom = (capG - mG > 0) || (capH - mH > 0) || (capM - mM > 0);
                }
                if (hasAutoSurgeRoom && thresh > 150 && state.reactorSupersaturation < thresh) {
                    // 195%自動サージ待機中かつ結晶容量に空きがある間は150%自発核生成を一時抑制し、目標過飽和度まで蓄積させる
                    suppressSpontaneousForHighAutoSurge = true;
                }
                if (hasAutoSurgeRoom && state.reactorSupersaturation >= thresh && state.reactorDissolvedSolute > 0) {
                    if (typeof Action.triggerCrystalSurge === 'function') {
                        Action.triggerCrystalSurge({ silent: true });
                    }
                }
            }

            // Spontaneous nucleation: when supersaturation reaches 150%, convert 30% of dissolved solute automatically at normal efficiency
            // 結晶質量上限到達時は溶質を破壊しないよう、実析出量 (deposited) に応じてのみ溶質を消費する
            if (!suppressSpontaneousForHighAutoSurge && state.reactorSupersaturation >= 150.0 && state.reactorDissolvedSolute > 0) {
                const autoConvertAmount = state.reactorDissolvedSolute * 0.30;
                if (autoConvertAmount > 0) {
                    const deposited = this.depositSpontaneousNucleationMass(autoConvertAmount);
                    if (deposited > 0) {
                        const consumedSolute = Math.min(autoConvertAmount, deposited);
                        state.reactorDissolvedSolute = Math.max(0, state.reactorDissolvedSolute - consumedSolute);
                        state.reactorSupersaturation = Math.min(200.0, Math.max(0.0, (state.reactorDissolvedSolute / threshold) * 100.0));
                    }
                }
            }
        },

        depositSpontaneousNucleationMass: function(autoConvertAmount) {
            if (autoConvertAmount <= 0) return 0;
            let calcTemp = (state.reactorSettings && state.reactorSettings.temperature) !== undefined ? state.reactorSettings.temperature : 20;
            let calcHum = (state.reactorSettings && state.reactorSettings.humidity) !== undefined ? state.reactorSettings.humidity : 50;
            let calcPh = (state.reactorSettings && state.reactorSettings.ph) !== undefined ? state.reactorSettings.ph : 7.0;
            let calcAer = (state.reactorSettings && state.reactorSettings.aeration !== undefined) ? state.reactorSettings.aeration : 0;

            if (state.activeCrystalTrial === 1) calcTemp = 0;
            if (state.activeCrystalTrial === 2) calcPh = 1.0;
            if (state.activeCrystalTrial === 3) calcHum = 0;

            const hasStudy83 = state.unlockedStudies && state.unlockedStudies.includes(83);
            const tempMin = hasStudy83 ? -50 : 0;
            const tempMax = hasStudy83 ? 300 : 150;
            const phMin = hasStudy83 ? 0.0 : 1.0;
            const phMax = 14.0;
            calcTemp = Math.max(tempMin, Math.min(tempMax, calcTemp));
            calcPh = Math.max(phMin, Math.min(phMax, calcPh));
            calcAer = Math.max(-100, Math.min(100, calcAer));

            let fitGoethite = Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer);
            let fitHematite = Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer);
            let fitMagnetite = Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer);

            if (state.unlockedStudies) {
                if (state.unlockedStudies.includes(102)) fitGoethite *= 2.0;
                if (state.unlockedStudies.includes(110)) fitHematite *= 2.0;
                if (state.unlockedStudies.includes(103)) fitMagnetite *= 2.0;
            }

            let sumFitness = fitGoethite + fitHematite + fitMagnetite;
            if (sumFitness <= 0) {
                fitGoethite = 1.0;
                sumFitness = 1.0;
            }

            const akaganeiteMass = (state.crystalMass && state.crystalMass.akaganeite) || 0;
            let debuffCoeff = 0.05;
            if (state.activeCrystalTrial === 4) debuffCoeff *= 5;
            if (state.unlockedStudies && state.unlockedStudies.includes(91)) {
                debuffCoeff *= 0.85;
            }
            // CT4 クリア恒久報酬: アカガネイト不純物デバフ30%カット
            if (state.trialLevels && state.trialLevels[4] >= 1) {
                debuffCoeff *= 0.70;
            }
            const debuff = 1 / (1 + akaganeiteMass * debuffCoeff);
            const hasVoidCaliper = state.exhibitionSlots && state.exhibitionSlots.includes('sc_void_caliper');
            const magnetiteDebuff = hasVoidCaliper ? 1.0 : debuff;

            let shareGoethite = (fitGoethite / sumFitness) * (autoConvertAmount * debuff);
            // CT1 クリア恒久報酬: 針鉄鉱成長+25%
            if (state.trialLevels && state.trialLevels[1] >= 1) {
                shareGoethite *= 1.25;
            }
            let shareHematite = (fitHematite / sumFitness) * (autoConvertAmount * debuff);
            let shareMagnetite = (fitMagnetite / sumFitness) * (autoConvertAmount * magnetiteDebuff);
            let dC = shareGoethite + shareHematite + shareMagnetite;

            if (!state.crystalMass) {
                state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
            }
            const mGoethite = state.crystalMass.goethite || 0;
            const mHematite = state.crystalMass.hematite || 0;
            const mMagnetite = state.crystalMass.magnetite || 0;
            const totalMass = mGoethite + mHematite + mMagnetite + akaganeiteMass;

            const cap = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
            const remainingCap = Math.max(0, cap - totalMass);
            if (remainingCap <= 0) {
                return 0;
            }

            // 酸性・好気環境下 (fitAkaganeite > 0.05) では自発核生成からもアカガネイトが副生する
            const fitAkaganeite = Calc.getCrystalFitness('akaganeite', calcTemp, calcHum, calcPh, calcAer);
            let shareAkaganeite = (fitAkaganeite > 0.05) ? (autoConvertAmount * Math.min(0.35, fitAkaganeite * 0.20)) : 0;

            const capG = cap * (Calc.getPhaseCapRatio('goethite') / 100);
            const capH = cap * (Calc.getPhaseCapRatio('hematite') / 100);
            const capM = cap * (Calc.getPhaseCapRatio('magnetite') / 100);
            shareGoethite = Math.min(shareGoethite, Math.max(0, capG - mGoethite));
            shareHematite = Math.min(shareHematite, Math.max(0, capH - mHematite));
            shareMagnetite = Math.min(shareMagnetite, Math.max(0, capM - mMagnetite));
            dC = shareGoethite + shareHematite + shareMagnetite + shareAkaganeite;

            if (dC > remainingCap) {
                const scale = remainingCap / dC;
                shareGoethite *= scale;
                shareHematite *= scale;
                shareMagnetite *= scale;
                shareAkaganeite *= scale;
                dC = remainingCap;
            }

            if (dC > 0) {
                state.crystalMass.goethite = mGoethite + shareGoethite;
                state.crystalMass.hematite = mHematite + shareHematite;
                state.crystalMass.magnetite = mMagnetite + shareMagnetite;
                if (shareAkaganeite > 0) {
                    state.crystalMass.akaganeite = akaganeiteMass + shareAkaganeite;
                }
            }
            return dC;
        }
    });

    // ==========================================
    // 2. アクション・リセット関連 (Action) の拡張
    // ==========================================
    Object.assign(Action, {
        buyStudy: function(studyId) {
            studyId = Number(studyId);
            if (!state.unlockedStudies) state.unlockedStudies = [];
            if (state.unlockedStudies.includes(studyId)) return false;

            const study = GAME_DATA.crystalStudies.find(s => s.id === studyId);
            if (!study) return false;

            // 0. v0.1.7 Lock check
            if (study.isLockedForVer17) return false;

            // 1. CP check
            if (state.crystalPoints < study.cost) return false;

            // 2. Prerequisites (req) check: at least one prerequisite study must be unlocked if req is not empty
            if (study.req && study.req.length > 0) {
                const hasReq = study.req.some(rId => state.unlockedStudies.includes(Number(rId)));
                if (!hasReq) return false;
            }

            // 3. Mutual exclusions (excl) check: cannot buy if any study in excl is unlocked
            const hasStudy81 = state.unlockedStudies && state.unlockedStudies.includes(81);
            if (!hasStudy81 && study.excl && study.excl.length > 0) {
                const hasExcl = study.excl.some(eId => state.unlockedStudies.includes(Number(eId)));
                if (hasExcl) return false;
            }

            // Deduct cost and unlock
            state.crystalPoints -= study.cost;
            state.unlockedStudies.push(studyId);

            // Sync exhibition slots immediately
            if (typeof Calc !== 'undefined' && typeof Calc.ensureExhibitionSlots === 'function') {
                Calc.ensureExhibitionSlots();
            }

            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        // 結晶格子ツリーの即時リスペック (消費CPを100%全額返還)
        respecStudiesImmediately: function() {
            if (!state.unlockedStudies || state.unlockedStudies.length === 0) return 0;
            let refundedCP = 0;
            state.unlockedStudies.forEach(sId => {
                const s = GAME_DATA.crystalStudies.find(x => x.id === Number(sId));
                if (s && s.cost) refundedCP += s.cost;
            });
            state.crystalPoints += refundedCP;
            state.unlockedStudies = [];

            // スロット数変更の可能性もあるため同期
            if (typeof Calc !== 'undefined' && typeof Calc.ensureExhibitionSlots === 'function') {
                Calc.ensureExhibitionSlots();
            }

            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                window.uiManager.showToast({
                    name: '即時リスペック完了',
                    icon: '🔄',
                    desc: `研究を全リセットし、${refundedCP} CP を返還しました。`,
                    effect: 'CP全額返還'
                });
            }
            return refundedCP;
        },

        startTrial: function(id) {
            id = Number(id);
            if (state.activeCrystalTrial === id) return false;
            if (state.activeChallenge) {
                state.activeChallenge = null;
            }
            // 試練突入前のリアクター設定を退避（退出時に復元）
            if (state.reactorSettings && !state.trialSavedReactorSettings) {
                state.trialSavedReactorSettings = {
                    temperature: state.reactorSettings.temperature,
                    ph: state.reactorSettings.ph,
                    humidity: state.reactorSettings.humidity
                };
            }
            // activeCrystalTrial を applyReset より先に設定し、試練固有のIM制限が開始錆に正しく効くようにする
            state.activeCrystalTrial = id;
            state.trialRawPointsLog = null;
            if (window.gameLogic && typeof window.gameLogic.applyReset === 'function') {
                window.gameLogic.applyReset('infinity', true);
            } else if (typeof Challenge !== 'undefined' && typeof Challenge.applyReset === 'function') {
                Challenge.applyReset('infinity', true);
            }
            state.trialRawPointsLog = null;

            // 試練突入時の環境制約を reactorSettings へ反映
            if (state.reactorSettings) {
                if (id === 1) state.reactorSettings.temperature = 0; // CT1: 0℃ 固定
                else if (id === 2) state.reactorSettings.ph = 1.0;   // CT2: pH 1.0 固定
                else if (id === 3) state.reactorSettings.humidity = 0; // CT3: 湿度 0% 固定
            }

            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        exitTrial: function() {
            if (state.activeCrystalTrial === null) return false;
            state.activeCrystalTrial = null;
            state.trialRawPointsLog = null;
            if (state.trialSavedReactorSettings && state.reactorSettings) {
                if (state.trialSavedReactorSettings.temperature !== undefined) state.reactorSettings.temperature = state.trialSavedReactorSettings.temperature;
                if (state.trialSavedReactorSettings.ph !== undefined) state.reactorSettings.ph = state.trialSavedReactorSettings.ph;
                if (state.trialSavedReactorSettings.humidity !== undefined) state.reactorSettings.humidity = state.trialSavedReactorSettings.humidity;
                state.trialSavedReactorSettings = null;
            }
            if (window.gameLogic && typeof window.gameLogic.applyReset === 'function') {
                window.gameLogic.applyReset('infinity', true);
            } else if (typeof Challenge !== 'undefined' && typeof Challenge.applyReset === 'function') {
                Challenge.applyReset('infinity', true);
            }
            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        craftSculpture: function(id) {
            const sc = GAME_DATA.sculptures.find(s => s.id === id);
            if (!sc) return false;
            // Check costs again
            let canAfford = true;
            for (const [resource, amt] of Object.entries(sc.cost)) {
                if ((state.crystalMass[resource] || 0) < amt) {
                    canAfford = false;
                    break;
                }
            }
            if (!canAfford) return false;

            // Deduct
            for (const [resource, amt] of Object.entries(sc.cost)) {
                state.crystalMass[resource] -= amt;
            }

            if (!state.unlockedSculptures.includes(id)) {
                state.unlockedSculptures.push(id);
            }
            
            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        exhibitSculpture: function(id, targetSlotIndex) {
            if (!Array.isArray(state.exhibitionSlots)) return false;
            if (!state.unlockedSculptures || !state.unlockedSculptures.includes(id)) return false;
            if (state.exhibitionSlots.includes(id)) return false;

            // targetSlotIndex が指定されている場合 (入替指定)
            if (typeof targetSlotIndex === 'number' && targetSlotIndex >= 0 && targetSlotIndex < state.exhibitionSlots.length) {
                state.exhibitionSlots[targetSlotIndex] = id;
                if (typeof saveGame === 'function') saveGame();
                if (window.uiManager && typeof window.uiManager.update === 'function') {
                    window.uiManager.update(true);
                }
                return true;
            }
            
            const firstEmptyIdx = state.exhibitionSlots.indexOf(null);
            if (firstEmptyIdx !== -1) {
                state.exhibitionSlots[firstEmptyIdx] = id;
                if (typeof saveGame === 'function') saveGame();
                if (window.uiManager && typeof window.uiManager.update === 'function') {
                    window.uiManager.update(true);
                }
                return true;
            }
            return false;
        },

        removeSculpture: function(idx) {
            if (idx >= 0 && idx < state.exhibitionSlots.length) {
                state.exhibitionSlots[idx] = null;
                if (typeof saveGame === 'function') saveGame();
                if (window.uiManager && typeof window.uiManager.update === 'function') {
                    window.uiManager.update(true);
                }
                return true;
            }
            return false;
        },

        polishSculptureWithMaterial: function(id) {
            if (!state.unlockedSculptures || !state.unlockedSculptures.includes(id)) return false;
            const sc = (window.GAME_DATA && GAME_DATA.sculptures) ? GAME_DATA.sculptures.find(s => s.id === id) : null;
            if (!sc || !sc.cost) return false;

            if (!state.sculpturePolish) state.sculpturePolish = {};
            if (!state.sculpturePolish[id]) state.sculpturePolish[id] = { level: 0, xp: 0 };
            const p = state.sculpturePolish[id];
            const maxLvl = Calc.getMaxPolishLevel();
            if (p.level >= maxLvl) return false;

            // Calculate material cost: 15% of base cost * (1 + level * 0.1)
            const cost = {};
            let canAfford = true;
            for (const [res, amt] of Object.entries(sc.cost)) {
                const need = Math.max(1, Math.round(amt * 0.15 * (1 + p.level * 0.1)));
                cost[res] = need;
                if ((state.crystalMass[res] || 0) < need) {
                    canAfford = false;
                    break;
                }
            }
            if (!canAfford) return false;

            // Deduct
            for (const [res, need] of Object.entries(cost)) {
                state.crystalMass[res] -= need;
            }

            const req = Calc.getSculptureXpReq(p.level);
            const xpGain = Math.max(30, Math.round(req * 0.5));
            Calc.addSculptureXp(id, xpGain);

            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        polishSculptureWithPowder: function(id) {
            if (!state.unlockedSculptures || !state.unlockedSculptures.includes(id)) return false;
            if (!state.sculpturePolish) state.sculpturePolish = {};
            if (!state.sculpturePolish[id]) state.sculpturePolish[id] = { level: 0, xp: 0 };
            const p = state.sculpturePolish[id];
            const maxLvl = Calc.getMaxPolishLevel();
            if (p.level >= maxLvl) return false;

            const needPowder = Math.max(1, Math.round((1 + p.level * 0.5) * 2));
            if ((state.crystalPolishingPowder || 0) < needPowder) return false;

            state.crystalPolishingPowder = Math.max(0, (state.crystalPolishingPowder || 0) - needPowder);
            const req = Calc.getSculptureXpReq(p.level);
            const xpGain = Math.max(60, Math.round(req * 1.0));
            Calc.addSculptureXp(id, xpGain);

            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        manualPolishClick: function(id) {
            if (!state.unlockedSculptures || !state.unlockedSculptures.includes(id)) return false;
            if (!state.sculpturePolish) state.sculpturePolish = {};
            if (!state.sculpturePolish[id]) state.sculpturePolish[id] = { level: 0, xp: 0 };
            const p = state.sculpturePolish[id];
            const maxLvl = Calc.getMaxPolishLevel();
            if (p.level >= maxLvl) return false;

            const now = Date.now();
            if (!this.lastManualPolishTimes) this.lastManualPolishTimes = {};
            const lastTime = this.lastManualPolishTimes[id] || 0;
            if (now - lastTime < 2000) {
                return false; // 2s cooldown
            }
            this.lastManualPolishTimes[id] = now;

            // Gain 30s worth of XP (+30 XP)
            Calc.addSculptureXp(id, 30);

            if (typeof saveGame === 'function') saveGame();
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        applyCrystallizationReset: function(originalPointsLogNum) {
            if (originalPointsLogNum === undefined) {
                originalPointsLogNum = (typeof state.pointsLog.toNumber === 'function') ? state.pointsLog.toNumber() : Number(state.pointsLog);
            }
            if (originalPointsLogNum < 924.75) return;
            const nowTime = Date.now();

            // 天井制限を考慮した差分の計算
            let diff = originalPointsLogNum - 924.75;
            const count = state.crystallizationCount || 0;
            const CRYST_LIMITS = [15, 30, 80, 200, 450, 800, 1500, 2500];
            
            const hasStudy99 = state.unlockedStudies && state.unlockedStudies.includes(99);
            if (!hasStudy99 && count < CRYST_LIMITS.length) {
                diff = Math.min(diff, CRYST_LIMITS[count]);
            }

            // Awarding resources
            state.crystallizationCount = (state.crystallizationCount || 0) + 1;
            state.totalCrystallizationCount = (state.totalCrystallizationCount || 0) + 1;
            // この結晶化リセットで新たに達成された CM を先に解除し、当周の保持効果（CM1/2/3/5/7）が1周遅れないようにする
            if (window.gameLogic && typeof window.gameLogic.checkCrystalMilestones === 'function') {
                window.gameLogic.checkCrystalMilestones();
            } else if (typeof Challenge !== 'undefined' && typeof Challenge.checkCrystalMilestones === 'function') {
                Challenge.checkCrystalMilestones();
            }
            const baseGrant = (count === 0) ? 12 : (count === 1) ? 15 : 10;
            let calculated = Math.floor(Math.pow(10, Math.sqrt(diff) * 0.12));
            let gainCrystallon = Math.max(baseGrant, calculated);

            // Raw Crystallon preservation:
            // sc_monument_sabi preserves 15% (metallurgical_trinity preserves 25%)
            let retainRate = 0;
            if (Calc.hasExhibitionSynergy && Calc.hasExhibitionSynergy('metallurgical_trinity')) {
                retainRate = 0.25;
            } else if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_monument_sabi')) {
                retainRate = 0.15;
            }
            const preservedCrystallon = Math.floor((state.rawCrystallon || 0) * retainRate);
            state.rawCrystallon = preservedCrystallon + gainCrystallon;

            let cpGain = Math.floor(Calc.getCPGain());
            state.crystalPoints = (state.crystalPoints || 0) + cpGain;

            // Studies Respec
            if (state.respecCrystalStudies) {
                let refundedCP = 0;
                if (Array.isArray(state.unlockedStudies)) {
                    state.unlockedStudies.forEach(studyId => {
                        let cost = 1;
                        if (window.GAME_DATA && GAME_DATA.crystalStudies) {
                            const studyObj = GAME_DATA.crystalStudies.find(s => s.id === studyId);
                            if (studyObj && typeof studyObj.cost === 'number') {
                                cost = studyObj.cost;
                            }
                        }
                        refundedCP += cost;
                    });
                }
                state.crystalPoints = (state.crystalPoints || 0) + refundedCP;
                state.unlockedStudies = [];
                state.respecCrystalStudies = false;
            }

            // Resetting properties
            state.prestigePointsLog = new Decimal(-Infinity);
            state.infinityPointsLog = new Decimal(-Infinity);
            state.isInfinityBroken = Boolean(state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_5'));
            state.isEternityBroken = false;

            // Tier 1 Reset (Prestige level)
            state.prestigeCount = 0;
            // NOTE: state.totalPrestigeCount is Tier 3 (Permanent) and must NEVER be reset.

            // Tier 2 Reset (Infinity level)
            state.infinityCount = 0;
            // NOTE: state.totalInfinityCount is Tier 3 (Permanent) and must NEVER be reset.

            state.activeChallenge = null;
            state.activeCrystalTrial = null;
            state.trialRawPointsLog = null;
            state.challengeLevels = {};
            state.challengeMaxLevels = {};
            state.challengesCompleted = {};
            state.pointsLog = new Decimal(1);
            state.pendingPointsLog = new Decimal(-Infinity);

            // 3. オートバイヤー設定はプレイヤーのON/OFFを尊重し、リセット時に勝手にONへ書き換えない
            const hasCM1 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_1');
            const hasCM2 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_2');
            const hasCM3 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_3');
            const hasCM5 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_5');
            const hasCM7 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_7');
            const hasCM8 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_8');
            if (hasCM5) {
                for (let icId = 1; icId <= 4; icId++) {
                    state.challengeLevels[icId] = Math.max(state.challengeLevels[icId] || 0, 5);
                    state.challengeMaxLevels[icId] = Math.max(state.challengeMaxLevels[icId] || 0, 5);
                    state.challengesCompleted[icId] = true;
                }
            }
            if (hasCM8) {
                for (let icId = 5; icId <= 8; icId++) {
                    const chObj = (window.GAME_DATA && GAME_DATA.challenges) ? GAME_DATA.challenges.find(c => c.id === icId) : null;
                    const targetLvl = (typeof Calc !== 'undefined' && typeof Calc.getChallengeMaxLevel === 'function' && chObj)
                        ? Calc.getChallengeMaxLevel(chObj)
                        : (chObj ? (chObj.postCrystMaxLevel || chObj.maxLevel || 8) : (icId === 5 ? 8 : 5));
                    state.challengeLevels[icId] = Math.max(state.challengeLevels[icId] || 0, targetLvl);
                    state.challengeMaxLevels[icId] = Math.max(state.challengeMaxLevels[icId] || 0, targetLvl);
                    state.challengesCompleted[icId] = true;
                }
            }

            // CM3: 結晶化リセット時、通常アップグレードを100%保持
            if (!hasCM3) {
                state.upgrades = [];
            }
            // CM7: 結晶化リセット時、無限アップグレードを100%保持
            if (!hasCM7) {
                state.infinityUpgrades = [];
            }
            state.eternalUpgrades = [];

            // マイルストーン保持の段階化（CM達成に応じて段階的に保持を解放）
            const keepPrestige = [];
            if (hasCM1) keepPrestige.push('pre_pp_4', 'pre_20');
            state.prestigeMilestones = state.prestigeMilestones.filter(id => keepPrestige.includes(id));

            const keepInfinity = [];
            if (hasCM2) keepInfinity.push('inf_mile_1', 'inf_mile_3', 'inf_mile_4', 'inf_mile_5');
            if (hasCM3) keepInfinity.push('inf_mile_10');
            if (hasCM5) keepInfinity.push('inf_mile_50');
            state.infinityMilestones = state.infinityMilestones.filter(id => keepInfinity.includes(id));

            state.dimensions.forEach((d, i) => {
                d.countLog = new Decimal(-Infinity);
                d.bought = 0;
                d.costLog = new Decimal(Math.log10(DIMENSION_BASE_COSTS[i]));
            });

            state.tickCostLog = new Decimal(3);
            state.tickReductionCount = 0;

            state.sacrificeMultiplierLog = new Decimal(0);

            if (state.autobuyers) {
                if (state.autobuyers.crunchSettings) {
                    state.autobuyers.crunchSettings.peakEffLog = new Decimal(-Infinity);
                }
                if (state.autobuyers.prestigeSettings) {
                    state.autobuyers.prestigeSettings.lastPrestigeGainLog = "0";
                }
            }

            if (!state.historyLog) {
                state.historyLog = { prestige: [], infinity: [], eternity: [], crystallization: [] };
            }
            if (!Array.isArray(state.historyLog.crystallization)) {
                state.historyLog.crystallization = [];
            }
            const lastCrystRecord = state.historyLog.crystallization[0];
            if (!lastCrystRecord || (nowTime - lastCrystRecord.timestamp >= 1000)) {
                const crystRealTime = state.crystallizationRealTime || 0;
                const crystGameTime = state.crystallizationGameTime || 0;
                const gainLogDec = gainCrystallon > 0 ? new Decimal(Math.log10(gainCrystallon)) : new Decimal(-Infinity);
                const effLogDec = (gainCrystallon > 0 && crystRealTime > 0)
                    ? Decimal.sub(gainLogDec, Math.log10(crystRealTime))
                    : new Decimal(-Infinity);
                state.historyLog.crystallization.unshift({
                    gainCrystallon: gainCrystallon,
                    cpGain: cpGain,
                    gainLog: gainLogDec.toString(),
                    realTime: crystRealTime,
                    gameTime: crystGameTime,
                    efficiencyLog: effLogDec.toString(),
                    timestamp: nowTime
                });
                if (state.historyLog.crystallization.length > 5) {
                    state.historyLog.crystallization.pop();
                }
            }

            state.prestigeRealTime = 0;
            state.prestigeGameTime = 0;
            state.infinityRealTime = 0;
            state.infinityGameTime = 0;
            state.eternityRealTime = 0;
            state.eternityGameTime = 0;
            state.crystallizationRealTime = 0;
            state.crystallizationGameTime = 0;

            if (state.crystalResonance) {
                state.crystalResonance.harmonicEnergy = 0;
            } else {
                state.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
            }

            state.topotaxySteam = 0;
            state.reactorSupersaturation = 0.0;
            state.reactorDissolvedSolute = 0.0;
            state.reactorPressure = 0.0;
            state.reactorBlowoutPenalty = 0.0;
            state.reactorSteamBoostTimer = 0.0;
            state.reactorVentCooldown = 0.0;
            state.reactorRipeningActive = false;

            // 結晶化後の初期質量は相ごとの母岩刻印量から決まる。
            state.crystalMass = {
                ...Calc.getNextCrystallizationCrystalMass(),
                akaganeite: 0.0
            };
            state.lastCrystallizationTime = nowTime;

            // Check for any crystal milestones unlocked by this reset
            if (typeof Challenge !== 'undefined' && typeof Challenge.checkCrystalMilestones === 'function') {
                Challenge.checkCrystalMilestones();
            }
        },

        saveCrystalPreset: function(slotIdx) {
            if (!state.crystalPresets) state.crystalPresets = [null, null, null];
            if (slotIdx < 0 || slotIdx >= 3) return false;
            state.crystalPresets[slotIdx] = Array.isArray(state.unlockedStudies) ? [...state.unlockedStudies] : [];
            if (typeof saveGame === 'function') saveGame();
            return true;
        },

        loadCrystalPreset: function(slotIdx, respecFirst = false) {
            if (!state.crystalPresets) state.crystalPresets = [null, null, null];
            if (slotIdx < 0 || slotIdx >= 3) return false;
            const preset = state.crystalPresets[slotIdx];
            if (!preset || !Array.isArray(preset) || preset.length === 0) return false;

            const studiesData = (window.GAME_DATA && GAME_DATA.crystalStudies) ? GAME_DATA.crystalStudies : [];

            let refundedCP = 0;
            if (respecFirst && state.unlockedStudies && state.unlockedStudies.length > 0) {
                state.unlockedStudies.forEach(sId => {
                    const s = studiesData.find(x => x.id === Number(sId));
                    if (s && s.cost) refundedCP += s.cost;
                });
                state.crystalPoints = (state.crystalPoints || 0) + refundedCP;
                state.unlockedStudies = [];
                if (typeof Calc !== 'undefined' && typeof Calc.ensureExhibitionSlots === 'function') {
                    Calc.ensureExhibitionSlots();
                }
            }

            const sorted = [];
            const visited = new Set();
            const temp = new Set();

            function visit(id) {
                if (temp.has(id)) return;
                if (visited.has(id)) return;
                temp.add(id);
                const study = studiesData.find(s => s.id === id);
                if (study && study.req && study.req.length > 0) {
                    study.req.forEach(reqId => {
                        if (preset.includes(reqId)) {
                            visit(reqId);
                        }
                    });
                }
                temp.delete(id);
                visited.add(id);
                sorted.push(id);
            }

            preset.forEach(id => {
                visit(id);
            });

            let boughtCount = 0;
            let alreadyCount = 0;
            let failCount = 0;

            for (const id of sorted) {
                if (state.unlockedStudies && state.unlockedStudies.includes(id)) {
                    alreadyCount++;
                    continue;
                }
                const success = Action.buyStudy(id);
                if (success) {
                    boughtCount++;
                } else {
                    failCount++;
                }
            }

            if (typeof saveGame === 'function') saveGame();

            return {
                success: boughtCount > 0 || (alreadyCount === preset.length && !respecFirst),
                boughtCount,
                alreadyCount,
                failCount,
                refundedCP,
                respecFirst,
                total: preset.length
            };
        },

        setResonanceMode: function(mode) {
            const validModes = ['needle', 'plate', 'octa', 'symphony'];
            if (!validModes.includes(mode)) return false;
            if (!state.crystalResonance) {
                state.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
            }
            state.crystalResonance.activeMode = mode;
            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        autoTuneReactor: function(targetPhase) {
            if (!state.crystalMilestones || !state.crystalMilestones.includes('cryst_mile_9')) {
                return false;
            }
            if (!state.reactorSettings) {
                state.reactorSettings = { temperature: 20, humidity: 50, ph: 7.0, aeration: 0 };
            }
            const isBlowout = state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0;

            if (targetPhase === 'goethite') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 30;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 93;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 6.0;
                state.reactorSettings.aeration = 100;
            } else if (targetPhase === 'hematite') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 125;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 5;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 4.0;
                state.reactorSettings.aeration = 10;
            } else if (targetPhase === 'magnetite') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 70;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 95;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 10.5;
                state.reactorSettings.aeration = -60;
            } else {
                return false;
            }

            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }
            if (window.uiManager && typeof window.uiManager.updateReactorUI === 'function') {
                window.uiManager.updateReactorUI();
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        },

        triggerCrystalSurge: function(options) {
            if (state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0) {
                return false;
            }
            if (typeof state.reactorSupersaturation !== 'number' || state.reactorSupersaturation < 100.0) {
                return false;
            }
            const solute = state.reactorDissolvedSolute || 0;
            if (solute <= 0) return false;

            const sigma = Math.min(200.0, Math.max(100.0, state.reactorSupersaturation));
            const surgeBonus = 1 + Math.pow(sigma / 100.0, 1.8) * 0.75;
            const totalSurgeMass = solute * surgeBonus;

            let calcTemp = (state.reactorSettings && state.reactorSettings.temperature) !== undefined ? state.reactorSettings.temperature : 20;
            let calcHum = (state.reactorSettings && state.reactorSettings.humidity) !== undefined ? state.reactorSettings.humidity : 50;
            let calcPh = (state.reactorSettings && state.reactorSettings.ph) !== undefined ? state.reactorSettings.ph : 7.0;
            let calcAer = (state.reactorSettings && state.reactorSettings.aeration !== undefined) ? state.reactorSettings.aeration : 0;

            if (state.activeCrystalTrial === 1) calcTemp = 0;
            if (state.activeCrystalTrial === 2) calcPh = 1.0;
            if (state.activeCrystalTrial === 3) calcHum = 0;

            const hasStudy83 = state.unlockedStudies && state.unlockedStudies.includes(83);
            const tempMin = hasStudy83 ? -50 : 0;
            const tempMax = hasStudy83 ? 300 : 150;
            const phMin = hasStudy83 ? 0.0 : 1.0;
            const phMax = 14.0;
            calcTemp = Math.max(tempMin, Math.min(tempMax, calcTemp));
            calcPh = Math.max(phMin, Math.min(phMax, calcPh));
            calcAer = Math.max(-100, Math.min(100, calcAer));

            let fitGoethite = Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer);
            let fitHematite = Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer);
            let fitMagnetite = Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer);

            if (state.unlockedStudies) {
                if (state.unlockedStudies.includes(102)) fitGoethite *= 2.0;
                if (state.unlockedStudies.includes(110)) fitHematite *= 2.0;
                if (state.unlockedStudies.includes(103)) fitMagnetite *= 2.0;
            }

            let sumFitness = fitGoethite + fitHematite + fitMagnetite;
            if (sumFitness <= 0) {
                fitGoethite = 1.0;
                sumFitness = 1.0;
            }

            const akaganeiteMass = (state.crystalMass && state.crystalMass.akaganeite) || 0;
            let debuffCoeff = 0.05;
            if (state.activeCrystalTrial === 4) debuffCoeff *= 5;
            if (state.unlockedStudies && state.unlockedStudies.includes(91)) {
                debuffCoeff *= 0.85;
            }
            // CT4 クリア恒久報酬: アカガネイト不純物デバフ30%カット
            if (state.trialLevels && state.trialLevels[4] >= 1) {
                debuffCoeff *= 0.70;
            }
            const debuff = 1 / (1 + akaganeiteMass * debuffCoeff);
            const hasVoidCaliper = state.exhibitionSlots && state.exhibitionSlots.includes('sc_void_caliper');
            const magnetiteDebuff = hasVoidCaliper ? 1.0 : debuff;

            let shareGoethite = (fitGoethite / sumFitness) * (totalSurgeMass * debuff);
            // CT1 クリア恒久報酬: 針鉄鉱成長+25%
            if (state.trialLevels && state.trialLevels[1] >= 1) {
                shareGoethite *= 1.25;
            }
            let shareHematite = (fitHematite / sumFitness) * (totalSurgeMass * debuff);
            let shareMagnetite = (fitMagnetite / sumFitness) * (totalSurgeMass * magnetiteDebuff);
            let dC = shareGoethite + shareHematite + shareMagnetite;

            if (!state.crystalMass) {
                state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
            }
            const mGoethite = state.crystalMass.goethite || 0;
            const mHematite = state.crystalMass.hematite || 0;
            const mMagnetite = state.crystalMass.magnetite || 0;
            const totalMass = mGoethite + mHematite + mMagnetite + akaganeiteMass;

            const cap = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
            const remainingCap = Math.max(0, cap - totalMass);
            if (remainingCap <= 0) {
                return false;
            }

            // 酸性・好気環境下 (fitAkaganeite > 0.05) では結晶サージからもアカガネイトが副生する
            const fitAkaganeite = Calc.getCrystalFitness('akaganeite', calcTemp, calcHum, calcPh, calcAer);
            let shareAkaganeite = (fitAkaganeite > 0.05) ? (totalSurgeMass * Math.min(0.35, fitAkaganeite * 0.20)) : 0;

            const capG = cap * (Calc.getPhaseCapRatio('goethite') / 100);
            const capH = cap * (Calc.getPhaseCapRatio('hematite') / 100);
            const capM = cap * (Calc.getPhaseCapRatio('magnetite') / 100);
            shareGoethite = Math.min(shareGoethite, Math.max(0, capG - mGoethite));
            shareHematite = Math.min(shareHematite, Math.max(0, capH - mHematite));
            shareMagnetite = Math.min(shareMagnetite, Math.max(0, capM - mMagnetite));
            dC = shareGoethite + shareHematite + shareMagnetite + shareAkaganeite;
            if (dC <= 0) {
                return false;
            }

            let surgedMass = 0;
            if (dC > remainingCap) {
                const scale = remainingCap / dC;
                shareGoethite *= scale;
                shareHematite *= scale;
                shareMagnetite *= scale;
                shareAkaganeite *= scale;
                dC = remainingCap;
            }

            if (dC > 0) {
                state.crystalMass.goethite = mGoethite + shareGoethite;
                state.crystalMass.hematite = mHematite + shareHematite;
                state.crystalMass.magnetite = mMagnetite + shareMagnetite;
                if (shareAkaganeite > 0) {
                    state.crystalMass.akaganeite = akaganeiteMass + shareAkaganeite;
                }
                surgedMass = dC;
            }

            const powderGain = Math.floor(surgedMass * 0.1);
            state.crystalPolishingPowder = (state.crystalPolishingPowder || 0) + powderGain;

            state.reactorEverSurged = true;
            state.reactorMaxSurgeSigma = Math.max(state.reactorMaxSurgeSigma || 0, sigma);

            state.reactorSupersaturation = 0.0;
            state.reactorDissolvedSolute = 0.0;

            const isSilent = Boolean(options && options.silent);
            if (!isSilent && window.SoundManager && typeof window.SoundManager.play === 'function') {
                window.SoundManager.play('click');
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }

            return {
                success: true,
                surgedMass: surgedMass,
                powderGain: powderGain
            };
        },

        ventReactorPressure: function() {
            if (typeof state === 'undefined' || !state) return { success: false, reason: 'no_state' };
            const isUnlocked = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            if (!isUnlocked) return { success: false, reason: 'locked' };

            if (state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0) {
                return { success: false, reason: 'blowout_penalty' };
            }

            if (state.reactorVentCooldown && state.reactorVentCooldown > 0) {
                return { success: false, reason: 'cooldown' };
            }

            const p = (typeof state.reactorPressure === 'number' && !isNaN(state.reactorPressure)) ? state.reactorPressure : 0.0;
            if (p <= 0) {
                return { success: false, reason: 'no_pressure' };
            }

            const vented = Math.min(p, 35.0);
            state.reactorPressure = Math.max(0.0, p - 35.0);
            state.reactorSteamBoostTimer = 5.0;
            state.reactorVentCooldown = 1.0;

            if (window.SoundManager && typeof window.SoundManager.play === 'function') {
                window.SoundManager.play('click');
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }

            return {
                success: true,
                vented: vented
            };
        },

        toggleReactorRipening: function(active) {
            if (typeof state === 'undefined' || !state) return false;
            const isUnlocked = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            if (!isUnlocked) return false;

            if (active !== undefined) {
                state.reactorRipeningActive = Boolean(active);
            } else {
                state.reactorRipeningActive = !state.reactorRipeningActive;
            }

            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return state.reactorRipeningActive;
        },

        imprintSeedBedrock: function() {
            if (typeof state === 'undefined' || !state) return { success: false, reason: 'no_state' };
            const isUnlocked = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            if (!isUnlocked) return { success: false, reason: 'locked' };

            if (state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0) {
                return { success: false, reason: 'blowout_penalty' };
            }

            if (!state.reactorSeedBedrock || typeof state.reactorSeedBedrock !== 'object' || Array.isArray(state.reactorSeedBedrock)) {
                state.reactorSeedBedrock = { goethite: 0.0, hematite: 0.0, magnetite: 0.0 };
            }

            const phases = ['goethite', 'hematite', 'magnetite'];
            const BEDROCK_CAP_PER_PHASE = 1000.0;
            let totalImprinted = 0.0;
            const imprinted = { goethite: 0.0, hematite: 0.0, magnetite: 0.0 };

            if (!state.crystalMass) {
                state.crystalMass = { goethite: 0.0, hematite: 0.0, magnetite: 0.0, akaganeite: 0.0 };
            }

            phases.forEach(phase => {
                const currentMass = state.crystalMass[phase] || 0.0;
                const currentSeed = state.reactorSeedBedrock[phase] || 0.0;
                const room = Math.max(0.0, BEDROCK_CAP_PER_PHASE - currentSeed);
                const extractCandidate = currentMass * 0.05;
                const extractAmount = Math.min(extractCandidate, room);

                if (extractAmount > 0.0001) {
                    state.crystalMass[phase] = Math.max(0.0, currentMass - extractAmount);
                    state.reactorSeedBedrock[phase] = Math.min(BEDROCK_CAP_PER_PHASE, currentSeed + extractAmount);
                    imprinted[phase] = extractAmount;
                    totalImprinted += extractAmount;
                }
            });

            if (totalImprinted < 0.001) {
                return { success: false, reason: 'insufficient_mass_or_capped' };
            }

            state.reactorEverImprinted = true;

            if (window.SoundManager && typeof window.SoundManager.play === 'function') {
                window.SoundManager.play('click');
            }
            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }

            return {
                success: true,
                totalImprinted: totalImprinted,
                imprinted: imprinted,
                seedBedrock: { ...state.reactorSeedBedrock }
            };
        },

        reclaimCrystalMass: function(phase, ratio = 0.25) {
            if (typeof state === 'undefined' || !state) return { success: false, reason: 'no_state' };
            const isUnlocked = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            if (!isUnlocked) return { success: false, reason: 'locked' };

            const validPhases = ['goethite', 'hematite', 'magnetite'];
            if (!validPhases.includes(phase)) {
                return { success: false, reason: 'invalid_phase' };
            }

            const r = Number(ratio);
            if (!Number.isFinite(r) || r <= 0) {
                return { success: false, reason: 'invalid_ratio' };
            }
            const clampedRatio = Math.min(1.0, Math.max(0.0, r));

            if (!state.crystalMass) {
                state.crystalMass = { goethite: 0.0, hematite: 0.0, magnetite: 0.0, akaganeite: 0.0 };
            }
            const currentMass = state.crystalMass[phase] || 0.0;
            if (currentMass <= 0.0001) {
                return { success: false, reason: 'insufficient_mass' };
            }

            const dissolved = currentMass * clampedRatio;
            const reclaimedRaw = dissolved * 0.80;
            state.crystalMass[phase] = Math.max(0.0, currentMass - dissolved);
            state.rawCrystallon = (state.rawCrystallon || 0.0) + reclaimedRaw;

            if (window.SoundManager && typeof window.SoundManager.play === 'function') {
                window.SoundManager.play('click');
            }
            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }
            if (window.uiManager && typeof window.uiManager.updateReactorUI === 'function') {
                window.uiManager.updateReactorUI();
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }

            return {
                success: true,
                phase: phase,
                dissolved: dissolved,
                reclaimedRaw: reclaimedRaw
            };
        },

        applyReactorPreset: function(presetId) {
            if (typeof state === 'undefined' || !state) return false;
            const isUnlocked = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            if (!isUnlocked) return false;

            if (!state.reactorSettings) {
                state.reactorSettings = {
                    temperature: 20,
                    humidity: 50,
                    ph: 7.0,
                    aeration: 0,
                    topotaxyEnabled: false,
                    autoSafeVent: false,
                    phaseCapRatios: { goethite: 100, hematite: 100, magnetite: 100 }
                };
            }

            const isBlowout = state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0;
            if (presetId === 'goethite') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 30;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 93;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 6.0;
                state.reactorSettings.aeration = 100;
            } else if (presetId === 'hematite') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 125;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 5;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 4.0;
                state.reactorSettings.aeration = 10;
            } else if (presetId === 'magnetite') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 70;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 95;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 10.5;
                state.reactorSettings.aeration = -60;
            } else if (presetId === 'balanced') {
                if (!isBlowout && state.activeCrystalTrial !== 1) state.reactorSettings.temperature = 75;
                if (state.activeCrystalTrial !== 3) state.reactorSettings.humidity = 65;
                if (state.activeCrystalTrial !== 2) state.reactorSettings.ph = 7.0;
                state.reactorSettings.aeration = 0;
                state.reactorSettings.phaseCapRatios = { goethite: 34, hematite: 34, magnetite: 34 };
            } else {
                return false;
            }

            if (window.SoundManager && typeof window.SoundManager.play === 'function') {
                window.SoundManager.play('click');
            }
            if (typeof saveGame === 'function') {
                saveGame();
            } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                window.stateManager.saveGame();
            }
            if (window.uiManager && typeof window.uiManager.updateReactorUI === 'function') {
                window.uiManager.updateReactorUI();
            }
            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            }
            return true;
        }
    });

    // ==========================================
    // 3. 毎チックの結晶成長シミュレーション
    // ==========================================
    Object.assign(gameLogic, {
        tickCrystallization: function(dt) {
            // Accumulate Harmonic Energy (HE) from Crystal Resonance
            if (!state.crystalResonance) {
                state.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
            }
            if (dt > 0 && typeof Calc.getHarmonicEnergyGainPerSec === 'function') {
                const heRate = Calc.getHarmonicEnergyGainPerSec();
                if (heRate > 0) {
                    state.crystalResonance.harmonicEnergy = (state.crystalResonance.harmonicEnergy || 0) + (heRate * dt);
                }
            }

            // Exhibited sculptures polish XP tick (+1.0 XP/sec)
            if (state.exhibitionSlots && Array.isArray(state.exhibitionSlots) && dt > 0) {
                state.exhibitionSlots.forEach(sId => {
                    if (sId) {
                        Calc.addSculptureXp(sId, 1.0 * dt);
                    }
                });
            }

            let calcTemp = (state.reactorSettings && state.reactorSettings.temperature) !== undefined ? state.reactorSettings.temperature : 20;
            let calcHum = (state.reactorSettings && state.reactorSettings.humidity) !== undefined ? state.reactorSettings.humidity : 50;
            let calcPh = (state.reactorSettings && state.reactorSettings.ph) !== undefined ? state.reactorSettings.ph : 7.0;
            let calcAer = (state.reactorSettings && state.reactorSettings.aeration !== undefined) ? state.reactorSettings.aeration : 0;

            if (state.activeCrystalTrial === 1) calcTemp = 0;
            if (state.activeCrystalTrial === 2) calcPh = 1.0;
            if (state.activeCrystalTrial === 3) calcHum = 0;

            const hasStudy83 = state.unlockedStudies && state.unlockedStudies.includes(83);
            const tempMin = hasStudy83 ? -50 : 0;
            const tempMax = hasStudy83 ? 300 : 150;
            const phMin = hasStudy83 ? 0.0 : 1.0;
            const phMax = 14.0;

            calcTemp = Math.max(tempMin, Math.min(tempMax, calcTemp));
            calcPh = Math.max(phMin, Math.min(phMax, calcPh));
            calcAer = Math.max(-100, Math.min(100, calcAer));

            if (state.crystallizationCount > 0 || (state.rawCrystallon && state.rawCrystallon > 0)) {
                let fitGoethite = Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer);
                let fitHematite = Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer);
                let fitMagnetite = Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer);

                if (state.unlockedStudies) {
                    if (state.unlockedStudies.includes(102)) fitGoethite *= 2.0;
                    if (state.unlockedStudies.includes(110)) fitHematite *= 2.0;
                    if (state.unlockedStudies.includes(103)) fitMagnetite *= 2.0;
                }

                const sumFitness = fitGoethite + fitHematite + fitMagnetite;

                if (sumFitness > 0) {
                    const akaganeiteMass = (state.crystalMass && state.crystalMass.akaganeite) || 0;
                    let debuffCoeff = 0.05;
                    if (state.activeCrystalTrial === 4) debuffCoeff *= 5;
                    if (state.unlockedStudies && state.unlockedStudies.includes(91)) {
                        debuffCoeff *= 0.85;
                    }
                    // CT4 クリア恒久報酬: アカガネイト不純物デバフ30%カット
                    if (state.trialLevels && state.trialLevels[4] >= 1) {
                        debuffCoeff *= 0.70;
                    }
                    const debuff = 1 / (1 + akaganeiteMass * debuffCoeff);

                    // sc_void_caliper: Negates Akaganeite's Magnetite debuff
                    const hasVoidCaliper = state.exhibitionSlots && state.exhibitionSlots.includes('sc_void_caliper');
                    const magnetiteDebuff = hasVoidCaliper ? 1.0 : debuff;

                    let growthMult = this.getCrystalGrowthMultiplier();

                    // 基礎成長率: 粗結晶消費による急速成長 + 培養液からの基礎自然析出 (0.00035 g/s * growthMult)
                    let passiveRate = 0.00035 * dt * growthMult;
                    let rawRate = state.rawCrystallon * 0.01 * dt * growthMult;
                    let baseRate = rawRate + passiveRate;
                    let shareGoethite = (fitGoethite / sumFitness) * (baseRate * debuff);
                    // CT1 クリア恒久報酬: 針鉄鉱成長+25%
                    if (state.trialLevels && state.trialLevels[1] >= 1) {
                        shareGoethite *= 1.25;
                    }
                    let shareHematite = (fitHematite / sumFitness) * (baseRate * debuff);
                    let shareMagnetite = (fitMagnetite / sumFitness) * (baseRate * magnetiteDebuff);
                    let dC = shareGoethite + shareHematite + shareMagnetite;

                    // Akaganeite impurity generation in acidic conditions (suppressed by 80% under N2 deaeration <= -50)
                    // 粗結晶が溶け切った後も自然析出 (passiveRate) から緩やかに生成し、総容量上限 remainingCap を遵守する
                    let fitAkaganeite = Calc.getCrystalFitness('akaganeite', calcTemp, calcHum, calcPh, calcAer);
                    let dAkaganeite = (fitAkaganeite > 0.05) ? ((baseRate * 0.15) * fitAkaganeite) : 0;

                    const mGoethite = (state.crystalMass && state.crystalMass.goethite) || 0;
                    const mHematite = (state.crystalMass && state.crystalMass.hematite) || 0;
                    const mMagnetite = (state.crystalMass && state.crystalMass.magnetite) || 0;
                    const totalMass = mGoethite + mHematite + mMagnetite + akaganeiteMass;

                    const cap = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
                    const remainingCap = Math.max(0, cap - totalMass);

                    const capG = cap * (Calc.getPhaseCapRatio('goethite') / 100);
                    const capH = cap * (Calc.getPhaseCapRatio('hematite') / 100);
                    const capM = cap * (Calc.getPhaseCapRatio('magnetite') / 100);
                    shareGoethite = Math.min(shareGoethite, Math.max(0, capG - mGoethite));
                    shareHematite = Math.min(shareHematite, Math.max(0, capH - mHematite));
                    shareMagnetite = Math.min(shareMagnetite, Math.max(0, capM - mMagnetite));
                    dC = shareGoethite + shareHematite + shareMagnetite + dAkaganeite;

                    if (dC > remainingCap) {
                        const scale = remainingCap / dC;
                        shareGoethite *= scale;
                        shareHematite *= scale;
                        shareMagnetite *= scale;
                        dAkaganeite *= scale;
                        dC = remainingCap;
                    }

                    if (dC > 0) {
                        state.crystalMass.goethite = mGoethite + shareGoethite;
                        state.crystalMass.hematite = mHematite + shareHematite;
                        state.crystalMass.magnetite = mMagnetite + shareMagnetite;
                        if (dAkaganeite > 0) {
                            state.crystalMass.akaganeite = akaganeiteMass + dAkaganeite;
                        }

                        const rawUsed = Math.min(state.rawCrystallon, rawRate);
                        state.rawCrystallon = Math.max(0, state.rawCrystallon - rawUsed);
                    }
                }
            }

            // 4. 保護結晶基底層 ＆ 熱トポタキシ開始閾値 (topotaxyEnabled === true の場合のみ実行)
            const TOPOTAXY_TEMP_THRESHOLD = 130.0;
            const isTopotaxyEnabled = Boolean(state.reactorSettings && state.reactorSettings.topotaxyEnabled === true);
            if (isTopotaxyEnabled && calcTemp >= TOPOTAXY_TEMP_THRESHOLD && state.crystalMass && state.crystalMass.goethite > 0) {
                const protectedBedrock = Math.max(5.0, (state.crystalMass.goethite || 0) * 0.15);
                const convertible = Math.max(0, (state.crystalMass.goethite || 0) - protectedBedrock);

                if (convertible > 0) {
                    const hasFurnace = state.exhibitionSlots && state.exhibitionSlots.includes('sc_transmutation_furnace');
                    const furnacePolish = hasFurnace ? Calc.getSculpturePolishMultiplier('sc_transmutation_furnace') : 1.0;
                    let furnaceMult = hasFurnace ? 4.0 * furnacePolish : 1.0;
                    if (Calc.hasExhibitionSynergy && Calc.hasExhibitionSynergy('metallurgical_trinity')) {
                        furnaceMult *= 2.0;
                    }

                    let etaBase = hasFurnace ? 0.98 : 0.80;
                    let eta = etaBase * (1.0 - 0.20 * (calcHum / 100));
                    eta = Math.max(0, Math.min(1.0, eta));

                    let k = 0.05 * Math.pow((calcTemp - 100) / 50, 1.8) * furnaceMult;
                    let dG = Math.min(convertible, convertible * k * dt);
                    let dH = dG * eta;

                    state.crystalMass.goethite = Math.max(0, state.crystalMass.goethite - dG);
                    state.crystalMass.hematite = (state.crystalMass.hematite || 0) + dH;

                    // Steam pressure: lost mass turns into steam
                    state.topotaxySteam = (state.topotaxySteam || 0) + (dG * (1 - eta));
                }
            }

            // Steam decay: 10% per second
            if (state.topotaxySteam > 0 && dt > 0) {
                state.topotaxySteam = Math.max(0, state.topotaxySteam * Math.pow(0.90, dt));
                if (state.topotaxySteam < 1e-6) state.topotaxySteam = 0;
            }

            // Simulate Reactor Supersaturation & Spontaneous Nucleation
            if (typeof Calc.simulateReactorTick === 'function') {
                Calc.simulateReactorTick(dt);
            }

            // Check active crystal trial completion
            if (state.activeCrystalTrial) {
                const trial = window.GAME_DATA.crystalTrials.find(t => t.id === state.activeCrystalTrial);
                if (trial && Decimal.gte(state.pointsLog, trial.goalLog)) {
                    if (!state.trialLevels) state.trialLevels = {};
                    state.trialLevels[trial.id] = 1;
                    state.activeCrystalTrial = null;
                    state.trialRawPointsLog = null;
                    // 試練突入前に退避していたリアクター環境設定を復元
                    if (state.trialSavedReactorSettings && state.reactorSettings) {
                        if (state.trialSavedReactorSettings.temperature !== undefined) state.reactorSettings.temperature = state.trialSavedReactorSettings.temperature;
                        if (state.trialSavedReactorSettings.ph !== undefined) state.reactorSettings.ph = state.trialSavedReactorSettings.ph;
                        if (state.trialSavedReactorSettings.humidity !== undefined) state.reactorSettings.humidity = state.trialSavedReactorSettings.humidity;
                        state.trialSavedReactorSettings = null;
                    }
                    if (window.uiManager?.showToast) {
                        window.uiManager.showToast({
                            name: `${trial.name} クリア！`,
                            icon: '🏆',
                            desc: `${trial.name}をクリアしました！`,
                            effect: `最大結晶許容量 +${trial.capBonus}g / 恒久パッシブ解放`
                        });
                    }
                    if (window.gameLogic && typeof window.gameLogic.applyReset === 'function') {
                        window.gameLogic.applyReset('infinity', true);
                    } else if (typeof Challenge !== 'undefined' && typeof Challenge.applyReset === 'function') {
                        Challenge.applyReset('infinity', true);
                    }
                    if (window.uiManager && typeof window.uiManager.update === 'function') {
                        window.uiManager.update(true);
                    }
                }
            }
        }
    });

    // 結晶格子ツリー購入メソッドのエイリアス
    Action.buyLatticeStudy = Action.buyStudy;

    Object.assign(gameLogic, Calc);

    window.Calc = Calc;
    window.Action = Action;
    window.gameLogic = gameLogic;
})(window);

