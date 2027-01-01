/**
 * 超次元・錆び落とし職人・錆太郎 - state_manager.js
 * ゲームの状態（State）の初期化、保存、読み込み、整合性チェックを管理します。
 */

(function(window) {
    const CURRENT_VERSION = "0.1.7.02";
    const SAVE_KEY = 'sabitaro-save-v010'; // 互換性のため一旦既存のキーを使用

    // セーブデータ署名用 Salt
    const SALT = "sabitaro_secure_salt_2026_x9z";

    // Autosave throttling timestamp
    let lastSaveTime = 0;

    // セーブデータの論理整合性チェック (ダウングレード・チート対策)
    function validateSaveState(loaded) {
        if (!loaded) return false;
        try {
            // 1. プレイ時間が異常値（負数）でないかチェック
            if (typeof loaded.totalRealTime === 'number' && loaded.totalRealTime < 0) {
                console.warn("Validation failed: totalRealTime is negative.");
                return false;
            }
            // 2. 次元購入数が異常値（負数）でないかチェック
            if (Array.isArray(loaded.dimensions)) {
                for (let i = 0; i < loaded.dimensions.length; i++) {
                    const dim = loaded.dimensions[i];
                    if (dim && typeof dim.bought === 'number' && dim.bought < 0) {
                        console.warn(`Validation failed: dimension ${i} bought count is negative.`);
                        return false;
                    }
                }
            }
            // 3. 基本的な必須フィールドの存在確認
            if (loaded.version === undefined) return false;
            
        } catch (e) {
            console.error("Logic validation error:", e);
            return false;
        }
        return true;
    }

    // デフォルトの初期状態
    const createInitialState = () => ({
        version: CURRENT_VERSION, 
        pointsLog: new Decimal(1), 
        maxPointsLog: new Decimal(1),
        totalRustLog: new Decimal(1),
        prestigePointsLog: new Decimal(-Infinity), 
        infinityPointsLog: new Decimal(-Infinity), 
        eternityPointsLog: new Decimal(-Infinity),
        isInfinityBroken: false, 
        isEternityBroken: false, 
        totalClicks: 0, 
        prestigeCount: 0, 
        totalPrestigeCount: 0, 
        infinityCount: 0, 
        totalInfinityCount: 0, 
        eternalCount: 0,
        activeChallenge: null, 
        challengesCompleted: [], 
        challengeLevels: {}, // { challengeId: level }
        challengeMaxLevels: {},
        challengeCooldowns: {}, // { challengeId: expireTimestamp }
        dimensions: [], 
        upgrades: [], 
        allUpgradesBought: false, 
        infinityUpgrades: [], 
        eternalUpgrades: [], 
        achievements: [],
        achievementDates: {},
        autobuyers: { 
            d1: false, d2: false, d3: false, d4: false, d5: false, d6: false, d7: false, d8: false, 
            tick: false, crunch: false, sacrifice: false, prestige: false,
            autoClick: true, normalUpgrades: true, infUpgrades: false,
            crunchSettings: {
                mode: "fixed", // "fixed", "relative", "time"
                value: "308", // 目標値 (log10)
                lastCrunchGainLog: "0", // 前回獲得量 (相対モード用)
                peakThreshold: 0.8,
                minTimeLimit: 5,
                peakEffLog: new Decimal(-Infinity)
            },
            prestigeSettings: {
                mode: "fixed",
                value: "20", // 目標値 (log10)
                lastPrestigeGainLog: "0"
            },
            sacrificeSettings: {
                multiplier: "1.1"
            },
            dimBuyMode: "max", // "max" (一括購入) or "single" (1個ずつ購入)
            dimBuyModes: {} // 各次元個別の購入モード設定 (任意)
        },
        notation: "Scientific",
        numberPrecision: 0, // 0: 従来の表示、6・9: 有効桁数
        debugMode: false,
        debugWindowVisible: false,
        uiMode: "modern",
        hasExplicitlySetUiMode: false,
        tickCostLog: new Decimal(3), 
        tickReductionCount: 0, 
        sacrificeMultiplierLog: new Decimal(0), 
        newsSeen: 0, 
        newsDisplayCount: 0,
        newspaperReadCount: 0,
        seenNewsIds: [],
        helpItemsViewed: [], 
        hasOfflineTime: false,
        showSidePanel: true, // 右側統計パネルの表示設定
        offlineSeconds: 0,
        offlinePointsLog: new Decimal(-Infinity),
        offlineSimOnBlur: true, // バックグラウンド復帰時にシミュレーションを行う設定
        pendingPointsLog: new Decimal(-Infinity), // 低生産量時のバッファ蓄積用
        // --- v0.1.5 オフライン・タイムシステム ---
        storedOfflineTime: 0, // 貯蔵された計算時間 (秒)
        isProcessingOfflineTime: false, // 高速処理中フラグ
        hasUnlockedAutomation: false, // 永続データ層: 初回自動化解禁フラグ (一度trueになったらリセット不変)
        // --- v0.1.3 時間管理・マイルストーン拡張 ---
        totalRealTime: 0, 
        totalGameTime: 0, 
        prestigeRealTime: 0, 
        prestigeGameTime: 0, 
        infinityRealTime: 0, 
        infinityGameTime: 0, 
        eternityRealTime: 0, 
        eternityGameTime: 0,
        prestigeMilestones: [], // 達成済みマイルストーンのID
        infinityMilestones: [], // 達成済み無限マイルストーンのID
        maxPrestigeGainLog: new Decimal(-Infinity), // 今回の転生での最高獲得PP量
        autoStats: {
            dimBuys: 0,
            tickBuys: 0,
            upgradeBuys: 0,
            crunches: 0,
            prestiges: 0,
            sacrifices: 0,
            autoClicks: 0
        },
        // --- v0.1.4 UI Revolution ---
        uiFocusLayer: 0, // 0:Rust, 1:Infinity, 2:Eternity
        historyLog: {
            prestige: [], // { gainLog: string, realTime: number, gameTime: number, efficiencyLog: string, timestamp: number }
            infinity: [],
            eternity: [],
            crystallization: []
        },
        // ------------------------
        settings: {
            soundEnabled: true,
            autoSoundEnabled: false,
            bgmEnabled: true,
            seVolumePercent: 50,
            bgmVolumePercent: 50,
            resetTransformEffect: true,
            holdToConfirmReset: true
        },
        devNotes: "", 
        lastUpdate: Date.now(), 
        startTime: Date.now(), 
        lastPrestigeTime: Date.now(), 
        lastCrunchTime: Date.now(), 
        lastEternityTime: Date.now(),
        challengeStartTime: Date.now(),
        // --- v0.1.6.01 Crystallization ---
        crystallizationCount: 0,
        rawCrystallon: 0,
        crystalMass: { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 },
        reactorSettings: {
            temperature: 20,
            humidity: 50,
            ph: 7.0,
            aeration: 0,
            topotaxyEnabled: false,
            autoSafeVent: false,
            autoSurgeEnabled: false,
            autoSurgeThreshold: 145,
            phaseCapRatios: { goethite: 100, hematite: 100, magnetite: 100 }
        },
        // --- v0.1.6.02 Crystallization Gallery ---
        unlockedSculptures: [],
        exhibitionSlots: [null],
        crystalMassCap: 100.0,
        // --- v0.1.6.03 Crystallization Studies & Trials ---
        crystalPoints: 0,
        unlockedStudies: [],
        trialLevels: {},
        activeCrystalTrial: null,
        // --- v0.1.6.04 Crystallization Reset ---
        respecCrystalStudies: false,
        crystallizationRealTime: 0,
        crystallizationGameTime: 0,
        lastCrystallizationTime: Date.now(),
        // --- v0.1.6.05 UI Navigation ---
        crystallizationSubTab: 'reactor',
        // --- v0.1.6.08 Crystallization Presets ---
        crystalPresets: [null, null, null],
        // --- v0.1.6.09 Crystal Resonance ---
        crystalResonance: { harmonicEnergy: 0, activeMode: 'needle' },
        // --- v0.1.7.00 Crystal Polishing & Masterpiece Sculptures ---
        sculpturePolish: {}, // { [id]: { level: 0, xp: 0 } }
        topotaxySteam: 0,
        // --- v0.1.7.01 Step 1: Supersaturation Pulse & Crystal Surge ---
        reactorSupersaturation: 0.0,
        reactorDissolvedSolute: 0.0,
        crystalPolishingPowder: 0.0,
        // --- v0.1.7.02 Step 3: Hydrothermal Overclock & Vent ---
        reactorPressure: 0.0,
        reactorBlowoutPenalty: 0.0,
        crystalReactorBlowouts: 0,
        reactorSteamBoostTimer: 0.0,
        reactorVentCooldown: 0.0,
        // --- v0.1.7.03 Step 4: Ostwald Warm-Bath Ripening & Seed Bedrock ---
        reactorRipeningActive: false,
        reactorSeedBedrock: { goethite: 0.0, hematite: 0.0, magnetite: 0.0 },
        // --- v0.1.6.11 Crystal Achievement Tracking Flags (preserved across resets) ---
        reactorEverSurged: false,
        reactorMaxSurgeSigma: 0,
        reactorEverSupercritical: false,
        reactorEverRipened: false,
        reactorEverImprinted: false,
        // --- v0.1.7.04 Phase 1: Offline Progress & Infinite Click Scaling ---
        lastOfflineSummary: null,
        lastOfflineSeconds: 0,
        // --- v0.1.7.05 Phase 2: Crystal Milestones (CM1-10) ---
        crystalMilestones: [],
        // --- v0.1.7.06 Phase 3: Tutorial Architecture ---
        hasSeenCrystallizationTutorial: false,
        // --- v0.1.7.07 Phase 4: Automation Category Display Control & Clean Separation ---
        totalCrystallizationCount: 0,
        // --- v0.1.7 Phase 1: Onboarding & Communication System ---
        lastSeenMajorUpdateVersion: null,
        // --- v0.1.6.09 Phase 2: Dynamic Apprenticeship Guide Tutorial ---
        tutorialGuide: {
            step: 0,           // 0: Click rust, 1: Buy T1 Dim, 2: Buy Upgrade, 3: Next Dims, 4: Prestige Ready, 5: Completed
            completed: false,  // true if finished or skipped
            enabled: true,     // User toggle in settings
            dismissed: false   // Temporary dismiss for current step
        }
    });

    window.state = createInitialState();

    const stateManager = {
        /**
         * バージョン表記の相互変換
         * @param {string} ver バージョン文字列
         * @returns {string} 内部表記 (X.Y.Z.AA)
         */
        toInternalVersion: (ver) => {
            if (!ver) return CURRENT_VERSION;
            let clean = ver.trim();
            if (clean.startsWith('v')) {
                clean = clean.substring(1);
            }
            const parts = clean.split('.');
            if (parts.length === 3) {
                return `${clean}.00`;
            }
            return clean;
        },

        /**
         * 公開用バージョン表記への変換
         * @param {string} ver バージョン文字列
         * @returns {string} 公開表記 (vX.Y.Z)
         */
        toPublicVersion: (ver) => {
            if (!ver) ver = CURRENT_VERSION;
            let clean = ver.trim();
            if (!clean.startsWith('v')) {
                clean = 'v' + clean;
            }
            const parts = clean.split('.');
            if (parts.length === 4) {
                return parts.slice(0, 3).join('.');
            }
            return clean;
        },


        /**
         * 再帰的にオブジェクトを探索し、Decimalクラスの復元とバリデーションを行う
         */
        deepRestore: (obj) => {
            for (let k in obj) {
                let val = obj[k];
                // historyLog は { prestige, infinity, eternity, crystallization } の履歴オブジェクトであり Decimal ではない
                if (k === 'historyLog') {
                    if (val && typeof val === 'object' && !(val instanceof Decimal)) {
                        stateManager.deepRestore(val);
                    }
                    continue;
                }
                // trialRawPointsLog が null のときは未初期化状態として null のまま保持する
                if (k === 'trialRawPointsLog' && val === null) {
                    obj[k] = null;
                    continue;
                }
                const isDecimalKey = k.endsWith('Log') || ['countLog', 'tickCostLog', 'pointsLog', 'prestigePointsLog', 'infinityPointsLog', 'eternityPointsLog', 'sacrificeMultiplierLog'].includes(k);
                
                if (isDecimalKey) {
                    let d;
                    try {
                        if (val === "-Infinity" || val === -Infinity || val === null || val === undefined) d = new Decimal(-Infinity);
                        else if (val === "Infinity" || val === Infinity) d = new Decimal(Infinity);
                        else d = new Decimal(val);

                        // NaNガード: 復元した結果が不正な数値なら -Infinity (0) にリセット
                        if (isNaN(d.mag) || isNaN(d.layer)) {
                            console.warn(`Validation Warning: Invalid Decimal detected in key "${k}". Resetting to -Infinity.`);
                            d = new Decimal(-Infinity);
                        }
                    } catch (e) {
                        console.error(`Validation Error: Failed to restore Decimal for key "${k}".`, e);
                        d = new Decimal(-Infinity);
                    }
                    obj[k] = d;
                } else if (val === "Infinity") {
                    obj[k] = Infinity;
                } else if (val === "-Infinity") {
                    obj[k] = -Infinity;
                } else if (Array.isArray(val)) {
                    val.forEach(item => { if (item && typeof item === 'object') stateManager.deepRestore(item); });
                } else if (val && typeof val === 'object') {
                    stateManager.deepRestore(val);
                }
            }
            return obj;
        },

        saveGame: (isManual = false, { force = false } = {}) => {
            const now = Date.now();
            if (!isManual && !force && now - lastSaveTime < 30000) return;

            // Sync achievement dates before saving
            if (window.state && state.achievements) {
                if (!state.achievementDates) state.achievementDates = {};
                state.achievements.forEach(achId => {
                    if (state.achievementDates[achId] === undefined) {
                        state.achievementDates[achId] = Date.now();
                    }
                });
            }

            const replacer = (key, value) => {
                if (key === 'debugMode' || key === 'debugWindowVisible') return undefined;
                if (key === 'clickHistory') return [];
                if (value instanceof Decimal) return value.toString();
                if (value === -Infinity) return "-Infinity";
                if (value === Infinity) return "Infinity";
                return value;
            };
            const json = JSON.stringify(window.state, replacer);

            if (isManual) {
                const utf8Str = unescape(encodeURIComponent(json)); // 日本語等の安全化
                const signature = securityUtils.sha256(utf8Str + SALT);
                const securedData = utf8Str + "|" + signature;
                const compressed = LZString.compressToBase64(securedData);
                const finalData = "sbt3_" + compressed;
                localStorage.setItem(SAVE_KEY, finalData);
            } else {
                localStorage.setItem(SAVE_KEY, json);
            }

            lastSaveTime = now;
        },

        isFreshSave: false,

        loadGame: () => {
            let raw = localStorage.getItem(SAVE_KEY);
            if (!raw) {
                stateManager.isFreshSave = true;
                if (typeof state !== 'undefined' && state) {
                    state.lastSeenMajorUpdateVersion = '0.1.7';
                }
                return false;
            }
            stateManager.isFreshSave = false;
            try {
                let json = "";
                let trimmed = raw.trim();
                let isLegacy = false;
                
                if (trimmed.startsWith("{")) {
                    json = trimmed;
                } else if (trimmed.startsWith("sbt3_")) {
                    // 新圧縮フォーマット (sbt3_) の処理
                    const compressed = trimmed.substring(5);
                    const rawData = LZString.decompressFromBase64(compressed);
                    
                    const lastPipe = rawData.lastIndexOf('|');
                    if (lastPipe !== -1) {
                        const saveJsonUtf8 = rawData.substring(0, lastPipe);
                        const sig = rawData.substring(lastPipe + 1);
                        const computed = securityUtils.sha256(saveJsonUtf8 + SALT);
                        
                        if (computed !== sig) {
                            const confirmLoad = confirm("⚠️ 警告: ローカルのセーブデータの改ざん、または破損が検出されました。このままデータを強制ロードしますか？\n(キャンセルすると初期状態から開始されます)");
                            if (!confirmLoad) return false;
                        }
                        json = decodeURIComponent(escape(saveJsonUtf8));
                    } else {
                        throw new Error("Invalid secured data format");
                    }
                } else if (trimmed.indexOf("sbt2_") === 0) {
                    // 新難読化フォーマット (sbt2_) の処理
                    const base64 = trimmed.substring(5);
                    const masked = atob(base64);
                    const rawData = securityUtils.xorMask(masked, SALT);
                    
                    const lastPipe = rawData.lastIndexOf('|');
                    if (lastPipe !== -1) {
                        const saveJsonUtf8 = rawData.substring(0, lastPipe);
                        const sig = rawData.substring(lastPipe + 1);
                        const computed = securityUtils.sha256(saveJsonUtf8 + SALT);
                        
                        if (computed !== sig) {
                            const confirmLoad = confirm("⚠️ 警告: ローカルのセーブデータの改ざん、または破損が検出されました。このままデータを強制ロードしますか？\n(キャンセルすると初期状態から開始されます)");
                            if (!confirmLoad) return false;
                        }
                        json = decodeURIComponent(escape(saveJsonUtf8));
                    } else {
                        throw new Error("Invalid secured data format");
                    }
                } else {
                    // 旧フォーマット（互換ロード）の処理
                    isLegacy = true;
                    // 旧形式に対する厳しい警告
                    const confirmLegacy = confirm("⚠️ 警告: 旧形式（v0.1.5以前）のローカルセーブデータが検出されました。\nこのデータには改ざん防止用のセキュリティ署名がありません。強制的に移行ロードしますか？");
                    if (!confirmLegacy) return false;

                    let decoded = trimmed;
                    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
                        try {
                            decoded = decodeURIComponent(escape(atob(trimmed)));
                        } catch (e) {
                            try {
                                decoded = atob(trimmed);
                            } catch (e2) {
                                decoded = trimmed;
                            }
                        }
                    }
                    
                    const lastPipe = decoded.lastIndexOf('|');
                    if (lastPipe !== -1) {
                        const saveJson = decoded.substring(0, lastPipe);
                        const sig = decoded.substring(lastPipe + 1);
                        const computed = securityUtils.sha256(saveJson + SALT);
                        
                        if (computed !== sig) {
                            const confirmLoad = confirm("⚠️ 警告: 旧セーブデータのハッシュ不一致が検出されました。強制ロードしますか？");
                            if (!confirmLoad) return false;
                        }
                        json = saveJson;
                    } else {
                        json = decoded;
                    }
                }
                
                let loaded = JSON.parse(json);
                const initialState = createInitialState();
                if (!loaded.autobuyers) {
                    loaded.autobuyers = JSON.parse(JSON.stringify(initialState.autobuyers));
                    loaded.autobuyers.crunchSettings.peakEffLog = "-Infinity";
                } else {
                    if (!loaded.autobuyers.crunchSettings) {
                        loaded.autobuyers.crunchSettings = JSON.parse(JSON.stringify(initialState.autobuyers.crunchSettings));
                        loaded.autobuyers.crunchSettings.peakEffLog = "-Infinity";
                    } else {
                        const cs = loaded.autobuyers.crunchSettings;
                        const ics = initialState.autobuyers.crunchSettings;
                        if (cs.mode === undefined) cs.mode = ics.mode;
                        if (cs.peakThreshold === undefined) cs.peakThreshold = ics.peakThreshold;
                        if (cs.minTimeLimit === undefined) cs.minTimeLimit = ics.minTimeLimit;
                        if (cs.peakEffLog === undefined) cs.peakEffLog = "-Infinity";
                    }
                    if (!loaded.autobuyers.prestigeSettings) {
                        loaded.autobuyers.prestigeSettings = JSON.parse(JSON.stringify(initialState.autobuyers.prestigeSettings));
                    }
                    if (!loaded.autobuyers.dimBuyMode) {
                        loaded.autobuyers.dimBuyMode = "max";
                    }
                    if (!loaded.autobuyers.dimBuyModes) {
                        loaded.autobuyers.dimBuyModes = {};
                    }
                }
                loaded = stateManager.deepRestore(loaded);

                // マイグレーションとデフォルト値の保証
                stateMigrations.migrate(loaded, initialState);

                // 論理整合性チェック (バージョン上書き前に実施)
                if (!validateSaveState(loaded)) {
                    alert("❌ エラー: セーブデータの論理整合性チェックに失敗しました。不正な値が含まれているためロードを中止します。");
                    return false;
                }
                loaded.version = CURRENT_VERSION; // 常に最新バージョンに更新

                // オフライン時間の計算
                const now = Date.now();
                const offlineMs = now - (loaded.lastUpdate || now);
                let offlineSec = offlineMs / 1000;

                Object.assign(window.state, loaded);
                window.state.debugMode = false;
                window.state.debugWindowVisible = false;

                if (offlineSec > 60) { 
                    console.log(`Offline detected: ${offlineSec.toFixed(1)} seconds.`);
                    const MAX_STORED = 28800;
                    state.storedOfflineTime = Math.min(MAX_STORED, (state.storedOfflineTime || 0) + offlineSec);
                    state.hasOfflineTime = true;
                    state.lastOfflineSeconds = offlineSec;
                    state.lastOfflineSummary = null;
                }

                state.lastUpdate = now; 

                // 旧形式移行ロード時、即座に新形式で上書き（マイグレーション）
                if (isLegacy) {
                    console.log("Legacy save migrated to secured format.");
                    stateManager.saveGame(true);
                }

                console.log("Game Loaded successfully.");
                return true;
            } catch (e) { 
                console.error("Load failed:", e); 
                return false;
            }
        },

        exportSave: () => {
            const replacer = (key, value) => {
                if (key === 'debugMode' || key === 'debugWindowVisible') return undefined;
                if (key === 'clickHistory') return [];
                if (value instanceof Decimal) return value.toString();
                if (value === -Infinity) return "-Infinity";
                if (value === Infinity) return "Infinity";
                return value;
            };
            const json = JSON.stringify(window.state, replacer);
            const utf8Str = unescape(encodeURIComponent(json));
            const signature = securityUtils.sha256(utf8Str + SALT);
            const securedData = utf8Str + "|" + signature;
            const compressed = LZString.compressToBase64(securedData);
            return "sbt3_" + compressed;
        },

        importSave: (code, options = {}) => {
            if (!code) return false;
            try {
                let json = "";
                let trimmed = code.trim();
                let isLegacy = false;
                
                if (trimmed.startsWith("{")) {
                    json = trimmed;
                } else if (trimmed.startsWith("sbt3_")) {
                    // 新圧縮フォーマット (sbt3_) の処理
                    const compressed = trimmed.substring(5);
                    const rawData = LZString.decompressFromBase64(compressed);
                    
                    const lastPipe = rawData.lastIndexOf('|');
                    if (lastPipe !== -1) {
                        const saveJsonUtf8 = rawData.substring(0, lastPipe);
                        const sig = rawData.substring(lastPipe + 1);
                        const computed = securityUtils.sha256(saveJsonUtf8 + SALT);
                        
                        if (computed !== sig) {
                            const confirmLoad = confirm("⚠️ 警告: インポートされたセーブデータの改ざん、または破損が検出されました。強制的にロードしますか？");
                            if (!confirmLoad) return false;
                        }
                        json = decodeURIComponent(escape(saveJsonUtf8));
                    } else {
                        throw new Error("Invalid secured data format");
                    }
                } else if (trimmed.indexOf("sbt2_") === 0) {
                    // 新難読化フォーマット (sbt2_) の処理
                    const base64 = trimmed.substring(5);
                    const masked = atob(base64);
                    const rawData = securityUtils.xorMask(masked, SALT);
                    
                    const lastPipe = rawData.lastIndexOf('|');
                    if (lastPipe !== -1) {
                        const saveJsonUtf8 = rawData.substring(0, lastPipe);
                        const sig = rawData.substring(lastPipe + 1);
                        const computed = securityUtils.sha256(saveJsonUtf8 + SALT);
                        
                        if (computed !== sig) {
                            const confirmLoad = confirm("⚠️ 警告: インポートされたセーブデータの改ざん、または破損が検出されました。強制的にロードしますか？");
                            if (!confirmLoad) return false;
                        }
                        json = decodeURIComponent(escape(saveJsonUtf8));
                    } else {
                        throw new Error("Invalid secured data format");
                    }
                } else {
                    // 旧形式インポートに対する警告
                    isLegacy = true;
                    const confirmLegacy = confirm("⚠️ 警告: 旧形式（v0.1.5以前）のインポートコードが検出されました。\nこのデータには改ざん防止用のセキュリティ署名がありません。強制的に移行ロードしますか？");
                    if (!confirmLegacy) return false;

                    let decoded = trimmed;
                    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
                        try {
                            decoded = decodeURIComponent(escape(atob(trimmed)));
                        } catch (e) {
                            try {
                                decoded = atob(trimmed);
                            } catch (e2) {
                                decoded = trimmed;
                            }
                        }
                    }
                    
                    const lastPipe = decoded.lastIndexOf('|');
                    if (lastPipe !== -1) {
                        const saveJson = decoded.substring(0, lastPipe);
                        const sig = decoded.substring(lastPipe + 1);
                        const computed = securityUtils.sha256(saveJson + SALT);
                        
                        if (computed !== sig) {
                            const confirmLoad = confirm("⚠️ 警告: 旧セーブデータのハッシュ不一致が検出されました。強制ロードしますか？");
                            if (!confirmLoad) return false;
                        }
                        json = saveJson;
                    } else {
                        json = decoded;
                    }
                }
                
                let loaded = JSON.parse(json);
                const initialState = createInitialState();
                loaded = stateManager.deepRestore(loaded);

                // マイグレーションとデフォルト値の保証
                stateMigrations.migrate(loaded, initialState);

                // 論理バリデーション (バージョン上書き前に実施)
                if (!validateSaveState(loaded)) {
                    alert("❌ エラー: セーブデータの論理整合性チェックに失敗しました。不正な値が含まれているためロードを中止します。");
                    return false;
                }
                loaded.version = CURRENT_VERSION; // 常に最新バージョンに更新
                // 前セッションの残骸がリークしないよう、initialState ベースで window.state を完全置換
                Object.keys(window.state).forEach(k => { delete window.state[k]; });
                Object.assign(window.state, initialState, loaded);
                window.state.debugMode = false;
                window.state.debugWindowVisible = false;
                stateManager.isFreshSave = false;
                
                // ロード直後に新形式でローカルストレージへ即時強制保存
                stateManager.saveGame(true);
                if (!options || !options.silent) {
                    alert((options && options.customSuccessMessage) || "🎉 セーブデータのインポートと新セキュリティ形式への移行が完了しました！");
                }
                return true;
            } catch (e) {
                console.error("Import failed:", e);
                if (!options || !options.silent) {
                    alert("❌ セーブデータのインポートに失敗しました。データ形式が正しくないか破損しています。");
                }
                return false;
            }
        },

        /**
         * 旧サイト (mmm2025.netlify.app 等) からの URL ハッシュ (#import=...) によるセーブデータ自動引継ぎ
         */
        handleHashImport: (options = {}) => {
            try {
                const loc = (typeof window !== 'undefined' && window.location) ? window.location : null;
                if (!loc || !loc.hash || !loc.hash.startsWith('#import=')) return false;

                const rawEncoded = loc.hash.slice('#import='.length);
                // リロード時の再インポートを防ぐため、取得直後にURLハッシュを除去
                if (typeof window !== 'undefined' && window.history && typeof window.history.replaceState === 'function') {
                    window.history.replaceState(null, '', (loc.pathname || '') + (loc.search || ''));
                }
                if (!rawEncoded) return false;

                const decoded = decodeURIComponent(rawEncoded);
                const hasExistingSave = !stateManager.isFreshSave && Boolean(localStorage.getItem(SAVE_KEY));
                if (hasExistingSave) {
                    const ok = confirm("📦 旧サイトからのセーブデータを受信しました。\n\n現在のこのブラウザのセーブデータを上書きして引き継ぎますか？\n（※キャンセルすると現在のデータを保持します）");
                    if (!ok) return false;
                }

                return stateManager.importSave(decoded, Object.assign({
                    customSuccessMessage: "🎉 旧サイトからのセーブデータの自動引き継ぎが完了しました！"
                }, options));
            } catch (e) {
                console.error("Hash import failed:", e);
                return false;
            }
        },

        hardReset: () => {
            localStorage.removeItem(SAVE_KEY);
            location.reload();
        }
    };

    window.stateManager = stateManager;
    window.createInitialState = createInitialState;
    window.saveGame = stateManager.saveGame;
    window.loadGame = stateManager.loadGame;
})(window);
