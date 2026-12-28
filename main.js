/**
 * 超次元・錆び落とし職人・錆太郎 - main.js
 * 
 * 【役割】
 * - ゲームのエントリポイント（初期化・メインループ）
 * - ロジックとUIの連携（オーケストラレーション）
 */

document.addEventListener('DOMContentLoaded', () => {
    const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
    
    // --- 初期化 ---
    const initDimensions = () => { 
        if (state.dimensions && state.dimensions.length === 8) return; 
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
    };

    // システム起動
    stateManager.loadGame(); 
    initDimensions(); 
    if (typeof stateManager.handleHashImport === 'function' && stateManager.handleHashImport()) {
        initDimensions();
    }

    // オフライン時間は state.storedOfflineTime に貯蔵され、モーダルから高速処理またはスキップ実行時に1回のみ計算される
    
    // uiManagerの存在チェックとリトライ
    const startUI = () => {
        if (window.uiManager && typeof window.uiManager.init === 'function') {
            window.uiManager.init();
            console.log("Main: UI initialized successfully.");
            
            // オフライン報告のチェック (初期ロード時)
            if (state.hasOfflineTime) {
                window.uiManager.showOfflineReport();
            }
        } else {
            console.warn("Main: uiManager not found. Retrying in 100ms...");
            setTimeout(startUI, 100);
        }
    };
    startUI();
    
    // --- メインループ用関数 ---
    let lastCrunchCount = 0;
    let crunchSpeedStatus = 0; // 0: Normal, 1: Fast
    let crunchRateWindowMs = 0;
    let crunchRateCount = 0;
    let uiUpdateAccumulator = 0;

    const tick = (dt, gdt, skipMilestones = false) => {
        const now = Date.now();
        const speed = (window.debugSpeed !== undefined ? window.debugSpeed : 1);
        const isAccelerated = (speed > 1 && !state.isProcessingOfflineTime);

        if (isAccelerated) {
            const subSteps = Math.min(32, Math.max(1, Math.ceil(gdt / 0.1)));
            const stepDt = dt / subSteps;
            const stepGdt = gdt / subSteps;
            const buyQty = (window.uiManager && window.uiManager.buyQuantity) ? window.uiManager.buyQuantity : '1';

            for (let s = 0; s < subSteps; s++) {
                state.totalRealTime += stepDt; state.totalGameTime += stepGdt;
                state.prestigeRealTime += stepDt; state.prestigeGameTime += stepGdt;
                state.infinityRealTime += stepDt; state.infinityGameTime += stepGdt;
                state.eternityRealTime += stepDt; state.eternityGameTime += stepGdt;
                state.crystallizationRealTime = (state.crystallizationRealTime || 0) + stepDt;
                state.crystallizationGameTime = (state.crystallizationGameTime || 0) + stepGdt;

                const virtualNow = state.startTime + state.totalGameTime * 1000;
                if (state.lastCrunchTime > virtualNow) state.lastCrunchTime = virtualNow;
                if (state.lastPrestigeTime > virtualNow) state.lastPrestigeTime = virtualNow;
                if (window.gameLogic && window.gameLogic.autobuyerLastRuns) {
                    const runs = window.gameLogic.autobuyerLastRuns;
                    for (const k in runs) {
                        if (runs[k] > virtualNow) runs[k] = virtualNow;
                    }
                }

                window.gameLogic.runAutobuyers(buyQty, virtualNow);

                if (window.resetOccurredThisTick) {
                    window.resetOccurredThisTick = false;
                } else {
                    window.gameLogic.produce(stepGdt);
                }
            }

            const crunchesThisTick = Math.max(0, state.infinityCount - lastCrunchCount);
            lastCrunchCount = state.infinityCount;
            crunchSpeedStatus = (crunchesThisTick >= 2) ? 1 : 0;
        } else {
            // 統計更新
            if (window.debugSpeed !== 0) {
                state.totalRealTime += dt; state.totalGameTime += gdt;
                state.prestigeRealTime += dt; state.prestigeGameTime += gdt;
                state.infinityRealTime += dt; state.infinityGameTime += gdt;
                state.eternityRealTime += dt; state.eternityGameTime += gdt;
                state.crystallizationRealTime = (state.crystallizationRealTime || 0) + dt;
                state.crystallizationGameTime = (state.crystallizationGameTime || 0) + gdt;
            }

            // 高速処理中かどうかの判定に基づいた基準時間の算出
            // Date.now() は 1フレーム内で一定なため、高速処理中は gameTime (開始時からの経過秒) をベースにした仮想ミリ秒を使用
            const virtualNow = state.isProcessingOfflineTime ? (state.startTime + state.totalGameTime * 1000) : now;

            // 自動購入 (50ms/20Hz ループで毎ティック実行し、CM4 0ms や 50ms 自動購入の応答性を最大化)
            if (window.debugSpeed !== 0) {
                const buyQty = (window.uiManager && window.uiManager.buyQuantity) ? window.uiManager.buyQuantity : '1';
                window.gameLogic.runAutobuyers(buyQty, virtualNow);
            }

            // 高速BC検知 (1秒ローリングウィンドウで 3 BC/秒以上を高速BCとみなす)
            const crunchesThisTick = Math.max(0, state.infinityCount - lastCrunchCount);
            lastCrunchCount = state.infinityCount;
            crunchRateCount += crunchesThisTick;
            crunchRateWindowMs += dt * 1000;
            if (crunchRateWindowMs >= 1000) {
                crunchSpeedStatus = (crunchRateCount >= 3) ? 1 : 0;
                crunchRateCount = 0;
                crunchRateWindowMs = 0;
            } else if (crunchesThisTick >= 2) {
                crunchSpeedStatus = 1;
            }

            // 生産ロジック (リセット発生tickでは旧次元の生産混入を防止するためスキップ)
            if (window.resetOccurredThisTick) {
                window.resetOccurredThisTick = false;
            } else {
                window.gameLogic.produce(gdt);
            }
        }

        // マイルストーン監視 (オフライン高速処理中は間引いて CPU 負荷を削減)
        if (!skipMilestones) {
            window.gameLogic.checkMilestones();
        }

        // 状態チェック
        if (crunchSpeedStatus === 0) {
            const currentGain = window.gameLogic.getPrestigeGainLog();
            if (decGt(currentGain, state.maxPrestigeGainLog)) state.maxPrestigeGainLog = currentGain;

            if (state.activeChallenge) {
                const ch = GAME_DATA.challenges.find(c => c.id === state.activeChallenge);
                if (ch) {
                    const goalLog = window.gameLogic.getChallengeGoalLog(ch.id);
                    const currentLvl = (state.challengeLevels && state.challengeLevels[ch.id]) || 0;
                    const maxAllowedLvl = (window.Calc && typeof Calc.getChallengeMaxLevel === 'function')
                        ? Calc.getChallengeMaxLevel(ch)
                        : (ch.maxLevel || ch.goalLogs.length);
                    const elapsed = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
                    if (elapsed >= 200 && decGte(state.pointsLog, goalLog - 1e-12)) {
                        if (!state.challengeLevels) state.challengeLevels = {};
                        const nextLvl = Math.min(maxAllowedLvl, currentLvl + 1);
                        state.challengeLevels[ch.id] = nextLvl;
                        if (!state.challengeMaxLevels) state.challengeMaxLevels = {};
                        const maxLvl = state.challengeMaxLevels[ch.id] || 0;
                        if (state.challengeLevels[ch.id] > maxLvl) { state.challengeMaxLevels[ch.id] = state.challengeLevels[ch.id]; }
                        state.hasUnlockedAutomation = true;
                        if (window.uiManager) {
                            if (uiManager.showToast) uiManager.showToast({ name: `${ch.name} クリア！`, icon: '🏆', desc: `Lv.${currentLvl} -> Lv.${nextLvl}`, effect: '自動化性能が向上しました' });
                            if (uiManager.flashScreen) uiManager.flashScreen();
                        }
                        state.activeChallenge = null;
                        window.gameLogic.applyReset('infinity', true);
                        window.uiManager.updateAutobuyerUI(true); 
                        window.uiManager.updateChallengeUI(true);
                        window.uiManager.update(true);
                    }
                }
            }



            // (旧1e25到達時ブロッキングalertは削除済み)
        }
    };

    setInterval(() => {
        try {
            if (!window.uiManager || !window.gameLogic) return;

            const now = Date.now();
            let dt = (now - state.lastUpdate) / 1000; 
            state.lastUpdate = now;
            if (dt <= 0) return;
            if (dt > 1.0) dt = 1.0; 
            
            let gdt = dt * (window.debugSpeed !== undefined ? window.debugSpeed : 1);
            
            // 通常の1ステップ
            tick(dt, gdt);

            // --- Step 3-3: オフライン高速ループエンジン ---
            if (state.isProcessingOfflineTime && state.storedOfflineTime > 0) {
                // 1フレームあたりのTicks数 (50msループ化に伴いデフォルト50、毎秒1000ティック維持)
                const ticksPerFrame = window.offlineProcessingSpeed || 50;
                const stepSize = 0.1; // 1Tickあたり 100ms 固定
                
                for (let i = 0; i < ticksPerFrame && state.storedOfflineTime > 0; i++) {
                    const isLastStep = (i === ticksPerFrame - 1) || (state.storedOfflineTime <= stepSize);
                    const skipMilestones = !isLastStep && (i % 10 !== 9);
                    tick(stepSize, stepSize, skipMilestones);
                    state.storedOfflineTime -= stepSize;
                }
                
                if (state.storedOfflineTime <= 0) {
                    state.storedOfflineTime = 0;
                    state.isProcessingOfflineTime = false;
                    window.gameLogic.checkMilestones();
                    console.log("Offline processing finished.");
                }
            }

            // オートセーブ (50msループ化に合わせて確率を半分に調整し頻度維持)
            const saveChance = (crunchSpeedStatus === 1 || state.isProcessingOfflineTime) ? 0.005 : 0.05;
            if (Math.random() < saveChance) { 
                if (!window.reportManager || window.reportManager.validateState()) stateManager.saveGame(); 
            }

            // UI更新 (ロジックは 50ms/20Hz、DOM描画は 100ms/10Hz にスロットリングして負荷据え置き)
            uiUpdateAccumulator += dt;
            if (uiUpdateAccumulator >= 0.095) {
                uiUpdateAccumulator = 0;
                window.uiManager.update(false, crunchSpeedStatus || (state.isProcessingOfflineTime ? 1 : 0));
            }

        } catch (e) { 
            console.error("Main Loop Error:", e); 
            if (window.sendReport) window.sendReport("crash", e.message, true); 
        }
    }, 50);

    // バックグラウンド復帰時の時間貯蔵
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && state.offlineSimOnBlur) {
            const now = Date.now();
            const gap = (now - state.lastUpdate) / 1000;
            if (gap > 60) {
                console.log(`Tab active. Stored ${gap.toFixed(1)}s offline time.`);
                // 貯蔵時間に加算 (最大8時間)
                const MAX_STORED = 28800;
                state.storedOfflineTime = Math.min(MAX_STORED, (state.storedOfflineTime || 0) + gap);
                state.hasOfflineTime = true;
                state.lastOfflineSeconds = gap;
                state.lastOfflineSummary = null;
                if (window.uiManager && window.uiManager.showOfflineReport) {
                    uiManager.showOfflineReport();
                }
            }
            state.lastUpdate = now;
        }
    });

    // ニュース更新
    const updateNews = () => {
        if (!window.GAME_DATA || !Array.isArray(GAME_DATA.news) || GAME_DATA.news.length === 0) return;
        const idx = Math.floor(Math.random() * GAME_DATA.news.length);
        const text = GAME_DATA.news[idx];
        if (window.uiManager && typeof uiManager.setCurrentNews === 'function') {
            uiManager.setCurrentNews(idx, text);
        } else {
            const el = document.getElementById('news-ticker-content');
            if (el) el.textContent = text;
        }
        state.newsSeen++;
        state.newsDisplayCount = (state.newsDisplayCount || 0) + 1;
    };
    if (window.uiManager && typeof uiManager.setCurrentNews === 'function' && window.GAME_DATA && Array.isArray(GAME_DATA.news) && GAME_DATA.news.length > 0) {
        uiManager.setCurrentNews(0, GAME_DATA.news[0]);
        state.newsDisplayCount = (state.newsDisplayCount || 0) + 1;
    }
    setInterval(updateNews, 30000);

    console.log("System Ready. Logic & UI Decoupled.");
});
