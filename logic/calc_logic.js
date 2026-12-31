/**
 * 超次元・錆び落とし職人・錆太郎 - calc_logic.js
 * 数理・倍率計算、累積減衰計算を担当するモジュールです。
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

    // Decimal アロケーション削減用キャッシュ
    let cachedOne = null;
    function getDecimalOne() {
        if (!cachedOne) cachedOne = new Decimal(1.0);
        return cachedOne;
    }

    let cachedNegInfinity = null;
    function getDecimalNegInfinity() {
        if (!cachedNegInfinity) cachedNegInfinity = new Decimal(-Infinity);
        return cachedNegInfinity;
    }

    // IP-Brake 累積減衰定数（Math.pow の繰り返し計算を回避）
    const CUM_STAGE_2 = Math.pow(4.0, 0.95);
    const CUM_STAGE_3 = CUM_STAGE_2 + Math.pow(7.0, 0.90);
    const CUM_STAGE_4 = CUM_STAGE_3 + Math.pow(13.0, 0.80);
    const CUM_STAGE_5 = CUM_STAGE_4 + Math.pow(25.0, 0.60);
    const CUM_STAGE_6 = CUM_STAGE_5 + Math.pow(100.0, 0.40);

    // Decimal Cache Object
    const DecimalCache = {
        zero: new Decimal(0),
        one: new Decimal(1),
        two: new Decimal(2),
        three: new Decimal(3),
        five: new Decimal(5),
        ten: new Decimal(10),
        twenty: new Decimal(20),
        fifty: new Decimal(50),
        hundred: new Decimal(100),
        negHundred: new Decimal(-100),
        twoForty: new Decimal(240),
        limitLog: new Decimal(NUMBER_LIMIT_LOG),
        fourteen_five: new Decimal(14.5),
        tenThousand: new Decimal(10000),
        negInfinity: new Decimal(-Infinity),
        infinity: new Decimal(Infinity),
        log10_1_1: new Decimal(Math.log10(1.1)),
        log10_1_2: new Decimal(Math.log10(1.2)),
        log10_1_5: new Decimal(Math.log10(1.5)),
        log10_1_8: new Decimal(Math.log10(1.8)),
        log10_1_001: new Decimal(Math.log10(1.001))
    };

    // Pre-create small integer cache for achievements count, etc.
    const numberCache = [];
    for (let i = 0; i <= 200; i++) {
        numberCache[i] = new Decimal(i);
    }

    const numberLimitMinusEps = NUMBER_LIMIT_LOG - 1e-12;
    const log10NumberLimit = Math.log10(NUMBER_LIMIT_LOG);
    const log10LimitLog = Math.log10(308.25);
    const hundredMinusEps = 100 - 1e-12;

    // 結晶化試練における無効化無限マイルストーン (IM) のマッピング
    const DISABLED_IMS_PER_TRIAL = {
        1: ['inf_mile_1', 'inf_mile_2', 'inf_mile_20'],
        2: ['inf_mile_2', 'inf_mile_4', 'inf_mile_7'],
        3: ['inf_mile_5', 'inf_mile_10'],
        4: ['inf_mile_1', 'inf_mile_2', 'inf_mile_4', 'inf_mile_5', 'inf_mile_7', 'inf_mile_10', 'inf_mile_20']
    };

    // ==========================================
    // 1. 計算・倍率サブモジュール (Calc)
    // ==========================================
    const Calc = {
        // 無限マイルストーン所持判定 (試練制約による無効化を自動バイパス)
        hasInfinityMilestone: function(id) {
            if (!state.infinityMilestones || !state.infinityMilestones.includes(id)) {
                return false;
            }
            const trial = state.activeCrystalTrial;
            if (trial && DISABLED_IMS_PER_TRIAL[trial]) {
                if (DISABLED_IMS_PER_TRIAL[trial].includes(id)) {
                    return false;
                }
            }
            return true;
        },

        isPostBC: function() {
            return state.infinityCount >= 1 || state.eternalCount >= 1 || (state.crystallizationCount || 0) >= 1;
        },

        getUpgradeCostLog: function(u, prefix) {
            let costLog = (u.costLog !== undefined) ? new Decimal(u.costLog) : new Decimal(Math.log10(u.cost || 1));
            if (prefix === 'inf' && this.hasInfinityMilestone('inf_mile_4')) costLog = costLog.add(Math.log10(0.8));
            if (prefix === 'upg') {
                if (state.achievements.includes('ach_75')) costLog = costLog.add(Math.log10(0.85));
                if (state.achievements.includes('ach_102')) costLog = costLog.add(Math.log10(0.95));
                if (state.eternalUpgrades.includes('rust_cau')) costLog = costLog.sub(safeLog10AddOffset(state.infinityPointsLog, 0.1, 1));
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(62) && (prefix === 'upg' || prefix === 'inf')) {
                costLog = costLog.add(Math.log10(0.95));
            }
            return costLog;
        },

        getInfinityMilestoneMultLog: function() {
            if (!this.isPostBC()) return DecimalCache.zero;
            let l = DecimalCache.zero;
            if (this.hasInfinityMilestone('inf_mile_1')) l = l.add(2);
            if (this.hasInfinityMilestone('inf_mile_2')) l = l.add(2);
            
            // IM20: 職人の誇り (BC回数に応じた強化)
            if (this.hasInfinityMilestone('inf_mile_20')) {
                l = l.add(Math.log10(1 + state.infinityCount * 0.1));
            }
            return l;
        },

        getChallengeGoalLog: function(chId) {
            const ch = GAME_DATA.challenges.find(c => c.id === chId);
            if (!ch) return NUMBER_LIMIT_LOG;
            const currentLvl = (state.challengeLevels && state.challengeLevels[chId]) || 0;
            const targetIdx = Math.min(ch.goalLogs.length - 1, currentLvl);
            let goal = ch.goalLogs[targetIdx];
            if (currentLvl >= ch.goalLogs.length) goal *= Math.pow(ch.goalScaling || 1.5, currentLvl - ch.goalLogs.length + 1);
            return goal;
        },

        getChallengeMaxLevel: function(ch, targetState) {
            if (!ch) return 8;
            const s = targetState || (typeof state !== 'undefined' ? state : (typeof window !== 'undefined' ? window.state : null));
            const isPostCryst = !!(s && ((s.crystallizationCount || 0) > 0 || (s.totalCrystallizationCount || 0) > 0));
            if (isPostCryst && ch.postCrystMaxLevel) {
                return ch.postCrystMaxLevel;
            }
            return ch.maxLevel || (ch.goalLogs ? ch.goalLogs.length : 8);
        },

        getTotalCrystalMass: function() {
            if (!state.crystalMass) return 0;
            const g = Number(state.crystalMass.goethite) || 0;
            const h = Number(state.crystalMass.hematite) || 0;
            const m = Number(state.crystalMass.magnetite) || 0;
            const a = Number(state.crystalMass.akaganeite) || 0;
            return g + h + m + a;
        },

        getChallengeReward: function(chId, targetLvl) {
            let currentLvl = (targetLvl !== undefined) ? targetLvl : ((state.challengeLevels && state.challengeLevels[chId]) || 0);
            if (targetLvl === undefined && state.crystalMilestones) {
                if (chId <= 4 && state.crystalMilestones.includes('cryst_mile_5')) {
                    currentLvl = Math.max(currentLvl, 5);
                }
                if (chId >= 5 && chId <= 8 && state.crystalMilestones.includes('cryst_mile_8')) {
                    const ch = (window.GAME_DATA && GAME_DATA.challenges) ? GAME_DATA.challenges.find(c => c.id === chId) : null;
                    const capLvl = ch ? this.getChallengeMaxLevel(ch) : 8;
                    currentLvl = Math.max(currentLvl, Math.min(8, capLvl));
                }
            }
            if (currentLvl === 0) return null;

            // IM5: 高速研磨 (自動購入間隔 20% 短縮)
            const im5Mult = this.hasInfinityMilestone('inf_mile_5') ? 0.8 : 1.0;

            switch(chId) {
                case 1: if (currentLvl >= 5) return 'max'; return Math.max(0.01, (([1.0, 0.4, 0.1, 0.05][currentLvl - 1] || 1.0) * im5Mult));
                case 2: if (currentLvl >= 5) return 'immune'; return [2, 5, 20, 100][currentLvl - 1] || 1;
                case 3: if (currentLvl >= 5) return 'max'; return Math.max(0.01, (([1.0, 0.4, 0.1, 0.05][currentLvl - 1] || 1.0) * im5Mult));
                case 4: if (currentLvl >= 5) return 'max'; return Math.max(0.01, (([0.5, 0.2, 0.1, 0.05][currentLvl - 1] || 0.5) * im5Mult));
                case 5: if (currentLvl >= 5) { return [0.80, 0.75, 0.70, 0.65][currentLvl - 5] || 0.65; }
                        return [0.99, 0.97, 0.94, 0.90][currentLvl - 1] || 1.0;
                case 6: if (currentLvl >= 5) return 'precision'; return [30, 10, 5, 2][currentLvl - 1] || 30;
                case 7: if (currentLvl >= 5) return 0.05; return [0.9, 0.75, 0.50, 0.25][currentLvl - 1] || 1.0;
                case 8: if (currentLvl >= 5) return 'auto'; return [1.5, 2.5, 5, 10][currentLvl - 1] || 1.0;
                case 9: if (currentLvl >= 5) return 'max'; return Math.max(0.01, (([2.0, 0.8, 0.2, 0.05][currentLvl - 1] || 2.0) * im5Mult));
                case 10: if (currentLvl >= 5) return 10.0; return [1.2, 1.5, 2.0, 4.0][currentLvl - 1] || 1.0;
                default: return null;
            }
        },

        getNextGoalInfo: function(targetState) {
            if (!window.GAME_DATA) return null;
            const s = targetState || (typeof state !== 'undefined' ? state : (typeof window !== 'undefined' ? window.state : null));
            if (!s) return null;
            if (s.activeChallenge) {
                const ch = GAME_DATA.challenges.find(c => c.id === s.activeChallenge);
                if (ch) {
                    const goalLog = this.getChallengeGoalLog(ch.id);
                    const currentLvl = (s.challengeLevels && s.challengeLevels[ch.id]) || 0;
                    const targetLvl = currentLvl + 1;
                    const progress = Decimal.fromValue_noAlloc(s.pointsLog).div(goalLog).mul(100).min(100).max(0).toNumber();
                    return { name: `${ch.name} (Lv.${targetLvl})`, targetName: ch.name, currentLevel: targetLvl, progress, remainingText: "e" + goalLog.toFixed(0) + " 錆", themeColor: "#e74c3c", rewardPreview: "報酬のさらなる強化", desc: ch.desc };
                }
            }

            // 🔮 錆の結晶化 (Crystallization) 最優先目標判定
            const pLogNum = (typeof s.pointsLog === 'object' && s.pointsLog !== null && typeof s.pointsLog.toNumber === 'function') 
                ? s.pointsLog.toNumber() 
                : Number(s.pointsLog || 0);
            const isCrystReached = (s.crystallizationCount > 0) || ((s.rawCrystallon || 0) > 0) || (s.crystalMilestones && s.crystalMilestones.length > 0);

            if (isCrystReached || (s.isInfinityBroken && pLogNum >= 700) || pLogNum >= 800) {
                // 1. 初回結晶化の解放待ち (BI後 e700 〜 e924.75)
                if ((s.crystallizationCount || 0) === 0 && !isCrystReached) {
                    if (pLogNum >= 924.75) {
                        return {
                            name: "🔮 初めての結晶化を実行せよ（結晶化タブを開いて結晶化を実行）",
                            targetName: "初めての結晶化を実行せよ",
                            progress: 100,
                            remainingText: "結晶化タブを開く",
                            themeColor: "#a26bfd",
                            rewardPreview: "結晶化レイヤーの解禁と粗結晶の獲得",
                            desc: "e924.75 錆に到達！結晶化を実行して新たな境地へ。"
                        };
                    } else {
                        const progress = Math.min(100, Math.max(0, ((pLogNum - 308.25) / (924.75 - 308.25)) * 100));
                        const hasPassive = s.infinityUpgrades && s.infinityUpgrades.includes('passive_crunch');
                        const tip = hasPassive
                            ? "所持 ∞錆（目安 1e24.5 IP）が増えるほど錆の上限が開放されます。自動BCは OFF にして高錆維持放置が最速です。"
                            : "所持 ∞錆（目安 1e24.5 IP）が増えるほど錆の上限が開放されます。まず 1e12 IP のパッシブ無限獲得を目指しましょう。";
                        return {
                            name: "🔮 錆の結晶化解放へ到達せよ（目標: e924.75 錆 / 目安: 1e24.5 IP）",
                            targetName: "錆の結晶化解放へ到達せよ",
                            progress: progress,
                            remainingText: "e924.75 錆 (目安 1e24.5 IP)",
                            themeColor: "#a26bfd",
                            rewardPreview: "新リセット階層「錆の結晶化」解禁",
                            desc: tip
                        };
                    }
                }

                // 0. 結晶化の試練 (CT) 挑戦中は最優先で試練目標を表示
                if (s.activeCrystalTrial && window.GAME_DATA && GAME_DATA.crystalTrials) {
                    const activeTrial = GAME_DATA.crystalTrials.find(t => t.id === s.activeCrystalTrial);
                    if (activeTrial) {
                        const tPts = Decimal.fromValue_noAlloc(s.pointsLog).toNumber();
                        const tProg = Number.isFinite(tPts) && activeTrial.goalLog > 0
                            ? Math.min(100, Math.max(0, (tPts / activeTrial.goalLog) * 100))
                            : 0;
                        return {
                            name: `⚔️ 結晶化の試練 CT${activeTrial.id}: ${activeTrial.name}`,
                            targetName: activeTrial.name,
                            progress: tProg,
                            remainingText: `e${activeTrial.goalLog.toLocaleString()} 錆`,
                            themeColor: "#e74c3c",
                            rewardPreview: `最大結晶質量Cap +${activeTrial.capBonus}g`,
                            desc: activeTrial.desc
                        };
                    }
                }

                // 2. 結晶化マイルストーン (CM1〜CM10) の未達成項目
                if (window.GAME_DATA && GAME_DATA.crystalMilestones) {
                    const nextCM = GAME_DATA.crystalMilestones.find(m => !(s.crystalMilestones && s.crystalMilestones.includes(m.id)));
                    if (nextCM) {
                        const currentMass = (s.crystalMass && typeof s.crystalMass === 'object')
                            ? (Object.values(s.crystalMass).reduce((sum, v) => sum + (typeof v === 'number' ? v : 0), 0))
                            : 0;
                        const reqCount = nextCM.goalCrystCount || nextCM.reqCount || 0;
                        const reqMass = nextCM.goalMass || nextCM.reqMass || 0;
                        const cRatio = reqCount > 0 ? ((s.crystallizationCount || 0) / reqCount) : 0;
                        const mRatio = reqMass > 0 ? (currentMass / reqMass) : 0;
                        const hasRequiredTrial = !nextCM.trialReq || ((s.trialLevels && s.trialLevels[nextCM.trialReq] >= 1) || (Array.isArray(s.trialsCompleted) && s.trialsCompleted.includes(nextCM.trialReq)));
                        const rawProgress = Math.min(100, Math.max(cRatio, mRatio) * 100);
                        const progress = hasRequiredTrial ? rawProgress : Math.min(99, rawProgress);

                        let remainingText = "";
                        if (reqCount > 0 && reqMass > 0) {
                            remainingText = `${reqCount}回 結晶化 または ${reqMass}g`;
                        } else if (reqCount > 0) {
                            remainingText = `${reqCount}回 結晶化`;
                        } else {
                            remainingText = `${reqMass}g 結晶質量`;
                        }
                        if (nextCM.trialReq) {
                            remainingText += ` ＋ CT${nextCM.trialReq}クリア`;
                        }

                        const cmLabel = nextCM.id.replace('cryst_mile_', 'CM');
                        return {
                            name: `🔮 ${cmLabel}: ${nextCM.name}`,
                            targetName: nextCM.name,
                            progress: progress,
                            remainingText: remainingText,
                            themeColor: "#a26bfd",
                            rewardPreview: nextCM.desc,
                            desc: nextCM.desc
                        };
                    }
                }

                // 3. 全CM達成後の最優先目標: 超次元彫刻の完成、または結晶質量50,000g
                if (window.GAME_DATA && GAME_DATA.sculptures) {
                    const uncrafted = GAME_DATA.sculptures.find(sc => !(s.unlockedSculptures && s.unlockedSculptures.includes(sc.id)));
                    if (uncrafted) {
                        return {
                            name: `🏛️ 超次元彫刻を彫成せよ: ${uncrafted.name}`,
                            targetName: uncrafted.name,
                            progress: 50,
                            remainingText: "彫刻ギャラリーで制作",
                            themeColor: "#f1c40f",
                            rewardPreview: uncrafted.desc,
                            desc: "育成した結晶で偉大なる彫刻を削り出す。"
                        };
                    }
                }

                // 4. エンドコンテンツ: 総結晶質量 50,000g超
                const currentMass = (s.crystalMass && typeof s.crystalMass === 'object')
                    ? (Object.values(s.crystalMass).reduce((sum, v) => sum + (typeof v === 'number' ? v : 0), 0))
                    : 0;
                const progress = Math.min(100, (currentMass / 50000) * 100);
                return {
                    name: "🔮 至高の結晶工房 (総結晶質量 50,000g超)",
                    targetName: "至高の結晶工房",
                    progress: progress,
                    remainingText: `${currentMass.toFixed(1)}g / 50,000g`,
                    themeColor: "#a26bfd",
                    rewardPreview: "全結晶化マイルストーン制覇・結晶限界への挑戦",
                    desc: "職人の最高峰に到達。更なる結晶の純度を極めよ。"
                };
            }

            if (GAME_DATA.prestigeMilestones) {
                const next = GAME_DATA.prestigeMilestones.find(m => !(s.prestigeMilestones && s.prestigeMilestones.includes(m.id)));
                if (next) {
                    let progress = 0, remainingText = "", targetVal = 0;
                    if (next.goal !== undefined) { targetVal = next.goal; progress = Math.min(100, ((s.prestigeCount || 0) / targetVal) * 100); remainingText = targetVal + "回 転生"; }
                    else if (next.goalPP !== undefined) { targetVal = next.goalPP; progress = Decimal.fromValue_noAlloc(s.prestigePointsLog).div(Math.log10(targetVal)).mul(100).min(100).max(0).toNumber(); remainingText = targetVal + " PP"; }
                    else if (next.goalRust !== undefined) { targetVal = next.goalRust; progress = Decimal.fromValue_noAlloc(s.pointsLog).div(targetVal).mul(100).min(100).max(0).toNumber(); remainingText = "e" + targetVal + " 錆"; }
                    return { name: next.name, targetName: next.name, progress, remainingText, themeColor: "var(--color-prestige)", rewardPreview: next.desc, desc: next.desc };
                }
            }
            const postBc = (s.infinityCount >= 1 || s.eternalCount >= 1);
            if (postBc && !s.isInfinityBroken) {
                const hasIM50 = s.infinityMilestones && s.infinityMilestones.includes('inf_mile_50');
                const biCostLog = hasIM50 ? Math.log10(5e5) : 6;
                if (decGte(s.infinityPointsLog, biCostLog - 1)) {
                    const biCostLabel = hasIM50 ? "5.00e5 ∞錆" : "1.00e6 ∞錆";
                    const ipNum = Decimal.fromValue_noAlloc(s.infinityPointsLog).toNumber();
                    const biProg = Number.isFinite(ipNum) && ipNum > 0 ? Math.min(100, Math.max(0, (ipNum / biCostLog) * 100)) : 0;
                    return { name: "🌌 無限の限界突破 (Break Infinity)", targetName: "無限の限界突破", progress: biProg, remainingText: biCostLabel, themeColor: "var(--color-infinity)", rewardPreview: "1.80e308 錆の壁を突破し、さらなる高みへ", desc: "∞錆を蓄積して限界突破を実行する。" };
                }
            }
            if (postBc && GAME_DATA.infinityMilestones) {
                const nextIM = GAME_DATA.infinityMilestones.find(m => !(s.infinityMilestones && s.infinityMilestones.includes(m.id)));
                if (nextIM) {
                    const progress = Math.min(100, ((s.infinityCount || 0) / nextIM.goal) * 100);
                    return { name: nextIM.name, targetName: nextIM.name, progress, remainingText: nextIM.goal + "回 クランチ", themeColor: "var(--color-infinity)", rewardPreview: nextIM.desc, desc: nextIM.desc };
                }
            }
            if ((s.infinityCount || 0) === 0 && decLt(s.pointsLog, NUMBER_LIMIT_LOG)) {
                const progress = Decimal.fromValue_noAlloc(s.pointsLog).div(NUMBER_LIMIT_LOG).mul(100).min(100).max(0).toNumber();
                return { name: "ビッグクランチ (無限)", targetName: "ビッグクランチ (無限)", progress, remainingText: "1.80e308 錆", themeColor: "var(--color-infinity)", rewardPreview: "∞錆 (IP) の獲得と無限強化の解禁", desc: "JavaScriptの限界を超え、第2の階層へ。" };
            }
            if ((s.infinityCount || 0) > 0 && GAME_DATA.challenges) {
                let nextCh = null, minLvl = Infinity;
                GAME_DATA.challenges.forEach(c => {
                    const lvl = (s.challengeLevels && s.challengeLevels[c.id]) || 0;
                    const cMax = this.getChallengeMaxLevel(c, s);
                    if (lvl < cMax && lvl < minLvl) { minLvl = lvl; nextCh = c; }
                });
                const maxLvl = nextCh ? this.getChallengeMaxLevel(nextCh, s) : 0;
                if (nextCh && minLvl < maxLvl) {
                    const targetLvl = minLvl + 1, goalLog = this.getChallengeGoalLog(nextCh.id);
                    const progress = Decimal.fromValue_noAlloc(s.pointsLog).div(goalLog).mul(100).min(100).max(0).toNumber();
                    return { name: `${nextCh.name} (Lv.${targetLvl})`, targetName: nextCh.name, nextLevel: targetLvl, progress, remainingText: "e" + goalLog.toFixed(0) + " 錆", themeColor: "var(--color-secondary)", rewardPreview: "自動化のさらなる強化", desc: nextCh.desc };
                }
            }
            if (s.isInfinityBroken && (s.crystallizationCount || 0) === 0 && !isCrystReached) {
                const progress = Math.min(100, Math.max(0, ((pLogNum - 308.25) / (924.75 - 308.25)) * 100));
                const hasPassive = s.infinityUpgrades && s.infinityUpgrades.includes('passive_crunch');
                const tip = hasPassive
                    ? "所持 ∞錆（目安 1e24.5 IP）が増えるほど錆の上限が開放されます。自動BCは OFF にして高錆維持放置が最速です。"
                    : "所持 ∞錆（目安 1e24.5 IP）が増えるほど錆の上限が開放されます。まず 1e12 IP のパッシブ無限獲得を目指しましょう。";
                return {
                    name: "🔮 錆の結晶化解放へ到達せよ（目標: e924.75 錆 / 目安: 1e24.5 IP）",
                    targetName: "錆の結晶化解放へ到達せよ",
                    progress: progress,
                    remainingText: "e924.75 錆 (目安 1e24.5 IP)",
                    themeColor: "#a26bfd",
                    rewardPreview: "新リセット階層「錆の結晶化」解禁",
                    desc: tip
                };
            }
            if ((s.eternalCount || 0) === 0 && decLt(s.infinityPointsLog, 100)) {
                const progress = Decimal.fromValue_noAlloc(s.infinityPointsLog).div(100).mul(100).min(100).max(0).toNumber();
                return { name: "永久の風 (Eternity)", targetName: "永久の風 (Eternity)", progress, remainingText: "1.00e100 IP", themeColor: "var(--color-eternal)", rewardPreview: "永錆 (EP) の獲得と永久化の解禁", desc: "無限を繰り返し、永遠の理へ。" };
            }
            return null;
        },

        getPrestigeEfficiencyFactor: function() {
            const bc = state.infinityCount || 0;
            // 限界突破(BI)後は最低効率に固定
            if (state.isInfinityBroken) return 0.05;
            
            // BC回数に応じた段階的減衰
            if (bc < 10) return 1.0;
            if (bc < 20) return 0.8;
            if (bc < 50) return 0.5;
            if (bc < 75) return 0.3;
            if (bc < 100) return 0.1;
            
            return 0.05;
        },

        getPrestigeMultLog: function() {
            if (decLt(state.prestigePointsLog, -100)) return DecimalCache.zero;
            const pp = Decimal.pow(10, state.prestigePointsLog);
            const achBonus = 0.1 + (state.achievements.length * 0.002);
            const ppRatio = pp.div(100).min(1).toNumber();
            let multLog = Decimal.add(pp, 1).log10().mul(1.5 * (1 + 0.1 * ppRatio)).add(Math.log10(achBonus));
            multLog = multLog.max(0);
            
            const isIC6Lvl5 = state.activeChallenge === 6 && ((state.challengeLevels && state.challengeLevels[6]) || 0) >= 5;
            if (!isIC6Lvl5 && state.upgrades.includes('mem_refine')) multLog = multLog.mul(1.1);
            if (!isIC6Lvl5 && state.upgrades.includes('rust_trans')) multLog = multLog.mul(1.1);
            
            // Step 2-2: BC回数に応じた効率減衰を適用
            return multLog.mul(this.getPrestigeEfficiencyFactor());
        },

        getBrakeFactorB: function(logRust) {
            if (logRust === null || logRust === undefined) return DecimalCache.one;
            const R = typeof logRust === 'object' ? logRust.toNumber() : Number(logRust);
            if (R <= 308.25) return DecimalCache.one;
            
            let B = 1.0;
            if (R <= 1000) {
                B = 1.0 - (R - 308.25) * 0.000036;
            } else if (R <= 3000) {
                B = 0.975 - (R - 1000) * 0.000025;
            } else if (R <= 10000) {
                B = 0.925 - (R - 3000) * 0.000018;
            } else if (R <= 30000) {
                B = 0.80 - (R - 10000) * 0.000003;
            } else if (R <= 50000) {
                B = 0.74 - (R - 30000) * 0.000012;
            } else if (R <= 100000) {
                B = 0.50 - (R - 50000) * 0.000004;
            } else {
                B = 0.30 - (R - 100000) * 0.000001;
            }
            B = Math.max(0.01, B);

            const hasCT3 = (state.trialLevels && state.trialLevels[3] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(3));
            if (hasCT3) {
                if (R <= 120000) {
                    B = 1.0 - (1.0 - B) * 0.40;
                } else {
                    const bAt120k = 1.0 - (1.0 - 0.28) * 0.40;
                    B = Math.max(0.01, bAt120k - (R - 120000) * 0.0000025);
                }
            }
            
            if (state.achievements.includes('ach_91')) {
                B = 1.0 - (1.0 - B) * 0.93;
            }
            return new Decimal(B);
        },

        getPrestigeGainLog: function() { 
            if (decLt(state.pointsLog, DecimalCache.twenty)) return DecimalCache.negInfinity;
            const totalBought = state.dimensions.reduce((acc, d) => acc + d.bought, 0);
            let divisor = new Decimal(Math.max(5.0, 10.0 - (totalBought / 50000)));
            if (decGt(state.pointsLog, DecimalCache.hundred) && !state.prestigeMilestones.includes('pre_180')) {
                const penaltyMult = this.hasInfinityMilestone('inf_mile_5') ? 1.0 : 1.5;
                const penalty = Decimal.sub(state.pointsLog, DecimalCache.hundred).max(DecimalCache.zero).pow(0.5).mul(penaltyMult);
                divisor = divisor.add(penalty);
            }
            
            // IM2 & IM5 ボーナス
            let bonusLog = 0;
            if (this.hasInfinityMilestone('inf_mile_2')) bonusLog += Math.log10(2);
            if (this.hasInfinityMilestone('inf_mile_5')) bonusLog += Math.log10(1.5);

            let gain = Decimal.sub(state.pointsLog, DecimalCache.twenty).div(divisor).add(bonusLog);
            if (state.achievements.includes('pre_1')) gain = gain.add(Math.log10(1.2)); 
            if (state.achievements.includes('pre_mem_10')) gain = gain.add(Math.log10(1.5)); 
            if (state.achievements.includes('fast_pre_10')) gain = gain.add(Math.log10(1.2)); 
            if (state.achievements.includes('rust_20')) gain = gain.add(Math.log10(2.0)); 
            if (state.achievements.includes('ach_70')) gain = gain.add(Math.log10(1.3)); 
            if (state.achievements.includes('ach_73')) gain = gain.add(Math.log10(1.5)); 
            if (state.upgrades.includes('dim_resonance')) {
                const minBought = Math.min(...state.dimensions.map(d => d.bought));
                gain = gain.add(Math.log10(1 + minBought / 100));
            }

            // Step 2-2: BC回数に応じた効率減衰を適用
            if (gain.gt(0)) gain = gain.mul(this.getPrestigeEfficiencyFactor());

            // Hematite crystal multiplier effect (対数スケーリング化して指数爆発を防止)
            const mH = (state.crystalMass && state.crystalMass.hematite) || 0;
            if (mH > 0 && gain.gt(0)) {
                let hematiteBonusLog = 1.2 * Math.log10(1 + mH);
                if (state.unlockedStudies && state.unlockedStudies.includes(52)) {
                    hematiteBonusLog *= 1.5;
                }
                if (state.unlockedStudies && state.unlockedStudies.includes(111)) {
                    hematiteBonusLog *= 1.2;
                }
                // CT2 クリア恒久報酬: 赤鉄鉱PP獲得効果 +20%
                if (state.trialLevels && state.trialLevels[2] >= 1) {
                    hematiteBonusLog *= 1.2;
                }
                gain = gain.add(hematiteBonusLog);
            }

            // Plate resonance bonus
            const plateBonus = (typeof Calc !== 'undefined' && typeof Calc.getResonanceBonus === 'function') ? Calc.getResonanceBonus('plate') : 1.0;
            if (plateBonus > 1 && gain.gt(0)) {
                gain = gain.mul(plateBonus);
            }

            return gain;
        },

        getInfGainLog: function() { 
            if (decLt(state.pointsLog, numberLimitMinusEps)) return DecimalCache.negInfinity; 
            
            // Step 2-4: IP獲得ロジックの非線形化 (log-power scaling)
            let gain = DecimalCache.zero;
            if (state.isInfinityBroken) {
                const y = state.pointsLog.log10(); // log10(log10(Rust))
                const x = Decimal.max(DecimalCache.zero, y.sub(log10NumberLimit)); // log10(infinities)
                gain = x.pow(1.75).mul(3.4); 
            }

            if (state.achievements.includes('fast_inf')) gain = gain.add(Math.log10(1.2)); 
            if (state.achievements.includes('inf_pts_6')) gain = gain.add(Math.log10(1.5)); 
            if (state.achievements.includes('ch_all_clr')) gain = gain.add(Math.log10(2)); 
            if (state.achievements.includes('reach_308')) gain = gain.add(Math.log10(2)); 
            if (state.achievements.includes('ch_overkill')) gain = gain.add(Math.log10(1.5)); 
            if (state.achievements.includes('fast_inf_et')) gain = gain.add(Math.log10(1.5)); 
            if (state.achievements.includes('ach_64')) gain = gain.add(Math.log10(1.2));
            if (state.achievements.includes('ach_66')) gain = gain.add(Math.log10(1.5));
            if (state.achievements.includes('ach_76')) gain = gain.add(Math.log10(1.3));
            if (state.achievements.includes('ach_81')) gain = gain.add(Math.log10(1.2));
            if (state.achievements.includes('ach_82')) gain = gain.add(Math.log10(30.0)); 
            if (this.isPostBC()) {
                if (this.hasInfinityMilestone('inf_mile_10')) gain = gain.add(Math.log10(1.5));
                if (this.hasInfinityMilestone('inf_mile_7')) gain = gain.add(1); 
                if (this.hasInfinityMilestone('inf_mile_50')) gain = gain.add(Math.log10(2));
                if (this.hasInfinityMilestone('inf_mile_100')) gain = gain.add(Math.log10(628));
                const ic10Reward = this.getChallengeReward(10);
                if (typeof ic10Reward === 'number') gain = gain.add(Math.log10(ic10Reward));
                // IC 6 Lv. 6-8: IP gain bonus (x100 / x1e4 / x1e6)
                const lvl6 = (state.challengeLevels && state.challengeLevels[6]) || 0;
                if (lvl6 >= 6) {
                    const ipLogs = [2, 4, 6];
                    gain = gain.add(ipLogs[Math.min(2, lvl6 - 6)]);
                }
            }

            // speed_crunch
            if (state.infinityUpgrades.includes('speed_crunch')) {
                const elapsed = Math.max(0, (Date.now() - state.lastCrunchTime) / 1000);
                if (elapsed < 60) {
                    gain = gain.add(Math.log10(1 + (60 - elapsed) / 10));
                }
            }
            // latent_mem
            if (state.infinityUpgrades.includes('latent_mem') && decGt(state.prestigePointsLog, DecimalCache.zero)) {
                gain = gain.add(Decimal.fromValue_noAlloc(state.prestigePointsLog).mul(0.1));
            }
            // break_after
            if (state.infinityUpgrades.includes('break_after') && decGt(state.pointsLog, DecimalCache.limitLog)) {
                const diffLog = Decimal.max(DecimalCache.zero, state.pointsLog.log10().sub(log10LimitLog));
                gain = gain.add(diffLog.mul(3.0));
            }

            if (decGt(gain, 1.0)) {
                let rawGain = gain.toNumber();
                let capped = 1.0;
                
                if (rawGain <= 5.0) {
                    capped += Math.pow(rawGain - 1.0, 0.95);
                } else if (rawGain <= 12.0) {
                    capped += CUM_STAGE_2 + Math.pow(rawGain - 5.0, 0.90);
                } else if (rawGain <= 25.0) {
                    capped += CUM_STAGE_3 + Math.pow(rawGain - 12.0, 0.80);
                } else if (rawGain <= 50.0) {
                    capped += CUM_STAGE_4 + Math.pow(rawGain - 25.0, 0.60);
                } else if (rawGain <= 150.0) {
                    capped += CUM_STAGE_5 + Math.pow(rawGain - 50.0, 0.40);
                } else {
                    capped += CUM_STAGE_6 + Math.pow(rawGain - 150.0, 0.15);
                }
                gain = new Decimal(capped);
            }

            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_salt_curse') && gain.gt(0)) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_salt_curse') : 1.0;
                gain = gain.add(3.0 * pMult);
            }

            // sc_transmutation_furnace: During topotaxy, IP gain x1000 (+3.0 log10)
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_transmutation_furnace') && gain.gt(0)) {
                let calcTemp = (state.reactorSettings && state.reactorSettings.temperature) !== undefined ? state.reactorSettings.temperature : 20;
                if (state.activeCrystalTrial === 1) calcTemp = 0;
                const mG = (state.crystalMass && state.crystalMass.goethite) || 0;
                const protectedBedrock = Math.max(5.0, mG * 0.15);
                if (calcTemp >= 130.0 && mG > protectedBedrock) {
                    const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_transmutation_furnace') : 1.0;
                    gain = gain.add(3.0 * pMult);
                }
            }

            // sc_void_caliper: IP gain bonus: +30.0 + 8.0 * log10(1 + akaganeiteMass)
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_void_caliper') && gain.gt(0)) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_void_caliper') : 1.0;
                const akaganeiteMass = (state.crystalMass && state.crystalMass.akaganeite) || 0;
                const voidBonus = (30.0 + 8.0 * Math.log10(1 + akaganeiteMass)) * pMult;
                gain = gain.add(voidBonus);
            }

            // Hematite crystal multiplier effect (対数スケーリング化してIP即爆発を防止)
            const mH = (state.crystalMass && state.crystalMass.hematite) || 0;
            if (mH > 0 && gain.gt(0)) {
                let hematiteBonusLog = 1.2 * Math.log10(1 + mH);
                if (state.unlockedStudies && state.unlockedStudies.includes(52)) {
                    hematiteBonusLog *= 1.5;
                }
                if (state.unlockedStudies && state.unlockedStudies.includes(111)) {
                    hematiteBonusLog *= 1.2;
                }
                // CT2 クリア恒久報酬: 赤鉄鉱IP獲得効果 +20%
                if (state.trialLevels && state.trialLevels[2] >= 1) {
                    hematiteBonusLog *= 1.2;
                }
                gain = gain.add(hematiteBonusLog);
            }

            // Plate resonance bonus
            const plateBonus = (typeof Calc !== 'undefined' && typeof Calc.getResonanceBonus === 'function') ? Calc.getResonanceBonus('plate') : 1.0;
            if (plateBonus > 1 && gain.gt(0)) {
                gain = gain.mul(plateBonus);
            }

            // Pre-Crystallization Post-BI IP Pacing Curve (strictly crystCount === 0 && isInfinityBroken && R >= 308.25)
            // Keeps BI (1e6 IP) -> First Crystallization (e924.75) in the 150-300h (1-2 weeks) target band
            // Strictly monotonically non-decreasing across R in [308.25, 924.75] for any rawBonus
            const crystCount = (typeof state !== 'undefined' && state && state.crystallizationCount) || 0;
            if (crystCount === 0 && state.isInfinityBroken && decGte(state.pointsLog, numberLimitMinusEps)) {
                const R = state.pointsLog.toNumber();
                const rawBonus = Math.max(0, gain.toNumber());
                const bonusTerm = 1.20 + Math.log10(1 + rawBonus) * 0.95;
                // R <= 924.75 は現行ペーシングを100%維持。古参セーブ(R=e10,000等)の超過分のみ緩やかソフトキャップで暴走(e295 IP)を防止
                const crystThreshold = 924.75;
                let linearPart;
                if (R <= crystThreshold) {
                    linearPart = Math.max(0, R - NUMBER_LIMIT_LOG) * 0.0302;
                } else {
                    const baseAtCryst = (crystThreshold - NUMBER_LIMIT_LOG) * 0.0302;
                    linearPart = baseAtCryst + Math.pow(R - crystThreshold, 0.35) * 0.45;
                }
                const preCrystGain = linearPart + bonusTerm;
                gain = new Decimal(preCrystGain);
            }

            return gain.max(0);
        },

        getCurrentIPSLog: function(currentTime) {
            const now = currentTime || Date.now();
            const T = Math.max(0.001, (now - state.lastCrunchTime) / 1000);
            const gainLog = this.getInfGainLog();
            if (gainLog.toString() === "-Infinity" || decLt(gainLog, DecimalCache.zero)) {
                return DecimalCache.negInfinity;
            }
            return gainLog.sub(Math.log10(T));
        },

        getCurrentIPS: function(currentTime) {
            const ipsLog = this.getCurrentIPSLog(currentTime);
            if (ipsLog.toString() === "-Infinity" || decLt(ipsLog, DecimalCache.negHundred)) {
                return DecimalCache.zero;
            }
            return Decimal.pow(10, ipsLog);
        },

        getEternalGainLog: () => { 
            if (decLt(state.infinityPointsLog, hundredMinusEps)) return DecimalCache.negInfinity; 
            let gain = state.isEternityBroken ? Decimal.sub(state.infinityPointsLog, DecimalCache.hundred).div(50) : DecimalCache.zero; 
            if (state.achievements.includes('et_10')) gain = gain.add(Math.log10(1.2)); 
            if (state.achievements.includes('et_pts_3')) gain = gain.add(Math.log10(1.5)); 
            if (state.achievements.includes('et_50')) gain = gain.add(Math.log10(1.5)); 
            if (state.achievements.includes('fast_et')) gain = gain.add(Math.log10(2.0)); 
            if (state.achievements.includes('ach_98')) gain = gain.add(Math.log10(1.2)); 
            if (state.achievements.includes('ach_99')) gain = gain.add(3.0); 
            if (state.achievements.includes('ach_100')) gain = gain.add(Math.log10(3.5)); 
            return gain.max(0); 
        },

        getAchievementMultLog: () => {
            const len = state.achievements.length;
            const achCountDecimal = len <= 200 ? numberCache[len] : new Decimal(len);
            let achMult = achCountDecimal.mul(state.upgrades.includes('ach_boost') ? 0.02 : 0.01).add(DecimalCache.one);
            let logMult = achMult.log10();
            if (state.eternalUpgrades.includes('ach_sq')) logMult = logMult.mul(2); 
            return logMult;
        },

        // CT2 / CT4: 購入倍率減衰累積対数計算 (2.0 -> 1.6 -> 1.3 -> 1.15)
        getDecayedDimMultLog: function(boughtSets) {
            if (boughtSets <= 0) return 0;
            let logSum = 0;
            // 1〜10 セット: 2.0倍
            const s1 = Math.min(boughtSets, 10);
            logSum += s1 * Math.log10(2.0);
            if (boughtSets <= 10) return logSum;

            // 11〜25 セット: 1.6倍 (最大15セット)
            const s2 = Math.min(boughtSets - 10, 15);
            logSum += s2 * Math.log10(1.6);
            if (boughtSets <= 25) return logSum;

            // 26〜50 セット: 1.3倍 (最大25セット)
            const s3 = Math.min(boughtSets - 25, 25);
            logSum += s3 * Math.log10(1.3);
            if (boughtSets <= 50) return logSum;

            // 51 セット以降: 1.15倍
            const s4 = boughtSets - 50;
            logSum += s4 * Math.log10(1.15);
            return logSum;
        },

        getDimMultLog: function(id) {
            if (!state.dimensions[id] || state.activeChallenge === 10) return DecimalCache.zero;
            let l = DecimalCache.log10_1_1.mul(state.tickReductionCount).add(this.getPrestigeMultLog());
            if (state.prestigeMilestones.includes('pre_180')) l = l.add(Math.log10(state.totalPrestigeCount + 1) * 2);
            
            const boughtSets = Math.floor(state.dimensions[id].bought / 10);
            if (state.activeCrystalTrial === 2 || state.activeCrystalTrial === 4) {
                // CT2 / CT4: 購入倍率減衰
                l = l.add(this.getDecayedDimMultLog(boughtSets));
            } else {
                const baseMultLog = state.upgrades.includes('dim_mult_up') ? DecimalCache.log10_1_8 : (state.prestigeMilestones.includes('pre_16') ? DecimalCache.log10_1_8 : DecimalCache.log10_1_5);
                l = l.add(baseMultLog.mul(boughtSets));
            }
            
            if (id === 0) {
                if (state.achievements.includes('t1_only_20')) l = l.add(Math.log10(2.0));
            }
            if (id === 7) { 
                let sac = Decimal.fromValue_noAlloc(state.sacrificeMultiplierLog); 
                let minSacDecimal = DecimalCache.zero;
                if (state.achievements.includes('ach_69')) minSacDecimal = DecimalCache.ten;
                if (state.upgrades.includes('bi_rust_upg_4')) minSacDecimal = minSacDecimal.add(DecimalCache.ten);
                if (minSacDecimal.gt(0)) sac = Decimal.max(sac, minSacDecimal);
                if (state.activeChallenge === 8) {
                    sac = (((state.challengeLevels && state.challengeLevels[8]) || 0) >= 5) ? sac.pow(0.02) : sac.pow(0.3);
                }
                if (state.achievements.includes('sac_1')) sac = sac.add(Math.log10(1.2)); 
                if (state.achievements.includes('sac_10')) sac = sac.add(Math.log10(1.5)); 
                if (state.achievements.includes('sac_100')) sac = sac.add(Math.log10(2.0)); 
                if (state.achievements.includes('ach_104')) sac = sac.add(Math.log10(500.0));
                if (this.isPostBC()) {
                    const ic8Reward = this.getChallengeReward(8);
                    if (typeof ic8Reward === 'number') {
                        sac = sac.add(Math.log10(ic8Reward));
                    } else if (ic8Reward === 'auto') {
                        sac = sac.add(1.0); // Keep 10x sacrifice multiplier from Lv.4
                    }
                    // IC 8 Lv. 6-8: Sacrifice mult bonus (x1e4 / x1e8 / x1e15)
                    const lvl8 = (state.challengeLevels && state.challengeLevels[8]) || 0;
                    if (lvl8 >= 6) {
                        const sacLogs = [4, 8, 15];
                        sac = sac.add(sacLogs[Math.min(2, lvl8 - 6)]);
                    }
                }
                l = l.add(sac); 
                if (state.infinityUpgrades.includes('dim_sing_8')) {
                    l = l.add(Math.log10(1.1) * state.dimensions[7].bought);
                }
                if (state.achievements.includes('t8_mult_100')) l = l.add(Math.log10(5.0));
            }
            state.upgrades.forEach(uId => {
                if (state.activeChallenge === 6 && ((state.challengeLevels && state.challengeLevels[6]) || 0) >= 5) return;
                const u = GAME_DATA.upgrades.find(x => x.id === uId); if (!u) return;
                if (u.type === 'dim' && u.dimId === id) l = l.add(Math.log10(u.effect));
                if (u.type === 'global') l = l.add(Math.log10(u.effect));
                if (u.type === 'resonance') l = l.add(Decimal.max(state.pointsLog, DecimalCache.zero).add(DecimalCache.one).log10()); 
                if (u.type === 'synergy') l = l.add(Math.log10(1 + (id > 0 ? state.dimensions[id-1].bought / 1000 : 0)));
                if (uId === 'mem_echo') {
                    const pl = Decimal.fromValue_noAlloc(state.prestigePointsLog);
                    if (pl.gt(0)) l = l.add(pl.lte(DecimalCache.twenty) ? pl.mul(0.3) : pl.sub(DecimalCache.twenty).mul(0.10).add(6.0));
                }
                if (uId === 'rust_grav' && id === 0) l = l.add(Decimal.max(state.pointsLog, DecimalCache.zero).add(DecimalCache.one).log10().mul(0.5));
                if (uId === 'dim_res_2') { let total = 0; state.dimensions.forEach(d => total += d.bought); l = l.add(Math.log10(total / 10000 + 1)); }
                if (uId === 'ach_scent') l = l.add(state.achievements.length * 0.01); 
                if (uId === 'rust_chain_2' && id > 0) l = l.add(DecimalCache.log10_1_2.mul(Math.floor(state.dimensions[id-1].bought / 1000)));
                if (uId === 'pre_boost' && (Date.now() - state.lastPrestigeTime < 60000)) l = l.add(Math.log10(2));
                if (uId === 'invest_re' && state.dimensions && state.dimensions.length > 0) {
                    let maxBought = 0;
                    let minBought = Infinity;
                    for (let di = 0; di < state.dimensions.length; di++) {
                        const b = state.dimensions[di].bought || 0;
                        if (b > maxBought) maxBought = b;
                        if (b < minBought) minBought = b;
                    }
                    if (maxBought > 0 && (state.dimensions[id].bought || 0) === minBought) {
                        l = l.add(Math.log10(1 + Math.log10(maxBought + 1) * 0.25));
                    }
                }
            });
            if (state.upgrades.includes('bi_rust_upg_1')) {
                l = l.add(Decimal.max(state.pointsLog, DecimalCache.one).log10().mul(1.2));
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(99)) {
                l = l.add(Math.pow(state.rawCrystallon || 0, 0.5) * 2.0);
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(107)) {
                l = l.add(Math.log10(1.2));
            }
            if (state.unlockedStudies && state.unlockedStudies.includes(108)) {
                l = l.add(Math.log10(1.2));
            }
            state.infinityUpgrades.forEach(uId => {
                const u = GAME_DATA.infinityUpgrades.find(x => x.id === uId); if (!u) return;
                
                if (!u._effectLogDecimal) {
                    u._effectLogDecimal = new Decimal(Math.log10(u.effect || 1));
                }
                let effectLog = u._effectLogDecimal;
                
                if (this.hasInfinityMilestone('inf_mile_7') && (uId === 'inf_mult1' || uId === 'inf_mult2')) effectLog = effectLog.mul(2);
                if (u.type === 'global') l = l.add(effectLog);
                if (uId === 'inf_unspent') {
                    let unspentBonus = addLog(state.infinityPointsLog, DecimalCache.zero);
                    if (state.achievements.includes('ach_86')) unspentBonus = unspentBonus.mul(1.1);
                    l = l.add(unspentBonus);
                }
                if (uId === 'inf_heart') l = l.add(Math.log10(1 + state.infinityCount * 0.1));
                if (uId === 'inf_click_echo') {
                    // Do nothing here since it's click related
                }
                if (uId === 'ic_pride') l = l.add(Math.log10(1 + Object.keys(state.challengeLevels || {}).length * 0.5)); 
                if (uId === 'gal_polish') l = l.add(DecimalCache.log10_1_001.mul(state.tickReductionCount));
            });
            
            if (this.hasInfinityMilestone('inf_mile_100')) l = l.mul(1.05);

            if (this.isPostBC()) {
                const ic2Reward = this.getChallengeReward(2);
                if (typeof ic2Reward === 'number') {
                    l = l.add(Math.log10(ic2Reward));
                } else if (ic2Reward === 'immune') {
                    l = l.add(2.0); // Keep 100x global multiplier from Lv.4
                }
            }

            if (this.isPostBC()) {
                // IC 1 Lv. 6-8: global mult
                const lvl1 = (state.challengeLevels && state.challengeLevels[1]) || 0;
                if (lvl1 >= 6) {
                    const mults = [250, 1000, 5000];
                    l = l.add(Math.log10(mults[lvl1 - 6] || 5000));
                }
                // IC 2 Lv. 6-8: global mult
                const lvl2 = (state.challengeLevels && state.challengeLevels[2]) || 0;
                if (lvl2 >= 6) {
                    const mults = [250, 1000, 5000];
                    l = l.add(Math.log10(mults[lvl2 - 6] || 5000));
                }
                // IC 3 Lv. 6-8: T1-T4 mult (id <= 3)
                const lvl3 = (state.challengeLevels && state.challengeLevels[3]) || 0;
                if (lvl3 >= 6 && id <= 3) {
                    const mults = [500, 2000, 10000];
                    l = l.add(Math.log10(mults[lvl3 - 6] || 10000));
                }
                // IC 4 Lv. 6-8: T1 mult (id == 0)
                const lvl4 = (state.challengeLevels && state.challengeLevels[4]) || 0;
                if (lvl4 >= 6 && id === 0) {
                    const mults = [500, 2000, 10000];
                    l = l.add(Math.log10(mults[lvl4 - 6] || 10000));
                }
                // IC 7 Lv. 6-8: Global mult (x1e5 / x1e10 / x1e20)
                const lvl7 = (state.challengeLevels && state.challengeLevels[7]) || 0;
                if (lvl7 >= 6) {
                    const gLogs = [5, 10, 20];
                    l = l.add(gLogs[Math.min(2, lvl7 - 6)]);
                }
                // IC 9 Lv. 6-8: T8 mult (id == 7, x1e6 / x1e12 / x1e25)
                const lvl9 = (state.challengeLevels && state.challengeLevels[9]) || 0;
                if (lvl9 >= 6 && id === 7) {
                    const t8Logs = [6, 12, 25];
                    l = l.add(t8Logs[Math.min(2, lvl9 - 6)]);
                }
            }

            if (state.activeChallenge !== 10 && state.activeChallenge !== 6) {
                l = l.add(this.getAchievementMultLog());
                const achB = ['rust_1000', 'afk_1h', 'news_20', 'help_all'];
                achB.forEach(a => { if (state.achievements.includes(a)) l = l.add(Math.log10(1.1)); });
                
                if (state.achievements.includes('rust_10') && id === 0) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('rust_100')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('all_10')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('t8_1') && id === 7) l = l.add(Math.log10(2.0));
                if (state.achievements.includes('et_1')) l = l.add(Math.log10(2.0));
                if (state.achievements.includes('pre_100')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('inf_100')) l = l.add(Math.log10(2.0));
                if (state.achievements.includes('ch_1_clr')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('broken_limit')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('ach_20')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('inf_1k')) l = l.add(Math.log10(5.0));
                if (state.achievements.includes('no_click_pre')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('break_inf_act')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('reach_e1e5')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('all_auto_on')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('offline_active')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('ach_40')) l = l.add(Math.log10(2.0));
                if (state.achievements.includes('inf_500')) l = l.add(Math.log10(2.0));
                if (state.achievements.includes('ach_50')) l = l.add(Math.log10(5.0));
                if (state.achievements.includes('inf_10k')) l = l.add(1.0);
                if (state.achievements.includes('no_reset_inf')) l = l.add(Math.log10(2.0));
                
                if (state.achievements.includes('et_upg_10')) l = l.add(1); 
                if (state.achievements.includes('reach_e1e18')) l = l.add(2); 
                if (state.achievements.includes('reach_e1e100')) l = l.add(1.0);
                if (state.achievements.includes('reach_e1e500')) l = l.add(2.0);
                if (state.achievements.includes('et_100')) l = l.add(3.0);
                if (state.achievements.includes('reach_ee10')) l = l.add(10.0);
                if (state.achievements.includes('ach_60')) l = l.add(2);

                if (state.achievements.includes('ach_61')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('ach_62')) l = l.add(Math.log10(1.3));
                if (state.achievements.includes('ach_68')) l = l.add(Math.log10(1.4));
                if (state.achievements.includes('ach_71')) l = l.add(Math.log10(1.3));
                if (state.achievements.includes('ach_72')) l = l.add(Math.log10(2.0));
                if (state.achievements.includes('ach_74')) l = l.add(Math.log10(1.5));
                if (state.achievements.includes('ach_79')) l = l.add(Math.log10(1.2));
                if (state.achievements.includes('ach_80')) l = l.add(Math.log10(1.3));
                if (state.isInfinityBroken && state.achievements.includes('ach_83')) l = l.add(Math.log10(1.3));
                if (state.achievements.includes('ach_88')) l = l.add(Math.log10(1.3));
                if (state.achievements.includes('ach_89')) l = l.add(Math.log10(1.15));
                if (state.achievements.includes('ach_ic_downshift')) l = l.add(Math.log10(1.1));
                if (state.achievements.includes('ach_news_10')) l = l.add(Math.log10(1.05));
                if (state.achievements.includes('ach_news_30')) l = l.add(Math.log10(1.08));
                if (state.achievements.includes('ach_news_50')) l = l.add(Math.log10(1.10));
                if (state.achievements.includes('ach_92')) l = l.add(Math.log10(300.0));
                if (state.achievements.includes('ach_97')) l = l.add(5.0);
                if (state.achievements.includes('ach_105')) l = l.add(15.0);

                if (id === 0) {
                    if (state.achievements.includes('ach_94')) l = l.add(Math.log10(3.0));
                }
                if (id === 7) {
                    if (state.achievements.includes('ach_65')) l = l.add(Math.log10(2.0));
                    if (state.achievements.includes('ach_95')) l = l.add(Math.log10(1.5));
                }
            }
            if (state.activeChallenge === 2) {
                const T_ms = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
                const T_seconds = T_ms / 1000;
                l = l.sub(Math.pow(T_seconds, 2) * 0.02);
            }
            if (decGt(state.pointsLog, DecimalCache.hundred)) {
                let gravity = Decimal.sub(state.pointsLog, DecimalCache.hundred).mul(0.2);
                if (state.activeChallenge === 7) {
                    const currentLvl = (state.challengeLevels && state.challengeLevels[7]) || 0;
                    const coeff = (currentLvl >= 5) ? 3.5 : 0.6;
                    gravity = Decimal.sub(state.pointsLog, DecimalCache.fifty).mul(coeff);
                }
                if (state.prestigeMilestones.includes('pre_rust_185')) gravity = gravity.mul(0.5);
                if (state.prestigeMilestones.includes('pre_cnt_250')) gravity = gravity.mul(0.7);
                const ic7Reward = this.getChallengeReward(7);
                if (this.isPostBC() && typeof ic7Reward === 'number') gravity = gravity.mul(ic7Reward);
                l = l.sub(gravity);
            }
            let finalL = state.infinityUpgrades.includes('inf_dim_pow') ? l.mul(1.05) : l; 
            if (state.eternalUpgrades.includes('sabi_satori')) finalL = finalL.mul(1.01); 
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_salt_curse') && (decGte(state.pointsLog, 20) || this.isPostBC())) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_salt_curse') : 1.0;
                finalL = finalL.sub(2.0 * pMult);
            }
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_void_caliper') && (decGte(state.pointsLog, 20) || this.isPostBC())) {
                finalL = finalL.sub(10.0);
            }
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_precision_chisel')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_precision_chisel') : 1.0;
                let resRatio = 0.12 * pMult;
                if (typeof Calc !== 'undefined' && typeof Calc.hasExhibitionSynergy === 'function' && Calc.hasExhibitionSynergy('master_workshop')) {
                    resRatio += 0.05;
                }
                const clickLog = this.getClickPowerLog();
                if (decGt(clickLog, DecimalCache.zero)) {
                    finalL = finalL.add(clickLog.mul(resRatio));
                }
            }
            if (this.isPostBC()) finalL = finalL.add(this.getInfinityMilestoneMultLog());

            // Goethite crystal multiplier effect (初期〜中盤は凹カーブでRun2/3の停滞を防ぎ、200g超は対数緩和＆ブレーキ前適用)
            const mG = (state.crystalMass && state.crystalMass.goethite) || 0;
            if (mG > 0) {
                let goethiteBonusLog = (mG <= 200)
                    ? (Math.pow(mG, 0.78) * 0.42)
                    : (26.15 + 4.0 * Math.log10(1 + (mG - 200) / 50));
                if (state.unlockedStudies && state.unlockedStudies.includes(51)) {
                    goethiteBonusLog *= 1.5;
                }
                finalL = finalL.add(goethiteBonusLog);
            }

            // Symphony resonance bonus (ブレーキBの前に適用し、上限付き対数漸近で暴走を防止)
            const symphonyBonus = (typeof Calc !== 'undefined' && typeof Calc.getResonanceBonus === 'function') ? Calc.getResonanceBonus('symphony') : 1.0;
            if (symphonyBonus > 1) {
                if (decGt(finalL, DecimalCache.zero)) {
                    finalL = finalL.mul(symphonyBonus);
                } else {
                    finalL = finalL.add(Math.log10(symphonyBonus));
                }
            }

            if (decGt(state.pointsLog, DecimalCache.limitLog)) {
                const B = this.getBrakeFactorB(state.pointsLog);
                finalL = finalL.mul(B);
            } else if (decGt(state.pointsLog, DecimalCache.twoForty) && decGt(state.dimensions[id].countLog, DecimalCache.negInfinity)) {
                const currentBaseProdLog = Decimal.add(state.dimensions[id].countLog, id === 0 ? 0 : -2);
                const dragCapFactor = state.prestigeMilestones.includes('pre_rust_240') ? 1.0 : 2.0;
                const rawDragCapL = Decimal.sub(state.pointsLog, dragCapFactor).sub(currentBaseProdLog);
                // 倍率が 1x (log10=0) 未満へ潰れて T1〜T7 が 0倍表示になるのを防止
                const dragCapL = Decimal.max(DecimalCache.zero, rawDragCapL);
                if (decGt(finalL, dragCapL)) finalL = Decimal.add(dragCapL, Decimal.sub(finalL, dragCapL).mul(0.01));
                const hasPenaltyDebuff = state.activeChallenge === 2 || state.activeChallenge === 7 ||
                    (state.exhibitionSlots && (state.exhibitionSlots.includes('sc_salt_curse') || state.exhibitionSlots.includes('sc_void_caliper')));
                if (!hasPenaltyDebuff) {
                    const minL = Decimal.max(DecimalCache.zero, Decimal.sub(state.pointsLog, DecimalCache.fourteen_five).sub(currentBaseProdLog));
                    if (decLt(finalL, minL)) finalL = minL;
                }
            }

            // 停止次元チェック (試練制約)
            if (!this.isDimensionActive(id)) {
                return DecimalCache.negInfinity;
            }

            return finalL;
        },

        // 次元購入可能判定 (試練制約)
        canBuyDimension: function(id) {
            // id: 0〜7 (T1〜T8)
            const trial = state.activeCrystalTrial;
            if (!trial) return true;
            if (trial === 1) {
                // CT1: T1〜T4 (id 0〜3) のみ購入可。T5〜T8停止
                return id <= 3;
            }
            if (trial === 2) {
                // CT2: 奇数次元 (T1, T3, T5, T7 => id 0, 2, 4, 6) のみ購入可。偶数停止
                return id % 2 === 0;
            }
            if (trial === 3) {
                // CT3: T5〜T8 (id 4〜7) のみ購入可。T1〜T4停止
                return id >= 4;
            }
            if (trial === 4) {
                // CT4: T8 (id 7) のみ直接購入可
                return id === 7;
            }
            return true;
        },

        // 次元稼働判定 (生産可能判定)
        isDimensionActive: function(id) {
            // id: 0〜7 (T1〜T8)
            const trial = state.activeCrystalTrial;
            if (!trial) return true;
            if (trial === 1) {
                // CT1: T1〜T4 (id 0〜3) のみ稼働
                return id <= 3;
            }
            if (trial === 2) {
                // CT2: 奇数次元 (id 0, 2, 4, 6) のみ稼働
                return id % 2 === 0;
            }
            if (trial === 3) {
                // CT3: T5〜T8 (id 4〜7) のみ稼働
                return id >= 4;
            }
            if (trial === 4) {
                // CT4: 全次元稼働（T8がT7を生成し下位へ連鎖）
                return true;
            }
            return true;
        },

        // 結晶化試練における段階的対数圧縮
        applyTrialLogCompression: function(pointsLog, trialId) {
            if (!trialId) trialId = state.activeCrystalTrial;
            if (!trialId) return pointsLog;
            const p = Decimal.fromValue_noAlloc(pointsLog);
            const pNum = p.toNumber();

            if (trialId === 1) {
                // CT1 (goal=e350): pointsLog > 150 超過分に 0.72乗 (raw ~e1720で達成、e500は<e250)
                if (pNum <= 150) return p;
                return new Decimal(150 + Math.pow(pNum - 150, 0.72));
            }

            if (trialId === 3) {
                // CT3 (goal=e1400): pointsLog > 600 超過分に 0.705乗 (raw ~e13700で達成、e5000は<e1100)
                if (pNum <= 600) return p;
                return new Decimal(600 + Math.pow(pNum - 600, 0.705));
            }

            if (trialId === 4) {
                // CT4 (goal=e2200): pointsLog > 600 超過分に 0.73乗 (raw ~e25127で達成、e10000は<e1500)
                if (pNum <= 600) return p;
                return new Decimal(600 + Math.pow(pNum - 600, 0.73));
            }

            return p;
        },

        // 結晶化試練の段階的対数圧縮に対する厳密逆関数 (表示・購入・リセット残高から生対数を復元)
        invertTrialLogCompression: function(compressedLog, trialId) {
            if (!trialId) trialId = state.activeCrystalTrial;
            const c = Decimal.fromValue_noAlloc(compressedLog);
            if (!trialId) return c;
            const cNum = c.toNumber();
            if (!Number.isFinite(cNum)) return c;

            if (trialId === 1) {
                if (cNum <= 150) return c;
                return new Decimal(150 + Math.pow(cNum - 150, 1 / 0.72));
            }
            if (trialId === 3) {
                if (cNum <= 600) return c;
                return new Decimal(600 + Math.pow(cNum - 600, 1 / 0.705));
            }
            if (trialId === 4) {
                if (cNum <= 600) return c;
                return new Decimal(600 + Math.pow(cNum - 600, 1 / 0.73));
            }
            return c;
        },

        // 購入・リセット等で state.pointsLog を変更した直後に state.trialRawPointsLog を同期
        syncTrialRawPoints: function() {
            if (typeof state === 'undefined' || !state) return;
            if (state.activeCrystalTrial) {
                state.trialRawPointsLog = this.invertTrialLogCompression(state.pointsLog, state.activeCrystalTrial);
            } else {
                state.trialRawPointsLog = null;
            }
        },

        // 結晶化試練中の生レート (rawRateLog/s) を現在の圧縮座標での実効1秒増加量 (log10) に変換
        // rawP - rawRateLog > 8 の領域では float64 の桁落ちで subLog が -Infinity (0.00) になるのを防ぐため解析微分を用いる
        getTrialCompressedRateLog: function(rawRateLog, trialId) {
            if (!trialId) trialId = (typeof state !== 'undefined' && state) ? state.activeCrystalTrial : null;
            const r = Decimal.fromValue_noAlloc(rawRateLog);
            if (!trialId || !decGt(r, DecimalCache.negInfinity)) return r;

            const rawP = (state.trialRawPointsLog !== undefined && state.trialRawPointsLog !== null)
                ? Decimal.fromValue_noAlloc(state.trialRawPointsLog)
                : this.invertTrialLogCompression(state.pointsLog, trialId);
            const rawPNum = rawP.toNumber();
            const rNum = r.toNumber();
            if (!Number.isFinite(rNum)) return DecimalCache.negInfinity;

            // CT2 など恒等変換の試練はそのまま返す
            const params = trialId === 1 ? { base: 150, p: 0.72 }
                : (trialId === 3 ? { base: 600, p: 0.705 }
                : (trialId === 4 ? { base: 600, p: 0.73 } : null));
            if (!params) return r;

            // 現在の蓄積がほとんどない、またはレートの方が十分大きい場合は直接圧縮値を使用
            if (!Number.isFinite(rawPNum) || rawPNum - rNum <= 8) {
                const nextRawP = addLog(rawP, r);
                const nextCompressed = this.applyTrialLogCompression(nextRawP, trialId);
                const curCompressed = this.applyTrialLogCompression(rawP, trialId);
                if (decGt(nextCompressed, curCompressed)) {
                    const diff = subLog(nextCompressed, curCompressed);
                    if (decGt(diff, DecimalCache.negInfinity)) return diff;
                }
            }

            // 桁落ち防止用の解析1次近似:
            // f(x) = base + (x - base)^p, f'(x) = p * (x - base)^(p - 1)
            // log10(10^f(rawP + eps/ln10) - 10^f(rawP)) ≈ f(rawP) + log10(f'(rawP)) + (r - rawP)
            if (rawPNum <= params.base) {
                return r;
            }
            const curCompNum = params.base + Math.pow(rawPNum - params.base, params.p);
            const deriv = params.p * Math.pow(rawPNum - params.base, params.p - 1);
            if (deriv <= 0 || !Number.isFinite(deriv)) return DecimalCache.negInfinity;
            return new Decimal(curCompNum + Math.log10(deriv) + (rNum - rawPNum));
        },

        // 彫刻展示スロットの常時自動同期
        ensureExhibitionSlots: function() {
            if (!Array.isArray(state.exhibitionSlots)) {
                state.exhibitionSlots = [null];
            }
            const maxSlots = (typeof Calc !== 'undefined' && typeof Calc.getMaxExhibitionSlots === 'function')
                ? Calc.getMaxExhibitionSlots()
                : 1;
            while (state.exhibitionSlots.length < maxSlots) {
                state.exhibitionSlots.push(null);
            }
            if (state.exhibitionSlots.length > maxSlots) {
                state.exhibitionSlots = state.exhibitionSlots.slice(0, maxSlots);
            }
            return state.exhibitionSlots;
        },

        getClickPowerLog: function() {
            if (!state.dimensions[0]) return DecimalCache.zero;
            let ppBonusLog = safeLog10AddOffset(state.prestigePointsLog, 0.1, 1);
            if (state.prestigeMilestones.includes('pre_pp_4')) ppBonusLog = ppBonusLog.mul(2);
            let d1LogVal = (state.dimensions[0].countLog instanceof Decimal)
                ? state.dimensions[0].countLog.toNumber()
                : (Number(state.dimensions[0].countLog) || 0);
            let effD1Log = d1LogVal;
            if (d1LogVal > 300) {
                const excess = d1LogVal - 300;
                effD1Log = 300 + Math.pow(excess, 0.5) * 5; // 例: excess 10000 -> +500
                effD1Log = Math.min(effD1Log, 2000); // 最大キャップ 2000
            }
            let l = Decimal.add(effD1Log, -1).add(ppBonusLog).max(DecimalCache.zero);
            state.upgrades.forEach(uId => {
                if (state.activeChallenge === 6 && ((state.challengeLevels && state.challengeLevels[6]) || 0) >= 5) return;
                const u = GAME_DATA.upgrades.find(x => x.id === uId);
                if (u?.type === 'click') l = l.add(Math.log10(u.effect));
                if (u?.type === 'click_total') l = l.add(Math.log10(1 + state.totalClicks / 1000));
                if (uId === 'click_combo') l = l.add(Math.log10(1 + Math.sqrt(state.totalClicks || 0) * 0.2));
            });
            state.infinityUpgrades.forEach(uId => {
                const u = GAME_DATA.infinityUpgrades.find(x => x.id === uId);
                if (u?.type === 'click') l = l.add(Math.log10(u.effect));
            });
            if (state.achievements.includes('click_100')) l = l.add(Math.log10(1.1)); if (state.achievements.includes('click_1000')) l = l.add(Math.log10(2)); if (state.achievements.includes('click_10000')) l = l.add(Math.log10(5)); if (state.achievements.includes('click_100k')) l = l.add(Math.log10(10));
            if (state.achievements.includes('click_1m')) l = l.add(2.0);
            if (state.achievements.includes('ach_90')) l = l.add(2.0);
            if (state.achievements.includes('ach_93')) l = l.add(2.0);
            if (state.achievements.includes('ach_news_100')) l = l.add(Math.log10(1.25));
            if (state.infinityUpgrades.includes('inf_click_echo')) {
                l = l.add(state.prestigeMilestones.length * 0.5);
                const d1Bought = (state.dimensions && state.dimensions[0]) ? state.dimensions[0].bought : 0;
                if (d1Bought > 0) l = l.add(Math.log10(1 + d1Bought * 0.1));

                if (decGt(state.infinityPointsLog, 0)) {
                    const ipLogVal = typeof state.infinityPointsLog.toNumber === 'function' ? state.infinityPointsLog.toNumber() : Number(state.infinityPointsLog);
                    if (ipLogVal > 0) l = l.add(Math.pow(ipLogVal, 0.6) * 0.5);
                }

                const bcCount = state.infinityCount || 0;
                if (bcCount > 0) l = l.add(Math.log10(1 + bcCount * 0.5));
            }
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_scraper')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_scraper') : 1.0;
                l = l.add(1.0 * pMult);
            }
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_precision_chisel')) {
                const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier('sc_precision_chisel') : 1.0;
                l = l.add(2.0 * pMult);
            }
            if (typeof Calc !== 'undefined' && typeof Calc.hasExhibitionSynergy === 'function' && Calc.hasExhibitionSynergy('master_workshop')) {
                l = l.add(1.0);
            }
            const crystCount = (typeof state !== 'undefined' && state && state.crystallizationCount) || 0;
            if (crystCount === 0) {
                if (decGt(state.pointsLog, DecimalCache.limitLog)) {
                    const B = this.getBrakeFactorB(state.pointsLog);
                    l = l.mul(B);
                } else if (decGt(state.pointsLog, DecimalCache.twoForty)) {
                    const dragCapFactor = state.prestigeMilestones.includes('pre_rust_240') ? 1.0 : 2.0;
                    const dragCapL = Decimal.sub(state.pointsLog, dragCapFactor);
                    if (decGt(l, dragCapL)) l = Decimal.add(dragCapL, Decimal.sub(l, dragCapL).mul(0.01));
                    const minL = Decimal.sub(state.pointsLog, DecimalCache.fourteen_five);
                    if (decLt(l, minL)) l = minL;
                }
            } else {
                // 結晶化後: 大気圏ドラッグ完全撤廃
                // ブレーキB下限再設定: 結晶化回数による1.0化を廃止し、CTクリア状況に応じた段階的緩和へ
                // 基本下限 0.10, CT1〜4クリアごとに +0.05 (最大 0.30)
                if (decGt(state.pointsLog, DecimalCache.limitLog)) {
                    const B = this.getBrakeFactorB(state.pointsLog);
                    let bVal = (B instanceof Decimal) ? B.toNumber() : Number(B);
                    let minB = 0.10;
                    if (state.trialLevels) {
                        if (state.trialLevels[1] >= 1) minB += 0.05;
                        if (state.trialLevels[2] >= 1) minB += 0.05;
                        if (state.trialLevels[3] >= 1) minB += 0.05;
                        if (state.trialLevels[4] >= 1) minB += 0.05;
                    } else if (Array.isArray(state.trialsCompleted)) {
                        if (state.trialsCompleted.includes(1)) minB += 0.05;
                        if (state.trialsCompleted.includes(2)) minB += 0.05;
                        if (state.trialsCompleted.includes(3)) minB += 0.05;
                        if (state.trialsCompleted.includes(4)) minB += 0.05;
                    }
                    minB = Math.min(0.30, minB);
                    bVal = Math.max(minB, bVal);
                    l = l.mul(bVal);
                }
            }

            // Needle resonance bonus
            const needleBonus = (typeof Calc !== 'undefined' && typeof Calc.getResonanceBonus === 'function') ? Calc.getResonanceBonus('needle') : 1.0;
            if (needleBonus > 1) {
                l = l.mul(needleBonus);
            }

            // 研磨粉末によるクリック強化の無限スケール (初結晶化後のみ、ソフトキャップ保護付き)
            if (crystCount >= 1) {
                const rawPowder = (typeof state !== 'undefined' && state) ? state.crystalPolishingPowder : 0;
                const powder = (typeof rawPowder === 'number' && Number.isFinite(rawPowder) && rawPowder > 0) ? rawPowder : 0;
                if (powder > 0) {
                    let logPowder = Math.log10(1 + powder / 10);
                    if (Number.isFinite(logPowder)) {
                        if (logPowder > 100) {
                            logPowder = 100 + Math.pow(logPowder - 100, 0.5) * 2;
                        }
                        logPowder = Math.min(logPowder, 500);
                        l = l.add(logPowder);
                    }
                }
            }

            // 限界突破後のクリック/自動クリックが1発で段階ソフトキャップやCT上限を貫通しないよう保護
            // (1周目は pointsLog > 308.25 のみ適用して inf_click_echo 等のPre-BI立ち上げ挙動を完全維持)
            if (state.isInfinityBroken && decGt(l, DecimalCache.limitLog) && (crystCount >= 1 || decGt(state.pointsLog, DecimalCache.limitLog))) {
                l = this.applyPreCrystRustRateSoftcap(l);
            }
            if (crystCount >= 1 && !state.activeCrystalTrial) {
                l = this.applySmoothRustSoftcap(l);
            }

            return l;
        },

        getRawAutoClickRate: function() {
            if (typeof state === 'undefined' || !state) return 0;
            let clicksPerSec = 0;
            if (state.eternalUpgrades && state.eternalUpgrades.includes('et_auto_p')) clicksPerSec += 10;
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_scraper')) {
                const pMult = (typeof this.getSculpturePolishMultiplier === 'function') ? this.getSculpturePolishMultiplier('sc_scraper') : 1.0;
                clicksPerSec += (1 * pMult);
            }
            if (state.exhibitionSlots && state.exhibitionSlots.includes('sc_precision_chisel')) {
                const pMult = (typeof this.getSculpturePolishMultiplier === 'function') ? this.getSculpturePolishMultiplier('sc_precision_chisel') : 1.0;
                clicksPerSec += (9 * pMult);
            }
            if (typeof this.hasExhibitionSynergy === 'function' && this.hasExhibitionSynergy('master_workshop')) {
                clicksPerSec *= 2;
            }
            return clicksPerSec;
        },

        getAutoClickRate: function() {
            if (typeof state === 'undefined' || !state) return 0;
            if (state.autobuyers && state.autobuyers.autoClick === false) return 0;
            return this.getRawAutoClickRate();
        },

        getAutoClickRPSLog: function() {
            const rate = this.getAutoClickRate();
            if (rate <= 0) return DecimalCache.negInfinity;
            return this.getClickPowerLog().add(Math.log10(rate));
        },

        getRustSoftcapLimit: function() {
            const crystCount = (typeof state !== 'undefined' && state && state.crystallizationCount) || 0;
            if (crystCount === 0) return 10000.0;
            const hasCT1 = (state.trialLevels && state.trialLevels[1] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(1));
            const hasCT2 = (state.trialLevels && state.trialLevels[2] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(2));
            const hasCT3 = (state.trialLevels && state.trialLevels[3] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(3));
            const hasCT4 = (state.trialLevels && state.trialLevels[4] >= 1) || (Array.isArray(state.trialsCompleted) && state.trialsCompleted.includes(4));
            let baseLimit;
            if (hasCT4) {
                // CT4 制覇後: 150,000 を基準に結晶化回数・総結晶質量・Study 99 で緩やかに拡張 (上限 500,000)
                const m = state.crystalMass || {};
                const totalMass = (m.goethite || 0) + (m.hematite || 0) + (m.magnetite || 0);
                const hasStudy99 = state.unlockedStudies && state.unlockedStudies.includes(99);
                const bonus = Math.log10(1 + crystCount) * 60000.0 + Math.log10(1 + totalMass) * 45000.0 + (hasStudy99 ? 80000.0 : 0.0);
                baseLimit = 150000.0 + Math.min(350000.0, bonus);
            } else if (hasCT3) {
                baseLimit = 120000.0; // Phase 10 (目標 e50,000〜e150,000)
            } else if (hasCT2) {
                baseLimit = 45000.0;  // Phase 9 (目標 e8,000〜e50,000 / ee4突破)
            } else if (hasCT1) {
                baseLimit = 7600.0;   // Phase 8 (目標 e3,000〜e8,000、滑らか漸近で上限e8,000厳守)
            } else {
                baseLimit = 2800.0;   // Phase 7 (CT1未クリア: 仕様 <= e3,000 厳守)
            }
            // 結晶化の試練中は対数圧縮前の生パワー計算を妨げないよう必要生上限を保証
            if (state.activeCrystalTrial) {
                const trialRawCaps = { 1: 5000.0, 2: 10000.0, 3: 30000.0, 4: 60000.0 };
                const reqCap = trialRawCaps[state.activeCrystalTrial] || 0;
                if (reqCap > baseLimit) return reqCap;
            }
            return baseLimit;
        },

        getRustSoftcapFactor: function(pointsLog) {
            if (!pointsLog && pointsLog !== 0) return 1.0;
            const p = (pointsLog instanceof Decimal) ? pointsLog.toNumber() : (Number(pointsLog) || 0);
            const limit = this.getRustSoftcapLimit();
            const start = limit * 0.80;
            if (p <= start) return 1.0;
            const span = Math.max(100.0, limit * 0.20);
            const x = (p - start) / span;
            return 1.0 / Math.pow(1.0 + x * 0.85, 2);
        },

        // C1連続・単調増加の滑らかソフトキャップ (全CT段階共通: 垂直壁ドンと過度なRPS急落を防止)
        applySmoothRustSoftcap: function(rateLog) {
            const r = (rateLog instanceof Decimal) ? rateLog.toNumber() : Number(rateLog);
            if (!Number.isFinite(r)) return rateLog;
            const limit = (typeof this.getRustSoftcapLimit === 'function') ? this.getRustSoftcapLimit() : 10000.0;
            const start = limit * 0.80;
            if (r <= start) return rateLog;
            const span = Math.max(100.0, limit * 0.20);
            const x = (r - start) / span;
            const compressed = start + span * (x / (1.0 + x * 0.85)) + Math.log10(1.0 + x) * 10.0;
            return (rateLog instanceof Decimal) ? new Decimal(compressed) : compressed;
        },

        applyRustSoftcap: function(logVal) {
            // 廃止: 毎tickの保有残高直接圧縮は廃止し、後方互換性のため入力値をそのまま返却
            return logVal;
        },

        // Post-BI Rust Rate Softcap (段階緩和型):
        // - 1周目 (crystCount === 0): 現行のPre-Crystソフトキャップを100%維持
        // - 2周目 (cryst === 1): ~1日 / 3周目 (cryst === 2): ~12h / 4周目 (cryst === 3): <3h / 5周目 (cryst === 4): <1h
        // - 20周目以降 (cryst >= 20): ソフトキャップ完全解除（数分〜数秒の高速周回が可能）
        applyPreCrystRustRateSoftcap: function(rateLog) {
            if (!state || !state.isInfinityBroken || state.activeCrystalTrial) return rateLog;
            const crystCount = (typeof state !== 'undefined' && state && state.crystallizationCount) || 0;
            if (crystCount >= 20) return rateLog;
            const r = (rateLog instanceof Decimal) ? rateLog.toNumber() : Number(rateLog);
            if (!Number.isFinite(r) || r <= NUMBER_LIMIT_LOG) return rateLog;
            const ipLog = (state.infinityPointsLog && decGt(state.infinityPointsLog, DecimalCache.zero))
                ? state.infinityPointsLog.toNumber()
                : 0;

            let wall;
            let excessPow = 0.52;
            let excessMul = 1.5;
            if (crystCount === 0) {
                // 1周目聖域: 一切変更なし
                wall = NUMBER_LIMIT_LOG + Math.min(ipLog, 6.0) * 4.5 + Math.max(0, ipLog - 6.0) * 30.0;
            } else {
                // 結晶化回数＋格子研究数に応じた段階的緩和
                const studyCount = Array.isArray(state.unlockedStudies) ? state.unlockedStudies.length : 0;
                const studyBoost = Math.min(2.5, studyCount * 0.08);
                let slopePerIp;
                let flatBonus;
                const mG = (state.crystalMass && state.crystalMass.goethite) || 0;
                let goethiteWallBoost = 0;
                if (crystCount === 1) {
                    // 2周目目標: ~1日 (18〜26h)
                    slopePerIp = 54.0 + studyBoost * 2.0;
                    flatBonus = 50.0;
                    excessPow = 0.56;
                    goethiteWallBoost = Math.max(0, mG - 20.0) * 35.0;
                } else if (crystCount === 2) {
                    // 3周目目標: 3〜8h
                    slopePerIp = 62.0 + studyBoost * 2.5;
                    flatBonus = 65.0;
                    excessPow = 0.58;
                    goethiteWallBoost = Math.max(0, mG - 20.0) * 18.0;
                } else if (crystCount === 3) {
                    // 4周目目標: 15〜60m / sim_step3 Run 3 (3〜8h)
                    slopePerIp = 68.0 + studyBoost * 4.0;
                    flatBonus = 78.0;
                    excessPow = 0.61;
                    excessMul = 1.45;
                    goethiteWallBoost = Math.max(0, mG - 20.0) * 16.0;
                } else if (crystCount === 4) {
                    // 5周目目標: 10〜40m / sim_step3 Run 4 (15〜60m)
                    slopePerIp = 115.0 + studyBoost * 7.0;
                    flatBonus = 215.0;
                    excessPow = 0.75;
                    excessMul = 1.5;
                    goethiteWallBoost = Math.max(0, mG - 90.0) * 18.0;
                } else {
                    // 6〜19周目: 指数的に高速化し、20周目で完全解除へ滑らかに接続
                    const k = crystCount - 4; // 1..15
                    slopePerIp = 160.0 * Math.pow(1.25, k) + studyBoost * 12.0;
                    flatBonus = 340.0 + k * 80.0;
                    excessPow = Math.min(0.95, 0.82 + k * 0.02);
                    excessMul = 1.8 + k * 0.2;
                }
                wall = NUMBER_LIMIT_LOG + Math.min(ipLog, 6.0) * 5.5 + Math.max(0, ipLog - 6.0) * slopePerIp + flatBonus + goethiteWallBoost;
            }
            if (r <= wall) return rateLog;
            const excess = r - wall;
            const compressed = wall + (Math.pow(1 + excess, excessPow) - 1) * excessMul;
            return (rateLog instanceof Decimal) ? new Decimal(compressed) : compressed;
        },

        // 実効Rust生産レート (対数・Decimal):
        // 試練制約(CT3: T5生産 / isDimensionActive)、ソフトキャップ(getRustSoftcapLimit/Factor)、
        // 結晶化前BI後ソフトキャップ(applyPreCrystRustRateSoftcap)を全て反映した単一ソース
        getEffectiveRawRustRateLog: function() {
            if (typeof state === 'undefined' || !state || !state.dimensions) {
                return DecimalCache.negInfinity;
            }
            const rustProducerId = (state.activeCrystalTrial === 3) ? 4 : 0;
            const canProduceRust = (typeof this.isDimensionActive === 'function')
                ? this.isDimensionActive(rustProducerId)
                : true;
            const producer = state.dimensions[rustProducerId];
            if (!canProduceRust || !producer || !decGt(producer.countLog, DecimalCache.negInfinity)) {
                return DecimalCache.negInfinity;
            }

            const multLog = (typeof gameLogic !== 'undefined' && typeof gameLogic.getDimMultLog === 'function')
                ? gameLogic.getDimMultLog(rustProducerId)
                : this.getDimMultLog(rustProducerId);
            const rawProdRateLog = Decimal.add(producer.countLog, Math.log10(producer.baseProduction || 1)).add(multLog);

            let effRateLog = (rawProdRateLog instanceof Decimal) ? rawProdRateLog.toNumber() : Number(rawProdRateLog);

            if (!Number.isFinite(effRateLog)) {
                // 超巨大Decimal(layer>=2等)がtoNumber()でInfinityになる場合は0に落とさずDecimalのまま返す
                if (rawProdRateLog instanceof Decimal && isFinite(rawProdRateLog.mag) && !isNaN(rawProdRateLog.mag) && rawProdRateLog.sign > 0) {
                    return rawProdRateLog;
                }
                return DecimalCache.negInfinity;
            }

            effRateLog = this.applySmoothRustSoftcap(effRateLog);

            if (typeof this.applyPreCrystRustRateSoftcap === 'function') {
                effRateLog = this.applyPreCrystRustRateSoftcap(effRateLog);
            }

            return (effRateLog instanceof Decimal) ? effRateLog : new Decimal(effRateLog);
        },

        getProductionTimeMultiplier: function() {
            let multiplier = 1;
            const magnetite = state.crystalMass?.magnetite || 0;
            if (magnetite > 0) {
                let boost = Math.log10(1 + magnetite) * 0.05;
                if (state.unlockedStudies?.includes(53)) boost *= 1.5;
                if (state.unlockedStudies?.includes(106)) boost *= 1.1;
                if (state.trialLevels?.[3] >= 1) boost *= 1.15;
                multiplier *= 1 + boost;
            }
            if (state.exhibitionSlots?.includes('sc_chronos_dial')) {
                multiplier *= 1 + 0.40 * this.getSculpturePolishMultiplier('sc_chronos_dial');
            }
            if (this.hasExhibitionSynergy('perpetual_chrono')) multiplier *= 1.25;
            if (state.topotaxySteam > 0) multiplier *= 1 + Math.log10(1 + state.topotaxySteam) * 0.05;

            if (state.eternalUpgrades.includes('time_dil')) multiplier *= 1.2;
            if (state.achievements.includes('time_master')) multiplier *= 1.1;
            if (state.achievements.includes('tick_1k')) multiplier *= 1.1;
            if (state.achievements.includes('ach_78')) multiplier *= 1.05;
            if (state.achievements.includes('ach_96')) multiplier *= 2.7;
            if (state.achievements.includes('ach_87') && state.ach87BoostEndTime) {
                const now = state.isProcessingOfflineTime ? state.startTime + state.totalGameTime * 1000 : Date.now();
                if (now < state.ach87BoostEndTime) multiplier *= 1.1;
            }
            if (state.reactorSteamBoostTimer > 0) multiplier *= 1.5;
            return multiplier;
        },

        getEffectiveRustRates: function() {
            const zero = DecimalCache.negInfinity;
            const debugSpeed = window.debugSpeed ?? 1;
            if (typeof state === 'undefined' || !state || debugSpeed <= 0 ||
                (!state.isInfinityBroken && decGte(state.pointsLog, NUMBER_LIMIT_LOG))) {
                return { total: zero, autoClick: zero };
            }

            const autoClick = this.getAutoClickRPSLog();
            const rawTotal = addLog(this.getEffectiveRawRustRateLog(), autoClick);
            if (!decGt(rawTotal, zero)) return { total: zero, autoClick: zero };

            let total = rawTotal.add(Math.log10(this.getProductionTimeMultiplier() * debugSpeed));
            if (state.activeCrystalTrial) total = this.getTrialCompressedRateLog(total, state.activeCrystalTrial);
            if (!state.isInfinityBroken) {
                total = Decimal.min(total, subLog(DecimalCache.limitLog, state.pointsLog));
            }

            // 自動クリックの内訳は、圧縮と上限を適用した合計に対する配分。
            const autoClickShare = decGt(autoClick, zero) ? total.add(autoClick.sub(rawTotal)) : zero;
            return { total, autoClick: autoClickShare };
        },

        getEffectiveRustPerSecLog: function() {
            return this.getEffectiveRustRates().total;
        },

        calculateOfflineProgress: function(offlineSeconds) {
            const rawSec = Math.max(0, offlineSeconds || 0);
            const autoRefineMult = (typeof state !== 'undefined' && state && state.upgrades && state.upgrades.includes('auto_refine')) ? 1.15 : 1.0;
            const sec = rawSec * autoRefineMult;
            const summary = {
                rustGainedLog: new Decimal(-Infinity),
                ppGainedLog: new Decimal(-Infinity),
                ipGainedLog: new Decimal(-Infinity),
                massGained: 0,
                heGained: 0,
                sculptureXpGained: 0
            };
            if (sec <= 0 || typeof state === 'undefined' || !state) {
                return summary;
            }

            // 1. RPS & Rust Gain (if un-crunched)
            const trialId = state.activeCrystalTrial || null;
            const rustProducerId = (trialId === 3) ? 4 : 0;
            const canProduceRust = (typeof this.isDimensionActive === 'function')
                ? this.isDimensionActive(rustProducerId)
                : true;

            if (canProduceRust && state.dimensions && state.dimensions[rustProducerId] && decGt(state.dimensions[rustProducerId].countLog, -Infinity)) {
                const countLog = state.dimensions[rustProducerId].countLog;
                const baseProdLog = Math.log10(state.dimensions[rustProducerId].baseProduction || 1);
                const multLog = (typeof gameLogic !== 'undefined' && typeof gameLogic.getDimMultLog === 'function')
                    ? gameLogic.getDimMultLog(rustProducerId)
                    : (typeof this.getDimMultLog === 'function' ? this.getDimMultLog(rustProducerId) : new Decimal(0));
                let rawRateLog = Decimal.add(countLog, baseProdLog).add(multLog);

                let effRateLog = this.applySmoothRustSoftcap(rawRateLog);

                if (typeof this.applyPreCrystRustRateSoftcap === 'function') {
                    effRateLog = this.applyPreCrystRustRateSoftcap(effRateLog);
                }

                if (decGt(effRateLog, -Infinity)) {
                    const rustGainLog = effRateLog.add(Math.log10(sec));
                    if (trialId) {
                        const prevPointsLog = Decimal.fromValue_noAlloc(state.pointsLog);
                        if (state.trialRawPointsLog === undefined || state.trialRawPointsLog === null) {
                            state.trialRawPointsLog = (typeof this.invertTrialLogCompression === 'function')
                                ? this.invertTrialLogCompression(state.pointsLog, trialId)
                                : Decimal.fromValue_noAlloc(state.pointsLog);
                        }
                        state.trialRawPointsLog = addLog(state.trialRawPointsLog, rustGainLog);
                        const compressedPoints = (typeof this.applyTrialLogCompression === 'function')
                            ? this.applyTrialLogCompression(state.trialRawPointsLog, trialId)
                            : state.trialRawPointsLog;
                        state.pointsLog = compressedPoints;
                        summary.rustGainedLog = decGt(compressedPoints, prevPointsLog) ? subLog(compressedPoints, prevPointsLog) : DecimalCache.negInfinity;
                    } else {
                        summary.rustGainedLog = rustGainLog;
                        state.pointsLog = addLog(state.pointsLog, rustGainLog);
                    }
                    if (!state.isInfinityBroken && decGte(state.pointsLog, NUMBER_LIMIT_LOG)) {
                        state.pointsLog = new Decimal(NUMBER_LIMIT_LOG);
                    }
                }
            }

            // 2. IP/s: passive_crunch or active crunch autobuyer
            const hasPassiveCrunch = state.infinityUpgrades && state.infinityUpgrades.includes('passive_crunch');
            const crunchAutobuyerActive = state.autobuyers && state.autobuyers.crunch &&
                ((state.challengeLevels && state.challengeLevels[6] >= 1) || (state.eternalUpgrades && state.eternalUpgrades.includes('et_auto_inf')));

            if (hasPassiveCrunch || crunchAutobuyerActive) {
                let ipsLog = new Decimal(-Infinity);
                if (typeof gameLogic !== 'undefined' && typeof gameLogic.getTotalIPPerSecLog === 'function') {
                    ipsLog = gameLogic.getTotalIPPerSecLog();
                } else if (typeof this.getTotalIPPerSecLog === 'function') {
                    ipsLog = this.getTotalIPPerSecLog();
                } else {
                    const gainLog = (typeof this.getInfGainLog === 'function') ? this.getInfGainLog() : new Decimal(-Infinity);
                    if (decGt(gainLog, -Infinity)) {
                        if (hasPassiveCrunch) {
                            const passiveMult = (state.achievements && state.achievements.includes('ach_84')) ? 0.3 : 0.1;
                            ipsLog = gainLog.add(Math.log10(passiveMult));
                        } else if (crunchAutobuyerActive) {
                            ipsLog = gainLog.sub(1.0);
                        }
                    }
                }

                if (decGt(ipsLog, -Infinity)) {
                    const ipGainLog = ipsLog.add(Math.log10(sec));
                    summary.ipGainedLog = ipGainLog;
                    state.infinityPointsLog = addLog(state.infinityPointsLog, ipGainLog);
                }
            }

            // 2.5 PP獲得: CM1 (cryst_mile_1) または 自動転生 (inf_mile_10 + autobuyers.prestige)
            const hasCM1 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_1');
            if (hasCM1) {
                const ppGainLog = (typeof this.getPrestigeGainLog === 'function') ? this.getPrestigeGainLog() : (typeof gameLogic !== 'undefined' && typeof gameLogic.getPrestigeGainLog === 'function' ? gameLogic.getPrestigeGainLog() : new Decimal(-Infinity));
                if (decGt(ppGainLog, -Infinity)) {
                    const ppGainOfflineLog = ppGainLog.add(Math.log10(0.1)).add(Math.log10(sec));
                    state.prestigePointsLog = addLog(state.prestigePointsLog, ppGainOfflineLog);
                    summary.ppGainedLog = ppGainOfflineLog;
                }
            } else if (this.hasInfinityMilestone('inf_mile_10') && state.autobuyers && state.autobuyers.prestige) {
                const settings = state.autobuyers.prestigeSettings || { mode: "fixed", value: "20", lastPrestigeGainLog: "0" };
                const parseNum = (val, fallback = 0) => { const n = parseFloat(val); return isNaN(n) ? fallback : n; };
                const currentGain = (typeof this.getPrestigeGainLog === 'function') ? this.getPrestigeGainLog() : (typeof gameLogic !== 'undefined' && typeof gameLogic.getPrestigeGainLog === 'function' ? gameLogic.getPrestigeGainLog() : new Decimal(-Infinity));
                const lastGain = new Decimal(settings.lastPrestigeGainLog || 0);

                let cycleInterval = 2.0;
                let gainPerCycle = new Decimal(-Infinity);

                if (settings.mode === 'time') {
                    let interval = parseNum(settings.value, 1.0);
                    if (state.achievements && state.achievements.includes('ach_101')) {
                        interval /= 2.5;
                    }
                    cycleInterval = Math.max(1.0, interval);
                    gainPerCycle = decGt(currentGain, lastGain) ? currentGain : lastGain;
                    if (!decGt(gainPerCycle, 0)) {
                        gainPerCycle = decGt(currentGain, -Infinity) ? currentGain : new Decimal(0);
                    }
                } else if (settings.mode === 'fixed') {
                    let targetLog;
                    const rawNum = parseNum(settings.value, 20);
                    if (rawNum > 1000 || (typeof settings.value === 'string' && settings.value.toLowerCase().includes('e'))) {
                        targetLog = Math.log10(rawNum);
                    } else {
                        targetLog = rawNum;
                    }
                    cycleInterval = 2.0;
                    const bestGain = decGt(currentGain, lastGain) ? currentGain : lastGain;
                    if (decGte(bestGain, targetLog)) {
                        gainPerCycle = new Decimal(targetLog);
                    } else if (decGt(bestGain, 0)) {
                        gainPerCycle = bestGain;
                    }
                } else if (settings.mode === 'relative') {
                    const relMul = Math.max(1.0, parseNum(settings.value, 2.0));
                    const relTarget = lastGain.add(Math.log10(relMul));
                    cycleInterval = 2.0;
                    const bestGain = decGt(currentGain, lastGain) ? currentGain : lastGain;
                    if (decGte(bestGain, relTarget)) {
                        gainPerCycle = relTarget;
                    } else if (decGt(bestGain, 0)) {
                        gainPerCycle = bestGain;
                    }
                }

                const cycles = Math.floor(sec / cycleInterval);
                if (cycles > 0 && decGt(gainPerCycle, 0)) {
                    const totalPPGainLog = gainPerCycle.add(Math.log10(cycles));
                    state.prestigePointsLog = addLog(state.prestigePointsLog, totalPPGainLog);
                    summary.ppGainedLog = totalPPGainLog;
                    state.prestigeCount = (state.prestigeCount || 0) + cycles;
                    state.totalPrestigeCount = (state.totalPrestigeCount || 0) + cycles;
                    settings.lastPrestigeGainLog = gainPerCycle.toString();
                }
            }

            // 3. リアクター追いつき & 調和エネルギー & 彫刻研磨 (初結晶化後のみ)
            const crystCount = (typeof state !== 'undefined' && state && state.crystallizationCount) || 0;
            if (crystCount >= 1) {
                // 3.1 展示彫刻の研磨XP付与 (+1.0 XP/sec)
                if (state.exhibitionSlots && Array.isArray(state.exhibitionSlots)) {
                    let hasExhibited = false;
                    state.exhibitionSlots.forEach(sId => {
                        if (sId) {
                            hasExhibited = true;
                            if (typeof this.addSculptureXp === 'function') {
                                this.addSculptureXp(sId, 1.0 * sec);
                            } else if (typeof Calc !== 'undefined' && typeof Calc.addSculptureXp === 'function') {
                                Calc.addSculptureXp(sId, 1.0 * sec);
                            }
                        }
                    });
                    if (hasExhibited) {
                        summary.sculptureXpGained = 1.0 * sec;
                    }
                }

                // 3.2 温浴熟成 (Ostwald Warm-Bath Ripening)
                const ripeningActive = (typeof this.isRipeningActive === 'function')
                    ? this.isRipeningActive()
                    : ((typeof Calc !== 'undefined' && typeof Calc.isRipeningActive === 'function') ? Calc.isRipeningActive() : false);
                
                if (ripeningActive && state.crystalMass && state.crystalMass.akaganeite > 0) {
                    const akaganeiteMass = state.crystalMass.akaganeite;
                    const decayRate = 0.05;
                    const decayed = akaganeiteMass * (1 - Math.exp(-decayRate * sec));
                    const safeDecayed = Math.min(akaganeiteMass, Math.max(0, decayed));
                    state.crystalMass.akaganeite -= safeDecayed;

                    const converted = safeDecayed * 0.50;
                    if (converted > 0) {
                        let calcTemp = (state.reactorSettings && state.reactorSettings.temperature !== undefined) ? state.reactorSettings.temperature : 20;
                        let calcHum = (state.reactorSettings && state.reactorSettings.humidity !== undefined) ? state.reactorSettings.humidity : 50;
                        let calcPh = (state.reactorSettings && state.reactorSettings.ph !== undefined) ? state.reactorSettings.ph : 7.0;
                        let calcAer = (state.reactorSettings && state.reactorSettings.aeration !== undefined) ? state.reactorSettings.aeration : 0;
                        if (state.activeCrystalTrial === 1) calcTemp = 0;
                        if (state.activeCrystalTrial === 2) calcPh = 1.0;
                        if (state.activeCrystalTrial === 3) calcHum = 0;

                        const fitG = (typeof Calc !== 'undefined' && typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer) : 1.0;
                        const fitH = (typeof Calc !== 'undefined' && typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer) : 0.0;
                        const fitM = (typeof Calc !== 'undefined' && typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer) : 0.0;

                        let bestPhase = 'goethite';
                        let bestFitness = fitG;
                        if (fitH > bestFitness) { bestFitness = fitH; bestPhase = 'hematite'; }
                        if (fitM > bestFitness) { bestFitness = fitM; bestPhase = 'magnetite'; }

                        const cap = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
                        const curTotal = (state.crystalMass.goethite || 0) + (state.crystalMass.hematite || 0) + (state.crystalMass.magnetite || 0) + (state.crystalMass.akaganeite || 0);
                        const addMass = Math.min(converted, Math.max(0, cap - curTotal));
                        if (addMass > 0) {
                            state.crystalMass[bestPhase] = (state.crystalMass[bestPhase] || 0) + addMass;
                            summary.massGained += addMass;
                        }
                        state.reactorEverRipened = true;
                    }
                }

                // 3.3 粗結晶の溶解 & 過飽和度 (sigma) 自発核生成
                if (typeof state.reactorDissolvedSolute !== 'number' || isNaN(state.reactorDissolvedSolute)) {
                    state.reactorDissolvedSolute = 0.0;
                }
                if (typeof state.reactorSupersaturation !== 'number' || isNaN(state.reactorSupersaturation)) {
                    state.reactorSupersaturation = 0.0;
                }

                const threshold = (typeof this.getSaturationThreshold === 'function')
                    ? this.getSaturationThreshold()
                    : ((typeof Calc !== 'undefined' && typeof Calc.getSaturationThreshold === 'function') ? Calc.getSaturationThreshold() : 10.0);
                const maxSolute = threshold * 2.0;

                // 粗結晶（rawCrystallon）の溶解: 毎秒 1.0g (maxSolute を超えて虚無へ溶かさないよう空き容量で制限)
                const raw = state.rawCrystallon || 0;
                const dissolveRate = 1.0;
                const maxToDissolve = dissolveRate * sec;
                const soluteRoom = Math.max(0, maxSolute - state.reactorDissolvedSolute);
                const dissolved = Math.min(raw, maxToDissolve, soluteRoom);

                if (dissolved > 0) {
                    state.rawCrystallon = Math.max(0, raw - dissolved);
                    state.reactorDissolvedSolute += dissolved;
                }

                // 過飽和度 sigma 更新 (0% - 200%)
                let sigma = (state.reactorDissolvedSolute / threshold) * 100.0;
                sigma = Math.min(200.0, Math.max(0.0, sigma));
                state.reactorSupersaturation = sigma;

                // sigma >= 150.0% に達した場合、自発核生成により溶解質の 30% を結晶質量へ安全に析出 (上限到達時は溶質を破壊せず停止)
                while (state.reactorSupersaturation >= 150.0 && state.reactorDissolvedSolute > 0) {
                    const autoConvertAmount = state.reactorDissolvedSolute * 0.30;
                    if (autoConvertAmount <= 0.0001) break;

                    let deposited = 0;
                    if (typeof this.depositSpontaneousNucleationMass === 'function') {
                        deposited = this.depositSpontaneousNucleationMass(autoConvertAmount);
                    } else if (typeof Calc !== 'undefined' && typeof Calc.depositSpontaneousNucleationMass === 'function') {
                        deposited = Calc.depositSpontaneousNucleationMass(autoConvertAmount);
                    } else {
                        if (!state.crystalMass) state.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
                        deposited = autoConvertAmount;
                        state.crystalMass.goethite = (state.crystalMass.goethite || 0) + deposited;
                    }
                    if (deposited <= 0.0001) break;
                    summary.massGained += deposited;
                    const consumedSolute = Math.min(autoConvertAmount, deposited);
                    state.reactorDissolvedSolute = Math.max(0, state.reactorDissolvedSolute - consumedSolute);

                    sigma = (state.reactorDissolvedSolute / threshold) * 100.0;
                    sigma = Math.min(200.0, Math.max(0.0, sigma));
                    state.reactorSupersaturation = sigma;

                    if (state.reactorSupersaturation < 150.0) break;
                }

                if (state.reactorDissolvedSolute > maxSolute) {
                    state.reactorDissolvedSolute = maxSolute;
                    state.reactorSupersaturation = 200.0;
                }

                // 3.4 通常結晶成長 (ゲーサイト・ヘマタイト・マグネタイト)
                if (state.rawCrystallon > 0) {
                    const growthMult = (typeof this.getCrystalGrowthMultiplier === 'function')
                        ? this.getCrystalGrowthMultiplier()
                        : ((typeof Calc !== 'undefined' && typeof Calc.getCrystalGrowthMultiplier === 'function') ? Calc.getCrystalGrowthMultiplier() : 1.0);
                    
                    const rawConsumed = state.rawCrystallon * (1 - Math.exp(-0.01 * growthMult * sec));
                    if (rawConsumed > 0.0001) {
                        let deposited = 0;
                        if (typeof this.depositSpontaneousNucleationMass === 'function') {
                            deposited = this.depositSpontaneousNucleationMass(rawConsumed);
                        } else if (typeof Calc !== 'undefined' && typeof Calc.depositSpontaneousNucleationMass === 'function') {
                            deposited = Calc.depositSpontaneousNucleationMass(rawConsumed);
                        }
                        if (deposited > 0) {
                            summary.massGained += deposited;
                            const actualConsumed = Math.min(state.rawCrystallon, deposited);
                            state.rawCrystallon = Math.max(0, state.rawCrystallon - actualConsumed);
                        }
                    }
                }

                // 3.5 調和エネルギー (HE/s): 現在の調和指数 H_I および共鳴モードに基づき加算
                if (!state.crystalResonance) {
                    state.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
                }
                const heRate = (typeof this.getHarmonicEnergyGainPerSec === 'function')
                    ? this.getHarmonicEnergyGainPerSec()
                    : ((typeof Calc !== 'undefined' && typeof Calc.getHarmonicEnergyGainPerSec === 'function') ? Calc.getHarmonicEnergyGainPerSec() : 0);
                if (heRate > 0) {
                    const deltaHE = heRate * sec;
                    summary.heGained = deltaHE;
                    state.crystalResonance.harmonicEnergy = (state.crystalResonance.harmonicEnergy || 0) + deltaHE;
                    if (state.harmonicEnergy !== undefined) {
                        state.harmonicEnergy = (state.harmonicEnergy || 0) + deltaHE;
                    }
                }
            }

            return summary;
        }
    };

    const gameLogic = window.gameLogic || {};
    Object.assign(gameLogic, Calc);
    window.gameLogic = gameLogic;
    window.Calc = Calc;
})(window);
