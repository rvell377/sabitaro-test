/**
 * 超次元・錆び落とし職人・錆太郎 - ui_manager.js
 * Version: 0.1.4 (Phase 2 Optimization)
 */

window.currentTab = "dimensions";

(function(window) {
    const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

    const DEFAULT_TABS_BY_GROUP = {
        operations: 'dimensions',
        crystallization: 'reactor',
        enhancements: 'upgrades',
        automation: 'automation-tab',
        records: 'achievements',
        system: 'options-tab'
    };
    
    let lastAutobuyerHash = "";
    let lastAchievementHash = "";
    let lastChallengeHash = "";
    let lastMilestoneHash = 0;
    let lastUpdateTick = 0;
    const UI_UPDATE_INTERVAL = 33; 
    const VALID_UI_MODES = ['classic', 'horizontal', 'modern', 'mobile'];
    const TAB_LABELS = {
        dimensions: 'Dimensions',
        upgrades: 'Enhancements',
        challenges: 'Challenges',
        'infinity-tab': 'Infinity',
        'automation-tab': 'Automation',
        'eternal-tab': 'Eternity',
        'crystallization-tab': 'Crystallization',
        achievements: 'Achievements',
        stats: 'Stats',
        'help-tab': 'Help',
        'options-tab': 'System',
        'patch-notes-tab': 'Patch Notes'
    };
    const UI_MODE_CONTEXT = {
        classic: {
            title: 'Classic Mode',
            badge: 'Classic',
            desc: 'Original single-column flow.',
            layout: 'Stay with the familiar tab order.'
        },
        horizontal: {
            title: 'Horizontal Tabs Mode',
            badge: 'Horizontal',
            desc: 'Wide navigation with scan-first status cards.',
            layout: 'Use the wide tab ribbon to hop between systems.'
        },
        modern: {
            title: 'Modern Optimized Mode',
            badge: 'Modern',
            desc: 'Dashboard layout with summary and focused work area.',
            layout: 'Sidebar play area plus a denser content panel.'
        },
        mobile: {
            title: 'Mobile Mode',
            badge: 'Mobile',
            desc: 'Denser layout optimized for touch and smaller screens.',
            layout: 'Single column with bottom navigation bar.'
        }
    };
    const DEBUG_STAT_FIELDS = [
        { key: 'version', label: '内部バージョン', unit: 'ver', category: 'システム', desc: 'ゲームシステムの互換バージョン', readonly: true },
        { key: 'totalClicks', label: '総クリック数', unit: '回', category: '基本統計', desc: 'メインオブジェクトをクリックした累計回数', step: 100 },
        { key: 'tickReductionCount', label: 'Tick削減回数', unit: '回', category: '基本統計', desc: '処理速度アップ(Tick)を購入した回数', step: 5 },
        { key: 'newsSeen', label: 'ニュース閲覧数', unit: '本', category: '基本統計', desc: 'ティッカーで流れたニュースを閲覧した数', step: 10 },
        { key: 'newsDisplayCount', label: 'ニュース読み込み回数', unit: '回', category: '基本統計', desc: 'ニュースティッカーに表示された累計回数', step: 10 },
        { key: 'newspaperReadCount', label: '新聞記事閲覧回数', unit: '回', category: '基本統計', desc: '錆太郎日報モーダルを開いた累計回数', step: 10 },
        { key: 'totalRealTime', label: '総実時間', unit: '秒', category: 'プレイ時間', desc: 'ゲーム起動中の実経過秒数', step: 60 },
        { key: 'totalGameTime', label: '総ゲーム時間', unit: '秒', category: 'プレイ時間', desc: 'ゲーム内進行の累計秒数', step: 60 },
        
        { key: 'prestigeCount', label: '現周回 転生回数', unit: '回', category: '転生・無限', desc: '現在の無限周回内で転生した回数', step: 10 },
        { key: 'totalPrestigeCount', label: '生涯 累計転生回数', unit: '回', category: '転生・無限', desc: '全周回を通じた生涯の累計転生回数', step: 10 },
        { key: 'prestigeRealTime', label: '現転生 実時間', unit: '秒', category: '転生・無限', desc: '前回の転生からの実経過秒数', step: 10 },
        { key: 'infinityCount', label: '現周回 無限回数 (Crunch)', unit: '回', category: '転生・無限', desc: '現在の永久周回内でCrunchした回数', step: 10 },
        { key: 'totalInfinityCount', label: '生涯 累計無限回数', unit: '回', category: '転生・無限', desc: '全周回を通じた生涯のCrunch回数', step: 10 },
        { key: 'infinityRealTime', label: '現無限 実時間', unit: '秒', category: '転生・無限', desc: '前回のCrunchからの実経過秒数', step: 10 },
        
        { key: 'eternalCount', label: '永久腐食回数 (Eternity)', unit: '回', category: '永久・結晶化', desc: '永久腐食を実行した累計回数', step: 10 },
        { key: 'crystallizationCount', label: '結晶化回数 (Crystallize)', unit: '回', category: '永久・結晶化', desc: '現在の結晶化回数', step: 10 },
        { key: 'totalCrystallizationCount', label: '生涯 累計結晶化回数', unit: '回', category: '永久・結晶化', desc: '全周回を通じた生涯の累計結晶化回数', step: 10 },
        { key: 'crystallizationRealTime', label: '現結晶化 実時間', unit: '秒', category: '永久・結晶化', desc: '前回の結晶化からの実経過秒数', step: 10 },
        { key: 'crystallizationGameTime', label: '現結晶化 ゲーム時間', unit: '秒', category: '永久・結晶化', desc: '前回の結晶化からのゲーム内経過秒数', step: 10 },
        { key: 'crystalReactorBlowouts', label: 'リアクター暴走回数', unit: '回', category: '永久・結晶化', desc: '結晶炉が暴走停止した回数', step: 10 },
        { key: 'reactorSupersaturation', label: 'リアクター過飽和度', unit: '%', category: '永久・結晶化', desc: '結晶核形成の過飽和度 (0〜200%)', step: 5 }
    ];
    let lastAppliedUIMode = "";
    let lastDebugMode = null;
    let lastDebugWindowVisible = null;

    const toastQueue = [];
    let isToastShowing = false;


    // Phase C (v0.1.6.10): Extensible Reset Visual Transformation Config Table
    const RESET_TRANSFORM_CONFIG = {
        prestige: {
            src: 'images/錆太郎_smile2.png',
            className: 'sabitaro-transform-prestige',
            duration: 1000
        },
        infinity: {
            src: 'images/錆太郎_bikkuri2.png',
            className: 'sabitaro-transform-infinity',
            duration: 1000
        },
        crystallization: {
            src: 'images/錆太郎_bikkuri.png',
            secondSrc: 'images/錆太郎_シルエット.png',
            secondDelay: 450,
            className: 'sabitaro-transform-crystallization',
            duration: 1050
        },
        eternity: {
            src: 'images/錆太郎_iei.png',
            className: 'sabitaro-transform-eternity',
            duration: 1000
        }
    };

    const ALL_RESET_TRANSFORM_CLASSES = [
        'sabitaro-transform-active',
        'sabitaro-transform-prestige',
        'sabitaro-transform-infinity',
        'sabitaro-transform-crystallization',
        'sabitaro-transform-eternity'
    ];

    const uiManager = {
        elements: {},
        DEBUG_STAT_FIELDS: DEBUG_STAT_FIELDS,
        RESET_TRANSFORM_CONFIG: RESET_TRANSFORM_CONFIG,
        currentNewsIndex: 0,
        currentNewsText: '',
        _resetTransformTimer: null,
        _resetTransformMidTimer: null,
        _resetTransformOrigSrc: null,
        buyQuantity: '1',
        lastActiveTabByGroup: {
            operations: 'dimensions',
            crystallization: 'crystallization-tab',
            enhancements: 'upgrades',
            automation: 'automation-tab',
            records: 'achievements',
            system: 'options-tab'
        },
        mobileSubNavToggledOut: false,

        init: function() {
            try {
                const getEl = (id) => document.getElementById(id);
                this.elements = {
                    pointDisplay: getEl('point-count'),
                    rpsDisplay: getEl('rps-count'),
                    dimensionList: getEl('dimension-list'),
                    upgradeList: getEl('upgrade-list'),
                    infUpgradeList: getEl('infinity-upgrade-list'),
                    etUpgradeList: getEl('eternal-upgrade-list'),
                    achievementList: getEl('achievement-list'),
                    statContainer: getEl('stat-container'),
                    metalObject: getEl('rust-click-btn') || getEl('metal-object'),
                    layerSmile: getEl('sabitaro-smile'),
                    layerUnhappy: getEl('sabitaro-unhappy'),
                    layerBikkuri: getEl('sabitaro-bikkuri'),
                    tickBtn: getEl('tick-btn'),
                    prestigeBtn: getEl('prestige-btn'),
                    prestigeGain: getEl('prestige-gain'),
                    prestigeArea: getEl('prestige-area'),
                    prestigePoints: getEl('prestige-points'),
                    prestigeMult: getEl('prestige-multiplier'),
                    rustPointsTiny: getEl('rust-points-tiny'),
                    prestigePointsTiny: getEl('prestige-points-tiny'),
                    infinityArea: getEl('infinity-area'),
                    infinityPoints: getEl('infinity-points'),
                    infinityPointsIps: getEl('infinity-points-ips'),
                    infinityPointsTiny: getEl('infinity-points-tiny'),
                    crystalPointsTiny: getEl('crystal-points-tiny'),
                    infinityBtn: getEl('infinity-btn'),
                    infinityGain: getEl('infinity-gain'),
                    tabBtnInfinity: getEl('tab-btn-infinity'),
                    tabBtnEternal: getEl('tab-btn-eternal'),
                    tabBtnAutomation: getEl('tab-btn-automation'),
                    tabBtnChallenges: getEl('tab-btn-challenges'),
                    modeContextPanel: getEl('mode-context-panel'),
                    uiModeTitle: getEl('ui-mode-title'),
                    uiModeBadge: getEl('ui-mode-badge'),
                    uiModeDesc: getEl('ui-mode-desc'),
                    uiFocusLabel: getEl('ui-focus-label'),
                    uiFocusValue: getEl('ui-focus-value'),
                    uiGoalLabel: getEl('ui-goal-label'),
                    uiGoalValue: getEl('ui-goal-value'),
                    uiStatusLabel: getEl('ui-status-label'),
                    uiStatusValue: getEl('ui-status-value'),
                    uiLayoutLabel: getEl('ui-layout-label'),
                    uiLayoutValue: getEl('ui-layout-value'),
                    breakInfinityBtn: getEl('break-infinity-btn'),
                    brokenStatus: getEl('broken-infinity-status'),
                    sacrificeContainer: getEl('sacrifice-container'),
                    sacrificeBtn: getEl('sacrifice-btn'),
                    sacrificeMult: getEl('sacrifice-mult-display'),
                    challengeInfo: getEl('active-challenge-info'),
                    challengeName: getEl('current-challenge-name'),
                    exitChallengeBtn: getEl('exit-challenge-btn'),
                    autobuyerList: getEl('autobuyer-list'),
                    challengeList: getEl('challenge-list'),
                    eternityBtn: getEl('eternity-btn'),
                    eternityGain: getEl('eternity-gain'),
                    eternityArea: getEl('eternity-area-btn'),
                    crystResetBtn: getEl('cryst-reset-btn'),
                    crystResetAreaBtn: getEl('crystallization-area-btn'),
                    crystResetCpGain: getEl('cryst-reset-cp-gain'),
                    crystResetCrystallonGain: getEl('cryst-reset-crystallon-gain'),
                    eternityPoints: getEl('eternity-points'),
                    eternityPointsTiny: getEl('eternity-points-tiny'),
                    breakEternityBtn: getEl('break-eternity-btn'),
                    // 新規追加要素 (安全な更新用)
                    prestigeLabel: getEl('prestige-label'),
                    prestigeGain: getEl('prestige-gain'),
                    prestigeGainArea: getEl('prestige-gain-area'),
                    infinityLabel: getEl('infinity-label'),
                    infinityGain: getEl('infinity-gain'),
                    infinityGainArea: getEl('infinity-gain-area'),
                    infinityIps: getEl('infinity-ips-display'),
                    eternityLabel: getEl('eternity-label'),
                    eternityGainArea: getEl('eternity-gain-area'),
                    sacrificeLabel: getEl('sacrifice-label'),
                    sacrificeMult: getEl('sacrifice-mult-display'),
                    sacrificeMultArea: getEl('sacrifice-mult-area'),
                    devNotes: getEl('dev-notes'),
                    reportCategory: getEl('report-category'),
                    reportDesc: getEl('report-description'),
                    generateReportBtn: getEl('generate-report-btn'),
                    reportStatus: getEl('report-status'),
                    debugModeStatus: getEl('debug-mode-status'),
                    debugStatEditor: getEl('debug-stat-editor'),
                    debugStatApplyBtn: getEl('debug-stat-apply-btn'),
                    debugStatRefreshBtn: getEl('debug-stat-refresh-btn'),
                    debugDisableBtn: getEl('debug-disable-btn'),
                    exportSaveBtn: getEl('export-save-btn'),
                    importSaveBtn: getEl('import-save-btn'),
                    hardResetBtn: getEl('hard-reset-btn'),
                    toggleBgSimBtn: getEl('toggle-bg-sim-btn'),
                    toggleSidePanelBtn: getEl('toggle-side-panel-btn'),
                    toggleBgmBtn: getEl('toggle-bgm-btn'),
                    bgmSettingsRow: getEl('bgm-settings-row'),
                    bgmVolumeRow: getEl('bgm-volume-row'),
                    bgmVolumeSlider: getEl('bgm-volume-slider'),
                    bgmVolumeValue: getEl('bgm-volume-value'),
                    bgmPlayerRow: getEl('bgm-player-row'),
                    bgmNowPlaying: getEl('bgm-now-playing'),
                    bgmSelect: getEl('bgm-select'),
                    bgmNextBtn: getEl('bgm-next-btn'),
                    toggleSoundBtn: getEl('toggle-sound-btn'),
                    soundSettingsRow: getEl('sound-settings-row'),
                    seVolumeRow: getEl('se-volume-row'),
                    seVolumeSlider: getEl('se-volume-slider'),
                    seVolumeValue: getEl('se-volume-value'),
                    toggleAutoSoundBtn: getEl('toggle-auto-sound-btn'),
                    autoSoundSettingsRow: getEl('auto-sound-settings-row'),
                    toggleResetTransformBtn: getEl('toggle-reset-transform-btn'),
                    toggleHoldConfirmBtn: getEl('toggle-hold-confirm-btn'),
                    newsTicker: getEl('news-ticker'),
                    newsTickerContent: getEl('news-ticker-content'),
                    modalNewsArticle: getEl('modal-news-article'),
                    closeNewsArticleBtn: getEl('close-news-article-btn'),
                    closeNewsArticleFooterBtn: getEl('close-news-article-footer-btn'),
                    debugSpeedStatus: getEl('debug-speed-status'),
                    debugSpeedInput: getEl('debug-speed-input'),
                    debugSpeedApplyBtn: getEl('debug-speed-apply-btn'),
                    offlineModal: getEl('offline-modal'),
                    offlineTimeText: getEl('offline-time-text'),
                    offlinePointsText: getEl('offline-points-text'),
                    offlineSummaryContainer: getEl('offline-summary-container'),
                    speedupOfflineBtn: getEl('offline-speedup-btn'),
                    skipOfflineBtn: getEl('offline-skip-btn'),
                    closeOfflineBtn: getEl('close-offline-btn'),
                    toastContainer: getEl('toast-container'),
                    // v0.1.4 New Elements
                    resourceFocusContainer: getEl('resource-focus-container'),
                    resourceUnit: getEl('resource-unit'),
                    dynamicStatusLine: getEl('dynamic-status-line'),
                    mainClickerContainer: getEl('main-clicker-container'),
                    dashboardSlot: getEl('dashboard-slot'),
                    historyContainer: getEl('history-container'),
                    milestoneList: getEl('milestone-list'),
                    tabBtnMilestones: getEl('tab-btn-milestones'),
                    permanentSidebar: getEl('permanent-sidebar'),
                    storedTimeTiny: getEl('stored-time-tiny'),
                    mobileSubNavContainer: getEl('mobile-sub-nav-container'),
                    tabBtnCrystallization: getEl('tab-btn-crystallization'),
                    tabGroupCrystallization: getEl('tab-group-crystallization'),
                    mobileNavBtnCrystallization: getEl('mobile-nav-btn-crystallization'),
                    tabGroupAutomation: getEl('tab-group-automation'),
                    mobileNavBtnAutomation: getEl('mobile-nav-btn-automation'),
                    offlineNoteText: getEl('offline-note-text'),
                    crystallizationTab: getEl('crystallization-tab'),
                    
                    // Crystallization Reactor Elements
                    reactorTempSlider: getEl('reactor-temp-slider'),
                    reactorHumSlider: getEl('reactor-hum-slider'),
                    reactorPhSlider: getEl('reactor-ph-slider'),
                    reactorAerationSlider: getEl('reactor-aeration-slider'),
                    reactorTempVal: getEl('reactor-temp-val'),
                    reactorHumVal: getEl('reactor-hum-val'),
                    reactorPhVal: getEl('reactor-ph-val'),
                    reactorAerationVal: getEl('reactor-aeration-val'),
                    reactorRawCrystallon: getEl('reactor-raw-crystallon'),
                    massGoethite: getEl('crystal-mass-goethite'),
                    massHematite: getEl('crystal-mass-hematite'),
                    massMagnetite: getEl('crystal-mass-magnetite'),
                    massAkaganeite: getEl('crystal-mass-akaganeite'),
                    fitGoethite: getEl('crystal-fitness-goethite'),
                    fitHematite: getEl('crystal-fitness-hematite'),
                    fitMagnetite: getEl('crystal-fitness-magnetite'),
                    barGoethite: getEl('crystal-bar-goethite'),
                    barHematite: getEl('crystal-bar-hematite'),
                    barMagnetite: getEl('crystal-bar-magnetite'),
                    ternaryCanvas: getEl('ternary-plot-canvas'),
                    reactorLiquidTank: getEl('reactor-liquid-tank'),
                    
                    // Crystal Resonance Elements
                    crystalHarmonyIndex: getEl('crystal-harmony-index'),
                    crystalHarmonicEnergy: getEl('crystal-harmonic-energy'),
                    crystalHeGainRate: getEl('crystal-he-gain-rate'),
                    resonanceBtnNeedle: getEl('resonance-btn-needle'),
                    resonanceBtnPlate: getEl('resonance-btn-plate'),
                    resonanceBtnOcta: getEl('resonance-btn-octa'),
                    resonanceBtnSymphony: getEl('resonance-btn-symphony'),
                    resonanceBonusNeedle: getEl('resonance-bonus-needle'),
                    resonanceBonusPlate: getEl('resonance-bonus-plate'),
                    resonanceBonusOcta: getEl('resonance-bonus-octa'),
                    resonanceBonusSymphony: getEl('resonance-bonus-symphony'),

                    // Step 3: Hydrothermal Overclock & Vent Valve Elements
                    reactorPressureVal: getEl('reactor-pressure-val'),
                    reactorPressureStatus: getEl('reactor-pressure-status'),
                    reactorPressureBar: getEl('reactor-pressure-bar'),
                    reactorOverclockBadge: getEl('reactor-overclock-badge'),
                    reactorOverclockText: getEl('reactor-overclock-text'),
                    reactorVentBtn: getEl('reactor-vent-btn'),
                    reactorVentLabel: getEl('reactor-vent-label'),
                    reactorSteamBoostBadge: getEl('reactor-steam-boost-badge'),
                    reactorSteamBoostTimer: getEl('reactor-steam-boost-timer'),

                    // Step 4: Ostwald Warm-Bath Ripening & Seed Bedrock Elements
                    reactorOstwaldSeedPanel: getEl('reactor-ostwald-seed-panel'),
                    reactorRipeningBadge: getEl('reactor-ripening-badge'),
                    reactorRipeningText: getEl('reactor-ripening-text'),
                    reactorRipeningConditionBadge: getEl('reactor-ripening-condition-badge'),
                    reactorRipeningIndicator: getEl('reactor-ripening-indicator'),
                    reactorRipeningIndicatorText: getEl('reactor-ripening-indicator-text'),
                    reactorRipeningToggleBtn: getEl('reactor-ripening-toggle-btn'),
                    reactorRipeningToggleLabel: getEl('reactor-ripening-toggle-label'),
                    seedGoethiteVal: getEl('seed-goethite-val'),
                    seedHematiteVal: getEl('seed-hematite-val'),
                    seedMagnetiteVal: getEl('seed-magnetite-val'),
                    seedGrowthMultVal: getEl('seed-growth-mult-val'),
                    seedInitialMassVal: getEl('seed-initial-mass-val'),
                    reactorSeedImprintBtn: getEl('reactor-seed-imprint-btn'),
                    reactorSeedImprintLabel: getEl('reactor-seed-imprint-label'),
                    reactorAutoTuneContainer: getEl('reactor-auto-tune-container'),
                    btnAutoTuneGoethite: getEl('btn-auto-tune-goethite'),
                    btnAutoTuneHematite: getEl('btn-auto-tune-hematite'),
                    btnAutoTuneMagnetite: getEl('btn-auto-tune-magnetite'),
                    // Phase 3: Crystallization Tutorial & Guide Elements
                    crystallizationTutorialModal: getEl('crystallization-tutorial-modal'),
                    btnOpenCrystTutorial: getEl('btn-open-cryst-tutorial'),
                    closeCrystTutorialBtn: getEl('close-cryst-tutorial-btn'),
                    crystTutorialPrevBtn: getEl('cryst-tutorial-prev-btn'),
                    crystTutorialNextBtn: getEl('cryst-tutorial-next-btn'),
                    crystTutorialFinishBtn: getEl('cryst-tutorial-finish-btn'),
                    crystTutorialPageIndicator: getEl('cryst-tutorial-page-indicator'),
                    debugResourceEditor: getEl('debug-resource-editor'),
                    // Phase 1: Onboarding & Communication System (Major Update & Changelog)
                    majorUpdatePopupModal: getEl('major-update-popup-modal'),
                    closeMajorUpdatePopupBtn: getEl('close-major-update-popup-btn'),
                    updatePopupPlayBtn: getEl('update-popup-play-btn'),
                    updatePopupViewChangelogBtn: getEl('update-popup-view-changelog-btn'),
                    updatePopupHighlightsList: getEl('update-popup-highlights-list'),
                    changelogModal: getEl('changelog-modal'),
                    closeChangelogModalBtn: getEl('close-changelog-modal-btn'),
                    closeChangelogFooterBtn: getEl('close-changelog-footer-btn'),
                    changelogAccordionContainer: getEl('changelog-accordion-container'),
                    openChangelogBtn: getEl('open-changelog-btn'),
                    headerVersionDisplay: getEl('header-version-display'),
                    // Phase 2: Dynamic Apprenticeship Guide Tutorial
                    tutorialGuideContainer: getEl('tutorial-guide-container'),
                    tutorialGuideBubble: getEl('tutorial-guide-bubble'),
                    tutorialGuideTitle: getEl('tutorial-guide-title'),
                    tutorialGuideText: getEl('tutorial-guide-text'),
                    tutorialGuideStepIndicator: getEl('tutorial-guide-step-indicator'),
                    tutorialSkipBtn: getEl('tutorial-skip-btn'),
                    tutorialActionBtn: getEl('tutorial-action-btn'),
                    toggleTutorialGuideBtn: getEl('toggle-tutorial-guide-btn'),
                    restartTutorialGuideBtn: getEl('restart-tutorial-guide-btn')
                };

                    this.generateElements();
                    this.generateHelp();
                    this.generateDebugStatEditor();
                    this.generateDebugResourceEditor();
                    this.setupTabNavigation(); // 新しいタブシステムのセットアップ
                    this.setupFocusNavigation(); // リソース・フォーカスのセットアップ
                    this.setupEventListeners();
                    this.setupFloatingDebugWindow();

                    // Auto switch to mobile UI on load if screen is small and user hasn't explicitly set mode (Phase 3)
                    if (!state.hasExplicitlySetUiMode) {
                        if (window.innerWidth <= 600) {
                            state.uiMode = 'mobile';
                        }
                    }

                    this.applyUIMode();
                    this.switchTab(currentTab); // 起動時のタブ属性と親グループを確定させる
                    this.updateDebugVisibility(true);
                    this.update(true);
                    this.syncFixedHeaderHeight();

                    // Dynamic fixed-header height sync (prevents mobile/desktop top overlap)
                    const fixedHeader = document.querySelector('.fixed-header');
                    if (fixedHeader && typeof ResizeObserver !== 'undefined' && !this._headerResizeObserver) {
                        this._headerResizeObserver = new ResizeObserver(() => {
                            this.syncFixedHeaderHeight();
                        });
                        this._headerResizeObserver.observe(fixedHeader);
                    }
                    if (!this._headerResizeListenerBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
                        this._headerResizeListenerBound = true;
                        window.addEventListener('resize', () => {
                            this.syncFixedHeaderHeight();
                        });
                    }

                    // Phase 1: Check Major Update Popup
                    this.checkMajorUpdatePopup();

                console.log("UI: Initialization complete.");
            } catch (e) {
                console.error("UI: Init Error", e);
            }
        },

        setupTabNavigation: function() {
            const self = this;
            
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();

                    const parentGroup = btn.closest('.tab-group');
                    const groupName = parentGroup ? parentGroup.getAttribute('data-group') : null;

                    // ロックされたタブへのアクセスガード
                    if (btn.classList.contains('locked')) {
                        if (window.SoundManager) SoundManager.play('click');
                        alert("このサブタブは現在ロックされています。");
                        return;
                    }

                    const isAlreadyActiveGroup = parentGroup && parentGroup.classList.contains('active-group');

                    // メインカテゴリボタンをクリックした場合の処理
                    if (btn.classList.contains('main-group-btn') && groupName) {
                        if (isAlreadyActiveGroup) {
                            // 【二度連続クリック（既にアクティブ）】-> デフォルトの最初のサブタブへ初期化
                            const defaultTab = DEFAULT_TABS_BY_GROUP[groupName];
                            if (groupName === 'crystallization') {
                                state.crystallizationSubTab = 'reactor';
                                self.switchTab('crystallization-tab');
                                self.switchCrystSubTab('reactor');
                            } else {
                                self.switchTab(defaultTab);
                            }
                        } else {
                            // 【別カテゴリからの切り替え】-> 前回最後に開いていたサブタブを復元
                            if (groupName === 'crystallization') {
                                const activeSub = state.crystallizationSubTab || 'reactor';
                                self.switchTab('crystallization-tab');
                                self.switchCrystSubTab(activeSub);
                            } else {
                                const lastActive = self.lastActiveTabByGroup[groupName] || DEFAULT_TABS_BY_GROUP[groupName];
                                self.switchTab(lastActive);
                            }
                        }
                        return;
                    }

                    // 通常のサブタブボタンをクリックした場合の処理
                    const targetTab = btn.getAttribute('data-tab');
                    if (!targetTab) return;

                    const subTab = btn.getAttribute('data-cryst-tab');
                    if (subTab) {
                        state.crystallizationSubTab = subTab;
                    }

                    if (window.SoundManager) SoundManager.play('click');
                    self.switchTab(targetTab);
                    
                    // サブタブをクリックした場合、その値を lastActiveTabByGroup に即時保存する
                    if (groupName && groupName !== 'crystallization') {
                        self.lastActiveTabByGroup[groupName] = targetTab;
                    }
                    saveGame();
                };
            });
        },

        switchTab: function(tabId) {
            currentTab = tabId;
            // コンテンツの切り替え
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.toggle('active', content.id === tabId);
            });
            // ボタンのアクティブ状態の更新
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
            });

            // 親グループの自動検知とマーク（v0.1.4 仕上げ）
            const activeBtn = document.querySelector(`.tab-btn:not(.main-group-btn)[data-tab="${tabId}"]`) || document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
            let activeGroup = '';
            if (activeBtn) {
                const group = activeBtn.closest('.tab-group');
                document.querySelectorAll('.tab-group').forEach(g => g.classList.remove('active-group'));
                if (group) {
                    group.classList.add('active-group');
                    activeGroup = group.getAttribute('data-group');
                    if (activeGroup && activeGroup !== 'crystallization' && !activeBtn.classList.contains('main-group-btn')) {
                        this.lastActiveTabByGroup[activeGroup] = tabId;
                    }
                }
            }

            // モバイルナビボタンのアクティブ状態の更新
            document.querySelectorAll('#mobile-bottom-nav .mobile-nav-btn').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-group') === activeGroup);
            });

            // コンテナにアクティブタブ属性を付与（CSSでの表示制御用）
            if (this.elements.mainClickerContainer) {
                this.elements.mainClickerContainer.setAttribute('data-active-tab', tabId);
            }
            document.body.setAttribute('data-active-tab', tabId);
            
            if (tabId === 'patch-notes-tab') {
                this.renderPatchNotes();
            }
            if (tabId === 'crystallization-tab') {
                this.switchCrystSubTab(state.crystallizationSubTab || 'reactor');
                if (!state.hasSeenCrystallizationTutorial) {
                    this.showCrystallizationTutorial();
                }
            }

            this.update(true);
        },

        switchCrystSubTab: function(subTabId) {
            const activeSubTab = subTabId || state.crystallizationSubTab || 'reactor';
            state.crystallizationSubTab = activeSubTab;
            
            document.querySelectorAll('.tab-btn[data-cryst-tab]').forEach(btn => {
                const isTarget = btn.getAttribute('data-cryst-tab') === activeSubTab;
                btn.classList.toggle('active', isTarget);
            });
            
            document.querySelectorAll('.cryst-subtab-content').forEach(content => {
                const targetId = `cryst-subtab-${activeSubTab}`;
                if (content.id === targetId) {
                    content.style.display = 'block';
                    content.offsetHeight; // force reflow
                    content.classList.add('active');
                } else {
                    content.style.display = 'none';
                    content.classList.remove('active');
                }
            });
        },

        setupFocusNavigation: function() {
            if (!this.elements.resourceFocusContainer) return;
            const self = this;
            this.elements.resourceFocusContainer.onclick = () => {
                // 0:Rust -> 1:IP -> 2:CP -> 0:Rust...
                // 進行度に応じてロック（未解放なら飛ばす）
                const isInfUnlocked = (state.infinityCount > 0 || decGte(state.infinityPointsLog, 0) || (state.crystallizationCount || 0) > 0);
                const isCrystUnlocked = ((state.crystallizationCount || 0) > 0 || (state.crystalPoints || 0) > 0 || decGte(state.pointsLog, 924.75));

                let nextLayer = (state.uiFocusLayer + 1) % 3;
                if (nextLayer === 1 && !isInfUnlocked) {
                    nextLayer = isCrystUnlocked ? 2 : 0;
                }
                if (nextLayer === 2 && !isCrystUnlocked) {
                    nextLayer = 0;
                }
                
                state.uiFocusLayer = nextLayer;
                if (window.SoundManager) SoundManager.play('click');
                self.applyThemeColor();
                self.update(true);
            };
            this.applyThemeColor(); // 初期化
        },

        applyThemeColor: function() {
            const colors = {
                0: { main: '#f1c40f', bg: 'rgba(241, 196, 15, 0.08)', glow: 'rgba(241, 196, 15, 0.3)' }, // Rust
                1: { main: '#00d2ff', bg: 'rgba(0, 210, 255, 0.08)', glow: 'rgba(0, 210, 255, 0.3)' }, // Infinity (IP)
                2: { main: '#a26bfd', bg: 'rgba(162, 107, 253, 0.08)', glow: 'rgba(162, 107, 253, 0.3)' }  // Crystallization (CP)
            };
            const theme = colors[state.uiFocusLayer] || colors[0];
            document.documentElement.style.setProperty('--theme-color', theme.main);
            document.documentElement.style.setProperty('--theme-bg', theme.bg);
            document.documentElement.style.setProperty('--theme-glow', theme.glow);
        },

        normalizeUIMode: function(mode) {
            const normalized = String(mode || '').toLowerCase();
            return VALID_UI_MODES.includes(normalized) ? normalized : 'classic';
        },

        syncFixedHeaderHeight: function() {
            const header = document.querySelector('.fixed-header');
            if (!header || typeof header.getBoundingClientRect !== 'function') return;
            const rect = header.getBoundingClientRect();
            const h = rect && rect.height ? Math.ceil(rect.height) : 0;
            if (h > 0 && document.documentElement && document.documentElement.style) {
                document.documentElement.style.setProperty('--fixed-header-height', `${h}px`);
            }
        },

        applyUIMode: function(force = false) {
            const mode = this.normalizeUIMode(state.uiMode);
            if (state.uiMode !== mode) state.uiMode = mode;
            
            // 常時監視パネルの表示クラス制御
            const isModern = mode === 'modern';
            document.body.classList.toggle('side-panel-on', isModern && !!state.showSidePanel);

            // Toggle display of #mobile-bottom-nav depending on whether state.uiMode === 'mobile'
            const mobileNav = document.getElementById('mobile-bottom-nav');
            if (mobileNav) {
                mobileNav.style.display = (mode === 'mobile') ? 'flex' : 'none';
            }

            if (!force && lastAppliedUIMode === mode) {
                this.syncFixedHeaderHeight();
                return;
            }
            lastAppliedUIMode = mode;
            document.body.classList.remove('ui-mode-classic', 'ui-mode-horizontal', 'ui-mode-modern', 'ui-mode-mobile');
            document.body.classList.add(`ui-mode-${mode}`);
            document.body.classList.toggle('ui-mode-mobile', mode === 'mobile');
            document.querySelectorAll('.ui-mode-btn').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-ui-mode') === mode);
            });
            this.syncFixedHeaderHeight();
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => this.syncFixedHeaderHeight());
            }
        },

        updateDebugVisibility: function(force = false) {
            const isDebug = !!state.debugMode;
            const isWindowVisible = isDebug && (state.debugWindowVisible !== false);
            if (!force && lastDebugMode === isDebug && lastDebugWindowVisible === isWindowVisible) return;
            lastDebugMode = isDebug;
            lastDebugWindowVisible = isWindowVisible;

            const win = document.getElementById('debug-floating-window');
            if (win) {
                win.classList.toggle('hidden', !isWindowVisible);
            }

            document.querySelectorAll('.dev-only').forEach(el => {
                if (el.id !== 'debug-floating-window') {
                    el.classList.toggle('hidden', !isDebug);
                }
            });

            if (this.elements.debugModeStatus) {
                this.elements.debugModeStatus.textContent = isDebug ? '開発者モード有効' : '開発者モード無効';
                this.elements.debugModeStatus.classList.toggle('active', isDebug);
            }
            if (this.elements.devNotes) {
                this.elements.devNotes.value = state.devNotes || '';
            }
            // 重要: force が true の場合のみ同期を行う（入力中の上書きを防止）
            if (isDebug && force) {
                this.syncDebugStatEditor();
                if (typeof this.syncDebugResourceInputs === 'function') {
                    this.syncDebugResourceInputs();
                }
            }
        },

        switchUIMode: function(mode) {
            const nextMode = this.normalizeUIMode(mode);
            state.uiMode = nextMode;
            state.hasExplicitlySetUiMode = true; // Mark that user chose this mode explicitly (Phase 3)
            this.applyUIMode(true);
            this.update(true);
            if (window.stateManager && typeof stateManager.saveGame === 'function') {
                stateManager.saveGame();
            }
            return nextMode;
        },

        getUnlockedAutobuyerKeys: function() {
            const keys = [];
            const isPostBC = window.gameLogic && typeof window.gameLogic.isPostBC === 'function' && window.gameLogic.isPostBC();
            const hasEcho2 = state.eternalUpgrades && state.eternalUpgrades.includes('inf_echo_2');
            const chLvl = state.challengeLevels || {};

            // 自動クリック (実際に自動クリック源がある時のみ)
            const rawAutoClickRate = (window.Calc && typeof Calc.getRawAutoClickRate === 'function') ? Calc.getRawAutoClickRate() : 0;
            if (rawAutoClickRate > 0) keys.push('autoClick');

            // 通常強化 自動購入 (inf_auto_upg 所持時のみ)
            if (state.infinityUpgrades && state.infinityUpgrades.includes('inf_auto_upg')) keys.push('normalUpgrades');

            // ∞強化 自動購入 (限界突破済み または CM7所持時のみ)
            if (state.isInfinityBroken || (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_7'))) keys.push('infUpgrades');

            // D1 (IC4)
            if ((isPostBC && (chLvl[4] || 0) >= 1) || hasEcho2) keys.push('d1');
            // D2 (IC3)
            if ((isPostBC && (chLvl[3] || 0) >= 1) || hasEcho2) keys.push('d2');
            // D3-D8 (IC9)
            if ((isPostBC && (chLvl[9] || 0) >= 1) || hasEcho2) keys.push('d3', 'd4', 'd5', 'd6', 'd7', 'd8');
            // Tick (IC1)
            if ((isPostBC && (chLvl[1] || 0) >= 1) || hasEcho2) keys.push('tick');
            // Crunch (IC6 or et_auto_inf)
            if ((isPostBC && (chLvl[6] || 0) >= 1) || (state.eternalUpgrades && state.eternalUpgrades.includes('et_auto_inf'))) keys.push('crunch');
            // Prestige (inf_mile_10)
            if (state.infinityMilestones && state.infinityMilestones.includes('inf_mile_10')) keys.push('prestige');
            // Sacrifice (IC8 Lv.5 reward)
            if (window.gameLogic && typeof window.gameLogic.getChallengeReward === 'function') {
                if (window.gameLogic.getChallengeReward(8) === 'auto') keys.push('sacrifice');
            }
            return keys;
        },

        getActiveAutobuyerCount: function() {
            if (!state.autobuyers) return 0;
            const unlocked = this.getUnlockedAutobuyerKeys();
            return unlocked.filter(key => {
                if (key === 'autoClick' || key === 'normalUpgrades') return state.autobuyers[key] !== false;
                return state.autobuyers[key] === true;
            }).length;
        },

        getUnlockedAutobuyerCount: function() {
            return this.getUnlockedAutobuyerKeys().length;
        },

        updateModeContext: function() {
            const mode = this.normalizeUIMode(state.uiMode);
            const modeMeta = UI_MODE_CONTEXT[mode] || UI_MODE_CONTEXT.classic;
            const activeTabLabel = TAB_LABELS[currentTab] || 'Dimensions';
            const activeChallenge = state.activeChallenge
                ? GAME_DATA.challenges.find(ch => ch.id === state.activeChallenge)
                : null;
            
            // 統合目標解析エンジンから最新データを取得
            const goalInfo = gameLogic.getNextGoalInfo();

            let goalLabel = 'Next Goal';
            let goalValue = 'Build more rust output';
            let statusLabel = 'Status';
            const notationLabel = state.notation === 'JapaneseKegon' ? '和数・華厳経' : state.notation;
            let statusValue = `Buy ${String(this.buyQuantity).toUpperCase()} / ${notationLabel}`;
            let focusValue = activeTabLabel;

            if (activeChallenge) {
                focusValue = `${activeTabLabel} / ${activeChallenge.name}`;
                statusLabel = 'Challenge';
                statusValue = 'Challenge run active';
            } else if (mode === 'modern') {
                statusLabel = 'Automation';
                statusValue = `${this.getActiveAutobuyerCount()} auto toggles active`;
            }

            // 解析エンジンの結果をヘッダーに反映
            if (goalInfo) {
                goalLabel = goalInfo.targetName || 'Goal';
                goalValue = `${goalInfo.name} (${goalInfo.progress.toFixed(1)}%)`;
                
                // 目標のテーマカラーをヘッダーのアクセントに反映させる（オプション）
                if (this.elements.uiGoalValue) {
                    this.elements.uiGoalValue.style.color = goalInfo.themeColor;
                }
            }

            if (this.elements.uiModeTitle) this.elements.uiModeTitle.textContent = modeMeta.title;
            if (this.elements.uiModeBadge) this.elements.uiModeBadge.textContent = modeMeta.badge;
            if (this.elements.uiModeDesc) this.elements.uiModeDesc.textContent = modeMeta.desc;
            if (this.elements.uiFocusLabel) this.elements.uiFocusLabel.textContent = 'Focus';
            if (this.elements.uiFocusValue) this.elements.uiFocusValue.textContent = focusValue;
            if (this.elements.uiGoalLabel) this.elements.uiGoalLabel.textContent = goalLabel;
            if (this.elements.uiGoalValue) this.elements.uiGoalValue.textContent = goalValue;
            if (this.elements.uiStatusLabel) this.elements.uiStatusLabel.textContent = statusLabel;
            if (this.elements.uiStatusValue) this.elements.uiStatusValue.textContent = statusValue;
            if (this.elements.uiLayoutLabel) this.elements.uiLayoutLabel.textContent = 'Layout Hint';
            if (this.elements.uiLayoutValue) this.elements.uiLayoutValue.textContent = modeMeta.layout;
        },

        generateDebugStatEditor: function() {
            if (!this.elements.debugStatEditor) return;
            
            // カテゴリごとにグループ化
            const categories = {};
            DEBUG_STAT_FIELDS.forEach(f => {
                const cat = f.category || 'その他';
                if (!categories[cat]) categories[cat] = [];
                categories[cat].push(f);
            });

            // 統計エディタ部分
            let html = `<div style="margin-bottom: 20px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid var(--color-primary); padding-bottom:4px;">
                    <h5 style="color:var(--color-primary); margin:0;">📈 統計データ操作 (詳細ラベル・単位付き)</h5>
                    <button class="debug-btn" onclick="uiManager.syncDebugStatEditor()" style="font-size:0.75rem; padding:2px 8px;">🔄 最新値同期</button>
                </div>`;

            for (const [catName, fields] of Object.entries(categories)) {
                html += `
                <div style="margin-bottom: 14px; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; padding: 10px;">
                    <div style="font-size: 0.8rem; font-weight: bold; color: #00d5ff; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;">📁 ${catName}</div>
                    ${fields.map(field => `
                        <div class="debug-stat-row" style="display: flex; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.04);">
                            <div class="debug-stat-label-wrap" style="flex: 1; min-width: 180px; padding-right: 10px;">
                                <div style="display: flex; align-items: center; gap: 6px;">
                                    <span style="font-weight: 500; font-size: 0.85rem; color: #eee;">${field.label}</span>
                                    ${field.unit ? `<span style="font-size: 0.68rem; background: rgba(0, 213, 255, 0.15); color: #00d5ff; border: 1px solid rgba(0, 213, 255, 0.3); border-radius: 3px; padding: 1px 5px; font-family: monospace;">${field.unit}</span>` : ''}
                                </div>
                                <div style="font-size: 0.7rem; color: var(--text-dim); margin-top: 1px;">${field.desc}</div>
                            </div>
                            <div class="debug-stat-controls" style="display: flex; align-items: center; gap: 4px;">
                                ${field.readonly ? `
                                    <span id="debug-stat-${field.key}" style="font-family: monospace; font-weight: bold; color: var(--color-primary); padding: 4px 8px; background: rgba(255,255,255,0.05); border-radius: 3px; font-size: 0.85rem;">-</span>
                                ` : `
                                    <button class="debug-step-btn" data-stat="${field.key}" data-delta="${-(field.step > 1 ? field.step : 10)}" style="padding: 2px 6px; font-size: 0.72rem;">-${field.step > 1 ? field.step : 10}</button>
                                    <button class="debug-step-btn" data-stat="${field.key}" data-delta="-1" style="padding: 2px 6px; font-size: 0.72rem;">-1</button>
                                    <input class="debug-stat-input" id="debug-stat-${field.key}" data-stat="${field.key}" type="number" step="${field.step < 1 ? field.step : 1}" min="0" style="width: 70px; text-align: center; font-size: 0.82rem; padding: 3px 4px;">
                                    <button class="debug-step-btn" data-stat="${field.key}" data-delta="1" style="padding: 2px 6px; font-size: 0.72rem;">+1</button>
                                    <button class="debug-step-btn" data-stat="${field.key}" data-delta="${field.step > 1 ? field.step : 10}" style="padding: 2px 6px; font-size: 0.72rem;">+${field.step > 1 ? field.step : 10}</button>
                                `}
                            </div>
                        </div>
                    `).join('')}
                </div>`;
            }
            html += `</div>`;

            // 挑戦（IC）エディタ部分
            html += `<div>
                <h5 style="color:var(--color-infinity); margin:0 0 10px 0; border-bottom:1px solid var(--color-infinity); padding-bottom:4px;">♾️ 挑戦クリア状況 (IC 1-10)</h5>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 15px;">
                    <button class="debug-action-btn" data-debug-action="unlock_ic_5" style="background:rgba(52, 152, 219, 0.2); border-color:var(--color-infinity); padding:6px; font-size:0.8rem;">全IC Lv.5 解禁</button>
                    <button class="debug-action-btn" data-debug-action="reset_challenges" style="background:rgba(231, 76, 60, 0.2); border-color:var(--color-danger); padding:6px; font-size:0.8rem;">全IC 進捗リセット</button>
                </div>
                <div style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; padding: 10px;">
                ${[...Array(10)].map((_, i) => {
                    const id = i + 1;
                    return `
                    <div class="debug-stat-row" style="display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px solid rgba(255,255,255,0.04);">
                        <div class="debug-stat-label" style="font-size:0.85rem; color:#eee;">IC ${id} レベル</div>
                        <div class="debug-stat-controls" style="display: flex; align-items: center; gap: 4px;">
                            <button class="debug-ic-btn" data-ic="${id}" data-delta="-1" style="padding: 2px 6px; font-size: 0.72rem;">-1</button>
                            <input class="debug-stat-input ic-level-input" id="debug-ic-${id}" data-ic="${id}" type="number" step="1" min="0" max="10" style="width: 50px; text-align: center; font-size: 0.82rem; padding: 3px 4px;">
                            <button class="debug-ic-btn" data-ic="${id}" data-delta="1" style="padding: 2px 6px; font-size: 0.72rem;">+1</button>
                        </div>
                    </div>`;
                }).join('')}
                </div>
            </div>`;

            this.elements.debugStatEditor.innerHTML = html;
            this.syncDebugStatEditor();
            this.setupDebugEventListeners(); // 動的に生成された要素へのリスナー付与
        },

        syncDebugStatEditor: function() {
            // 統計データの同期
            DEBUG_STAT_FIELDS.forEach(field => {
                const element = document.getElementById(`debug-stat-${field.key}`);
                if (!element) return;
                if (field.readonly) {
                    element.textContent = state[field.key] || 'N/A';
                } else {
                    let raw = state[field.key];
                    if (raw && typeof raw === 'object' && typeof raw.toNumber === 'function') {
                        raw = raw.toNumber();
                    }
                    const value = Number(raw || 0);
                    element.value = Number.isFinite(value) ? (Number.isInteger(value) ? value : Number(value.toFixed(2))) : 0;
                }
            });

            // ICレベルの同期
            for (let i = 1; i <= 10; i++) {
                const input = document.getElementById(`debug-ic-${i}`);
                if (!input) continue;
                input.value = (state.challengeLevels && state.challengeLevels[i]) || 0;
            }
        },

        generateDebugResourceEditor: function() {
            const container = document.getElementById('debug-resource-editor') || this.elements.debugResourceEditor;
            if (!container) return;

            const resources = (window.debug && window.debug.RESOURCES) || [];

            // ツールバー（フィルター、一括ボタン、ステータスバナー）
            let html = `
            <div class="debug-res-toolbar">
                <div class="debug-res-filters">
                    <button class="debug-filter-btn active" data-res-filter="all">すべて</button>
                    <button class="debug-filter-btn" data-res-filter="1">🟡 通常 (T1)</button>
                    <button class="debug-filter-btn" data-res-filter="2">🔵 無限 (T2)</button>
                    <button class="debug-filter-btn" data-res-filter="3">🟣 結晶化 (T3)</button>
                    <button class="debug-filter-btn" data-res-filter="4">🟢 永続 (T4)</button>
                    <button class="debug-filter-btn" data-res-filter="dim">🏗️ 次元 (D1-D8)</button>
                </div>
                <div class="debug-res-actions">
                    <button id="debug-res-refresh-all-btn" class="debug-btn" title="ステートから最新値を入力欄に反映">🔄 現在値を全読込</button>
                    <button id="debug-res-apply-all-btn" class="debug-btn debug-res-apply-all-btn" title="変更した入力値を一括適用して永続保存">💾 一括適用＆永続保存</button>
                </div>
                <div id="debug-res-status-banner" class="debug-res-status-banner" style="display: none;"></div>
            </div>
            <div class="debug-res-list">
            `;

            // Tier 1: 通常データ層 (Normal / Tier 1)
            const pointsRes = resources.find(r => r.id === 'points');
            html += `
            <div class="debug-res-group" data-group-tier="1">
                <div class="debug-res-group-title">🟡 通常データ層 (Tier 1: 転生でリセット)</div>
            `;
            if (pointsRes) {
                html += `
                <div class="debug-res-card" data-tier="1" data-res-id="${pointsRes.id}">
                    <div class="debug-res-row-top">
                        <div class="debug-res-badges">
                            <span class="debug-tier-badge ${pointsRes.badgeClass}">${pointsRes.badgeIcon} ${pointsRes.tierName}</span>
                            <span class="debug-res-name">${pointsRes.name}</span>
                            <code class="debug-var-key">${pointsRes.key}</code>
                        </div>
                        <div class="debug-res-reset-note">${pointsRes.resetDesc}</div>
                    </div>
                    <div class="debug-res-row-bottom">
                        <div class="debug-res-current-box">
                            <span class="debug-res-curr-label">現在値:</span>
                            <span class="debug-res-curr-val" id="debug-curr-${pointsRes.id}">0</span>
                        </div>
                        <div class="debug-res-input-box">
                            <input type="text" class="debug-res-input" id="debug-input-${pointsRes.id}" placeholder="${pointsRes.placeholder}">
                            <button class="debug-btn debug-res-apply-btn" data-res-id="${pointsRes.id}">💾 適用＆保存</button>
                        </div>
                    </div>
                </div>
                `;
            }

            // D1〜D8 基準次元
            const dimNames = (window.debug && window.debug.DIMENSION_NAMES) || ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
            for (let i = 0; i < 8; i++) {
                const dId = i + 1;
                const dName = dimNames[i] || `次元 ${dId}`;
                html += `
                <div class="debug-res-card" data-tier="1" data-is-dim="true" data-res-id="d${dId}">
                    <div class="debug-res-row-top">
                        <div class="debug-res-badges">
                            <span class="debug-tier-badge tier-normal">🟡 通常データ</span>
                            <span class="debug-res-name">基準次元 D${dId}: ${dName}</span>
                            <code class="debug-var-key">dimensions[${i}]</code>
                        </div>
                        <div class="debug-res-reset-note">※転生リセットで消失</div>
                    </div>
                    <div class="debug-res-dim-grid">
                        <div class="debug-dim-col">
                            <span class="debug-dim-field-label">購入数 (bought):</span>
                            <div class="debug-dim-field-row">
                                <span class="debug-res-curr-val" id="debug-curr-d${dId}_bought">0</span>
                                <input type="number" class="debug-res-input" id="debug-input-d${dId}_bought" placeholder="購入数 (例: 10)" min="0">
                                <button class="debug-btn debug-res-apply-btn" data-res-id="d${dId}_bought">💾 保存</button>
                            </div>
                        </div>
                        <div class="debug-dim-col">
                            <span class="debug-dim-field-label">所持数 (countLog):</span>
                            <div class="debug-dim-field-row">
                                <span class="debug-res-curr-val" id="debug-curr-d${dId}_count">0</span>
                                <input type="text" class="debug-res-input" id="debug-input-d${dId}_count" placeholder="所持数 (例: 1e20)">
                                <button class="debug-btn debug-res-apply-btn" data-res-id="d${dId}_count">💾 保存</button>
                            </div>
                        </div>
                    </div>
                </div>
                `;
            }
            html += `</div>`; // Group 1 終了

            // Tier 2: 無限データ層 (Infinity / Tier 2)
            const tier2List = resources.filter(r => r.tier === 2);
            html += `
            <div class="debug-res-group" data-group-tier="2">
                <div class="debug-res-group-title">🔵 無限データ層 (Tier 2: 転生保持・BCリセット)</div>
            `;
            tier2List.forEach(r => {
                html += `
                <div class="debug-res-card" data-tier="2" data-res-id="${r.id}">
                    <div class="debug-res-row-top">
                        <div class="debug-res-badges">
                            <span class="debug-tier-badge ${r.badgeClass}">${r.badgeIcon} ${r.tierName}</span>
                            <span class="debug-res-name">${r.name}</span>
                            <code class="debug-var-key">${r.key}</code>
                        </div>
                        <div class="debug-res-reset-note">${r.resetDesc}</div>
                    </div>
                    <div class="debug-res-row-bottom">
                        <div class="debug-res-current-box">
                            <span class="debug-res-curr-label">現在値:</span>
                            <span class="debug-res-curr-val" id="debug-curr-${r.id}">0</span>
                        </div>
                        <div class="debug-res-input-box">
                            <input type="${r.type === 'integer' ? 'number' : 'text'}" class="debug-res-input" id="debug-input-${r.id}" placeholder="${r.placeholder}">
                            <button class="debug-btn debug-res-apply-btn" data-res-id="${r.id}">💾 適用＆保存</button>
                        </div>
                    </div>
                </div>
                `;
            });
            html += `</div>`; // Group 2 終了

            // Tier 3: 結晶化データ層 (Crystallization / Tier 3)
            const tier3List = resources.filter(r => r.tier === 3);
            html += `
            <div class="debug-res-group" data-group-tier="3">
                <div class="debug-res-group-title">🟣 結晶化データ層 (Tier 3: 結晶化進行・素材)</div>
            `;
            tier3List.forEach(r => {
                html += `
                <div class="debug-res-card" data-tier="3" data-res-id="${r.id}">
                    <div class="debug-res-row-top">
                        <div class="debug-res-badges">
                            <span class="debug-tier-badge ${r.badgeClass}">${r.badgeIcon} ${r.tierName}</span>
                            <span class="debug-res-name">${r.name}</span>
                            <code class="debug-var-key">${r.key}</code>
                        </div>
                        <div class="debug-res-reset-note">${r.resetDesc}</div>
                    </div>
                    <div class="debug-res-row-bottom">
                        <div class="debug-res-current-box">
                            <span class="debug-res-curr-label">現在値:</span>
                            <span class="debug-res-curr-val" id="debug-curr-${r.id}">0</span>
                        </div>
                        <div class="debug-res-input-box">
                            <input type="text" class="debug-res-input" id="debug-input-${r.id}" placeholder="${r.placeholder}">
                            <button class="debug-btn debug-res-apply-btn" data-res-id="${r.id}">💾 適用＆保存</button>
                        </div>
                    </div>
                </div>
                `;
            });
            html += `</div>`; // Group 3 終了

            // Tier 4: 永続データ層 (Permanent / Tier 4)
            const tier4List = resources.filter(r => r.tier === 4);
            html += `
            <div class="debug-res-group" data-group-tier="4">
                <div class="debug-res-group-title">🟢 永続データ層 (Tier 4: 全リセット完全保持)</div>
            `;
            tier4List.forEach(r => {
                html += `
                <div class="debug-res-card" data-tier="4" data-res-id="${r.id}">
                    <div class="debug-res-row-top">
                        <div class="debug-res-badges">
                            <span class="debug-tier-badge ${r.badgeClass}">${r.badgeIcon} ${r.tierName}</span>
                            <span class="debug-res-name">${r.name}</span>
                            <code class="debug-var-key">${r.key}</code>
                        </div>
                        <div class="debug-res-reset-note">${r.resetDesc}</div>
                    </div>
                    <div class="debug-res-row-bottom">
                        <div class="debug-res-current-box">
                            <span class="debug-res-curr-label">現在値:</span>
                            <span class="debug-res-curr-val" id="debug-curr-${r.id}">0</span>
                        </div>
                        <div class="debug-res-input-box">
                            ${r.type === 'boolean' ? `
                                <select class="debug-res-input debug-res-select" id="debug-input-${r.id}">
                                    <option value="true">true (解禁)</option>
                                    <option value="false">false (未解禁)</option>
                                </select>
                            ` : `
                                <input type="text" class="debug-res-input" id="debug-input-${r.id}" placeholder="${r.placeholder}">
                            `}
                            <button class="debug-btn debug-res-apply-btn" data-res-id="${r.id}">💾 適用＆保存</button>
                        </div>
                    </div>
                </div>
                `;
            });
            html += `</div>`; // Group 4 終了

            html += `</div>`; // debug-res-list 終了

            container.innerHTML = html;

            this.setupDebugResourceEditorEvents();
            this.syncDebugResourceInputs(false);
        },

        setupDebugResourceEditorEvents: function() {
            const self = this;
            const container = document.getElementById('debug-resource-editor') || this.elements.debugResourceEditor;
            if (!container) return;

            const banner = document.getElementById('debug-res-status-banner');
            const showBanner = (text, isError = false) => {
                if (!banner) return;
                banner.textContent = text;
                banner.style.display = 'block';
                banner.style.borderColor = isError ? '#e74c3c' : '#2ecc71';
                banner.style.color = isError ? '#e74c3c' : '#2ecc71';
                banner.style.background = isError ? 'rgba(231, 76, 60, 0.15)' : 'rgba(46, 204, 113, 0.15)';
                clearTimeout(banner._timer);
                banner._timer = setTimeout(() => {
                    banner.style.display = 'none';
                }, 4000);
            };

            // フィルター切り替え
            const filterBtns = container.querySelectorAll('.debug-filter-btn');
            const cards = container.querySelectorAll('.debug-res-card');
            const groups = container.querySelectorAll('.debug-res-group');

            filterBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    filterBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const filter = btn.getAttribute('data-res-filter');

                    if (filter === 'all') {
                        cards.forEach(c => c.classList.remove('hidden'));
                        groups.forEach(g => g.style.display = '');
                    } else if (filter === 'dim') {
                        cards.forEach(c => {
                            c.classList.toggle('hidden', c.getAttribute('data-is-dim') !== 'true');
                        });
                        groups.forEach(g => {
                            g.style.display = g.getAttribute('data-group-tier') === '1' ? '' : 'none';
                        });
                    } else {
                        cards.forEach(c => {
                            const match = c.getAttribute('data-tier') === filter && c.getAttribute('data-is-dim') !== 'true';
                            c.classList.toggle('hidden', !match);
                        });
                        groups.forEach(g => {
                            g.style.display = g.getAttribute('data-group-tier') === filter ? '' : 'none';
                        });
                    }
                });
            });

            // 単体適用＆永続保存ボタン (Event Delegation)
            container.addEventListener('click', (e) => {
                const applyBtn = e.target.closest('.debug-res-apply-btn');
                if (!applyBtn) return;
                const resId = applyBtn.getAttribute('data-res-id');
                if (!resId || !window.debug) return;

                const inputEl = document.getElementById(`debug-input-${resId}`);
                if (!inputEl) return;
                const inputVal = inputEl.value;
                if (inputVal === undefined || inputVal === null || String(inputVal).trim() === '') {
                    showBanner(`⚠️ 値が入力されていません (${resId})`, true);
                    return;
                }

                const result = debug.setResource(resId, inputVal, true);
                if (result && result.success) {
                    const currEl = document.getElementById(`debug-curr-${resId}`);
                    if (currEl) currEl.textContent = result.formatted;
                    showBanner(`💾 [${result.name}] を「${result.formatted}」に永続保存しました`);
                    self.showToast({
                        name: 'デバッグ永続保存',
                        icon: '💾',
                        desc: `${result.name} を ${result.formatted} に設定しました。`,
                        effect: 'localStorageに即時保存完了'
                    });
                } else {
                    showBanner(`❌ エラー: ${result?.error || '適用失敗'}`, true);
                }
            });

            // 現在値の全読込ボタン
            const refreshAllBtn = document.getElementById('debug-res-refresh-all-btn');
            if (refreshAllBtn) {
                refreshAllBtn.addEventListener('click', () => {
                    self.syncDebugResourceInputs(true);
                    showBanner(`🔄 全リソースの現在値を再読込しました`);
                });
            }

            // 全て一括適用＆永続保存ボタン
            const applyAllBtn = document.getElementById('debug-res-apply-all-btn');
            if (applyAllBtn) {
                applyAllBtn.addEventListener('click', () => {
                    if (!window.debug) return;
                    const resMap = {};
                    const inputs = container.querySelectorAll('.debug-res-input');
                    inputs.forEach(input => {
                        const id = input.id.replace('debug-input-', '');
                        const val = input.value;
                        if (val !== undefined && val !== null && String(val).trim() !== '') {
                            resMap[id] = val;
                        }
                    });

                    if (Object.keys(resMap).length === 0) {
                        showBanner('⚠️ 変更対象のリソース入力がありません', true);
                        return;
                    }

                    const result = debug.applyAllResources(resMap, true);
                    self.syncDebugResourceInputs(false);
                    showBanner(`💾 ${result.count} 件のリソースを一括適用し永続保存しました！`);
                    self.showToast({
                        name: '全リソース一括保存',
                        icon: '💾',
                        desc: `${result.count} 件のリソースを永続保存しました。`,
                        effect: 'localStorageに即時保存完了'
                    });
                });
            }
        },

        syncDebugResourceInputs: function(fillInputs = false) {
            if (!window.debug || !window.debug.RESOURCES) return;
            const resources = window.debug.RESOURCES;
            resources.forEach(r => {
                const currEl = document.getElementById(`debug-curr-${r.id}`);
                const formatted = debug.getFormattedResource(r.id);
                if (currEl) {
                    currEl.textContent = formatted;
                }
                if (fillInputs) {
                    const inputEl = document.getElementById(`debug-input-${r.id}`);
                    if (inputEl) {
                        if (r.type === 'boolean') {
                            inputEl.value = debug.getResource(r.id) ? 'true' : 'false';
                        } else if (r.type === 'decimalLog') {
                            const raw = debug.getResource(r.id);
                            inputEl.value = (raw && raw.eq && !raw.eq(-Infinity)) ? (raw.lt(9) ? Math.round(Decimal.pow(10, raw).toNumber()).toString() : "1e" + raw.toString()) : '0';
                        } else if (r.type === 'integer') {
                            inputEl.value = String(Math.floor(Number(debug.getResource(r.id)) || 0));
                        } else {
                            inputEl.value = String(Number(debug.getResource(r.id) || 0).toFixed(2));
                        }
                    }
                }
            });
        },

        setupDebugEventListeners: function() {
            // 既存のリスナーに加え、新規追加分への付与
            document.querySelectorAll('.debug-ic-btn').forEach(btn => {
                btn.onclick = () => {
                    const id = parseInt(btn.getAttribute('data-ic'));
                    const delta = parseInt(btn.getAttribute('data-delta'));
                    const current = (state.challengeLevels && state.challengeLevels[id]) || 0;
                    if (window.debug && debug.setChallengeLevel) {
                        debug.setChallengeLevel(id, Math.max(0, current + delta));
                        this.syncDebugStatEditor();
                    }
                };
            });

            document.querySelectorAll('.ic-level-input').forEach(input => {
                input.onchange = () => {
                    const id = parseInt(input.getAttribute('data-ic'));
                    const val = parseInt(input.value);
                    if (window.debug && debug.setChallengeLevel) {
                        debug.setChallengeLevel(id, val);
                    }
                };
            });
        },

        adjustDebugStatInput: function(statKey, delta) {
            const input = document.getElementById(`debug-stat-${statKey}`);
            if (!input) return;
            // UI上の数値を更新
            const currentValue = Number(input.value || 0);
            const nextValue = Math.max(0, currentValue + Number(delta || 0));
            input.value = nextValue;
            // 即座に state に反映させ、UI全体を同期する (ボタン操作は明示的なアクションのため)
            if (window.debug && debug.setStat) {
                debug.setStat(statKey, nextValue, false); 
            }
        },

        applyDebugStatInputs: function() {
            if (!window.debug || typeof debug.setStat !== 'function') return;
            // ループ内では UI更新をスキップし、最後に一括で更新する
            DEBUG_STAT_FIELDS.forEach(field => {
                if (field.readonly) return;
                const input = document.getElementById(`debug-stat-${field.key}`);
                if (!input) return;
                debug.setStat(field.key, input.value, true); 
            });
            this.update(true); // 最後に一括更新 & 同期
            alert("統計設定を適用しました。");
        },

        runDebugAction: function(action) {
            if (!window.debug) return;
            switch (action) {
                case 'pre_infinity':
                    debug.jumpTo('PRE_INFINITY');
                    break;
                case 'post_bc':
                    debug.jumpTo('POST_BC');
                    break;
                case 'break_infinity':
                    debug.jumpTo('BREAK_INFINITY');
                    break;
                case 'eternity_ready':
                    debug.jumpTo('ETERNITY_READY');
                    break;
                case 'break_eternity':
                    debug.jumpTo('BREAK_ETERNITY');
                    break;
                case 'pre_crystallization':
                    debug.jumpTo('PRE_CRYSTALLIZATION');
                    break;
                case 'ic_all':
                    debug.jumpTo('IC_ALL');
                    break;
                case 'buy_all_normal':
                    debug.buyAllUpgrades('normal');
                    this.showToast({ name: '一括強化購入', icon: '🛠️', desc: '通常強化をすべて取得しました。' });
                    break;
                case 'buy_all_inf':
                    debug.buyAllUpgrades('inf');
                    this.showToast({ name: '一括強化購入', icon: '🛠️', desc: '無限強化をすべて取得しました。' });
                    break;
                case 'buy_all_crystal':
                    debug.buyAllUpgrades('crystal');
                    this.showToast({ name: '一括強化購入', icon: '💎', desc: '結晶格子研究をすべて取得しました。' });
                    break;
                case 'buy_all':
                    debug.buyAllUpgrades('all');
                    this.showToast({ name: '一括強化購入', icon: '🛠️', desc: '全層の強化・研究をすべて取得しました。' });
                    break;
                case 'reset_upgrades':
                    debug.resetUpgrades('all');
                    this.showToast({ name: '強化リセット', icon: '🔄', desc: '全層の強化・研究をリセットしました。' });
                    break;
                case 'unlock_ach':
                    debug.unlockAllAch();
                    break;
                case 'unlock_ic_5':
                    debug.unlockAllChallenges(5);
                    break;
                case 'reset_challenges':
                    debug.resetChallenges();
                    break;
                case 'auto_on':
                    debug.allAuto(true);
                    break;
                case 'auto_off':
                    debug.allAuto(false);
                    break;
                case 'apply_scenario_auto':
                    if (typeof debug.applyScenarioPreset === 'function') {
                        debug.applyScenarioPreset();
                    }
                    break;
                case 'undo_warp': {
                    const ok = (typeof debug.undoLastWarp === 'function') ? debug.undoLastWarp() : false;
                    const resBox = document.getElementById('debug-warp-result');
                    if (resBox) {
                        resBox.style.display = 'block';
                        resBox.innerHTML = ok
                            ? '<span style="color:#f39c12; font-weight:bold;">↩ ワープ前の状態にロールバックしました。</span>'
                            : '<span style="color:#aaa;">復元可能なワープ履歴がありません。</span>';
                    }
                    if (ok && this.showToast) {
                        this.showToast({ name: 'タイムワープ取消', icon: '↩', desc: 'ワープ前の状態に復元しました。' });
                    }
                    break;
                }
                case 'validate':
                    debug.validate();
                    break;
                default:
                    return;
            }
            this.update(true);
        },

        showToast: function(achievement) {
            if (window.state && state.isProcessingOfflineTime) return;
            if (!achievement) return;

            if (typeof achievement === 'string') {
                achievement = { name: '通知', icon: 'ℹ️', desc: achievement, type: 'info' };
            }

            // Sync achievement dates
            if (window.state && state.achievements) {
                if (!state.achievementDates) state.achievementDates = {};
                state.achievements.forEach(achId => {
                    if (state.achievementDates[achId] === undefined) {
                        state.achievementDates[achId] = Date.now();
                    }
                });
            }

            toastQueue.push(achievement);
            if (window.SoundManager) {
                if (achievement.effect && (achievement.effect.includes('マイルストーン') || achievement.effect.includes('達成'))) {
                    SoundManager.play('milestone');
                } else if (achievement.id) {
                    SoundManager.play('milestone');
                }
            }
            this.processToastQueue();
        },

        processToastQueue: function() {
            const self = this;
            const container = this.elements.toastContainer || document.getElementById('toast-container');
            if (isToastShowing || toastQueue.length === 0 || !container) return;
            
            isToastShowing = true;
            const a = toastQueue.shift();
            const isAchievement = (a.type === 'achievement') || (Boolean(a.id) && !a.type);
            const isMilestone = !isAchievement && Boolean(a.effect && (a.effect.includes('マイルストーン') || a.effect.includes('達成')));
            let toastTitle;
            if (a.title) {
                toastTitle = a.title;
            } else if (isAchievement) {
                toastTitle = `実績解除: ${a.name || '???'}`;
            } else if (isMilestone) {
                toastTitle = `${a.effect}: ${a.name || '???'}`;
            } else {
                toastTitle = `${a.name || '通知'}`;
            }
            const toastIcon = a.icon || (isAchievement ? '🏆' : 'ℹ️');
            const toastDesc = a.desc || a.description || '';

            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.style.cursor = 'pointer';
            toast.title = 'クリックで閉じる';
            toast.innerHTML = `
                <div class="toast-icon">${toastIcon}</div>
                <div class="toast-content">
                    <div class="toast-title">${toastTitle}</div>
                    <div class="toast-desc">${toastDesc}</div>
                </div>
            `;
            container.appendChild(toast);
            toast.offsetHeight;
            setTimeout(() => toast.classList.add('show'), 100);

            let isDismissed = false;
            let dismissTimeout;
            let removeTimeout;

            const dismissToast = () => {
                if (isDismissed) return;
                isDismissed = true;
                clearTimeout(dismissTimeout);
                clearTimeout(removeTimeout);
                toast.remove();
                isToastShowing = false;
                self.processToastQueue();
            };

            toast.addEventListener('click', dismissToast);

            dismissTimeout = setTimeout(() => {
                toast.classList.remove('show');
                removeTimeout = setTimeout(() => {
                    dismissToast();
                }, 500);
            }, 4000);
        },

        /**
         * 全UIの更新
         * @param {boolean} force - 強制更新フラグ
         * @param {number} speedStatus - 0: 通常, 1: 高速BC（一部更新スキップ）
         */
        update: function(force = false, speedStatus = 0) {
            if (window.state && state.isProcessingOfflineTime && !force) return;
            const now = Date.now();
            if (!force && now - lastUpdateTick < UI_UPDATE_INTERVAL) return;
            lastUpdateTick = now;

            if (!window.state || !window.gameLogic || !this.elements.pointDisplay) return;

            const notation = state.notation;

            try {
                this.applyUIMode();
                this.updateDebugVisibility(force);

                // 1. ヘッダー情報の更新
                this.updateUIHeader(notation);

                // 高速BC中はヘッダー以外の更新を大幅にスキップ
                if (speedStatus === 1 && !force) return; 

                // 2. 設定パネル関連の更新
                this.updateUISettingsPanel();

                // 3. 次元タブの更新
                this.updateUIDimensionTab(notation);

                // 4. リセットボタン等の更新
                this.updateUIResetButtons(notation);

                // 5. アップグレードタブの更新
                this.updateUIUpgradeTabs(notation);

                // 共通コントローラー処理
                document.body.setAttribute('data-active-tab', currentTab);
                document.body.setAttribute('data-number-notation', notation);
                this.updateModeContext();
                document.querySelectorAll('.notation-btn').forEach(btn => { btn.classList.toggle('active', btn.getAttribute('data-notation') === notation); });
                const precisionSelect = document.getElementById('number-precision-select');
                if (precisionSelect) precisionSelect.value = [6, 9].includes(state.numberPrecision) ? String(state.numberPrecision) : '0';

                if (currentTab === 'automation-tab') this.updateAutobuyerUI();
                if (currentTab === 'achievements') this.updateAchievementUI();
                if (currentTab === 'stats') this.updateStatUI();
                if (currentTab === 'history-tab') this.updateHistoryUI(); // 履歴タブの更新
                if (currentTab === 'milestones-tab') this.updateMilestoneUI(); // マイルストーンタブの更新
                if (currentTab === 'challenges') this.updateChallengeUI(); // 挑戦タブの更新
                if (currentTab === 'crystallization-tab' && state.crystallizationSubTab === 'reactor') this.updateReactorUI();
                if (currentTab === 'crystallization-tab' && state.crystallizationSubTab === 'gallery') this.updateGalleryUI();
                if (currentTab === 'crystallization-tab' && state.crystallizationSubTab === 'lattice') this.updateLatticeUI();
                if (currentTab === 'crystallization-tab' && state.crystallizationSubTab === 'trials') {
                    this.updateTrialsUI();
                    this.updateTrialProgressOnly(); // 進捗バーのみを毎フレーム更新
                } else if (typeof this.updateActiveCrystalTrialBar === 'function') {
                    // 試練タブ以外（現場タブ等）やリロード直後でも上部CT進行バーを常時同期
                    this.updateActiveCrystalTrialBar();
                }
                
                // マイルストーン変更検知 (タブが開いていなくても内部更新)
                if (state.prestigeMilestones.length !== lastMilestoneHash) {
                    lastMilestoneHash = state.prestigeMilestones.length;
                    this.updateMilestoneUI();
                    this.updateDashboardSlot(); // ダッシュボードの進捗率も更新
                }

                this.updateDashboardSlot(); // スロットの動的更新
                this.updatePermanentSidebar(); // 常時監視パネルの更新

                if (state.uiMode === 'mobile') {
                    this.updateMobileSubNav();
                } else {
                    if (this.elements.mobileSubNavContainer) {
                        this.elements.mobileSubNavContainer.style.display = 'none';
                    }
                }
                
                if (this.elements.layerUnhappy) this.elements.layerUnhappy.style.opacity = Math.max(0, 1 - Decimal.fromValue_noAlloc(state.pointsLog).toNumber() / 3);

                // デバッグウィンドウ表示中の現在値リアルタイム同期 (入力欄は上書きせず現在値ラベルのみ更新)
                if (state.debugMode && state.debugWindowVisible !== false) {
                    if (typeof this.syncDebugResourceInputs === 'function') {
                        this.syncDebugResourceInputs(false);
                    }
                }

                // Phase 2: Dynamic Apprenticeship Guide Tutorial Update
                this.updateTutorialGuide();
            } catch (e) {
                console.error("UI Update Error:", e);
            }
        },

        updatePermanentSidebar: function() {
            if (!this.elements.permanentSidebar || state.uiMode !== 'modern' || !state.showSidePanel) return;
            
            const notation = state.notation;
            const prestigeGain = gameLogic.getPrestigeGainLog();
            const infinityGain = gameLogic.getInfGainLog();
            const eternityGain = gameLogic.getEternalGainLog();

            // 1. 各階層の効率 (Per Sec)
            const rustRates = window.Calc?.getEffectiveRustRates?.();
            const rps = rustRates?.total ?? new Decimal(-Infinity);
            const ips = (window.debugSpeed === 0) ? new Decimal(-Infinity) : (gameLogic.getIPPerSecLog ? gameLogic.getIPPerSecLog() : new Decimal(-Infinity));
            const eps = (window.debugSpeed === 0) ? new Decimal(-Infinity) : (gameLogic.getEPPerSecLog ? gameLogic.getEPPerSecLog() : new Decimal(-Infinity));

            // 2. ミニ履歴 (各カテゴリの最新1件)
            const getLatestLog = (type) => {
                const logs = state.historyLog[type];
                if (!logs || logs.length === 0) return null;
                return logs[0];
            };
            const pLog = getLatestLog('prestige');
            const iLog = getLatestLog('infinity');
            const eLog = getLatestLog('eternity');

            const renderMiniLog = (log, label, color) => {
                if (!log) return '';
                return `
                    <div style="font-size: 0.7rem; background: rgba(255,255,255,0.03); padding: 5px 8px; border-left: 2px solid ${color}; margin-top: 5px;">
                        <div style="display:flex; justify-content:space-between;">
                            <span style="color:${color}">${label}</span>
                            <span>${Math.floor(log.realTime)}s</span>
                        </div>
                        <div style="font-weight:bold;">+${formatLog(new Decimal(log.gainLog), notation)}</div>
                    </div>
                `;
            };

            const hasPreSidebar = (state.totalPrestigeCount || 0) > 0 || (state.prestigeCount || 0) > 0 || (state.totalInfinityCount || 0) > 0 || decGt(state.prestigePointsLog, -Infinity);
            const hasInfSidebar = (state.totalInfinityCount || 0) > 0 || (state.infinityCount || 0) > 0 || decGt(state.infinityPointsLog, -Infinity);

            const nextSidebarHtml = `
                <div style="margin-top: 10px;">
                    <h5 style="margin: 0 0 10px 0; color: var(--text-dim); font-size: 0.75rem; text-transform: uppercase;">📡 階層別・出力監視</h5>
                    
                    <div class="mode-context-card" style="padding: 8px 12px; margin-bottom: 8px; border-left: 3px solid var(--color-primary);">
                        <span class="mode-context-label" style="font-size: 0.65rem;">Rust Output</span>
                        <strong style="font-size: 0.9rem;">${formatLog(rps, notation)}/s</strong>
                        ${rustRates && decGt(rustRates.autoClick, -Infinity) ? `<div style="font-size: 0.72rem; color: var(--color-primary); opacity: 0.85;">うち自動クリック: ${formatLog(rustRates.autoClick, notation)}/s</div>` : ''}
                    </div>

                    ${hasPreSidebar ? `
                    <div class="mode-context-card" style="padding: 8px 12px; margin-bottom: 8px; border-left: 3px solid var(--color-infinity);">
                        <span class="mode-context-label" style="font-size: 0.65rem;">Infinity Output</span>
                        <strong style="font-size: 0.9rem;">${formatLog(ips, notation)}/s</strong>
                    </div>` : ''}

                    ${hasInfSidebar ? `
                    <div class="mode-context-card" style="padding: 8px 12px; margin-bottom: 15px; border-left: 3px solid var(--color-eternal);">
                        <span class="mode-context-label" style="font-size: 0.65rem;">Eternity Output</span>
                        <strong style="font-size: 0.9rem;">${formatLog(eps, notation)}/s</strong>
                    </div>` : ''}

                    <h5 style="margin: 0 0 8px 0; color: var(--text-dim); font-size: 0.75rem; text-transform: uppercase;">⌛ 最新のリセット</h5>
                    ${renderMiniLog(pLog, '転生', 'var(--color-prestige)')}
                    ${renderMiniLog(iLog, '∞', 'var(--color-infinity)')}
                    ${renderMiniLog(eLog, '永', 'var(--color-eternal)')}
                    
                    ${!pLog && !iLog && !eLog ? '<div style="font-size: 0.7rem; color: var(--text-dim); text-align: center; padding: 10px;">履歴なし</div>' : ''}
                </div>
            `;
            let sidebarSelected = false;
            if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
                const sel = window.getSelection();
                if (sel && !sel.isCollapsed && ((sel.anchorNode && this.elements.permanentSidebar.contains(sel.anchorNode)) || (sel.focusNode && this.elements.permanentSidebar.contains(sel.focusNode)))) {
                    sidebarSelected = true;
                }
            }
            if (!sidebarSelected && this.elements.permanentSidebar.innerHTML !== nextSidebarHtml) {
                this.elements.permanentSidebar.innerHTML = nextSidebarHtml;
            }
        },




        updateDashboardSlot: function() {
            if (!this.elements.dashboardSlot || state.uiMode !== 'modern') return;
            
            const notation = state.notation;
            let html = "";

            // 1. 進行目標データの取得 (全タブ共通で使用)
            const goalInfo = gameLogic.getNextGoalInfo();
            const accentBase = goalInfo ? goalInfo.themeColor : 'var(--color-primary)';

            // 2. タブごとの特化ダッシュボードの構築
            if (currentTab === 'upgrades' || currentTab === 'infinity-tab' || currentTab === 'eternal-tab') {
                const pMult = gameLogic.getPrestigeMultLog();
                const aMult = gameLogic.getAchievementMultLog();
                const sMult = state.sacrificeMultiplierLog;
                const t1Mult = gameLogic.getDimMultLog(0);
                const accent = currentTab === 'upgrades' ? 'var(--color-primary)' : 
                               (currentTab === 'infinity-tab' ? 'var(--color-infinity)' : 'var(--color-eternal)');

                html = `
                    <div style="background: linear-gradient(135deg, rgba(255,255,255,0.05), rgba(0,0,0,0.2)); border-radius: 16px; padding: 15px; border: 1px solid ${accent}44;">
                        <h4 style="margin: 0 0 12px 0; color: ${accent}; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 1px;">⚡ 効率分析データ</h4>
                        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                            <div class="mode-context-card" style="border-left: 3px solid var(--color-prestige);">
                                <span class="mode-context-label">転生記憶による強化</span>
                                <strong class="mode-context-value">x${formatLog(pMult, notation)}</strong>
                            </div>
                            <div class="mode-context-card" style="border-left: 3px solid var(--color-primary);">
                                <span class="mode-context-label">職人の実績ボーナス</span>
                                <strong class="mode-context-value">x${formatLog(aMult, notation)}</strong>
                            </div>
                            <div class="mode-context-card" style="border-left: 3px solid #e74c3c;">
                                <span class="mode-context-label">次元供犠の倍率</span>
                                <strong class="mode-context-value">x${formatLog(sMult, notation)}</strong>
                            </div>
                            <div class="mode-context-card" style="border-left: 3px solid ${accent};">
                                <span class="mode-context-label">第1次元(T1) 合計倍率</span>
                                <strong class="mode-context-value" style="color:${accent};">x${formatLog(t1Mult, notation)}</strong>
                            </div>
                        </div>
                    </div>
                `;
            } else if (currentTab === 'automation-tab') {
                const auto = state.autobuyers || {};
                const unlockedKeys = this.getUnlockedAutobuyerKeys();
                const dimCount = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'].filter(k => unlockedKeys.includes(k) && auto[k] === true).length;
                const totalActive = this.getActiveAutobuyerCount();
                const unlockedCount = unlockedKeys.length;
                const accent = 'var(--color-secondary)';
                html = `
                    <div style="background: linear-gradient(135deg, rgba(46, 204, 113, 0.05), rgba(0,0,0,0.2)); border-radius: 16px; padding: 15px; border: 1px solid ${accent}44;">
                        <h4 style="margin: 0 0 12px 0; color: ${accent}; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 1px;">🤖 自動化・運用状況</h4>
                        <div style="display: grid; grid-template-columns: 1fr 1.5fr; gap: 12px;">
                            <div class="mode-context-card" style="border-left: 3px solid ${accent}; text-align: center;">
                                <span class="mode-context-label">総稼働数</span>
                                <strong class="mode-context-value" style="font-size: 1.8rem; color:${accent};">${totalActive} <span style="font-size:0.8rem; color:var(--text-dim);">/ ${unlockedCount}</span></strong>
                            </div>
                            <div class="mode-context-card" style="padding: 8px 12px; display: flex; justify-content: space-between; align-items: center;">
                                <span class="mode-context-label">次元購入機 (T1-T8)</span>
                                <strong style="color:${dimCount > 0 ? accent : 'var(--text-dim)'}">${dimCount} 基</strong>
                            </div>
                        </div>
                    </div>
                `;
            }

            // 3. 進行目標（ライブ報告）の追加
            // ユーザー指定: 「記録」と「設定」タブでのみ表示し、サイズを大きくする
            const showLiveReport = ['stats', 'history-tab', 'options-tab', 'help-tab', 'patch-notes-tab'].includes(currentTab);
            if (!showLiveReport) {
                let dashSelected = false;
                if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
                    const sel = window.getSelection();
                    if (sel && !sel.isCollapsed && ((sel.anchorNode && this.elements.dashboardSlot.contains(sel.anchorNode)) || (sel.focusNode && this.elements.dashboardSlot.contains(sel.focusNode)))) {
                        dashSelected = true;
                    }
                }
                if (!dashSelected && this.elements.dashboardSlot.innerHTML !== html) {
                    this.elements.dashboardSlot.innerHTML = html;
                }
                return;
            }

            const achCount = state.achievements.length;
            const totalAch = GAME_DATA.achievements.length;
            const achRate = Math.floor((achCount / totalAch) * 100);
            const mileCount = state.prestigeMilestones.length;
            const totalMile = GAME_DATA.prestigeMilestones.length;
            const mileRate = Math.floor((mileCount / totalMile) * 100);

            const goalHtml = `
                <div style="background: linear-gradient(135deg, ${accentBase}15, rgba(0,0,0,0.3)); border-radius: 20px; padding: 25px; border: 1px solid ${accentBase}55; margin-top: ${html ? '20px' : '0'}; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                    <h4 style="margin: 0 0 20px 0; color: ${accentBase}; font-size: 1.1rem; text-transform: uppercase; letter-spacing: 2px; text-align: center;">📡 職人の歩み・ライブ報告</h4>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 25px; margin-bottom: 20px;">
                        <div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.85rem;">
                                <span style="color:var(--text-dim)">実績解除</span>
                                <span style="color:var(--color-primary); font-weight:bold;">${achCount} / ${totalAch} (${achRate}%)</span>
                            </div>
                            <div style="width:100%; height:10px; background:rgba(0,0,0,0.4); border-radius:5px; overflow:hidden; border: 1px solid rgba(255,255,255,0.05);">
                                <div style="width:${achRate}%; height:100%; background:var(--color-primary); box-shadow: 0 0 10px var(--color-primary);"></div>
                            </div>
                        </div>
                        <div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.85rem;">
                                <span style="color:var(--text-dim)">目標達成</span>
                                <span style="color:var(--color-prestige); font-weight:bold;">${mileCount} / ${totalMile} (${mileRate}%)</span>
                            </div>
                            <div style="width:100%; height:10px; background:rgba(0,0,0,0.4); border-radius:5px; overflow:hidden; border: 1px solid rgba(255,255,255,0.05);">
                                <div style="width:${mileRate}%; height:100%; background:var(--color-prestige); box-shadow: 0 0 10px var(--color-prestige);"></div>
                            </div>
                        </div>
                    </div>

                    ${goalInfo ? `
                    <div style="background: rgba(0,0,0,0.4); border-radius: 15px; padding: 20px; border: 1px solid ${accentBase}33;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                            <div style="font-size: 0.9rem; color: var(--text-dim);">次なるターゲット: <span style="color:#fff; font-weight:bold; font-size:1.1rem;">${goalInfo.name}</span></div>
                            <div style="font-size: 1.2rem; color: ${accentBase}; font-family: 'JetBrains Mono', monospace; font-weight:bold;">${goalInfo.progress.toFixed(1)}%</div>
                        </div>
                        <div style="width:100%; height:16px; background:rgba(255,255,255,0.02); border-radius:8px; overflow:hidden; border: 1px solid rgba(255,255,255,0.1); margin-bottom:15px;">
                            <div style="width:${goalInfo.progress}%; height:100%; background: linear-gradient(90deg, ${accentBase}, #fff); box-shadow: 0 0 20px ${accentBase}88; transition: width 0.5s cubic-bezier(0.22, 1, 0.36, 1);"></div>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: flex-end;">
                            <div style="font-size: 0.85rem; color: var(--text-dim); max-width: 60%;">
                                <strong style="color:${accentBase}; display:block; margin-bottom:4px; font-size:0.75rem; text-transform:uppercase;">Expected Reward</strong>
                                ${goalInfo.rewardPreview}
                            </div>
                            <div style="text-align: right;">
                                <span style="font-size: 0.75rem; color: var(--text-dim); display:block; margin-bottom:4px; text-transform:uppercase;">Goal Value</span>
                                <span style="color: #fff; font-family: monospace; font-size: 1.1rem; font-weight:bold; background:${accentBase}33; padding:2px 8px; border-radius:4px;">${goalInfo.remainingText}</span>
                            </div>
                        </div>
                    </div>
                    ` : ''}
                </div>
            `;

            const finalDashHtml = html + goalHtml;
            let dashLiveSelected = false;
            if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
                const sel = window.getSelection();
                if (sel && !sel.isCollapsed && ((sel.anchorNode && this.elements.dashboardSlot.contains(sel.anchorNode)) || (sel.focusNode && this.elements.dashboardSlot.contains(sel.focusNode)))) {
                    dashLiveSelected = true;
                }
            }
            if (!dashLiveSelected && this.elements.dashboardSlot.innerHTML !== finalDashHtml) {
                this.elements.dashboardSlot.innerHTML = finalDashHtml;
            }
        },

        updateHistoryUI: function() {
            if (!this.elements.historyContainer) return;
            // ユーザーが履歴テキストを選択・コピー中なら再描画で選択を解除しない
            if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
                const sel = window.getSelection();
                if (sel && !sel.isCollapsed && ((sel.anchorNode && this.elements.historyContainer.contains(sel.anchorNode)) || (sel.focusNode && this.elements.historyContainer.contains(sel.focusNode)))) {
                    return;
                }
            }
            const notation = state.notation;
            
            // 全ての履歴を統合
            let allLogs = [];
            const prepare = (list, type) => (list || []).map(l => ({...l, type}));
            allLogs = allLogs.concat(prepare(state.historyLog.prestige, 'prestige'));
            allLogs = allLogs.concat(prepare(state.historyLog.infinity, 'infinity'));
            allLogs = allLogs.concat(prepare(state.historyLog.eternity, 'eternity'));
            allLogs = allLogs.concat(prepare(state.historyLog.crystallization, 'crystallization'));
            
            allLogs.sort((a, b) => b.timestamp - a.timestamp);
            
            let nextHtml = '';
            if (allLogs.length === 0) {
                nextHtml = '<div style="padding: 30px; text-align: center; color: var(--text-dim);">まだ履歴がありません。<br><small>転生や Big Crunch を行うとここに記録されます。</small></div>';
            } else {
                const typeLabels = { prestige: '転生', infinity: '∞クランチ', eternity: '永久', crystallization: '結晶化' };
                const typeColors = { prestige: 'var(--color-prestige)', infinity: 'var(--color-infinity)', eternity: 'var(--color-eternal)', crystallization: '#a26bfd' };

                nextHtml = allLogs.map(log => {
                    // 文字列として保存されている可能性があるため確実に formatLog に渡せる形式にする
                    const gain = new Decimal(log.gainLog || -Infinity); 
                    const eff = new Decimal(log.efficiencyLog || -Infinity);
                    return `
                        <div class="history-item" style="border-left: 4px solid ${typeColors[log.type]}; background: rgba(255,255,255,0.02); margin-bottom: 8px; padding: 12px; border-radius: 4px; display: grid; grid-template-columns: 100px 1fr 100px 120px; align-items: center;">
                            <div style="font-weight: bold; color: ${typeColors[log.type]}">${typeLabels[log.type]}</div>
                            <div class="history-gain" style="font-size: 1.1rem; color: #fff;">+${formatLog(gain, notation)}</div>
                            <div class="history-time" style="color: var(--text-dim);">${Math.floor(log.realTime || 0)}s</div>
                            <div class="history-eff" style="font-family: monospace; text-align: right; color: var(--color-secondary);">${formatLog(eff, notation)}/s</div>
                        </div>
                    `;
                }).join('');
            }
            if (this.elements.historyContainer.innerHTML !== nextHtml) {
                this.elements.historyContainer.innerHTML = nextHtml;
            }
        },


        /**
         * 画面全体のフラッシュ演出 (レベルアップ等)
         */
        flashScreen: function() {
            const flash = document.createElement('div');
            flash.style.position = 'fixed';
            flash.style.top = '0'; flash.style.left = '0';
            flash.style.width = '100%'; flash.style.height = '100%';
            flash.style.zIndex = '9999';
            flash.style.pointerEvents = 'none';
            flash.className = 'level-up-flash';
            document.body.appendChild(flash);
            setTimeout(() => flash.remove(), 1000);
        },

        updateChallengeCooldownButtons: function() {
            if (!this.elements.challengeList || !window.GAME_DATA || !GAME_DATA.challenges) return;
            const now = Date.now();
            GAME_DATA.challenges.forEach(ch => {
                const btn = document.getElementById(`handle-ch-${ch.id}`);
                if (!btn) return;
                const isActive = state.activeChallenge === ch.id;
                const currentLvl = (state.challengeLevels && state.challengeLevels[ch.id]) || 0;
                const maxLvl = (window.Calc && typeof Calc.getChallengeMaxLevel === 'function')
                    ? Calc.getChallengeMaxLevel(ch)
                    : (ch.maxLevel || ch.goalLogs.length);
                const isMax = currentLvl >= maxLvl;

                let remainMs = 0;
                if (state.challengeCooldowns && state.challengeCooldowns[ch.id]) {
                    remainMs = state.challengeCooldowns[ch.id] - now;
                    if (remainMs <= 0) {
                        delete state.challengeCooldowns[ch.id];
                        remainMs = 0;
                    }
                }
                const isOnCd = !isActive && remainMs > 0;
                const remainSec = isOnCd ? Math.ceil(remainMs / 1000) : 0;
                const nextText = isActive
                    ? '挑戦中止'
                    : (isOnCd ? `⏳ クールダウン中 (${remainSec}s)` : (isMax ? 'さらなる高みへ' : '挑戦開始'));

                if (btn.disabled !== isOnCd) btn.disabled = isOnCd;
                const nextOpacity = isOnCd ? '0.6' : '';
                const nextBg = isOnCd ? '#555' : '';
                const nextCursor = isOnCd ? 'not-allowed' : '';
                if (btn.style.opacity !== nextOpacity) btn.style.opacity = nextOpacity;
                if (btn.style.background !== nextBg) btn.style.background = nextBg;
                if (btn.style.cursor !== nextCursor) btn.style.cursor = nextCursor;
                if (btn.textContent !== nextText) btn.textContent = nextText;
            });
        },

        updateChallengeUI: function(force = false) {
            if (!this.elements.challengeList) return;
            const achUnlockFlag = ((state.achievements && state.achievements.length) || 0) >= 36 ? 1 : 0;
            const crystUnlockFlag = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0) ? 1 : 0;
            const currentHash = JSON.stringify(state.challengeLevels) + "|" + (state.activeChallenge || "null") + "|" + achUnlockFlag + "|" + crystUnlockFlag;
            if (!force && currentHash === lastChallengeHash) {
                this.updateChallengeCooldownButtons();
                return;
            }
            lastChallengeHash = currentHash;

            this.elements.challengeList.innerHTML = '';
            GAME_DATA.challenges.forEach(ch => {
                const currentLvl = (state.challengeLevels && state.challengeLevels[ch.id]) || 0;
                const maxLvl = (window.Calc && typeof Calc.getChallengeMaxLevel === 'function')
                    ? Calc.getChallengeMaxLevel(ch)
                    : (ch.maxLevel || ch.goalLogs.length); // Dynamically fetch max level
                const isMax = currentLvl >= maxLvl;
                const nextGoalLog = gameLogic.getChallengeGoalLog(ch.id);
                const reward = gameLogic.getChallengeReward(ch.id);
                const isActive = state.activeChallenge === ch.id;

                // 報酬のテキスト表現 (対象を明示)
                let rewardText = "";
                const getTargetName = (t) => {
                    if (t === 'global') return "全次元生産力";
                    if (t === 'tick') return "Tick購入間隔";
                    if (t === 'sacrifice') return "次元供犠効率";
                    if (t === 'gravity') return "重力デバフ";
                    if (t === 'ip') return "IP獲得量";
                    if (typeof t === 'number') return "T" + (t + 1) + "購入間隔";
                    return "";
                };

                const getRewardText = (lvl) => {
                    if (lvl <= 0) return "未達成";

                    if (ch.id === 1 && lvl >= 6) return "一括即時購入 ＋ 全次元生産 x" + [250, 1000, 5000][lvl - 6];
                    if (ch.id === 2 && lvl >= 6) return "時間減衰無効 ＋ 全次元生産 x" + [250, 1000, 5000][lvl - 6];
                    if (ch.id === 3 && lvl >= 6) return "T2一括即時購入 ＋ T1〜T4生産 x" + [500, 2000, 10000][lvl - 6];
                    if (ch.id === 4 && lvl >= 6) return "T1一括即時購入 ＋ T1生産 x" + [500, 2000, 10000][lvl - 6];
                    if (ch.id === 6 && lvl >= 6) return "精密自動クランチ ＋ IP獲得 x" + ["100", "1e4", "1e6"][Math.min(2, lvl - 6)];
                    if (ch.id === 7 && lvl >= 6) return "重力95%削減 ＋ 全次元生産 x" + ["1e5", "1e10", "1e20"][Math.min(2, lvl - 6)];
                    if (ch.id === 8 && lvl >= 6) return "自動次元供犠 ＋ 供犠倍率 x" + ["1e4", "1e8", "1e15"][Math.min(2, lvl - 6)];
                    if (ch.id === 9 && lvl >= 6) return "T3〜T8一括即時 ＋ T8生産 x" + ["1e6", "1e12", "1e25"][Math.min(2, lvl - 6)];
                    if (ch.id === 10 && lvl >= 6) return "IP獲得 x10 ＋ 結晶化CP +" + ["25%", "60%", "120%"][Math.min(2, lvl - 6)];

                    const r = gameLogic.getChallengeReward(ch.id, lvl);
                    
                    if (ch.id === 6) {
                        if (lvl >= 5) return "精密自動クランチ設定パネル解放";
                        if (typeof r === 'number') return "自動クランチ動作間隔: " + r.toFixed(1) + "s";
                    }
                    if (ch.id === 8) {
                        if (lvl >= 5) return "自動次元供犠 (最適化モード) 解放";
                        if (typeof r === 'number') return "次元供犠の倍率: x" + r.toFixed(1);
                    }
                    if (ch.id === 9) {
                        if (lvl >= 5) return "T3〜T8通常次元の即時・一括自動購入解放";
                        if (typeof r === 'number') return "T3〜T8自動購入間隔: " + r.toFixed(2) + "s";
                    }

                    if (r === 'max') return "一括即時購入 (Buy Max)";
                    if (r === 'immune') return "時間減衰デバフの完全無効化";
                    if (ch.id === 7 && lvl >= 5) return "重力デバフ 95% 削減";

                    // 通常報酬の数値表示
                    if (typeof r === 'number') {
                        if (ch.rewardType === 'interval') return getTargetName(ch.targetDim) + ": " + r.toFixed(2) + "s";
                        if (ch.rewardType === 'mult') return getTargetName(ch.targetDim) + " x" + r.toFixed(1);
                        if (ch.rewardType === 'cost') return "コスト増加率 ^" + r.toFixed(2);
                        if (ch.rewardType === 'autobuyer') return "購入間隔: " + r.toFixed(1) + "s";
                    }
                    if (r === 'precision') return "精密クランチ";
                    if (r === 'auto') return "自動供犠";

                    return "報酬強化";
                };

                const currentRewardText = getRewardText(currentLvl);
                const nextRewardText = !isMax ? getRewardText(currentLvl + 1) : "MAX 達成済み";

                let levelAdjustmentHtml = "";
                const achievementsCount = (state.achievements && state.achievements.length) || 0;
                if (achievementsCount >= 36) {
                    const maxClearLvl = Math.min(maxLvl, (state.challengeMaxLevels && state.challengeMaxLevels[ch.id]) || 0);
                    const downDisabled = (currentLvl === 0 || isActive) ? 'disabled' : '';
                    const upDisabled = (currentLvl >= maxClearLvl || isActive) ? 'disabled' : '';
                    levelAdjustmentHtml = `
                        <div class="level-adjustment-block" style="margin-top:10px; display:flex; align-items:center; justify-content:space-between; font-size:0.75rem; background:rgba(255,255,255,0.05); padding:6px; border-radius:4px;">
                            <span style="color:var(--text-dim);">難易度調整:</span>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <button class="buy-btn" style="width:24px; height:24px; padding:0; line-height:20px; font-size:0.8rem;" id="ch-down-${ch.id}" ${downDisabled}>ー</button>
                                <span style="font-weight:bold; width:36px; text-align:center;">Lv.${currentLvl}</span>
                                <button class="buy-btn" style="width:24px; height:24px; padding:0; line-height:20px; font-size:0.8rem;" id="ch-up-${ch.id}" ${upDisabled}>＋</button>
                            </div>
                        </div>
                    `;
                } else {
                    levelAdjustmentHtml = `
                        <div class="level-adjustment-block" style="margin-top:10px; text-align:center; font-size:0.7rem; color:var(--text-dim); background:rgba(0,0,0,0.2); padding:6px; border-radius:4px; border:1px dashed #444;">
                            🔒 難易度調整 (実績36個で解放: 現在${achievementsCount}個)
                        </div>
                    `;
                }

                const div = document.createElement('div');
                div.className = `upgrade-card ${isActive ? 'active' : ''} ${isMax ? 'bought' : ''}`;
                div.style.position = 'relative';
                if (isMax) div.style.borderColor = 'var(--color-infinity)';
                if (isActive) div.style.borderColor = 'var(--color-danger)';

                div.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <div class="card-title">${ch.name} <span style="color:var(--text-dim); font-size:0.8rem;">Lv.${currentLvl}</span></div>
                            <div class="card-desc" style="font-size:0.75rem;">${ch.desc}</div>
                        </div>
                        ${isMax ? '<span style="color:var(--color-infinity); font-weight:bold; font-size:0.7rem;">★ MAX</span>' : ''}
                    </div>
                    
                    <div style="margin-top:12px; background: rgba(0,0,0,0.2); padding: 8px; border-radius: 4px;">
                        <div style="display:flex; justify-content:space-between; font-size:0.7rem; margin-bottom:4px;">
                            <span style="color:var(--text-dim);">現在の報酬:</span>
                            <b style="color:var(--color-secondary)">${currentRewardText}</b>
                        </div>
                        <div style="display:flex; justify-content:space-between; font-size:0.7rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top:4px;">
                            <span style="color:var(--text-dim);">次回の報酬:</span>
                            <b style="color:${isMax ? 'var(--color-infinity)' : 'var(--color-primary)'}">${isMax ? 'MAX 達成済み' : nextRewardText}</b>
                        </div>
                    </div>

                    <div style="margin-top:10px; display:flex; justify-content:space-between; font-size:0.7rem; padding: 0 4px;">
                        <span style="color:var(--text-dim);">目標: <b style="color:${isMax ? 'var(--color-infinity)' : 'var(--color-danger)'}">${isMax ? 'MAX 達成済み' : `e${nextGoalLog.toFixed(0)} 錆`}</b></span>
                    </div>

                    ${levelAdjustmentHtml}

                    <button class="buy-btn" style="width:100%; margin-top:12px; height:28px; font-size:0.75rem;" 
                            id="handle-ch-${ch.id}">
                        ${isActive ? '挑戦中止' : (isMax ? 'さらなる高みへ' : '挑戦開始')}
                    </button>
                `;
                this.elements.challengeList.appendChild(div);
                
                const btn = document.getElementById(`handle-ch-${ch.id}`);
                if (btn) btn.onclick = () => {
                    if (window.SoundManager) SoundManager.play('click');
                    if (isActive) {
                        const elapsed = Date.now() - (state.challengeStartTime || state.startTime || Date.now());
                        if (elapsed >= 1800000 && !state.achievements.includes('ach_unyielding_craft')) {
                            state.achievements.push('ach_unyielding_craft');
                            if (this.showToast) {
                                this.showToast({
                                    id: 'ach_unyielding_craft',
                                    name: '不屈の職人',
                                    icon: '🛡️',
                                    desc: 'ICに30分以上挑戦し続けた状態でギブアップ（Exit）する'
                                });
                            }
                        }
                        if (state.achievements.includes('ach_unyielding_craft')) {
                            const currentLvl = state.challengeLevels[state.activeChallenge] || 0;
                            if (currentLvl > 0) {
                                state.challengeLevels[state.activeChallenge] = currentLvl - 1;
                            }
                            if (this.showToast) {
                                this.showToast({
                                    name: 'セーフティ作動',
                                    icon: '🛡️',
                                    desc: '難易度を下げました'
                                });
                            }
                        }
                        if (window.Action && typeof Action.exitChallenge === 'function') {
                            Action.exitChallenge(true);
                        } else {
                            if (!state.challengeCooldowns) state.challengeCooldowns = {};
                            state.challengeCooldowns[state.activeChallenge] = Date.now() + 180000;
                            state.activeChallenge = null;
                            gameLogic.applyReset('infinity', true, false);
                            saveGame();
                        }
                    } else {
                        const now = Date.now();
                        const cdExpire = (state.challengeCooldowns && state.challengeCooldowns[ch.id]) || 0;
                        const isOnCooldown = (window.Action && typeof Action.isChallengeOnCooldown === 'function')
                            ? Action.isChallengeOnCooldown(ch.id, now)
                            : (cdExpire > now);
                        if (isOnCooldown || cdExpire > now) {
                            const remainSec = Math.max(1, Math.ceil((cdExpire - now) / 1000));
                            if (this.showToast) {
                                this.showToast({
                                    name: '⏳ クールダウン中',
                                    icon: '⏳',
                                    desc: `この挑戦は中断されたためクールダウン中です（残り ${remainSec}秒）。`,
                                    tier: 'warning'
                                });
                            }
                            this.updateChallengeCooldownButtons();
                            return;
                        }
                        if (confirm(`${ch.name}を開始？リセットされます。`)) {
                            if (window.Action && typeof Action.startChallenge === 'function') {
                                Action.startChallenge(ch.id);
                            } else {
                                state.activeChallenge = ch.id;
                                gameLogic.applyReset('infinity', true, false);
                            }
                        }
                    }
                    this.update(true);
                };

                if (achievementsCount >= 36) {
                    const downBtn = document.getElementById(`ch-down-${ch.id}`);
                    if (downBtn) downBtn.onclick = () => {
                        if (window.SoundManager) SoundManager.play('click');
                        state.challengeLevels[ch.id] = currentLvl - 1;
                        if (!state.achievements.includes('ach_ic_downshift')) {
                            state.achievements.push('ach_ic_downshift');
                            if (this.showToast) {
                                this.showToast({
                                    id: 'ach_ic_downshift',
                                    name: '戦術的撤退',
                                    icon: '📉',
                                    desc: '初めて手動で無限挑戦（IC）のレベルを引き下げる'
                                });
                            }
                        }
                        saveGame();
                        this.update(true);
                    };

                    const upBtn = document.getElementById(`ch-up-${ch.id}`);
                    if (upBtn) upBtn.onclick = () => {
                        const maxClearLvl = Math.min(maxLvl, (state.challengeMaxLevels && state.challengeMaxLevels[ch.id]) || 0);
                        if (currentLvl < maxClearLvl) {
                            if (window.SoundManager) SoundManager.play('click');
                            state.challengeLevels[ch.id] = currentLvl + 1;
                            saveGame();
                            this.update(true);
                        }
                    };
                }
            });
            this.updateChallengeCooldownButtons();
        },



        updateStatUI: function() {
            if (!this.elements.statContainer) return;
            // ユーザーが統計テキストを選択・コピー中なら再描画で選択を解除しない
            if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
                const sel = window.getSelection();
                if (sel && !sel.isCollapsed && ((sel.anchorNode && this.elements.statContainer.contains(sel.anchorNode)) || (sel.focusNode && this.elements.statContainer.contains(sel.focusNode)))) {
                    return;
                }
            }
            const notation = state.notation;

            // 進捗フラグ（ネタバレ防止: 未到達の階層・システムは非表示）
            const hasCryst = ((state.totalCrystallizationCount || 0) > 0 || (state.crystallizationCount || 0) > 0 || (state.crystalPoints || 0) > 0 || (state.rawCrystallon || 0) > 0 || decGte(state.pointsLog, 924.75));
            const hasInf = ((state.totalInfinityCount || 0) > 0 || (state.infinityCount || 0) > 0 || decGt(state.infinityPointsLog, -Infinity) || hasCryst);
            const hasPre = ((state.totalPrestigeCount || 0) > 0 || (state.prestigeCount || 0) > 0 || decGt(state.prestigePointsLog, -Infinity) || hasInf);
            const hasAuto = Boolean(state.hasUnlockedAutomation) || hasInf || hasCryst || !!state.debugMode;
            const hasEternity = ((state.eternalCount || 0) > 0 || decGt(state.eternityPointsLog, -Infinity));

            // フィルタ状態の検証（未解禁タブが選ばれていたら all に戻す）
            if (!this._statFilterMode) this._statFilterMode = 'all';
            if (this._statFilterMode === 'auto' && !hasAuto) this._statFilterMode = 'all';
            if (this._statFilterMode === 'crystal' && !hasCryst) this._statFilterMode = 'all';
            const filterMode = this._statFilterMode;

            // 構造コンテナを初回のみ作成（フィルタボタンが毎フレーム破壊されないようにする）
            let filterBar = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('stat-filter-bar') : null;
            let bodyHost = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('stat-body-host') : null;
            if (!filterBar || !bodyHost) {
                if (typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof this.elements.statContainer.appendChild === 'function') {
                    this.elements.statContainer.innerHTML = '';
                    filterBar = document.createElement('div');
                    if (typeof filterBar.setAttribute === 'function') filterBar.setAttribute('id', 'stat-filter-bar');
                    else filterBar.id = 'stat-filter-bar';
                    filterBar.className = 'stat-filter-bar';
                    bodyHost = document.createElement('div');
                    if (typeof bodyHost.setAttribute === 'function') bodyHost.setAttribute('id', 'stat-body-host');
                    else bodyHost.id = 'stat-body-host';
                    this.elements.statContainer.appendChild(filterBar);
                    this.elements.statContainer.appendChild(bodyHost);
                    this._lastStatFilterHash = null;
                }
            }

            const showFilterBar = hasAuto || hasCryst;
            const filterHash = `${showFilterBar ? 1 : 0}|${hasAuto ? 1 : 0}|${hasCryst ? 1 : 0}|${filterMode}`;
            if (filterBar && filterHash !== this._lastStatFilterHash) {
                this._lastStatFilterHash = filterHash;
                if (!showFilterBar) {
                    if (filterBar.style) filterBar.style.display = 'none';
                    filterBar.innerHTML = '';
                } else {
                    if (filterBar.style) filterBar.style.display = 'flex';
                    const btns = [
                        { id: 'all', label: '📊 すべて' },
                        { id: 'manual', label: '🛠️ 手動・一般' }
                    ];
                    if (hasAuto) btns.push({ id: 'auto', label: '🤖 自動化統計' });
                    if (hasCryst) btns.push({ id: 'crystal', label: '💎 錆結晶統計' });
                    filterBar.innerHTML = btns.map(b =>
                        `<button type="button" class="stat-filter-btn ${filterMode === b.id ? 'active' : ''}" data-stat-filter="${b.id}">${b.label}</button>`
                    ).join('');
                    if (typeof filterBar.querySelectorAll === 'function') {
                        filterBar.querySelectorAll('.stat-filter-btn').forEach(btn => {
                            btn.onclick = () => {
                                this._statFilterMode = btn.getAttribute('data-stat-filter') || 'all';
                                this.updateStatUI();
                            };
                        });
                    }
                }
            }

            const statItem = (label, real, game) => `
                <div class="stat-item" style="border-bottom: 1px solid #333; padding: 5px 0;">
                    <span class="stat-label" style="display:block; font-size:0.8rem; color:#888;">${label}</span>
                    <span class="stat-value" style="font-size:0.9rem;">実: ${formatTime(real)} / <span style="color:var(--color-secondary)">ゲ: ${formatTime(game)}</span></span>
                </div>`;

            const showManual = (filterMode === 'all' || filterMode === 'manual');
            const showAuto = hasAuto && (filterMode === 'all' || filterMode === 'auto');
            const showCryst = hasCryst && (filterMode === 'all' || filterMode === 'crystal');

            const maxRustLog = (state.maxPointsLog !== undefined && state.maxPointsLog !== null && decGt(state.maxPointsLog, state.pointsLog))
                ? state.maxPointsLog
                : state.pointsLog;
            const totalRustLog = (state.totalRustLog !== undefined && state.totalRustLog !== null && decGt(state.totalRustLog, maxRustLog))
                ? state.totalRustLog
                : maxRustLog;
            const effRpsLog = (window.Calc && typeof Calc.getEffectiveRustPerSecLog === 'function')
                ? Calc.getEffectiveRustPerSecLog()
                : new Decimal(-Infinity);

            const totalNewsCount = (window.GAME_DATA && Array.isArray(GAME_DATA.news)) ? GAME_DATA.news.length : 0;
            const seenNewsUniqueCount = Array.isArray(state.seenNewsIds) ? state.seenNewsIds.length : 0;
            const totalAchCount = (window.GAME_DATA && Array.isArray(GAME_DATA.achievements)) ? GAME_DATA.achievements.length : 0;
            const unlockedAchCount = Array.isArray(state.achievements) ? state.achievements.length : 0;

            let sectionsHtml = '';

            // 1. 錆・資源統計（手動・一般）
            if (showManual) {
                sectionsHtml += `
                <div class="stat-group" style="margin-top:8px; background:rgba(0,0,0,0.2); padding:10px; border-radius:5px;">
                    <strong style="font-size:0.82rem; color:var(--color-primary)">⚙️ 錆・資源統計</strong>
                    <div class="stat-item"><span class="stat-label">現在の錆</span><span class="stat-value">${formatLog(state.pointsLog, notation)}</span></div>
                    <div class="stat-item"><span class="stat-label">最大保有錆 (自己ベスト)</span><span class="stat-value" style="color:#f1c40f;">${formatLog(maxRustLog, notation)}</span></div>
                    <div class="stat-item"><span class="stat-label">累計獲得錆</span><span class="stat-value" style="color:#e67e22;">${formatLog(totalRustLog, notation)}</span></div>
                    <div class="stat-item"><span class="stat-label">現在の毎秒生産 (RPS)</span><span class="stat-value">${formatLog(effRpsLog, notation)}/s</span></div>
                    <div class="stat-item"><span class="stat-label">実績達成</span><span class="stat-value">${unlockedAchCount} / ${totalAchCount} (x${formatLog(gameLogic.getAchievementMultLog(), notation)})</span></div>
                    ${hasPre ? `<div class="stat-item"><span class="stat-label">保有・錆の記憶 (PP)</span><span class="stat-value" style="color:var(--color-prestige);">${decGt(state.prestigePointsLog, -Infinity) ? formatLog(state.prestigePointsLog, notation) : '0'} (x${formatLog(gameLogic.getPrestigeMultLog(), notation)})</span></div>` : ''}
                    ${hasInf ? `<div class="stat-item"><span class="stat-label">保有・∞錆 (IP)</span><span class="stat-value" style="color:var(--color-infinity);">${formatLog(state.infinityPointsLog, notation)} ${state.isInfinityBroken ? '[限界突破済]' : ''}</span></div>` : ''}
                    ${hasEternity ? `<div class="stat-item"><span class="stat-label">保有・永錆 (EP)</span><span class="stat-value" style="color:var(--color-eternal);">${formatLog(state.eternityPointsLog, notation)}</span></div>` : ''}
                </div>`;

                // 2. 時間・回数統計（進捗に応じて行を表示）
                sectionsHtml += `
                <div class="stat-group" style="margin-top:10px; background:rgba(0,0,0,0.2); padding:10px; border-radius:5px;">
                    <strong style="font-size:0.82rem; color:var(--color-primary)">⏳ 時間・回数統計</strong>
                    ${statItem("プレイ合計", state.totalRealTime, state.totalGameTime)}
                    ${hasPre ? statItem("今回の転生", state.prestigeRealTime, state.prestigeGameTime) : ''}
                    ${hasInf ? statItem("今回のクランチ", state.infinityRealTime, state.infinityGameTime) : ''}
                    ${hasCryst ? statItem("今回の結晶化", state.crystallizationRealTime || 0, state.crystallizationGameTime || 0) : ''}
                    <div class="stat-item"><span class="stat-label">手動研磨回数</span><span class="stat-value">${(state.totalClicks || 0).toLocaleString()}回</span></div>
                    ${hasPre ? `<div class="stat-item"><span class="stat-label">転生回数</span><span class="stat-value">${state.prestigeCount || 0}回 (累計: ${state.totalPrestigeCount || 0}回)</span></div>` : ''}
                    ${hasInf ? `<div class="stat-item"><span class="stat-label">無限回数 (BC)</span><span class="stat-value">${state.infinityCount || 0}回 (累計: ${state.totalInfinityCount || 0}回)</span></div>` : ''}
                    ${hasCryst ? `<div class="stat-item"><span class="stat-label">結晶化回数</span><span class="stat-value">${state.crystallizationCount || 0}回 (累計: ${state.totalCrystallizationCount || 0}回)</span></div>` : ''}
                </div>`;
            }

            // 3. 自動化統計（自動化解放後のみ表示）
            if (showAuto) {
                const as = state.autoStats || { dimBuys: 0, tickBuys: 0, upgradeBuys: 0, crunches: 0, prestiges: 0, sacrifices: 0, autoClicks: 0 };
                const activeCount = (typeof this.getActiveAutobuyerCount === 'function') ? this.getActiveAutobuyerCount() : 0;
                const unlockedCount = (typeof this.getUnlockedAutobuyerCount === 'function') ? this.getUnlockedAutobuyerCount() : 0;
                const curAutoClickRate = (window.Calc && typeof Calc.getAutoClickRate === 'function') ? Calc.getAutoClickRate() : 0;
                const rawAutoClickRate = (window.Calc && typeof Calc.getRawAutoClickRate === 'function') ? Calc.getRawAutoClickRate() : curAutoClickRate;
                const autoClickStatus = rawAutoClickRate <= 0
                    ? '未解放'
                    : (state.autobuyers && state.autobuyers.autoClick === false ? `OFF (潜在 ${rawAutoClickRate.toFixed(1)}回/s)` : `ON (${curAutoClickRate.toFixed(1)}回/s)`);

                sectionsHtml += `
                <div class="stat-group" style="margin-top:10px; background:rgba(46, 204, 113, 0.08); border:1px solid rgba(46, 204, 113, 0.25); padding:10px; border-radius:5px;">
                    <strong style="font-size:0.82rem; color:#2ecc71">🤖 自動化統計</strong>
                    <div class="stat-item"><span class="stat-label">稼働中の自動化</span><span class="stat-value">${activeCount} / ${unlockedCount}</span></div>
                    <div class="stat-item"><span class="stat-label">自動クリック</span><span class="stat-value">${autoClickStatus} (累計: ${Math.floor(as.autoClicks || 0).toLocaleString()}回)</span></div>
                    <div class="stat-item"><span class="stat-label">自動次元購入</span><span class="stat-value">${(as.dimBuys || 0).toLocaleString()}個</span></div>
                    <div class="stat-item"><span class="stat-label">自動Tick購入</span><span class="stat-value">${(as.tickBuys || 0).toLocaleString()}回</span></div>
                    <div class="stat-item"><span class="stat-label">自動強化購入</span><span class="stat-value">${(as.upgradeBuys || 0).toLocaleString()}回</span></div>
                    ${hasPre ? `<div class="stat-item"><span class="stat-label">自動転生</span><span class="stat-value">${(as.prestiges || 0).toLocaleString()}回</span></div>` : ''}
                    ${hasInf ? `<div class="stat-item"><span class="stat-label">自動クランチ</span><span class="stat-value">${(as.crunches || 0).toLocaleString()}回</span></div>` : ''}
                    ${hasInf ? `<div class="stat-item"><span class="stat-label">自動次元供犠</span><span class="stat-value">${(as.sacrifices || 0).toLocaleString()}回</span></div>` : ''}
                </div>`;
            }

            // 4. 錆結晶統計（結晶化解禁後のみ表示）
            if (showCryst) {
                const cm = state.crystalMass || { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
                const totalMass = (cm.goethite || 0) + (cm.hematite || 0) + (cm.magnetite || 0) + (cm.akaganeite || 0);
                const massCap = (window.Calc && typeof Calc.getMaxCrystalMassCap === 'function') ? Calc.getMaxCrystalMassCap() : (state.crystalMassCap || 100);
                const totalSculptures = (window.GAME_DATA && Array.isArray(GAME_DATA.sculptures)) ? GAME_DATA.sculptures.length : 10;
                const craftedSculptures = Array.isArray(state.unlockedSculptures) ? state.unlockedSculptures.length : 0;
                const slots = Array.isArray(state.exhibitionSlots) ? state.exhibitionSlots : [null];
                const exhibitedCount = slots.filter(Boolean).length;
                const maxPolishLvl = state.sculpturePolish
                    ? Object.values(state.sculpturePolish).reduce((mx, p) => Math.max(mx, (p && p.level) || 0), 0)
                    : 0;
                const totalStudies = (window.GAME_DATA && Array.isArray(GAME_DATA.crystalStudies)) ? GAME_DATA.crystalStudies.filter(st => !st.isLockedForVer17).length : 0;
                const unlockedStudies = Array.isArray(state.unlockedStudies) ? state.unlockedStudies.length : 0;
                const trialClearedTotal = state.trialLevels
                    ? Object.values(state.trialLevels).reduce((sum, v) => sum + (Number(v) || 0), 0)
                    : 0;
                const heVal = (state.crystalResonance && state.crystalResonance.harmonicEnergy) ? state.crystalResonance.harmonicEnergy : 0;
                const resMode = (state.crystalResonance && state.crystalResonance.activeMode) || 'needle';
                const resModeLabel = resMode === 'needle' ? '針相共鳴' : resMode === 'plate' ? '板相共鳴' : resMode === 'octa' ? '八相共鳴' : '交響共鳴';

                sectionsHtml += `
                <div class="stat-group" style="margin-top:10px; background:rgba(162, 107, 253, 0.09); border:1px solid rgba(162, 107, 253, 0.3); padding:10px; border-radius:5px;">
                    <strong style="font-size:0.82rem; color:#c084fc">💎 錆結晶統計</strong>
                    <div class="stat-item"><span class="stat-label">保有結晶点 (CP) / 粗結晶</span><span class="stat-value" style="color:#c084fc;">${(state.crystalPoints || 0).toLocaleString()} CP / ${(state.rawCrystallon || 0).toLocaleString()}</span></div>
                    <div class="stat-item"><span class="stat-label">結晶質量合計 / 上限</span><span class="stat-value">${totalMass.toFixed(2)}g / ${massCap.toLocaleString()}g</span></div>
                    <div class="stat-item"><span class="stat-label">結晶相内訳 (針/赤/磁/アカ)</span><span class="stat-value" style="font-size:0.8rem;">🟡${(cm.goethite || 0).toFixed(1)}g / 🔴${(cm.hematite || 0).toFixed(1)}g / 🔵${(cm.magnetite || 0).toFixed(1)}g / 🟢${(cm.akaganeite || 0).toFixed(1)}g</span></div>
                    <div class="stat-item"><span class="stat-label">彫刻クラフト / 展示 / 最高研磨</span><span class="stat-value">${craftedSculptures}/${totalSculptures}種 ・ 展示 ${exhibitedCount}/${slots.length} ・ Lv.${maxPolishLvl}</span></div>
                    <div class="stat-item"><span class="stat-label">格子研究 / 試練累計Lv</span><span class="stat-value">${unlockedStudies}/${totalStudies}研究 ・ 試練 Lv.${trialClearedTotal}</span></div>
                    <div class="stat-item"><span class="stat-label">調和エネルギー / 研磨粉 / 吹鳴</span><span class="stat-value">HE ${heVal.toFixed(1)} (${resModeLabel}) ・ 粉 ${Math.floor(state.crystalPolishingPowder || 0)} ・ 吹鳴 ${state.crystalReactorBlowouts || 0}回</span></div>
                </div>`;
            }

            // 5. マイルストーン & ニュース・新聞統計（手動・一般）
            if (showManual) {
                let milestonesHtml = "";
                const pmCount = (state.prestigeMilestones || []).length;
                const imCount = (state.infinityMilestones || []).length;
                const cmCount = (state.crystalMilestones || []).length;
                if (pmCount > 0 || (hasInf && imCount > 0) || (hasCryst && cmCount > 0)) {
                    let listItems = (state.prestigeMilestones || []).map(mId => {
                        const m = GAME_DATA.prestigeMilestones.find(x => x.id === mId);
                        if (!m) return "";
                        let condText = "";
                        if (m.goal !== undefined) condText = `${m.goal}回`;
                        else if (m.goalPP !== undefined) condText = `${m.goalPP}PP`;
                        else if (m.goalRust !== undefined) condText = `e${m.goalRust}錆`;
                        return `<div style="font-size:0.75rem; border-bottom:1px solid rgba(255,255,255,0.05); padding:2px 0;">・${m.name} (${condText}): ${m.desc}</div>`;
                    }).join("");
                    const summaryParts = [];
                    if (hasPre) summaryParts.push(`転生 ${pmCount}/${GAME_DATA.prestigeMilestones.length}`);
                    if (hasInf) summaryParts.push(`無限 ${imCount}/${GAME_DATA.infinityMilestones.length}`);
                    if (hasCryst && GAME_DATA.crystalMilestones) summaryParts.push(`結晶 ${cmCount}/${GAME_DATA.crystalMilestones.length}`);
                    milestonesHtml = `<div class="stat-group" style="margin-top:10px; background:rgba(0,100,0,0.15); padding:10px; border-radius:5px;"><strong style="font-size:0.8rem; color:#4caf50">🚩 達成マイルストーン (${summaryParts.join(' / ')})</strong><div style="margin-top:5px;">${listItems}</div></div>`;
                }

                sectionsHtml += `
                ${milestonesHtml}
                <div class="stat-group" style="margin-top:10px; background:rgba(0,0,0,0.2); padding:10px; border-radius:5px;">
                    <strong style="font-size:0.8rem; color:var(--color-primary)">📰 ニュース・新聞統計</strong>
                    <div class="stat-item"><span class="stat-label">ニュース読み込み回数</span><span class="stat-value">${state.newsDisplayCount || 0}回</span></div>
                    <div class="stat-item"><span class="stat-label">新聞記事閲覧回数</span><span class="stat-value">${state.newspaperReadCount || 0}回</span></div>
                    <div class="stat-item"><span class="stat-label">既読記事コレクション</span><span class="stat-value">${seenNewsUniqueCount} / ${totalNewsCount}種</span></div>
                </div>`;
            }

            if (bodyHost) {
                if (bodyHost.innerHTML !== sectionsHtml) {
                    bodyHost.innerHTML = sectionsHtml;
                }
            } else if (this.elements.statContainer.innerHTML !== sectionsHtml) {
                this.elements.statContainer.innerHTML = sectionsHtml;
            }
        },

        showOfflineReport: function() {
            if (!state.hasOfflineTime || !this.elements.offlineModal) return;
            
            if (this.elements.offlineTimeText) {
                this.elements.offlineTimeText.textContent = `あなたは ${formatTime(state.storedOfflineTime)} 分の計算時間を貯蔵しています。`;
            }

            // オフライン追いつき成果の表示 (Phase 1 拡張)
            const summaryContainer = this.elements.offlineSummaryContainer || document.getElementById('offline-summary-container');
            if (summaryContainer) {
                const s = state.lastOfflineSummary;
                if (s) {
                    const notation = state.notation || 'Scientific';
                    let html = `<div style="font-weight: bold; margin-bottom: 6px; color: var(--color-primary); border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 4px;">📊 オフライン追いつき成果:</div>`;
                    let hasItems = false;
                    if (s.rustGainedLog && decGt(s.rustGainedLog, -Infinity)) {
                        html += `<div style="margin: 3px 0;">・錆獲得: <strong style="color: #e67e22;">+${formatLog(s.rustGainedLog, notation)}</strong></div>`;
                        hasItems = true;
                    }
                    if (s.ppGainedLog && decGt(s.ppGainedLog, -Infinity) && (state.totalPrestigeCount > 0 || state.crystallizationCount >= 1)) {
                        html += `<div style="margin: 3px 0;">・記憶獲得 (PP): <strong style="color: #3498db;">+${formatLog(s.ppGainedLog, notation)}</strong></div>`;
                        hasItems = true;
                    }
                    if (s.ipGainedLog && decGt(s.ipGainedLog, -Infinity)) {
                        html += `<div style="margin: 3px 0;">・無限ポイント (IP): <strong style="color: var(--color-infinity);">+${formatLog(s.ipGainedLog, notation)}</strong></div>`;
                        hasItems = true;
                    }
                    if (state.crystallizationCount >= 1) {
                        if (s.massGained > 0) {
                            html += `<div style="margin: 3px 0;">・結晶質量析出: <strong style="color: #2ecc71;">+${s.massGained.toFixed(2)}g</strong></div>`;
                            hasItems = true;
                        }
                        if (s.heGained > 0) {
                            html += `<div style="margin: 3px 0;">・調和エネルギー (HE): <strong style="color: #9b59b6;">+${s.heGained.toFixed(1)}</strong></div>`;
                            hasItems = true;
                        }
                        if (s.sculptureXpGained > 0) {
                            html += `<div style="margin: 3px 0;">・展示彫刻研磨XP: <strong style="color: #f1c40f;">+${s.sculptureXpGained.toFixed(0)} XP</strong></div>`;
                            hasItems = true;
                        }
                    }
                    if (hasItems) {
                        summaryContainer.innerHTML = html;
                        summaryContainer.style.display = 'block';
                    } else {
                        summaryContainer.style.display = 'none';
                    }
                } else {
                    summaryContainer.style.display = 'none';
                }
            }

            // オフラインモーダル文言の Clean Separation
            const noteEl = this.elements.offlineNoteText || document.getElementById('offline-note-text');
            if (noteEl) {
                const isPostBC = (state.infinityCount > 0) || (state.totalInfinityCount > 0) || (state.crystallizationCount > 0);
                if (isPostBC) {
                    noteEl.textContent = '※高速処理中は自動転生や自動BCが正確にシミュレートされます。';
                } else {
                    noteEl.textContent = '※高速処理中はゲーム内の自動機能が正確にシミュレートされます。';
                }
            }

            // アニメーションを伴う表示
            this.elements.offlineModal.style.display = 'flex';
            this.elements.offlineModal.classList.add('modal-show');
            
            state.hasOfflineTime = false;
        },

        closeOfflineModal: function() {
            if (this.elements.offlineModal) {
                this.elements.offlineModal.classList.remove('modal-show');
                setTimeout(() => {
                    this.elements.offlineModal.style.display = 'none';
                }, 300);
            }
        },

        // --- Phase 3: Crystallization Onboarding Tutorial Methods ---
        crystTutorialPage: 1,

        showCrystallizationTutorial: function(force = false) {
            if (!force && state.hasSeenCrystallizationTutorial) return;
            this.crystTutorialPage = 1;
            this.updateTutorialPage();
            const modal = this.elements.crystallizationTutorialModal || document.getElementById('crystallization-tutorial-modal');
            if (modal) {
                modal.style.display = 'flex';
                modal.style.alignItems = 'center';
                modal.style.justifyContent = 'center';
            }
            state.hasSeenCrystallizationTutorial = true;
            if (typeof saveGame === 'function') saveGame();
        },

        closeCrystallizationTutorial: function() {
            const modal = this.elements.crystallizationTutorialModal || document.getElementById('crystallization-tutorial-modal');
            if (modal) modal.style.display = 'none';
        },

        setTutorialPage: function(pageNum) {
            this.crystTutorialPage = Math.max(1, Math.min(3, pageNum));
            this.updateTutorialPage();
        },

        updateTutorialPage: function() {
            for (let p = 1; p <= 3; p++) {
                const pageEl = document.getElementById(`cryst-tutorial-page-${p}`);
                if (pageEl) pageEl.style.display = (p === this.crystTutorialPage) ? 'block' : 'none';
            }
            const indicator = this.elements.crystTutorialPageIndicator || document.getElementById('cryst-tutorial-page-indicator');
            if (indicator) indicator.textContent = `${this.crystTutorialPage} / 3`;
            const prevBtn = this.elements.crystTutorialPrevBtn || document.getElementById('cryst-tutorial-prev-btn');
            const nextBtn = this.elements.crystTutorialNextBtn || document.getElementById('cryst-tutorial-next-btn');
            const finishBtn = this.elements.crystTutorialFinishBtn || document.getElementById('cryst-tutorial-finish-btn');
            if (prevBtn) prevBtn.style.display = (this.crystTutorialPage > 1) ? 'inline-block' : 'none';
            if (nextBtn) nextBtn.style.display = (this.crystTutorialPage < 3) ? 'inline-block' : 'none';
            if (finishBtn) finishBtn.style.display = (this.crystTutorialPage === 3) ? 'inline-block' : 'none';
        },

        // --- Phase 1: Onboarding & Communication System (Major Update & Changelog) ---
        showMajorUpdatePopup: function(force = false) {
            if (!force && typeof state !== 'undefined' && state.lastSeenMajorUpdateVersion === '0.1.7') {
                return false;
            }
            this.renderMajorUpdateHighlights();
            const modal = this.elements.majorUpdatePopupModal || document.getElementById('major-update-popup-modal');
            if (modal) {
                modal.style.display = 'flex';
                modal.style.alignItems = 'center';
                modal.style.justifyContent = 'center';
            }
            return true;
        },

        closeMajorUpdatePopup: function(markSeen = true) {
            const modal = this.elements.majorUpdatePopupModal || document.getElementById('major-update-popup-modal');
            if (modal) {
                modal.style.display = 'none';
            }
            if (markSeen && typeof state !== 'undefined') {
                state.lastSeenMajorUpdateVersion = '0.1.7';
                if (typeof window.saveGame === 'function') {
                    window.saveGame(true);
                } else if (typeof saveGame === 'function') {
                    saveGame(true);
                }
            }
            if (window.SoundManager && typeof SoundManager.play === 'function') {
                SoundManager.play('click');
            }
        },

        checkMajorUpdatePopup: function() {
            if (window.stateManager && window.stateManager.isFreshSave) {
                if (typeof state !== 'undefined' && state) {
                    state.lastSeenMajorUpdateVersion = '0.1.7';
                }
                return;
            }
            if (typeof state !== 'undefined' && state.lastSeenMajorUpdateVersion !== '0.1.7') {
                this.showMajorUpdatePopup(false);
            }
        },

        renderMajorUpdateHighlights: function() {
            const listEl = this.elements.updatePopupHighlightsList || document.getElementById('update-popup-highlights-list');
            if (!listEl) return;
            if (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.changelog)) {
                const v017 = GAME_DATA.changelog.find(c => c.version === '0.1.7');
                if (v017 && Array.isArray(v017.highlights) && v017.highlights.length > 0) {
                    listEl.innerHTML = v017.highlights.map(item => `<li>${item}</li>`).join('');
                }
            }
        },

        renderPatchNotes: function() {
            const container = document.getElementById('patch-notes-list');
            if (!container || container.dataset.rendered === '1') return;
            const notes = (window.GAME_DATA && Array.isArray(GAME_DATA.patchNotes)) ? GAME_DATA.patchNotes : [];
            if (notes.length === 0) {
                container.innerHTML = '<div style="color: #888; font-size: 0.85rem;">現在表示できる修正ログはありません。</div>';
                container.dataset.rendered = '1';
                return;
            }
            const escapeHtml = (str) => String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            container.innerHTML = notes.map((entry, idx) => {
                const tagsHtml = Array.isArray(entry.tags)
                    ? entry.tags.map(t => `<span style="font-size: 0.7rem; padding: 2px 7px; border-radius: 999px; background: rgba(0, 213, 255, 0.14); border: 1px solid rgba(0, 213, 255, 0.35); color: #7ee8ff;">${escapeHtml(t)}</span>`).join('')
                    : '';
                const itemsHtml = Array.isArray(entry.items)
                    ? entry.items.map(it => `<li style="margin-bottom: 4px; line-height: 1.5;">${escapeHtml(it)}</li>`).join('')
                    : '';
                const latestBadge = idx === 0
                    ? '<span style="font-size: 0.68rem; padding: 2px 7px; border-radius: 999px; background: rgba(46, 204, 113, 0.2); border: 1px solid #2ecc71; color: #2ecc71; font-weight: bold;">最新</span>'
                    : '';
                return `
                    <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; padding: 12px 14px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 6px;">
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <span style="font-weight: bold; color: var(--color-infinity); font-size: 0.92rem;">${escapeHtml(entry.version)}</span>
                                ${latestBadge}
                                ${tagsHtml}
                            </div>
                            <span style="font-size: 0.75rem; color: #999;">${escapeHtml(entry.date)}</span>
                        </div>
                        <div style="font-weight: bold; font-size: 0.88rem; color: #f0f0f0; margin-bottom: 6px;">${escapeHtml(entry.title)}</div>
                        <ul style="margin: 0; padding-left: 1.2rem; font-size: 0.8rem; color: #d5d5d5;">
                            ${itemsHtml}
                        </ul>
                    </div>
                `;
            }).join('');
            container.dataset.rendered = '1';
        },

        showChangelogModal: function() {
            this.renderChangelogAccordion();
            const modal = this.elements.changelogModal || document.getElementById('changelog-modal');
            if (modal) {
                modal.style.display = 'flex';
                modal.style.alignItems = 'center';
                modal.style.justifyContent = 'center';
            }
            if (window.SoundManager && typeof SoundManager.play === 'function') {
                SoundManager.play('click');
            }
            return true;
        },

        closeChangelogModal: function() {
            const modal = this.elements.changelogModal || document.getElementById('changelog-modal');
            if (modal) {
                modal.style.display = 'none';
            }
            if (window.SoundManager && typeof SoundManager.play === 'function') {
                SoundManager.play('click');
            }
        },

        showReactorHelpModal: function() {
            const modal = document.getElementById('reactor-help-modal');
            if (modal) {
                modal.style.display = 'flex';
                modal.style.alignItems = 'center';
                modal.style.justifyContent = 'center';
            }
            if (window.SoundManager && typeof SoundManager.play === 'function') {
                SoundManager.play('click');
            }
            return true;
        },

        closeReactorHelpModal: function() {
            const modal = document.getElementById('reactor-help-modal');
            if (modal) {
                modal.style.display = 'none';
            }
            if (window.SoundManager && typeof SoundManager.play === 'function') {
                SoundManager.play('click');
            }
        },

        renderChangelogAccordion: function() {
            const container = this.elements.changelogAccordionContainer || document.getElementById('changelog-accordion-container');
            if (!container) return;
            if (typeof GAME_DATA === 'undefined' || !Array.isArray(GAME_DATA.changelog)) return;

            let html = '';
            GAME_DATA.changelog.forEach((entry, idx) => {
                const isOpen = idx === 0 ? ' open' : '';
                const majorBadge = entry.isMajor ? `<span class="badge-tag" style="background: rgba(162, 107, 253, 0.2); color: #d1b3ff; border: 1px solid rgba(162, 107, 253, 0.6);">🎉 大型アプデ</span>` : '';
                
                let detailsHtml = '';
                if (entry.details) {
                    const cats = [
                        { key: 'features', label: '[新要素]', cls: 'badge-feature' },
                        { key: 'balance', label: '[バランス調整]', cls: 'badge-balance' },
                        { key: 'qol', label: '[QoL・改善]', cls: 'badge-qol' },
                        { key: 'fixes', label: '[不具合修正]', cls: 'badge-fix' }
                    ];

                    cats.forEach(c => {
                        const items = entry.details[c.key];
                        if (Array.isArray(items) && items.length > 0) {
                            detailsHtml += `
                                <div class="changelog-category-block">
                                    <div class="changelog-category-title">
                                        <span class="badge-tag ${c.cls}">${c.label}</span>
                                    </div>
                                    <ul class="changelog-list">
                                        ${items.map(txt => `<li>${txt}</li>`).join('')}
                                    </ul>
                                </div>
                            `;
                        }
                    });
                }

                html += `
                    <details class="changelog-entry" name="changelog-entry"${isOpen}>
                        <summary class="changelog-summary">
                            <div class="changelog-header-row">
                                <div class="changelog-title-group">
                                    <span class="changelog-ver-badge ${entry.isMajor ? 'major' : ''}">v${entry.version}</span>
                                    ${majorBadge}
                                    <span class="changelog-title-text">${entry.title}</span>
                                </div>
                                <span class="changelog-date">${entry.date}</span>
                            </div>
                            <div class="changelog-lead">${entry.summary}</div>
                        </summary>
                        <div class="changelog-detail-body">
                            ${detailsHtml}
                        </div>
                    </details>
                `;
            });

            container.innerHTML = html;
        },

        // --- Phase 2: Dynamic Apprenticeship Guide Tutorial (見習い職人動的チュートリアル) ---
        setTutorialHighlight: function(targetEl, isAmber = false) {
            document.querySelectorAll('.tutorial-highlight-pulse, .tutorial-highlight-pulse-amber').forEach(el => {
                el.classList.remove('tutorial-highlight-pulse', 'tutorial-highlight-pulse-amber');
            });
            if (targetEl && targetEl.classList) {
                targetEl.classList.add(isAmber ? 'tutorial-highlight-pulse-amber' : 'tutorial-highlight-pulse');
            }
        },

        positionTutorialBubble: function(targetEl) {
            const bubble = this.elements.tutorialGuideBubble || document.getElementById('tutorial-guide-bubble');
            if (!bubble) return;

            // モバイル画面（<= 600px）またはターゲット要素が不明/非表示の場合は下部固定ドック
            if (!targetEl || typeof targetEl.getBoundingClientRect !== 'function' || window.innerWidth <= 600) {
                bubble.style.top = '';
                bubble.style.bottom = '75px';
                bubble.style.left = '50%';
                bubble.style.transform = 'translateX(-50%)';
                return;
            }

            const rect = targetEl.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) {
                bubble.style.top = '';
                bubble.style.bottom = '75px';
                bubble.style.left = '50%';
                bubble.style.transform = 'translateX(-50%)';
                return;
            }

            const bubbleWidth = bubble.offsetWidth || 340;
            const bubbleHeight = bubble.offsetHeight || 120;
            const padding = 16;

            let left = rect.left + (rect.width / 2) - (bubbleWidth / 2);
            left = Math.max(padding, Math.min(window.innerWidth - bubbleWidth - padding, left));

            let top;
            if (rect.bottom + bubbleHeight + padding <= window.innerHeight) {
                top = rect.bottom + 12;
            } else if (rect.top - bubbleHeight - 12 >= 60) {
                top = rect.top - bubbleHeight - 12;
            } else {
                top = Math.max(60, window.innerHeight - bubbleHeight - padding);
            }

            bubble.style.transform = 'none';
            bubble.style.bottom = '';
            bubble.style.left = `${left}px`;
            bubble.style.top = `${top}px`;
        },

        updateTutorialGuide: function() {
            if (typeof state === 'undefined') return;
            if (!state.tutorialGuide || typeof state.tutorialGuide !== 'object') {
                const isVeteran = (Number(state.totalPrestigeCount || 0) > 0) ||
                                  (Number(state.prestigeCount || 0) > 0) ||
                                  (Number(state.infinityCount || 0) > 0) ||
                                  (Number(state.totalInfinityCount || 0) > 0) ||
                                  (Number(state.crystallizationCount || 0) > 0) ||
                                  (Number(state.totalCrystallizationCount || 0) > 0);
                state.tutorialGuide = {
                    step: isVeteran ? 5 : 0,
                    completed: isVeteran,
                    enabled: true,
                    dismissed: false
                };
            }

            const tut = state.tutorialGuide;
            const container = this.elements.tutorialGuideContainer || document.getElementById('tutorial-guide-container');
            const toggleBtn = this.elements.toggleTutorialGuideBtn || document.getElementById('toggle-tutorial-guide-btn');
            if (toggleBtn) {
                toggleBtn.textContent = `見習いガイドの表示: ${tut.enabled ? 'ON' : 'OFF'}`;
            }

            // 非活性、完了、一時非表示、ステップ5以上の場合は非表示にしてハイライト解除
            if (tut.completed || !tut.enabled || tut.dismissed || tut.step >= 5) {
                this.setTutorialHighlight(null);
                if (container) container.style.display = 'none';
                return;
            }

            const titleEl = this.elements.tutorialGuideTitle || document.getElementById('tutorial-guide-title');
            const textEl = this.elements.tutorialGuideText || document.getElementById('tutorial-guide-text');
            const indicatorEl = this.elements.tutorialGuideStepIndicator || document.getElementById('tutorial-guide-step-indicator');
            const actionBtn = this.elements.tutorialActionBtn || document.getElementById('tutorial-action-btn');

            let curTab = (typeof currentTab !== 'undefined') ? currentTab : (state.currentTab || 'dimensions');
            const pts = (state.pointsLog && typeof state.pointsLog.toNumber === 'function') ? state.pointsLog.toNumber() : Number(state.pointsLog || 0);

            let targetEl = null;
            let isAmber = false;

            // STEP 0: 錆太郎クリック
            const isReview = !!tut.isReviewing;
            if (tut.step === 0) {
                if (!isReview && ((state.totalClicks && state.totalClicks > 0) || pts > 1)) {
                    tut.step = 1;
                    tut.dismissed = false;
                    this.updateTutorialGuide();
                    return;
                }
                targetEl = document.getElementById('rust-click-btn') || document.getElementById('metal-object');
                if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 1';
                if (textEl) textEl.textContent = 'まずは中央の錆太郎をクリックして、錆（ポイント）を落としましょう！';
                if (indicatorEl) indicatorEl.textContent = '1/5';
                if (actionBtn) actionBtn.textContent = isReview ? '次へ' : '閉じる';
            }
            // STEP 1: T1 スクレイパー購入
            else if (tut.step === 1) {
                const t1 = state.dimensions && state.dimensions[0];
                if (!isReview && t1 && t1.bought > 0) {
                    tut.step = 2;
                    tut.dismissed = false;
                    this.updateTutorialGuide();
                    return;
                }
                if (curTab !== 'dimensions') {
                    targetEl = document.getElementById('tab-btn-dimensions') || document.querySelector('[data-tab="dimensions"]');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 2';
                    if (textEl) textEl.textContent = '「🏗️ 現場」タブに戻り、自動化の第一歩を踏み出しましょう！';
                } else {
                    targetEl = document.getElementById('buy-dim-0');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 2';
                    if (textEl) textEl.textContent = '溜まった錆で「T1: スクレイパー」を購入しましょう！自動で錆を落としてくれます。';
                }
                if (indicatorEl) indicatorEl.textContent = '2/5';
                if (actionBtn) actionBtn.textContent = isReview ? '次へ' : '閉じる';
            }
            // STEP 2: 通常強化購入
            else if (tut.step === 2) {
                if (!isReview && Array.isArray(state.upgrades) && state.upgrades.length > 0) {
                    tut.step = 3;
                    tut.dismissed = false;
                    this.updateTutorialGuide();
                    return;
                }
                if (curTab !== 'upgrades') {
                    targetEl = document.getElementById('tab-btn-upgrades') || document.querySelector('[data-tab="upgrades"]');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 3';
                    if (textEl) textEl.textContent = '「⚡ 強化」タブに切り替えて、効率を劇的に伸ばす通常強化をチェックしましょう！';
                } else {
                    targetEl = document.getElementById('upgrade-btn-0') || document.getElementById('upg-buy-click1') || document.querySelector('#upgrade-list .shop-btn');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 3';
                    if (textEl) textEl.textContent = '通常強化「強靭な腕」を購入して、クリック獲得量や生産力を倍増させましょう！';
                }
                if (indicatorEl) indicatorEl.textContent = '3/5';
                if (actionBtn) actionBtn.textContent = isReview ? '次へ' : '閉じる';
            }
            // STEP 3: 上位次元 (T2) 購入
            else if (tut.step === 3) {
                const t2 = state.dimensions && state.dimensions[1];
                if (!isReview && t2 && t2.bought > 0) {
                    tut.step = 4;
                    tut.dismissed = false;
                    this.updateTutorialGuide();
                    return;
                }
                if (curTab !== 'dimensions') {
                    targetEl = document.getElementById('tab-btn-dimensions') || document.querySelector('[data-tab="dimensions"]');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 4';
                    if (textEl) textEl.textContent = '「🏗️ 現場」タブに戻り、さらに上位の次元を解放しましょう！';
                } else {
                    targetEl = document.getElementById('buy-dim-1');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 4';
                    if (textEl) textEl.textContent = '「T2: 錆転換液」を購入しましょう！下位次元を生産して生産力を急加速させます。';
                }
                if (indicatorEl) indicatorEl.textContent = '4/5';
                if (actionBtn) actionBtn.textContent = isReview ? '次へ' : '閉じる';
            }
            // STEP 4: 錆転生への道・準備完了
            else if (tut.step === 4) {
                if (!isReview && (Number(state.totalPrestigeCount || 0) > 0 || Number(state.prestigeCount || 0) > 0)) {
                    tut.step = 5;
                    tut.completed = true;
                    tut.isReviewing = false;
                    this.setTutorialHighlight(null);
                    if (container) container.style.display = 'none';
                    if (this.showToast) {
                        this.showToast({
                            icon: '🎉',
                            name: '見習い職人卒業！',
                            desc: '一人前の職人として超次元の世界を切り拓いてください！',
                            effect: '達成'
                        });
                    }
                    if (typeof window.saveGame === 'function') window.saveGame(true);
                    else if (typeof saveGame === 'function') saveGame(true);
                    return;
                }
                if (pts >= 20) {
                    isAmber = true;
                    targetEl = document.getElementById('prestige-btn') || document.getElementById('tab-btn-prestige');
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 5 (転生準備完了！)';
                    if (textEl) textEl.textContent = '錆が 1.00e20 に達しました！「錆転生 (Prestige)」を行って「錆の記憶」を獲得し、新たな次元へ進みましょう！';
                } else {
                    if (curTab !== 'dimensions') {
                        targetEl = document.getElementById('tab-btn-dimensions') || document.querySelector('[data-tab="dimensions"]');
                    } else {
                        targetEl = document.getElementById('buy-dim-1') || document.getElementById('prestige-btn');
                    }
                    if (titleEl) titleEl.textContent = '🔰 見習い職人ガイド: STEP 5 (転生への道)';
                    if (textEl) textEl.textContent = '次元を買い進めて生産力を高め、錆 1.00e20 に到達して錆転生を目指しましょう！';
                }
                if (indicatorEl) indicatorEl.textContent = '5/5';
                if (actionBtn) actionBtn.textContent = isReview ? '完了' : '閉じる';
            }

            // バブルとハイライトの表示反映
            if (container) container.style.display = 'block';
            this.setTutorialHighlight(targetEl, isAmber);
            this.positionTutorialBubble(targetEl);
        },

        advanceOrDismissTutorialGuide: function() {
            if (typeof state === 'undefined' || !state.tutorialGuide) return;
            const tut = state.tutorialGuide;
            if (tut.isReviewing) {
                if (tut.step < 4) {
                    tut.step++;
                    tut.dismissed = false;
                    this.updateTutorialGuide();
                } else {
                    tut.step = 5;
                    tut.completed = true;
                    tut.isReviewing = false;
                    this.setTutorialHighlight(null);
                    const container = this.elements.tutorialGuideContainer || document.getElementById('tutorial-guide-container');
                    if (container) container.style.display = 'none';
                    if (this.showToast) {
                        this.showToast({
                            icon: '🎉',
                            name: '見習い職人卒業！',
                            desc: '一人前の職人として超次元の世界を切り拓いてください！',
                            effect: '達成'
                        });
                    }
                }
            } else {
                tut.dismissed = true;
                this.setTutorialHighlight(null);
                const container = this.elements.tutorialGuideContainer || document.getElementById('tutorial-guide-container');
                if (container) container.style.display = 'none';
            }
            if (window.SoundManager) SoundManager.play('click');
            if (typeof window.saveGame === 'function') window.saveGame(true);
            else if (typeof saveGame === 'function') saveGame(true);
        },

        skipTutorialGuide: function() {
            if (typeof state === 'undefined' || !state.tutorialGuide) return;
            state.tutorialGuide.completed = true;
            state.tutorialGuide.step = 5;
            state.tutorialGuide.isReviewing = false;
            this.setTutorialHighlight(null);
            const container = this.elements.tutorialGuideContainer || document.getElementById('tutorial-guide-container');
            if (container) container.style.display = 'none';
            if (this.showToast) {
                this.showToast({
                    icon: 'ℹ️',
                    name: '見習いガイド スキップ',
                    desc: '設定タブからいつでも再開できます。'
                });
            }
            if (window.SoundManager) SoundManager.play('click');
            if (typeof window.saveGame === 'function') window.saveGame(true);
            else if (typeof saveGame === 'function') saveGame(true);
        },

        restartTutorialGuide: function() {
            if (typeof state === 'undefined') return;
            if (!state.tutorialGuide) state.tutorialGuide = {};
            state.tutorialGuide.step = 0;
            state.tutorialGuide.completed = false;
            state.tutorialGuide.dismissed = false;
            state.tutorialGuide.enabled = true;
            state.tutorialGuide.isReviewing = true;
            if (this.showToast) {
                this.showToast({
                    icon: '🔰',
                    name: '見習いガイド 再開',
                    desc: '見習い職人ガイドを開始しました。'
                });
            }
            if (window.SoundManager) SoundManager.play('click');
            if (typeof window.saveGame === 'function') window.saveGame(true);
            else if (typeof saveGame === 'function') saveGame(true);
            this.updateTutorialGuide();
        },

        toggleTutorialGuide: function(enable) {
            if (typeof state === 'undefined' || !state.tutorialGuide) return;
            if (enable === undefined) {
                state.tutorialGuide.enabled = !state.tutorialGuide.enabled;
            } else {
                state.tutorialGuide.enabled = Boolean(enable);
            }
            if (state.tutorialGuide.enabled) {
                state.tutorialGuide.dismissed = false;
            }
            if (window.SoundManager) SoundManager.play('click');
            if (typeof window.saveGame === 'function') window.saveGame(true);
            else if (typeof saveGame === 'function') saveGame(true);
            this.updateTutorialGuide();
        },

        generateElements: function() {
            if (this.elements.dimensionList) { 
                this.elements.dimensionList.innerHTML = ''; 
                state.dimensions.forEach(d => { 
                    const tr = document.createElement('tr'); const color = `var(--color-t${d.id + 1})`;
                    tr.className = `dimension-row dim-t${d.id + 1}`; tr.id = `dim-row-${d.id}`; tr.style.setProperty('--tier-color', color);
                    tr.innerHTML = `<td class="dim-info" style="border-left: 4px solid ${color};"><strong style="color: ${color};">T${d.id+1}: ${d.name}</strong><br><small>倍率: x<span id="dim-mult-${d.id}">1.00</span></small><div class="progress-container"><div class="progress-bar" id="progress-bar-${d.id}" style="background: ${color};"></div></div></td><td class="dim-count" id="dim-count-${d.id}">0</td><td class="dim-buy"><button class="shop-btn" id="buy-dim-${d.id}" style="border-color: ${color}; color: ${color};"><span id="buy-dim-qty-${d.id}">購入(1)</span><span id="buy-dim-cost-${d.id}">0</span></button></td>`; 
                    this.elements.dimensionList.appendChild(tr); 
                    const btn = document.getElementById(`buy-dim-${d.id}`);
                    if (btn) btn.onclick = () => {
                        gameLogic.buyDimension(d.id, this.buyQuantity);
                        if (window.SoundManager) SoundManager.play('click');
                        this.update(true);
                    };
                }); 
            }
            const genUpgrades = (list, data, prefix, pointsKey) => { 
                if (!list) return; 
                list.innerHTML = ''; 
                // 購入金額順（昇順）にソートしたコピーを作成
                const getCostLog = (u) => (u.costLog !== undefined ? u.costLog : Math.log10(u.cost || 1));
                const sortedData = data.slice().sort((a, b) => getCostLog(a) - getCostLog(b));
                
                sortedData.forEach((u, idx) => { 
                    const div = document.createElement('div'); 
                    div.className = u.comingSoon ? 'upgrade-card coming-soon' : 'upgrade-card'; 
                    div.id = `${prefix}-card-${u.id}`;
                    const isFirstNormalUpg = (prefix === 'upg' && idx === 0);
                    const btnId = isFirstNormalUpg ? 'upgrade-btn-0' : `${prefix}-buy-${u.id}`;
                    const comingSoonBadge = u.comingSoon ? '<span class="coming-soon-badge">v0.2.0 実装予定</span>' : '';
                    const btnLabel = u.comingSoon ? 'v0.2.0 実装予定' : '購入';
                    div.innerHTML = `<span class="card-title">${u.name}${comingSoonBadge}</span><span class="card-desc">${u.desc}</span><button class="shop-btn" id="${btnId}"${u.comingSoon ? ' disabled' : ''}>${btnLabel}</button>`; 
                    list.appendChild(div); 
                    const btn = document.getElementById(btnId);
                    if (btn) btn.onclick = () => {
                        if (u.comingSoon) return;
                        if (gameLogic.buyUpgrade(u, prefix, pointsKey)) {
                            if (window.SoundManager) SoundManager.play('click');
                            this.update(true);
                        }
                    }; 
                }); 
            };
            genUpgrades(this.elements.upgradeList, GAME_DATA.upgrades, 'upg', 'pointsLog'); 
            genUpgrades(this.elements.infUpgradeList, GAME_DATA.infinityUpgrades, 'inf', 'infinityPointsLog'); 
            genUpgrades(this.elements.etUpgradeList, GAME_DATA.eternityUpgrades, 'et', 'eternityPointsLog'); 
            this.updateChallengeUI(true);
        },

        updateHelpProgressBadge: function() {
            const badge = document.getElementById('help-progress-badge');
            if (!badge) return;
            const total = (window.GAME_DATA && Array.isArray(GAME_DATA.help) && GAME_DATA.help.length > 0) ? GAME_DATA.help.length : 16;
            const viewed = (typeof state !== 'undefined' && state && Array.isArray(state.helpItemsViewed))
                ? state.helpItemsViewed.filter(idx => typeof idx === 'number' && idx >= 0 && idx < total).length
                : 0;
            badge.textContent = `閲覧済み: ${viewed} / ${total}`;
            badge.classList.toggle('complete', viewed >= total);
        },

        generateHelp: function() { 
            let list = document.getElementById('help-content-inner'); if (!list) return; 
            const total = (window.GAME_DATA && Array.isArray(GAME_DATA.help) && GAME_DATA.help.length > 0) ? GAME_DATA.help.length : 16;
            const viewed = (typeof state !== 'undefined' && state && Array.isArray(state.helpItemsViewed))
                ? state.helpItemsViewed.filter(idx => typeof idx === 'number' && idx >= 0 && idx < total).length
                : 0;
            const completeCls = viewed >= total ? ' complete' : '';
            list.innerHTML = `<div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;"><h3 style="color: var(--color-primary); margin: 0;">🛠 ガイド</h3><span id="help-progress-badge" class="help-progress-badge${completeCls}">閲覧済み: ${viewed} / ${total}</span></div>`; 
            GAME_DATA.help.forEach((h, i) => { 
                let d = document.createElement('details'); d.style.marginBottom = '1rem'; d.style.borderBottom = '1px solid #333'; d.style.paddingBottom = '10px'; 
                d.innerHTML = `<summary style="font-weight: bold; cursor: pointer; color: ${h.color};">${h.title}</summary><p style="font-size: 0.9rem; margin-top: 10px;">${h.content}</p>`; 
                d.addEventListener('toggle', () => {
                    if (d.open) {
                        if (!Array.isArray(state.helpItemsViewed)) state.helpItemsViewed = [];
                        if (!state.helpItemsViewed.includes(i)) state.helpItemsViewed.push(i);
                        this.updateHelpProgressBadge();
                    }
                }); 
                list.appendChild(d); 
            }); 
        },

        showCrunchSettingsModal: function() {
            const modal = document.getElementById('crunch-settings-modal');
            if (!modal) return;
            
            const settings = state.autobuyers.crunchSettings || { mode: "fixed", value: "308", peakThreshold: 0.8, minTimeLimit: 5 };
            
            // Set radio checked
            const mode = settings.mode || "fixed";
            const radios = document.getElementsByName('crunch-mode');
            radios.forEach(r => {
                r.checked = (r.value === mode);
            });
            
            // Set inputs
            document.getElementById('crunch-value-input').value = settings.value || "308";
            
            const thresholdPct = Math.round((settings.peakThreshold !== undefined ? settings.peakThreshold : 0.8) * 100);
            document.getElementById('crunch-threshold-slider').value = thresholdPct;
            document.getElementById('peak-threshold-val').textContent = thresholdPct + "%";
            
            document.getElementById('crunch-min-time-input').value = settings.minTimeLimit !== undefined ? settings.minTimeLimit : 5;
            
            // Update panel visibility
            this.updateCrunchSettingsModalPanel(mode);
            
            modal.style.display = 'flex';
        },

        refreshInlinePrecisionPreview: function(panelEl, mode, rawVal) {
            if (!panelEl || typeof validatePrecisionInput !== 'function') return;
            const previewEl = panelEl.querySelector('.precision-preview');
            if (!previewEl) return;
            let val = rawVal;
            if (val === undefined) {
                const inp = panelEl.querySelector('input[type="text"]');
                val = inp ? inp.value : '';
            }
            const res = validatePrecisionInput(val, mode || 'fixed');
            previewEl.textContent = res.previewText || '';
            previewEl.style.color = res.valid ? 'var(--text-dim, #aaa)' : '#ff6b6b';
        },

        refreshCrunchModalPreview: function(mode, rawVal) {
            if (typeof validatePrecisionInput !== 'function') return;
            const valGroup = document.getElementById('crunch-value-group');
            const valInput = document.getElementById('crunch-value-input');
            if (!valGroup || !valInput) return;
            let previewEl = document.getElementById('crunch-value-preview');
            if (!previewEl && typeof document.createElement === 'function') {
                previewEl = document.createElement('div');
                previewEl.id = 'crunch-value-preview';
                previewEl.style.fontSize = '0.75rem';
                previewEl.style.marginTop = '4px';
                previewEl.style.marginBottom = '4px';
                const valDesc = document.getElementById('crunch-value-desc');
                if (valDesc && valDesc.parentNode === valGroup) {
                    valGroup.insertBefore(previewEl, valDesc);
                } else {
                    valGroup.appendChild(previewEl);
                }
            }
            if (!previewEl) return;
            const currentMode = mode || (state.autobuyers.crunchSettings && state.autobuyers.crunchSettings.mode) || 'fixed';
            if (currentMode === 'peak') {
                previewEl.textContent = '';
                return;
            }
            const v = (rawVal !== undefined) ? rawVal : valInput.value;
            const res = validatePrecisionInput(v, currentMode);
            previewEl.textContent = res.previewText || '';
            previewEl.style.color = res.valid ? 'var(--color-infinity, #7ef9ff)' : '#ff6b6b';
        },

        updateCrunchSettingsModalPanel: function(mode) {
            const valGroup = document.getElementById('crunch-value-group');
            const peakGroup = document.getElementById('crunch-peak-group');
            const valLabel = document.getElementById('crunch-value-label');
            const valDesc = document.getElementById('crunch-value-desc');
            
            if (mode === 'peak') {
                if (valGroup) valGroup.style.display = 'none';
                if (peakGroup) peakGroup.style.display = 'block';
            } else {
                if (valGroup) valGroup.style.display = 'block';
                if (peakGroup) peakGroup.style.display = 'none';
                
                if (mode === 'fixed') {
                    if (valLabel) valLabel.textContent = '固定目標 (例: 1.37e3 / 1e308 / 1.5M / Log10)';
                    if (valDesc) valDesc.textContent = '指数表記 (1.37e3, 1e500, ee4)・英語/日本語単位 (1.5M, 100万)・Log10 (308, log308) に対応しています。';
                } else if (mode === 'relative') {
                    if (valLabel) valLabel.textContent = '前回比 (n倍) (例: 2 / 1e3 / 100万)';
                    if (valDesc) valDesc.textContent = '前回の獲得IP量のn倍に達したらクランチを実行します。';
                } else if (mode === 'time') {
                    if (valLabel) valLabel.textContent = '目標時間 (秒) (例: 30)';
                    if (valDesc) valDesc.textContent = '指定秒数が経過したらクランチを実行します。';
                }
                this.refreshCrunchModalPreview(mode);
            }
        },

        setupEventListeners: function() {
            const addEv = (el, type, fn) => { if (el) el.addEventListener(type, fn); };
            const self = this;

            // Crystallization event listeners setup
            if (typeof this.setupCrystEventListeners === 'function') {
                this.setupCrystEventListeners();
            }


            

            // 初回ユーザーインタラクション時にBGMを開始
            const startBgmOnFirstInteraction = () => {
                if (window.SoundManager) {
                    SoundManager.startBGM();
                }
                document.removeEventListener('click', startBgmOnFirstInteraction);
                document.removeEventListener('touchstart', startBgmOnFirstInteraction);
            };
            document.addEventListener('click', startBgmOnFirstInteraction);
            document.addEventListener('touchstart', startBgmOnFirstInteraction);

            addEv(this.elements.toggleBgmBtn, 'click', () => {
                state.settings.bgmEnabled = !state.settings.bgmEnabled;
                if (window.SoundManager) {
                    if (state.settings.soundEnabled) {
                        SoundManager.play('click');
                    }
                    SoundManager.updateBGMState();
                }
                this.update(true);
                saveGame();
            });

            addEv(this.elements.bgmVolumeSlider, 'input', (e) => {
                const val = parseInt(e.target.value);
                if (window.state && window.state.settings) {
                    window.state.settings.bgmVolumePercent = val;
                }
                if (this.elements.bgmVolumeValue) {
                    this.elements.bgmVolumeValue.textContent = val + "%";
                }
                if (window.SoundManager) {
                    SoundManager.setBGMVolume(val);
                }
            });

            addEv(this.elements.bgmVolumeSlider, 'change', (e) => {
                // 値は input イベント側で即時同期されているため、ここではセーブ処理のみを実行します
                saveGame();
            });

            addEv(this.elements.bgmNextBtn, 'click', () => {
                if (window.state && window.state.settings) {
                    if (!window.state.settings.bgmEnabled) {
                        window.state.settings.bgmEnabled = true;
                    }
                }
                if (window.SoundManager) {
                    if (window.state && window.state.settings && window.state.settings.soundEnabled) {
                        SoundManager.play('click');
                    }
                    SoundManager.playNextBGM();
                }
                if (typeof this.updateBGMPlayerUI === 'function') {
                    this.updateBGMPlayerUI();
                }
                this.update(true);
                saveGame();
            });

            addEv(this.elements.bgmSelect, 'change', (e) => {
                const val = e.target ? e.target.value : '';
                if (window.state && window.state.settings) {
                    if (!window.state.settings.bgmEnabled) {
                        window.state.settings.bgmEnabled = true;
                    }
                }
                if (window.SoundManager) {
                    if (val) {
                        SoundManager.playSpecificBGM(val);
                    } else {
                        SoundManager.playNextBGM();
                    }
                }
                if (typeof this.updateBGMPlayerUI === 'function') {
                    this.updateBGMPlayerUI();
                }
                this.update(true);
                saveGame();
            });

            addEv(this.elements.seVolumeSlider, 'input', (e) => {
                const val = parseInt(e.target.value);
                if (window.state && window.state.settings) {
                    window.state.settings.seVolumePercent = val;
                }
                if (this.elements.seVolumeValue) {
                    this.elements.seVolumeValue.textContent = val + "%";
                }
            });

            addEv(this.elements.seVolumeSlider, 'change', (e) => {
                // テスト用発音とセーブ処理を実行します
                if (window.SoundManager) {
                    SoundManager.play('click');
                }
                saveGame();
            });

            addEv(this.elements.metalObject, 'click', (e) => {
                let pL = gameLogic.getClickPowerLog(); 
                if (typeof gameLogic.applyRustGain === 'function') {
                    gameLogic.applyRustGain(pL);
                } else {
                    state.pointsLog = addLog(state.pointsLog, pL); 
                    state.totalRustLog = addLog(state.totalRustLog !== undefined ? state.totalRustLog : new Decimal(-Infinity), pL);
                }
                if (state.maxPointsLog === undefined || state.maxPointsLog === null || decGt(state.pointsLog, state.maxPointsLog)) {
                    state.maxPointsLog = Decimal.fromValue_noAlloc(state.pointsLog);
                }
                state.totalClicks++;
                const nowClick = Date.now();
                if (!Array.isArray(state.clickHistory)) state.clickHistory = [];
                state.clickHistory.push({ time: nowClick, amountLog: pL });
                state.clickHistory = state.clickHistory.filter(c => c && (nowClick - c.time <= 10000));
                if (state.clickHistory.length > 200) {
                    state.clickHistory = state.clickHistory.slice(-200);
                }
                if (window.gameLogic && gameLogic.checkMilestones) gameLogic.checkMilestones();
                if (window.SoundManager) SoundManager.play('click');
                if (this.elements.layerBikkuri) { this.elements.layerBikkuri.style.opacity = 1; setTimeout(() => this.elements.layerBikkuri.style.opacity = 0, 80); }
                const p = document.createElement('div'); p.className = 'particle'; p.textContent = '+' + formatLog(pL, state.notation);
                const tx = (Math.random() - 0.5) * 150, ty = -100 - Math.random() * 50; 
                p.style.setProperty('--tx', `${tx}px`); p.style.setProperty('--ty', `${ty}px`);
                p.style.left = `${e.clientX}px`; p.style.top = `${e.clientY}px`; 
                document.body.appendChild(p); setTimeout(() => p.remove(), 800);
                this.update(true);
            });

            addEv(this.elements.tickBtn, 'click', () => {
                gameLogic.buyTick(this.buyQuantity);
                if (window.SoundManager) SoundManager.play('click');
                this.update(true);
            });
            this.setupHoldOrConfirm(this.elements.prestigeBtn, () => {
                state.prestigePointsLog = addLog(state.prestigePointsLog, gameLogic.getPrestigeGainLog()); 
                gameLogic.applyReset('prestige', false, false); 
                if (window.gameLogic && gameLogic.checkMilestones) gameLogic.checkMilestones(); // 即時判定
                this.triggerResetTransformEffect('prestige');
                this.update(true); 
            }, '転生？');

            this.setupHoldOrConfirm(this.elements.infinityBtn, () => {
                state.infinityPointsLog = addLog(state.infinityPointsLog, gameLogic.getInfGainLog());
                gameLogic.applyReset('infinity', false, false);
                this.triggerResetTransformEffect('infinity');
                this.update(true);
            }, 'BC?');

            this.setupHoldOrConfirm(this.elements.eternityBtn, () => {
                state.eternityPointsLog = addLog(state.eternityPointsLog, gameLogic.getEternalGainLog());
                gameLogic.applyReset('eternity', false, false);
                this.triggerResetTransformEffect('eternity');
                this.update(true);
            }, 'Eternity?');
            
            this.setupHoldOrConfirm(this.elements.crystResetBtn, () => {
                gameLogic.applyReset('crystallization', false, false);
                this.triggerResetTransformEffect('crystallization');
                this.update(true);
            }, 'Crystallize?');
            
            addEv(this.elements.breakInfinityBtn, 'click', () => {
                if (gameLogic.breakInfinity()) {
                    if (window.SoundManager) SoundManager.play('click');
                    this.update(true);
                }
            });

            addEv(this.elements.breakEternityBtn, 'click', () => {
                if (gameLogic.breakEternity()) {
                    if (window.SoundManager) SoundManager.play('click');
                    this.update(true);
                }
            });

            addEv(this.elements.sacrificeBtn, 'click', () => { 
                if (gameLogic.sacrifice()) {
                    if (window.SoundManager) SoundManager.play('click');
                    this.update(true); 
                } 
            });

            addEv(this.elements.exitChallengeBtn, 'click', () => {
                if (window.SoundManager) SoundManager.play('click');
                if (confirm('挑戦を中止して無限リセット（Big Crunch相当）を行いますか？')) {
                    if (window.Action && typeof Action.exitChallenge === 'function') {
                        Action.exitChallenge(true);
                    } else {
                        if (state.activeChallenge) {
                            if (!state.challengeCooldowns) state.challengeCooldowns = {};
                            state.challengeCooldowns[state.activeChallenge] = Date.now() + 180000;
                        }
                        state.activeChallenge = null;
                        gameLogic.applyReset('infinity', true, false);
                    }
                    this.update(true);
                }
            });

            addEv(this.elements.toggleSoundBtn, 'click', () => {
                state.settings.soundEnabled = !state.settings.soundEnabled;
                if (state.settings.soundEnabled && window.SoundManager) {
                    SoundManager.play('click');
                }
                this.update(true);
                saveGame();
            });

            addEv(this.elements.toggleAutoSoundBtn, 'click', () => {
                state.settings.autoSoundEnabled = !state.settings.autoSoundEnabled;
                if (state.settings.autoSoundEnabled && window.SoundManager) {
                    SoundManager.play('click');
                }
                this.update(true);
                saveGame();
            });

            // Phase C: リセット時の錆太郎変身演出トグル
            const toggleResetTransformBtn = this.elements.toggleResetTransformBtn || document.getElementById('toggle-reset-transform-btn');
            addEv(toggleResetTransformBtn, 'click', () => {
                if (!state.settings) state.settings = {};
                const currentlyOn = state.settings.resetTransformEffect !== false;
                state.settings.resetTransformEffect = !currentlyOn;
                if (window.SoundManager) SoundManager.play('click');
                this.update(true);
                if (typeof saveGame === 'function') saveGame();
            });

            // Phase C: リセットボタン長押し必須 (モバイル) トグル
            const toggleHoldConfirmBtn = this.elements.toggleHoldConfirmBtn || document.getElementById('toggle-hold-confirm-btn');
            addEv(toggleHoldConfirmBtn, 'click', () => {
                if (!state.settings) state.settings = {};
                const currentlyOn = state.settings.holdToConfirmReset !== false;
                state.settings.holdToConfirmReset = !currentlyOn;
                if (window.SoundManager) SoundManager.play('click');
                this.update(true);
                if (typeof saveGame === 'function') saveGame();
            });

            document.querySelectorAll('.qty-btn').forEach(btn => {
                btn.onclick = () => {
                    document.querySelectorAll('.qty-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.buyQuantity = btn.getAttribute('data-qty');
                    if (window.SoundManager) SoundManager.play('click');
                    this.update(true);
                };
            });
            document.querySelectorAll('.notation-btn').forEach(btn => {
                btn.onclick = () => {
                    state.notation = btn.getAttribute('data-notation');
                    if (window.SoundManager) SoundManager.play('click');
                    this.update(true);
                    if (typeof saveGame === 'function') saveGame(false, { force: true });
                };
            });
            const precisionSelect = document.getElementById('number-precision-select');
            if (precisionSelect) {
                precisionSelect.onchange = () => {
                    state.numberPrecision = Number(precisionSelect.value);
                    this.update(true);
                    if (typeof saveGame === 'function') saveGame(false, { force: true });
                };
            }
            document.querySelectorAll('.ui-mode-btn').forEach(btn => {
                btn.onclick = () => {
                    this.switchUIMode(btn.getAttribute('data-ui-mode'));
                    if (window.SoundManager) SoundManager.play('click');
                };
            });

            // Bind click events for all buttons in #mobile-bottom-nav
            document.querySelectorAll('#mobile-bottom-nav .mobile-nav-btn').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    if (btn.classList.contains('locked')) {
                        if (window.SoundManager) SoundManager.play('click');
                        alert("このセクションは現在ロックされています。");
                        return;
                    }

                    const groupName = btn.getAttribute('data-group');
                    if (!groupName) return;

                    // Find the active group for the currentTab
                    const activeBtn = document.querySelector(`.tab-btn[data-tab="${currentTab}"]`);
                    let activeGroup = '';
                    if (activeBtn) {
                        const group = activeBtn.closest('.tab-group');
                        if (group) activeGroup = group.getAttribute('data-group');
                    }

                    if (activeGroup === groupName) {
                        // Tapped the active category again -> toggle sub-nav
                        this.mobileSubNavToggledOut = !this.mobileSubNavToggledOut;
                        if (window.SoundManager) SoundManager.play('click');
                        this.update(true);
                    } else {
                        // Tapped a different category
                        this.mobileSubNavToggledOut = false;
                        const targetTab = this.lastActiveTabByGroup[groupName] || btn.getAttribute('data-tab');
                        if (targetTab) {
                            this.switchTab(targetTab);
                            if (window.SoundManager) SoundManager.play('click');
                        }
                    }
                };
            });
            
            addEv(this.elements.devNotes, 'input', (e) => { state.devNotes = e.target.value; });
            addEv(this.elements.generateReportBtn, 'click', () => { sendReport(this.elements.reportCategory.value, this.elements.reportDesc.value); });
            addEv(this.elements.debugStatApplyBtn, 'click', () => { this.applyDebugStatInputs(); });
            addEv(this.elements.debugStatRefreshBtn, 'click', () => { this.syncDebugStatEditor(); });
            addEv(this.elements.debugDisableBtn, 'click', () => { if (window.debug && typeof debug.disable === 'function') debug.disable(); });
            addEv(this.elements.exportSaveBtn, 'click', () => {
                const code = stateManager.exportSave();
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    navigator.clipboard.writeText(code).then(() => {
                        this.showToast({ name: 'セーブ出力', icon: '📋', desc: 'セーブコードをコピーしました' });
                    }).catch(() => {
                        prompt("セーブデータをコピーしてください:", code);
                    });
                } else {
                    prompt("セーブデータをコピーしてください:", code);
                }
            });
            addEv(this.elements.importSaveBtn, 'click', () => { const code = prompt("セーブコードをコピーまたは入力してください:"); if (stateManager.importSave(code)) location.reload(); });
            addEv(this.elements.hardResetBtn, 'click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (confirm("本当にゲームデータを完全にリセットしますか？\n（この操作は取り消せません）")) {
                    if (confirm("最終確認：すべての進行状況、実績、セーブデータが消去されます。よろしいですか？")) {
                        stateManager.hardReset();
                    }
                }
            });

            // オフライン・タイムシステム用イベント
            addEv(this.elements.speedupOfflineBtn, 'click', () => {
                if (state.storedOfflineTime > 0) {
                    state.isProcessingOfflineTime = true;
                    // デフォルトの加速速度を設定 (1フレームあたり 100 Ticks)
                    if (!window.offlineProcessingSpeed) window.offlineProcessingSpeed = 100;
                    this.closeOfflineModal();
                    this.showToast({ name: '高速処理開始', icon: '⚡', desc: '貯蔵された時間を消費中...', effect: '加速シミュレーション実行中' });
                }
            });

            addEv(this.elements.skipOfflineBtn, 'click', () => {
                if (state.storedOfflineTime > 0) {
                    // スキップ処理 (効率50%で Calc.calculateOfflineProgress を1回のみ適用し、CT圧縮やソフトキャップを厳格遵守)
                    const effectiveSec = state.storedOfflineTime * 0.5;
                    if (typeof Calc !== 'undefined' && typeof Calc.calculateOfflineProgress === 'function') {
                        state.lastOfflineSummary = Calc.calculateOfflineProgress(effectiveSec);
                    }
                    state.storedOfflineTime = 0;
                    state.hasOfflineTime = false;
                    this.closeOfflineModal();
                    this.update(true);
                    if (this.showToast) this.showToast({ name: 'スキップ完了', icon: '⏭️', desc: '期待獲得量を付与しました。', effect: '効率 50% で計算' });
                }
            });

            addEv(this.elements.closeOfflineBtn, 'click', () => { 
                this.closeOfflineModal();
            });
            addEv(this.elements.offlineModal, 'click', (e) => {
                if (e.target === this.elements.offlineModal) {
                    this.closeOfflineModal();
                }
            });
            addEv(this.elements.toggleBgSimBtn, 'click', () => { state.offlineSimOnBlur = !state.offlineSimOnBlur; this.update(true); });
            addEv(this.elements.toggleSidePanelBtn, 'click', () => { 
                state.showSidePanel = !state.showSidePanel; 
                this.applyUIMode(true); // 即時反映
                this.update(true); 
            });
            // ゲーム速度制御 (v0.1.4)
            document.querySelectorAll('.debug-speed-btn').forEach(btn => {
                btn.onclick = () => {
                    const speed = parseFloat(btn.getAttribute('data-speed'));
                    if (window.debug && debug.setSpeed) debug.setSpeed(speed);
                    if (this.elements.debugSpeedInput) this.elements.debugSpeedInput.value = speed;
                    this.update(true);
                };
            });
            addEv(this.elements.debugSpeedApplyBtn, 'click', () => {
                const speed = parseFloat(this.elements.debugSpeedInput.value);
                if (!isNaN(speed) && window.debug && debug.setSpeed) {
                    debug.setSpeed(speed);
                    this.update(true);
                }
            });
            const executeDebugTimeWarp = (hours) => {
                if (!Number.isFinite(hours) || hours <= 0 || !window.debug || typeof debug.timeWarp !== 'function') return;
                const autoBuyEl = document.getElementById('debug-warp-autobuy');
                const autoBuyUpgrades = autoBuyEl ? !!autoBuyEl.checked : false;
                const summary = debug.timeWarp(hours, { autoBuyUpgrades });
                if (!summary) return;
                const resBox = document.getElementById('debug-warp-result');
                if (resBox) {
                    const fmt = (logStr) => {
                        try {
                            const d = new Decimal(logStr);
                            return (typeof formatLog === 'function') ? formatLog(d, state.notation || 'Scientific') : logStr;
                        } catch (e) {
                            return String(logStr);
                        }
                    };
                    const crystBadge = summary.canCrystallize
                        ? '<span style="color:#2ecc71; font-weight:bold;">💎 結晶化可能 (≥1e924.75)</span>'
                        : '<span style="color:#aaa;">結晶化: 未到達</span>';
                    resBox.style.display = 'block';
                    resBox.innerHTML = `
                        <div style="color:#00d5ff; font-weight:bold; margin-bottom:2px;">⏩ +${summary.hours}h ワープ完了 ${autoBuyUpgrades ? '(強化自動購入ON)' : ''}</div>
                        <div>錆: ${fmt(summary.before.pointsLog)} → <b style="color:#fff;">${fmt(summary.after.pointsLog)}</b></div>
                        <div>IP: ${fmt(summary.before.infinityPointsLog)} → <b style="color:var(--color-infinity, #3498db);">${fmt(summary.after.infinityPointsLog)}</b></div>
                        <div>BC回数: ${summary.before.infinityCount} → <b>${summary.after.infinityCount}</b> | ${crystBadge}</div>
                    `;
                }
                this.update(true);
            };
            document.querySelectorAll('.debug-warp-btn').forEach(btn => {
                btn.onclick = () => {
                    const hours = parseFloat(btn.getAttribute('data-warp-hours'));
                    executeDebugTimeWarp(hours);
                };
            });
            addEv(document.getElementById('debug-warp-apply-btn'), 'click', () => {
                const inp = document.getElementById('debug-warp-hours-input');
                const hours = inp ? parseFloat(inp.value) : NaN;
                executeDebugTimeWarp(hours);
            });
            document.querySelectorAll('.debug-step-btn').forEach(btn => {
                btn.onclick = () => {
                    this.adjustDebugStatInput(btn.getAttribute('data-stat'), btn.getAttribute('data-delta'));
                };
            });
            document.querySelectorAll('.debug-action-btn').forEach(btn => {
                btn.onclick = () => {
                    this.runDebugAction(btn.getAttribute('data-debug-action'));
                };
            });

            // Detailed Crunch Settings Modal Event Binding
            const modal = document.getElementById('crunch-settings-modal');
            if (modal) {
                const closeBtn = document.getElementById('close-crunch-settings-btn');
                const saveBtn = document.getElementById('save-crunch-settings-btn');
                
                const closeModal = () => {
                    modal.style.display = 'none';
                    self.updateAutobuyerUI(true); // Redraw to reflect changes if any
                };
                
                addEv(closeBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    closeModal();
                });
                addEv(saveBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    closeModal();
                });
                
                // Radio change event
                const radios = document.getElementsByName('crunch-mode');
                radios.forEach(r => {
                    addEv(r, 'change', (e) => {
                        if (e.target.checked) {
                            state.autobuyers.crunchSettings.mode = e.target.value;
                            self.updateCrunchSettingsModalPanel(e.target.value);
                            saveGame();
                        }
                    });
                });
                
                // Value input live preview + change validation
                const valInput = document.getElementById('crunch-value-input');
                addEv(valInput, 'input', (e) => {
                    const mode = (state.autobuyers.crunchSettings && state.autobuyers.crunchSettings.mode) || 'fixed';
                    self.refreshCrunchModalPreview(mode, e.target.value);
                });
                addEv(valInput, 'change', (e) => {
                    const mode = (state.autobuyers.crunchSettings && state.autobuyers.crunchSettings.mode) || 'fixed';
                    const res = (typeof validatePrecisionInput === 'function')
                        ? validatePrecisionInput(e.target.value, mode)
                        : { valid: !isNaN(parseFloat(e.target.value)) && isFinite(parseFloat(e.target.value)) && parseFloat(e.target.value) >= 0 };
                    if (!res.valid) {
                        alert('無効な値です。指数表記 (例: 1.37e3, 1e500, ee4)・単位 (1.5M, 100万)・Log10 (308, log308) を入力してください。');
                        e.target.value = state.autobuyers.crunchSettings.value || (mode === 'time' ? "1" : (mode === 'relative' ? "2" : "308"));
                    } else {
                        state.autobuyers.crunchSettings.value = e.target.value.trim();
                        saveGame();
                    }
                    self.refreshCrunchModalPreview(mode, e.target.value);
                });
                
                // Slider input
                const slider = document.getElementById('crunch-threshold-slider');
                addEv(slider, 'input', (e) => {
                    const val = parseInt(e.target.value);
                    document.getElementById('peak-threshold-val').textContent = val + "%";
                    state.autobuyers.crunchSettings.peakThreshold = val / 100;
                });
                addEv(slider, 'change', () => {
                    saveGame();
                });
                
                // Min time input change
                const minTimeInput = document.getElementById('crunch-min-time-input');
                addEv(minTimeInput, 'change', (e) => {
                    let v = parseFloat(e.target.value);
                    if (isNaN(v) || !isFinite(v) || v < 1 || v > 60) {
                        alert('猶予時間は1〜60秒の範囲で入力してください。');
                        e.target.value = state.autobuyers.crunchSettings.minTimeLimit || 5;
                    } else {
                        state.autobuyers.crunchSettings.minTimeLimit = v;
                        saveGame();
                    }
                });
            }

            // Phase 3: Crystallization Onboarding Tutorial Modal Event Binding
            const crystTutModal = this.elements.crystallizationTutorialModal || document.getElementById('crystallization-tutorial-modal');
            if (crystTutModal) {
                const closeBtn = this.elements.closeCrystTutorialBtn || document.getElementById('close-cryst-tutorial-btn');
                const prevBtn = this.elements.crystTutorialPrevBtn || document.getElementById('cryst-tutorial-prev-btn');
                const nextBtn = this.elements.crystTutorialNextBtn || document.getElementById('cryst-tutorial-next-btn');
                const finishBtn = this.elements.crystTutorialFinishBtn || document.getElementById('cryst-tutorial-finish-btn');
                const openBtn = this.elements.btnOpenCrystTutorial || document.getElementById('btn-open-cryst-tutorial');

                addEv(closeBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    self.closeCrystallizationTutorial();
                });
                addEv(finishBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    self.closeCrystallizationTutorial();
                });
                addEv(prevBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    self.setTutorialPage(self.crystTutorialPage - 1);
                });
                addEv(nextBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    self.setTutorialPage(self.crystTutorialPage + 1);
                });
                addEv(openBtn, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    self.showCrystallizationTutorial(true);
                });
                addEv(crystTutModal, 'click', (e) => {
                    if (e.target === crystTutModal) {
                        self.closeCrystallizationTutorial();
                    }
                });
            }

            // Phase 1: Major Update Welcome Modal Event Binding
            const majorUpdateModal = this.elements.majorUpdatePopupModal || document.getElementById('major-update-popup-modal');
            if (majorUpdateModal) {
                const closeBtn = this.elements.closeMajorUpdatePopupBtn || document.getElementById('close-major-update-popup-btn');
                const playBtn = this.elements.updatePopupPlayBtn || document.getElementById('update-popup-play-btn');
                const viewChangelogBtn = this.elements.updatePopupViewChangelogBtn || document.getElementById('update-popup-view-changelog-btn');

                addEv(closeBtn, 'click', () => {
                    self.closeMajorUpdatePopup(true);
                });
                addEv(playBtn, 'click', () => {
                    self.closeMajorUpdatePopup(true);
                });
                addEv(viewChangelogBtn, 'click', () => {
                    self.closeMajorUpdatePopup(true);
                    self.showChangelogModal();
                });
                addEv(majorUpdateModal, 'click', (e) => {
                    if (e.target === majorUpdateModal) {
                        self.closeMajorUpdatePopup(true);
                    }
                });
            }

            // Phase 1: Changelog Accordion Modal Event Binding
            const changelogModal = this.elements.changelogModal || document.getElementById('changelog-modal');
            if (changelogModal) {
                const closeBtn = this.elements.closeChangelogModalBtn || document.getElementById('close-changelog-modal-btn');
                const footerCloseBtn = this.elements.closeChangelogFooterBtn || document.getElementById('close-changelog-footer-btn');

                addEv(closeBtn, 'click', () => {
                    self.closeChangelogModal();
                });
                addEv(footerCloseBtn, 'click', () => {
                    self.closeChangelogModal();
                });
                addEv(changelogModal, 'click', (e) => {
                    if (e.target === changelogModal) {
                        self.closeChangelogModal();
                    }
                });
            }

            // Phase 2B: Reactor Guide Help Modal Event Binding
            const reactorHelpModal = document.getElementById('reactor-help-modal');
            if (reactorHelpModal) {
                const closeReactorHelpBtn = document.getElementById('close-reactor-help-modal-btn');
                const footerCloseReactorHelpBtn = document.getElementById('close-reactor-help-footer-btn');
                addEv(closeReactorHelpBtn, 'click', () => {
                    self.closeReactorHelpModal();
                });
                addEv(footerCloseReactorHelpBtn, 'click', () => {
                    self.closeReactorHelpModal();
                });
                addEv(reactorHelpModal, 'click', (e) => {
                    if (e.target === reactorHelpModal) {
                        self.closeReactorHelpModal();
                    }
                });
            }
            document.querySelectorAll('.cryst-tooltip-help, #btn-reactor-help-modal').forEach(btn => {
                if (btn.dataset && btn.dataset.reactorHelpBound) return;
                if (btn.dataset) btn.dataset.reactorHelpBound = '1';
                addEv(btn, 'click', (e) => {
                    if (e) e.preventDefault();
                    self.showReactorHelpModal();
                });
            });

            // Phase 1: Changelog Access Points (Header Version Link & Options Tab Button)
            const openChangelogBtn = this.elements.openChangelogBtn || document.getElementById('open-changelog-btn');
            if (openChangelogBtn) {
                addEv(openChangelogBtn, 'click', () => {
                    self.showChangelogModal();
                });
            }
            const patchNotesChangelogBtn = document.getElementById('patch-notes-open-changelog-btn');
            if (patchNotesChangelogBtn) {
                addEv(patchNotesChangelogBtn, 'click', () => {
                    self.showChangelogModal();
                });
            }

            // 報告用ステータス1クリックコピーボタン（ヘルプ・設定タブ）
            ['copy-report-status-help-btn', 'copy-report-status-options-btn'].forEach(btnId => {
                const copyBtn = document.getElementById(btnId);
                if (copyBtn) {
                    addEv(copyBtn, 'click', () => {
                        if (window.reportManager && typeof window.reportManager.copyDiagnosticSnapshot === 'function') {
                            window.reportManager.copyDiagnosticSnapshot();
                        }
                    });
                }
            });

            const headerVersionDisplay = this.elements.headerVersionDisplay || document.getElementById('header-version-display');
            if (headerVersionDisplay) {
                addEv(headerVersionDisplay, 'click', () => {
                    self.showChangelogModal();
                });
            }

            // Phase 2: Dynamic Apprenticeship Guide Tutorial Event Binding
            const toggleTutBtn = this.elements.toggleTutorialGuideBtn || document.getElementById('toggle-tutorial-guide-btn');
            if (toggleTutBtn) {
                addEv(toggleTutBtn, 'click', () => {
                    self.toggleTutorialGuide();
                });
            }

            const restartTutBtn = this.elements.restartTutorialGuideBtn || document.getElementById('restart-tutorial-guide-btn');
            if (restartTutBtn) {
                addEv(restartTutBtn, 'click', () => {
                    self.restartTutorialGuide();
                });
            }

            const tutSkipBtn = this.elements.tutorialSkipBtn || document.getElementById('tutorial-skip-btn');
            if (tutSkipBtn) {
                addEv(tutSkipBtn, 'click', () => {
                    self.skipTutorialGuide();
                });
            }

            const tutActionBtn = this.elements.tutorialActionBtn || document.getElementById('tutorial-action-btn');
            if (tutActionBtn) {
                addEv(tutActionBtn, 'click', () => {
                    self.advanceOrDismissTutorialGuide();
                });
            }

            // Phase C: Clickable News Ticker -> Newspaper Article Modal ("超次元錆日報")
            const newsTickerEl = this.elements.newsTicker || document.getElementById('news-ticker');
            if (newsTickerEl) {
                addEv(newsTickerEl, 'click', () => {
                    if (window.SoundManager) SoundManager.play('click');
                    self.openNewsArticle();
                });
                addEv(newsTickerEl, 'keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (window.SoundManager) SoundManager.play('click');
                        self.openNewsArticle();
                    }
                });
            }

            const closeNewsBtn = this.elements.closeNewsArticleBtn || document.getElementById('close-news-article-btn');
            if (closeNewsBtn) {
                addEv(closeNewsBtn, 'click', () => self.closeNewsArticle());
            }
            const closeNewsFooterBtn = this.elements.closeNewsArticleFooterBtn || document.getElementById('close-news-article-footer-btn');
            if (closeNewsFooterBtn) {
                addEv(closeNewsFooterBtn, 'click', () => self.closeNewsArticle());
            }
            const newsModalEl = this.elements.modalNewsArticle || document.getElementById('modal-news-article');
            if (newsModalEl) {
                addEv(newsModalEl, 'click', (e) => {
                    if (e.target === newsModalEl) {
                        self.closeNewsArticle();
                    }
                });
            }
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const modal = self.elements.modalNewsArticle || document.getElementById('modal-news-article');
                    if (modal && modal.style.display !== 'none') {
                        self.closeNewsArticle();
                    }
                }
            });

            // Resize event listener for responsive UI switching (Phase 3)
            window.addEventListener('resize', () => {
                if (!state.hasExplicitlySetUiMode) {
                    const targetMode = (window.innerWidth <= 600) ? 'mobile' : 'modern';
                    if (state.uiMode !== targetMode) {
                        state.uiMode = targetMode;
                        this.applyUIMode(true);
                        this.update(true);
                    }
                }
            });
        },

        // =========================================================================
        // Phase C (v0.1.6.10): Feature 1 - 超次元錆日報 (Newspaper Article Modal)
        // =========================================================================
        setCurrentNews: function(index, text) {
            const newsList = (window.GAME_DATA && Array.isArray(window.GAME_DATA.news)) ? window.GAME_DATA.news : [];
            const safeIndex = (typeof index === 'number' && index >= 0 && index < newsList.length)
                ? Math.floor(index)
                : 0;
            const resolvedText = (typeof text === 'string' && text.length > 0)
                ? text
                : (newsList[safeIndex] || '');

            this.currentNewsIndex = safeIndex;
            this.currentNewsText = resolvedText;

            const contentEl = (this.elements && this.elements.newsTickerContent) || document.getElementById('news-ticker-content');
            if (contentEl && resolvedText) {
                contentEl.textContent = resolvedText;
            }
        },

        generateNewsArticle: function(index, headlineText) {
            const newsList = (window.GAME_DATA && Array.isArray(window.GAME_DATA.news)) ? window.GAME_DATA.news : [];
            const safeIndex = (typeof index === 'number' && index >= 0) ? Math.floor(index) : 0;
            const headline = (typeof headlineText === 'string' && headlineText.trim().length > 0)
                ? headlineText.trim()
                : (newsList[safeIndex] || '超次元・錆太郎 稼働中！');

            const issueNo = `第${String(safeIndex + 1).padStart(4, '0')}号`;
            const months = ['錆月', '鉄月', '磨月', '晶月', '限月', '永月'];
            const dateStr = `超次元暦 2026年 ${months[safeIndex % months.length]}${(safeIndex % 28) + 1}日`;

            // Deterministic weather/barometer line
            const weatherList = [
                '天気：第1工房区 晴れ・微酸化（湿度45%）',
                '天気：高圧炉地区 霧・蒸気注意報（湿度82%）',
                '天気：第4次元観測所 快晴・酸化風やや強（湿度32%）',
                '天気：錆街商店街 くもり時々赤錆（湿度68%）',
                '天気：超次元沿岸部 潮風強し・急速酸化日和（湿度76%）',
                '天気：第8次元辺境 時空凪・微粒子舞う（湿度12%）',
                '天気：水熱結晶特区 温浴霧・過飽和気味（湿度91%）',
                '天気：地下鍛冶場 乾燥注意・火花良好（湿度28%）'
            ];
            const weather = weatherList[safeIndex % weatherList.length];

            // Deterministic in-universe classified ads
            const adList = [
                {
                    title: '【広告】初代スクレイパー高価下取り中！',
                    body: '刃こぼれ・黒錆付着でも大歓迎。今なら防錆オイル1滴進呈！（錆街工具堂）'
                },
                {
                    title: '【広告】酸化運輸：第8次元まで即日配送',
                    body: '重い鉄塊から微小な∞錆粒子まで、時空歪曲便で安全にお届けします。'
                },
                {
                    title: '【広告】水熱リアクター点検承ります',
                    body: 'ブローアウト前の早期メンテナンスが安心。蒸気弁・パッキン調整はお任せ！'
                },
                {
                    title: '【広告】オートバイヤー導入相談会',
                    body: '手動クリック腱鞘炎でお悩みの方へ。月額0錆から始める快適自動化ライフ。'
                },
                {
                    title: '【広告】転生保険「リム・安心プラン」',
                    body: '急なリセットでも心は折れない。熟練職人の89%が推奨（※当社調べ）。'
                },
                {
                    title: '【広告】特選・赤鉄鉱パウダー入荷',
                    body: 'ギャラリー展示の艶出しから観賞用標本まで、高純度ロットを取り揃え。'
                },
                {
                    title: '【広告】夜間研磨教室・生徒募集中',
                    body: '刃角30度の基本から対数計算のコツまで、ベテラン職人が丁寧に指導します。'
                },
                {
                    title: '【広告】超次元温泉「錆落としの湯」',
                    body: '弱酸性の名湯で一日の疲れを癒やしませんか。転生者・永錆達成者は入浴料半額！'
                },
                {
                    title: '【広告】中古ビッグクランチ圧縮機 特価',
                    body: 'e308対応・整備済み。稼働時に少し異音がしますが生産効率に影響はありません。'
                },
                {
                    title: '【広告】錆太郎公認・対数電卓 新発売',
                    body: '指数表記に疲れたあなたへ。e1000まで一発変換、防水・防錆ボディ採用。'
                }
            ];
            const ad = adList[safeIndex % adList.length];

            // Live game telemetry market/observation blurb (safe even when state is minimal/undefined)
            const buildMarketText = () => {
                try {
                    const st = (typeof state !== 'undefined' && state) ? state : null;
                    if (!st) {
                        return '第1工房区・観測網は正常稼働中。錆相場は堅調に推移している。';
                    }
                    const eternalCount = Number(st.eternalCount) || 0;
                    const crysCount = Number(st.crystallizationCount) || 0;
                    const infCount = Math.max(Number(st.totalInfinityCount) || 0, Number(st.infinityCount) || 0);
                    const prestCount = Math.max(Number(st.totalPrestigeCount) || 0, Number(st.prestigeCount) || 0);
                    const sculptureCount = Array.isArray(st.unlockedSculptures) ? st.unlockedSculptures.length : 0;

                    if (eternalCount > 0 || st.isEternityBroken) {
                        return `永錆領域突入済み（永錆 ${eternalCount}回）。時空研磨の波及効果により、全次元の錆相場は高止まり推移。`;
                    }
                    if (crysCount > 0 || sculptureCount > 0) {
                        return `結晶炉稼働期（結晶化 ${crysCount}回・彫刻 ${sculptureCount}点）。高純度結晶の流通拡大を受け、工房生産指標は極めて堅調。`;
                    }
                    if (infCount > 0 || st.isInfinityBroken) {
                        return `ビッグクランチ到達期（収縮 ${infCount}回）。∞錆の供給網が安定化し、上位次元への投資意欲が旺盛。`;
                    }
                    if (prestCount > 0) {
                        return `転生加速期（転生 ${prestCount}回）。倍率シナジーと設備投資が噛み合い、錆生産量は右肩上がりを維持。`;
                    }
                    let rustNote = '';
                    if (st.pointsLog !== undefined && st.pointsLog !== null) {
                        const logVal = (typeof st.pointsLog.toNumber === 'function') ? st.pointsLog.toNumber() : Number(st.pointsLog);
                        if (isFinite(logVal) && logVal >= 3) {
                            rustNote = `（現在観測値 1e${Math.floor(logVal)}規模）`;
                        }
                    }
                    return `第1工房区・黎明期${rustNote}。手動研磨と初期設備の拡充が相場を牽引中。初回転生ラインの突破が次なる焦点。`;
                } catch (e) {
                    return '第1工房区・観測網は正常稼働中。錆相場は堅調に推移している。';
                }
            };
            const marketText = buildMarketText();

            // Helper to determine edition ('朝刊' | '夕刊' | '号外')
            const resolveEdition = (curatedObj) => {
                if (curatedObj && curatedObj.edition) return curatedObj.edition;
                if (curatedObj && typeof curatedObj.issueNo === 'string' && curatedObj.issueNo.includes('号外')) {
                    return '号外';
                }
                if (/速報|号外|緊急|ついに|突破|解放|宣言|ビッグクランチ|BIG CRUNCH|永錆/.test(headline) || safeIndex % 9 === 0) {
                    return '号外';
                }
                return (safeIndex % 2 === 0) ? '朝刊' : '夕刊';
            };

            // 1. Check curated rich articles in GAME_DATA.newsArticles
            const curated = window.GAME_DATA && window.GAME_DATA.newsArticles && window.GAME_DATA.newsArticles[safeIndex];
            if (curated) {
                const curatedSubheads = {
                    '結晶科学': [
                        '高圧熱水炉が拓く新時代　結晶格子に宿る職人の技',
                        '相転移制御の現場を追う　ギャラリー展示へ高まる期待',
                        '過飽和と熟成のせめぎ合い　次世代研磨の到達点'
                    ],
                    '宇宙・次元': [
                        '指数関数の果てに何が待つのか　観測網が捉えた特異現象',
                        '次元連鎖の臨界点を越えて　熟練職人が語る突破の記憶',
                        '時空すら研磨対象に　多次元工房の最前線ルポ'
                    ],
                    '錆経済': [
                        '自動化網が塗り替える市場地図　最適投資の行方は',
                        '10個まとめ買いの攻防　ベテラン勢が示す運用哲学',
                        '超高速経済圏の明暗　効率とロマンの交差点'
                    ],
                    '超次元科学': [
                        '対数スケールの常識を覆す　理論と現場が交錯する最前線',
                        '極微細観測が明かした新法則　学会に広がる波紋',
                        '計測機器の限界に挑む　研究チームの地道な検証'
                    ],
                    '職人列伝': [
                        '最初の一本から始まった物語　磨き続ける矜持とは',
                        '幾多の転生を越えた先に　工房街で語り継がれる名言',
                        '見習いから大職人へ　受け継がれるスクレイパーの魂'
                    ],
                    '職人の日常': [
                        '工房街の茶の間を沸かせる一報　現場から笑いと共感の声',
                        '数字の海でひと息　道具を愛でる職人たちの素顔',
                        '今日もどこかで響く研磨音　変わらぬ日常の風景'
                    ]
                };
                const pool = curatedSubheads[curated.category] || curatedSubheads['職人の日常'];
                return {
                    index: safeIndex,
                    headline: headline,
                    category: curated.category || '特集',
                    issueNo: curated.issueNo || issueNo,
                    date: curated.date || dateStr,
                    edition: resolveEdition(curated),
                    weather: curated.weather || weather,
                    subhead: curated.subhead || pool[safeIndex % pool.length],
                    lead: curated.lead,
                    paragraphs: Array.isArray(curated.paragraphs) ? curated.paragraphs : [],
                    reporter: curated.reporter || '超次元錆日報 編集部',
                    columnTitle: curated.columnTitle || '【編集長コラム】',
                    columnText: curated.columnText || '',
                    marketText: curated.marketText || marketText,
                    adTitle: curated.adTitle || ad.title,
                    adBody: curated.adBody || ad.body
                };
            }

            // 2. Smart keyword/category generator with 3+ distinct deterministic variants per category
            const categoryRules = [
                {
                    key: 'crystallization',
                    name: '結晶科学',
                    pattern: /結晶|針鉄|赤鉄|磁鉄|彫刻|共鳴|蒸気|熱水|過飽和|ギャラリー/,
                    reporters: [
                        '結晶科学部 記者・晶野 研磨',
                        '水熱炉担当 記者・赤鉄 透',
                        'ギャラリー班 記者・針鉄 雫'
                    ],
                    subheads: [
                        '高圧水熱炉の現場から　相転移が生む新次元の輝き',
                        '温度・pH・蒸気の妙　職人たちの試行錯誤が結実',
                        '彫刻ギャラリーに熱視線　結晶研究の最新動向を追う',
                        '過飽和パルスの先にある景色　酸化物科学が塗り替える常識'
                    ],
                    leads: [
                        `「${headline}」――結晶化時代の本格化を象徴するこの一報が、高圧熱水炉を運用する各地の工房に静かな興奮をもたらしている。`,
                        `鉄酸化物を「落とす」から「育てる」へ。今回届いた「${headline}」の報は、結晶科学の最前線が新たな局面へ入ったことを強く印象づけた。`,
                        `「${headline}」をめぐり、超次元結晶研究所と現場職人の双方から注目すべき見解が相次いで発表された。相転移技術の成熟ぶりが浮き彫りとなっている。`
                    ],
                    bodyVariants: [
                        (h, rep) => [
                            `【水熱結晶特区＝${rep}】結晶炉の稼働が定着して以降、従来の研磨では到達できなかった結晶格子の再構成が各地で確認されている。今回の「${h}」も、温度・湿度・pH・エアレーションの4軸が絶妙に噛み合った結果として注目を集める事案である。`,
                            `現地で炉を見守るベテラン技師は「計器のわずかな揺らぎを読み取り、蒸気ベントを切る一瞬にすべてが決まる。ブローアウトを恐れず、しかし過信せずに向き合うのが肝心だ」と語った。ギャラリー展示とのシナジーも着実に底上げされているという。`,
                            `超次元結晶研究所は来月にも新たな熟成プロトコルを公表する見通しで、工房協会関係者は「今後は質と美観の両立が職人の新たな評価軸になるだろう」と分析している。`
                        ],
                        (h, rep) => [
                            `【超次元結晶研究所＝${rep}】「${h}」に関する検証レポートが本日公開され、針鉄鉱・赤鉄鉱・磁鉄鉱それぞれの成長曲線に新たな相関が見いだされた。研究班は「単なる副産物ではなく、工房全体の効率を押し上げる戦略資源になった」と位置づけている。`,
                            `取材に応じた若手職人の一人は「最初は過飽和パルスを連打して炉を吹き飛ばしてしまったが、温浴熟成（オストワルド熟成）を覚えてから景色が一変した」と苦笑いを見せた。現場ではレシピ共有の勉強会も盛んだ。`,
                            `ギャラリー運営委員会によれば、高品位な結晶彫刻の展示数が増えるほど来館者の士気も高まる傾向にあり、結晶化リセットを見据えた長期設計の重要性が改めて認識されている。`
                        ],
                        (h, rep) => [
                            `【ギャラリー前線＝${rep}】照明を落とした展示室に並ぶ酸化結晶群の前で、職人たちが熱い議論を交わしている。きっかけとなったのが、本日報じられた「${h}」である。結晶工学と美学の融合が、かつてないスピードで進んでいる。`,
                            `材料工学の権威は「錆の結晶化は、無秩序に見えた酸化現象に秩序を与える営みだ。今回の件は、研究ツリーの細かな選択が長期的な出力差となって表れる好例である」と指摘した。`,
                            `工房街の工具店では早くも耐圧パッキンや高精度温度計の売れ行きが伸びており、結晶時代の熱気はしばらく冷めそうにない。`
                        ]
                    ],
                    columns: [
                        { title: '【結晶炉メモ】', text: '温度・湿度・pH・エアレーションの4軸が噛み合った瞬間、計器の針が静かに微笑む。焦らず温浴熟成で種結晶を育てる余裕も一流の証だ。' },
                        { title: '【ギャラリー点描】', text: '同じ赤鉄鉱でも、育てた職人の癖で微妙に光沢が変わるという。結晶は嘘をつかない、とは老舗技師の口癖である。' },
                        { title: '【水熱工房だより】', text: '蒸気ベントの「プシュッ」という音は、不思議と心を落ち着かせる。今日もどこかの炉で名作が生まれつつある。' }
                    ]
                },
                {
                    key: 'space',
                    name: '宇宙・次元',
                    pattern: /次元|宇宙|無限|∞|BIG CRUNCH|ビッグクランチ|クランチ|永錆|永久|Eternity|限界突破|特異点|ブラックホール|ワープ|第[1-8]次元|残響|供犠/,
                    reporters: [
                        '宇宙次元部 記者・時空 越え郎',
                        '観測局担当 記者・蒼井 クランチ',
                        '辺境特派員・永錆 遥'
                    ],
                    subheads: [
                        '多次元観測網が捉えた異変　指数関数の壁に挑む現場',
                        '収縮と膨張のはざまで　熟練職人が語る突破の瞬間',
                        '第8次元の彼方へ　時空研磨が塗り替える宇宙地図',
                        '臨界点突破の衝撃　観測局が警戒と期待を表明'
                    ],
                    leads: [
                        `「${headline}」――多次元宇宙の最前線から飛び込んだこの速報は、第1次元から第8次元までを駆け抜ける全職人に大きな衝撃を与えた。`,
                        `時空の歪みすら生産力へ変える超次元工房群で、また一つ常識を覆す現象が記録された。「${headline}」の報を受け、観測局は直ちに特別解析班を編成している。`,
                        `「${headline}」――無限の壁の向こう側を見据える職人たちの間で、本日最も熱い議論を呼んでいるのがこのニュースである。`
                    ],
                    bodyVariants: [
                        (h, rep) => [
                            `【超次元観測局＝${rep}】第1次元から第8次元へと連なる生産連鎖が臨界点へ近づくにつれ、従来の物理モデルでは説明のつかない現象が相次いでいる。本日確認された「${h}」も、高次元エネルギーの余波が顕在化した象徴的事例である。`,
                            `幾度ものビッグクランチを乗り越えてきた古参職人は「最初はe308の壁が絶望的に見えた。だが次元供犠と強化を積み重ねれば、やがて数秒で駆け抜けられる景色に変わる」と振り返った。`,
                            `観測局は24時間体制で各次元の揺らぎを監視しており、さらなる限界突破の兆候が捉えられ次第、号外を発行する方針である。`
                        ],
                        (h, rep) => [
                            `【第8次元前哨基地＝${rep}】「${h}」の第一報が届いた瞬間、基地内のモニターが一斉に黄金色の警告を灯した。上位次元が下位次元を雪だるま式に増やす連鎖反応が、想定以上の速度で加速している模様だ。`,
                            `理論時空学の教授は「人間は線形の世界に慣れているため、指数関数の坂道では感覚が追いつかない。だからこそ、リセットを恐れず全体最適を見直す視点が不可欠である」と解説した。`,
                            `基地の休憩室では、次回の収縮タイミングを巡って若手とベテランが深夜まで白熱した議論を繰り広げていた。`
                        ],
                        (h, rep) => [
                            `【無限地平線＝${rep}】蒼い輝きを放つ∞錆の粒子が宙を舞う中、現場の職人たちは黙々と計器を調整していた。「${h}」という一報は、単なる珍事ではなく、宇宙規模の研磨時代が次の段階へ移った合図である。`,
                            `匿名を条件に取材に応じた永錆到達者は「永遠の先に何があるのかと聞かれるが、結局のところ、より手応えのある錆が待っているだけだ。そこが面白い」と淡々と語った。`,
                            `超次元航路管理局は、急激な次元膨張に伴う軽微な時間感覚のズレに注意しつつ、こまめなセーブと休息を心がけるよう呼びかけている。`
                        ]
                    ],
                    columns: [
                        { title: '【次元観測日誌】', text: '上位次元が下位次元を生み、やがて宇宙の桁数そのものを塗り替える。指数関数の坂道は今日も果てしなく美しい。' },
                        { title: '【時空の余白】', text: '初回ビッグクランチの達成感は一度きり。二回目以降は「あと何秒縮められるか」の勝負になるのも職人の性である。' },
                        { title: '【辺境通信】', text: '第8次元の夜空は少しだけ錆色に見えるという。望遠鏡を覗く暇があったら次元供犠を叩け、と先輩は笑う。' }
                    ]
                },
                {
                    key: 'economy',
                    name: '錆経済',
                    pattern: /投資|経済|オートバイヤー|自動|効率|年収|販売|価格|値段|課金|ガチャ|商店街|シェア|利益|賭博|コンサル|コスト|前月比|市場/,
                    reporters: [
                        '経済部 記者・自動 買太郎',
                        '市場担当 記者・倍率 賢治',
                        '産業班 記者・転生 収支'
                    ],
                    subheads: [
                        '自動化インフラが牽引する超高速市場　投資家の視線は次の一手へ',
                        '10個まとめ買いの攻防　効率至上主義に一石を投じる声も',
                        '工房経済圏の最新トレンド　転生タイミングが収益を左右',
                        'オートバイヤー普及率急上昇　現場の働き方に大きな変化'
                    ],
                    leads: [
                        `「${headline}」――超次元錆市場の最新潮流を映し出すこの話題が、投資家とベテラン職人の間で大きな反響を呼んでいる。`,
                        `自動化網の拡大により桁違いの取引が飛び交う錆経済圏で、「${headline}」の報が市場関係者の注目を集めた。`,
                        `「${headline}」をめぐり、本日の錆取引所では関連設備の需要動向や最適ポートフォリオに関する議論が活発化している。`
                    ],
                    bodyVariants: [
                        (h, rep) => [
                            `【錆取引所＝${rep}】オートバイヤー網の整備が進んだことで、工房の生産スケールは従来の数桁先へと急拡大した。今回の「${h}」は、そうした超高速経済圏ならではの動きを象徴するトピックである。`,
                            `市場アナリストは「単一のアップグレードに固執するより、処理速度（Tick）と各次元の10個まとめ買い倍率を均衡よく伸ばす運用が最も堅実だ」と分析。転生タイミングの見極めが収益を大きく左右すると指摘した。`,
                            `一方、工房労働組合からは「自動化に任せきりにせず、たまには手動クリックの感触を確かめてほしい」との提言も出されている。`
                        ],
                        (h, rep) => [
                            `【錆街商店街＝${rep}】工具店や資材問屋が軒を連ねる商店街でも、本日の「${h}」は朝一番の話題となった。効率重視の若手と、手作業の風合いを重んじる老舗店主の間で、ささやかな論争が起きている。`,
                            `創業40年の工具店女将は「オートバイヤーが流行っても、最後に設備の設定を見直すのは人間の目。数字ばかり追って設定を間違えるお客さんも多いのよ」と笑いながら語った。`,
                            `経済調査機関の試算では、設定の微調整ひとつで時間あたりの効率が数倍単位で変動するケースもあり、定期的な棚卸しの重要性が改めて浮上している。`
                        ],
                        (h, rep) => [
                            `【超次元金融街＝${rep}】「${h}」の報道を受け、各工房の設備投資計画に見直しの動きが広がっている。短期的な伸びを追うか、長期的な転生・収縮効率を優先するかで戦略が二分されている格好だ。`,
                            `ベテラン経営コンサルタントは「目先のコストを惜しんでTick強化を後回しにするのが最も多い失敗例だ。全体の回転数を上げることが、結果的に最大の節約につながる」と強調した。`,
                            `取引所の電光掲示板には今日も目まぐるしく指数表記が流れ、市場の熱気はとどまる気配がない。`
                        ]
                    ],
                    columns: [
                        { title: '【本日の錆相場】', text: '10個まとめ買いの倍率ボーナスを制する者が市場を制す。自動購入の設定見直しは、思わぬ利益を生む最短ルートだ。' },
                        { title: '【経済手帳】', text: '「安いから買う」は初心者の罠。次に跳ねる次元を見極め、一呼吸おいて投資する冷静さが桁を変える。' },
                        { title: '【商店街ニュース】', text: '最近、商店街の福引き景品が「特等：スクレイパー研磨券」から「特等：対数電卓」に変わったらしい。時代の流れである。' }
                    ]
                },
                {
                    key: 'science',
                    name: '超次元科学',
                    pattern: /科学|対数|数学|e1|1e|レーザー|ナノマシン|プラズマ|転換液|物理学|AI|意識|微粒子|培養|理論|バグ|クラウド|セーブ|脳科学/,
                    reporters: [
                        '科学部 記者・対数 満',
                        '技術班 記者・精度 測',
                        '理論担当 記者・指数 絵里'
                    ],
                    subheads: [
                        '超巨大数の世界に挑む検証チーム　再現可能な法則へ一歩前進',
                        '計測機器の限界を超えて　対数演算が解き明かす酸化の謎',
                        '理論家と現場職人がタッグ　異例の共同研究が成果',
                        '実験室から工房へ　最新知見の実装に高まる期待'
                    ],
                    leads: [
                        `「${headline}」――超次元科学会議で公表された最新の検証結果が、理論物理学者と現場職人の双方から熱い視線を集めている。`,
                        `通常の直感が通用しない巨大数領域の謎に迫る研究チームが、「${headline}」に関する注目すべき報告をまとめた。`,
                        `「${headline}」のメカニズムを巡り、長年の仮説を裏づける観測データが本日発表され、学会に静かな衝撃が走っている。`
                    ],
                    bodyVariants: [
                        (h, rep) => [
                            `【超次元科学会議＝${rep}】精密な対数演算と極微細シミュレーションを駆使した今回の調査により、「${h}」の背後にある物理的・数学的メカニズムの一端が初めて明らかになった。`,
                            `研究チームのリーダーは「100倍の差が誤差にしか見えない領域では、現象を丁寧に観測し、再現可能なモデルへ落とし込む地道な作業が欠かせない」と強調。最新の計測器にも既にこの知見が組み込まれつつある。`,
                            `論文の謝辞欄には「なお、実験中にスクレイパーを3本摩耗させた」との微笑ましい注記が添えられており、学会関係者の笑いを誘った。`
                        ],
                        (h, rep) => [
                            `【国立錆物性研究所＝${rep}】「${h}」について、従来の教科書的説明を書き換える実験結果が得られた。ナノスケールの酸化皮膜が示す非線形応答が、予想をはるかに超える増幅効果を生んでいたという。`,
                            `実験を主導した若手研究員は「最初は測定器のバグを疑い、三晩かけて配線を全部やり直した。それでも同じ数値が出たとき、鳥肌が立った」と発見の瞬間を振り返った。`,
                            `研究所は来週にもオープンラボを開催し、現場の職人たちと直接意見を交わす場を設ける予定だ。`
                        ],
                        (h, rep) => [
                            `【計算機センター＝${rep}】超巨大数を扱う演算基盤の安定性が問われる中、本日報じられた「${h}」は技術者たちの間でも大きな話題となった。浮動小数点の壁を越える対数表現の恩恵が、改めて評価されている。`,
                            `情報工学の専門家は「桁数が天文学的になっても、log10空間に写像すれば驚くほど見通しが良くなる。セーブデータの整合性を守る裏方の技術にも目を向けてほしい」と語った。`,
                            `センターのサーバー室では、今日も静かな冷却ファンの音とともに無数の錆計算が処理され続けている。`
                        ]
                    ],
                    columns: [
                        { title: '【科学の豆知識】', text: '対数スケールに慣れてしまうと、日常の「100倍」がほんの誤差に見えてくるから不思議なものだ。' },
                        { title: '【研究室の片隅】', text: '白衣のポケットからスクレイパーが覗いている研究者は、だいたい現場上がりの実力派である。' },
                        { title: '【数式の美学】', text: 'どんなに複雑な宇宙法則も、紙に書き出せば案外シンプルな一行に収まることがある。錆の成長もまた然り。' }
                    ]
                },
                {
                    key: 'craftsman',
                    name: '職人列伝',
                    pattern: /錆太郎|職人|スクレイパー|修行|転生|実績|チャレンジ|挑戦|マスター|弟子|伝説|研磨|無心|心|極意/,
                    reporters: [
                        '特集班 記者・心磨 きよし',
                        '社会部 記者・釘宮 鉄雄',
                        '文化部 記者・刃先 誠'
                    ],
                    subheads: [
                        '磨き続ける者の矜持　工房街に静かな感動と共感',
                        '試練を越えた先に残るもの　ベテラン勢が語る原点の記憶',
                        '受け継がれるスクレイパーの魂　若手見習いにも刺激',
                        '一打に込める無心の境地　職人ギルドが記録を称賛'
                    ],
                    leads: [
                        `「${headline}」――錆と真摯に向き合い続ける職人たちの矜持が垣間見えるこの話題が、工房街で静かな反響を広げている。`,
                        `幾度もの転生と過酷なチャレンジを潜り抜けてきた職人たちの歩みを象徴する一報、「${headline}」が本日の朝刊を飾った。`,
                        `「${headline}」――華々しい数字の裏にある地道な研鑽に光が当たり、若手から古参まで幅広い世代から共感の声が寄せられている。`
                    ],
                    bodyVariants: [
                        (h, rep) => [
                            `【第1工房区＝${rep}】数え切れない転生と試練（チャレンジ）を乗り越えてきた熟練職人たちは、口を揃えて「最後にものを言うのは、地道に磨き続ける姿勢だ」と語る。今回の「${h}」も、そんな職人魂の表れとして多くの共感を集めた。`,
                            `見習い職人の一人は「先輩方の実績や記録を見るたびに、自分ももっと先へ進めるという勇気が湧いてくる。まずは基本の刃角から丁寧にやり直したい」と目を輝かせた。`,
                            `超次元職人ギルドは、今後も優れた技術と物語を次世代へ継承すべく、記録の保存と技術交流会を継続していく方針である。`
                        ],
                        (h, rep) => [
                            `【職人ギルド本部＝${rep}】「${h}」の報が張り出された掲示板の前には、朝から多くの職人が足を止めていた。効率を追い求める日々の中で、ふと立ち止まって自らの原点を見つめ直す契機になったという声が多い。`,
                            `ギルドの長老は「道具がレーザーになろうと、宇宙規模の自動化が進もうと、最初に一本の錆を落としたときの喜びを忘れてはいけない。それが折れない心を作る」と静かに諭した。`,
                            `本部の資料室には、歴代の名職人たちが愛用したスクレイパーが年代順に並べられ、今日も見学者が絶えない。`
                        ],
                        (h, rep) => [
                            `【鍛錬道場＝${rep}】張り詰めた空気の中、規則正しい研磨音だけが響く道場でも、本日の「${h}」は大きな話題となった。困難なチャレンジに挑むほど、職人の腕は磨かれるというのが道場の教えである。`,
                            `難関チャレンジを制覇したばかりの女性職人は「壁にぶつかったときこそ、視点を変えて構成を練り直すのが楽しい。突破した瞬間の爽快感は何物にも代えがたい」と笑顔を見せた。`,
                            `夕暮れどき、道場の窓からは赤錆色に染まった空が見え、職人たちは明日の研磨に備えて静かに道具を拭っていた。`
                        ]
                    ],
                    columns: [
                        { title: '【職人の格言】', text: '『一回のクリックに魂を込めよ。されど、自動化が解禁されたら素直に頼れ』――超次元職人教本・第3章より。' },
                        { title: '【工房の流儀】', text: '腕のいい職人ほど、作業台の上が片付いている。道具を大切にする心は、そのまま生産効率の美しさに表れる。' },
                        { title: '【師弟問答】', text: '「なぜ磨くのですか」「そこに錆があるからだ」。単純だが、これほど強い動機はほかにない。' }
                    ]
                },
                {
                    key: 'daily',
                    name: '職人の日常',
                    pattern: /.*/,
                    reporters: [
                        '生活文化部 記者・研ぎ澄 まし子',
                        '街角班 記者・茶の間 鉄平',
                        '編集部 記者・休憩 ほのか'
                    ],
                    subheads: [
                        '工房街の茶の間を賑わす小話　SNSでも共感とツッコミ続々',
                        '膨大な数字の合間にひと息　職人たちの素顔に迫る',
                        '今日も変わらぬ研磨日和　街角から届いたほのぼの一報',
                        '効率ばかりがすべてじゃない　常連客が語る長く楽しむ秘訣'
                    ],
                    leads: [
                        `「${headline}」――そんなちょっと気になる話題が、今日の超次元工房街の茶の間を明るく賑わせている。`,
                        `普段は天文学的な数字と睨めっこしている職人たちの間で、本日ひそかに盛り上がりを見せているのが「${headline}」である。`,
                        `「${headline}」――何気ない日常の一コマを切り取ったこのニュースに、各地の工房から微笑ましい反応が相次いでいる。`
                    ],
                    bodyVariants: [
                        (h, rep) => [
                            `【工房街カフェ＝${rep}】膨大な数値と効率計算に追われがちな職人たちだが、休憩時間に交わされるこうした小話こそが、長い旅路を楽しく続ける秘訣になっている。今回の「${h}」についても、掲示板で様々な考察やツッコミが飛び交った。`,
                            `常連客の一人は「効率ばかり気にしていると肩が凝る。たまにはこういうニュースを笑い飛ばしながら、熱いお茶を飲んで錆を眺めるのも悪くない」と白い歯を見せた。`,
                            `編集部は今後も、宇宙の重大事件から工房のほのぼのとした日常まで、あらゆる「錆ニュース」を休まずお届けしていく所存だ。`
                        ],
                        (h, rep) => [
                            `【第1工房区・昼休み＝${rep}】弁当箱を広げた職人たちの輪の中心で、話題をさらっていたのが「${h}」である。誰かがニュースティッカーを読み上げるたびに、作業場からどっと笑い声が上がった。`,
                            `近くの喫茶店のマスターは「うちに来るお客さんは、コーヒーを飲みながらも目が数字を追っている。でも面白いニュースが流れると、ふっと表情が和らぐんだよね」と目を細める。`,
                            `午後の始業ベルが鳴ると、職人たちは少し軽やかな足取りでそれぞれの持ち場へと戻っていった。`
                        ],
                        (h, rep) => [
                            `【錆街夕景＝${rep}】一日の作業を終えた職人たちが立ち寄る銭湯の番台でも、本日の「${h}」がさっそく話題に上っていた。どれほど時代が進み桁数が増えても、こうした街角の会話だけは昔と変わらない。`,
                            `湯上がりの若手職人は「ニュース欄をクリックして記事を読むのが密かな日課になった。世界が生きている感じがして好きなんだ」と語った。`,
                            `夜風が心地よい工房街のあちこちで、明日もまた新しい話題と研磨音が生まれることだろう。`
                        ]
                    ],
                    columns: [
                        { title: '【編集部・今日のひと息】', text: '数字がぐんぐん伸びるのを眺めながら飲む熱いお茶は格別。たまにはニュース欄をクリックして息抜きしよう。' },
                        { title: '【街角スナップ】', text: '工房街の看板猫は、オートバイヤーの稼働音が心地よいらしく、いつも第1次元装置の横で丸くなっている。' },
                        { title: '【編集後記】', text: '締切直前にスクレイパーを探して机をひっくり返したのは内緒だ。読者の皆様も道具の定位置管理はお忘れなく。' }
                    ]
                }
            ];

            const matched = categoryRules.find(rule => rule.pattern.test(headline)) || categoryRules[categoryRules.length - 1];
            const reporter = matched.reporters[safeIndex % matched.reporters.length];
            const reporterShort = reporter.split('・').pop() || reporter;
            const subhead = matched.subheads[safeIndex % matched.subheads.length];
            const lead = matched.leads[safeIndex % matched.leads.length];
            const bodyFn = matched.bodyVariants[safeIndex % matched.bodyVariants.length];
            const paragraphs = bodyFn(headline, reporterShort);
            const col = matched.columns[safeIndex % matched.columns.length];

            return {
                index: safeIndex,
                headline: headline,
                category: matched.name,
                issueNo: issueNo,
                date: dateStr,
                edition: resolveEdition(null),
                weather: weather,
                subhead: subhead,
                lead: lead,
                paragraphs: paragraphs,
                reporter: reporter,
                columnTitle: col.title,
                columnText: col.text,
                marketText: marketText,
                adTitle: ad.title,
                adBody: ad.body
            };
        },

        openNewsArticle: function(indexOpt, textOpt) {
            const newsList = (window.GAME_DATA && Array.isArray(window.GAME_DATA.news)) ? window.GAME_DATA.news : [];
            const idx = (typeof indexOpt === 'number' && indexOpt >= 0)
                ? Math.floor(indexOpt)
                : (typeof this.currentNewsIndex === 'number' ? this.currentNewsIndex : 0);
            const text = (typeof textOpt === 'string' && textOpt.length > 0)
                ? textOpt
                : (this.currentNewsText || newsList[idx] || '');

            const article = this.generateNewsArticle(idx, text);

            // Track newspaperReadCount (total opens) and seenNewsIds (deduplicated)
            if (typeof state !== 'undefined' && state) {
                state.newspaperReadCount = (state.newspaperReadCount || 0) + 1;
                if (!Array.isArray(state.seenNewsIds)) state.seenNewsIds = [];
                if (!state.seenNewsIds.includes(article.index)) {
                    state.seenNewsIds.push(article.index);
                }
                if (typeof saveGame === 'function') saveGame();
            }

            const modal = (this.elements && this.elements.modalNewsArticle) || document.getElementById('modal-news-article');
            if (!modal) return article;

            const setText = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.textContent = val;
            };

            const editionEl = document.getElementById('news-article-edition');
            if (editionEl) {
                const edLabel = article.edition || '朝刊';
                editionEl.textContent = `超次元公式・${edLabel}`;
                if (editionEl.classList) {
                    editionEl.classList.toggle('is-extra', edLabel === '号外');
                }
            }
            setText('news-article-issue', article.issueNo);
            setText('news-article-date', article.date);
            setText('news-article-category', article.category);
            setText('news-article-weather', article.weather || '');
            setText('news-article-headline', article.headline);
            setText('news-article-subhead', article.subhead || '');
            setText('news-article-lead', article.lead);
            setText('news-article-column-title', article.columnTitle);
            setText('news-article-column-text', article.columnText);
            setText('news-article-reporter', `執筆：${article.reporter}`);
            setText('news-article-market', article.marketText || '');
            setText('news-article-ad-title', article.adTitle || '');
            setText('news-article-ad-body', article.adBody || '');

            const bodyEl = document.getElementById('news-article-body');
            if (bodyEl) {
                bodyEl.innerHTML = '';
                article.paragraphs.forEach(pText => {
                    const p = document.createElement('p');
                    p.textContent = pText;
                    bodyEl.appendChild(p);
                });
            }

            const seenCount = (typeof state !== 'undefined' && state && Array.isArray(state.seenNewsIds))
                ? state.seenNewsIds.length
                : 0;
            const totalReadCount = (typeof state !== 'undefined' && state)
                ? (state.newspaperReadCount || 0)
                : 0;
            const totalCount = newsList.length || 1;
            setText('news-article-read-count', `既読記事: ${seenCount} / ${totalCount}種（累計閲覧: ${totalReadCount}回）`);

            modal.style.display = 'flex';
            return article;
        },

        closeNewsArticle: function() {
            const modal = (this.elements && this.elements.modalNewsArticle) || document.getElementById('modal-news-article');
            if (modal) {
                modal.style.display = 'none';
            }
        },

        // =========================================================================
        // Phase C (v0.1.6.10): Feature 2 - リセット時の錆太郎変身演出
        // =========================================================================
        triggerResetTransformEffect: function(type) {
            if (typeof state !== 'undefined' && state && state.settings && state.settings.resetTransformEffect === false) {
                return false;
            }
            const cfg = RESET_TRANSFORM_CONFIG[type];
            if (!cfg) return false;

            const container = (this.elements && this.elements.metalObject) || document.getElementById('rust-click-btn') || document.getElementById('metal-object');
            const img = (this.elements && this.elements.layerSmile)
                || document.getElementById('sabitaro-smile')
                || (container && container.querySelector ? container.querySelector('img') : null);

            if (!container && !img) return false;

            // Cancel any prior transform timers safely
            if (this._resetTransformTimer) {
                clearTimeout(this._resetTransformTimer);
                this._resetTransformTimer = null;
            }
            if (this._resetTransformMidTimer) {
                clearTimeout(this._resetTransformMidTimer);
                this._resetTransformMidTimer = null;
            }

            // Capture original image src only if not already mid-transform
            if (img && this._resetTransformOrigSrc === null) {
                const attrSrc = (typeof img.getAttribute === 'function') ? img.getAttribute('src') : null;
                this._resetTransformOrigSrc = attrSrc || img.src || 'images/錆太郎_default.png';
            }

            // Clear existing transform classes
            ALL_RESET_TRANSFORM_CLASSES.forEach(cls => {
                if (container && container.classList) container.classList.remove(cls);
                if (img && img.classList) img.classList.remove(cls);
            });

            // Apply new transformed image & animation classes
            if (img) {
                img.src = cfg.src;
                if (img.classList) {
                    img.classList.add('sabitaro-transform-active');
                    img.classList.add(cfg.className);
                }
            }
            if (container && container.classList) {
                container.classList.add('sabitaro-transform-active');
                container.classList.add(cfg.className);
            }

            // Optional two-stage image swap (e.g. crystallization: bikkuri -> silhouette)
            if (cfg.secondSrc && img) {
                this._resetTransformMidTimer = setTimeout(() => {
                    this._resetTransformMidTimer = null;
                    img.src = cfg.secondSrc;
                }, cfg.secondDelay || 450);
            }

            // Auto-revert to original image & clean up classes
            const duration = cfg.duration || 1000;
            this._resetTransformTimer = setTimeout(() => {
                this._resetTransformTimer = null;
                if (this._resetTransformMidTimer) {
                    clearTimeout(this._resetTransformMidTimer);
                    this._resetTransformMidTimer = null;
                }
                if (img && this._resetTransformOrigSrc !== null) {
                    img.src = this._resetTransformOrigSrc;
                }
                this._resetTransformOrigSrc = null;
                ALL_RESET_TRANSFORM_CLASSES.forEach(cls => {
                    if (container && container.classList) container.classList.remove(cls);
                    if (img && img.classList) img.classList.remove(cls);
                });
            }, duration);

            // Crystallization Special Reset Effect: Amethyst crystal flash overlay + 14 animated crystal shard particles
            if (type === 'crystallization' && typeof document !== 'undefined' && document.body && typeof document.createElement === 'function') {
                if (this._crystOverlayTimer) {
                    clearTimeout(this._crystOverlayTimer);
                    this._crystOverlayTimer = null;
                }
                if (this._crystOverlayEl && this._crystOverlayEl.parentNode) {
                    this._crystOverlayEl.parentNode.removeChild(this._crystOverlayEl);
                    this._crystOverlayEl = null;
                }

                const overlay = document.createElement('div');
                overlay.className = 'cryst-reset-flash-overlay';

                const shardCount = 14;
                for (let i = 0; i < shardCount; i++) {
                    const shard = document.createElement('div');
                    shard.className = 'cryst-reset-shard';
                    const angle = (360 / shardCount) * i + (i % 2 === 0 ? -7 : 7);
                    const rad = (angle * Math.PI) / 180;
                    const dist = 28 + (i % 4) * 12; // vw/vh radius spread
                    const tx = Math.cos(rad) * dist;
                    const ty = Math.sin(rad) * dist;
                    const rot = Math.round(angle + 90);
                    const scale = (0.75 + (i % 3) * 0.25).toFixed(2);
                    const delay = ((i % 5) * 0.035).toFixed(3);
                    if (shard.style && typeof shard.style.setProperty === 'function') {
                        shard.style.setProperty('--cryst-tx', `${tx.toFixed(1)}vmin`);
                        shard.style.setProperty('--cryst-ty', `${ty.toFixed(1)}vmin`);
                        shard.style.setProperty('--cryst-rot', `${rot}deg`);
                        shard.style.setProperty('--cryst-scale', scale);
                        shard.style.setProperty('--cryst-delay', `${delay}s`);
                    }
                    overlay.appendChild(shard);
                }

                document.body.appendChild(overlay);
                this._crystOverlayEl = overlay;
                this._crystOverlayTimer = setTimeout(() => {
                    this._crystOverlayTimer = null;
                    if (overlay.parentNode) {
                        overlay.parentNode.removeChild(overlay);
                    }
                    if (this._crystOverlayEl === overlay) {
                        this._crystOverlayEl = null;
                    }
                }, 1200);
            }

            return true;
        },

        setupFloatingDebugWindow: function() {
            const self = this;
            const win = document.getElementById('debug-floating-window');
            if (!win) return;

            // 内部バージョンを自動同期してタイトルに反映
            const titleEl = document.getElementById('debug-menu-title');
            if (titleEl && state && state.version) {
                titleEl.textContent = `🛠 開発者ツール (v${state.version})`;
            }

            const handle = document.getElementById('debug-drag-handle');
            const minBtn = document.getElementById('debug-min-btn');
            const closeBtn = document.getElementById('debug-close-btn');

            // --- 1. Dragging Implementation ---
            if (handle) {
                let isDragging = false;
                let startX, startY;
                let startLeft, startTop;

                const clampDebugWindowPos = () => {
                    if (!state.debugWindowPos) return;
                    const rect = win.getBoundingClientRect();
                    const w = rect.width || (win.classList.contains('minimized') ? Math.min(260, window.innerWidth - 16) : Math.min(640, window.innerWidth - 16));
                    const h = rect.height || (win.classList.contains('minimized') ? 42 : Math.min(400, window.innerHeight - 100));
                    const clampedX = Math.max(0, Math.min(Math.max(0, window.innerWidth - w), state.debugWindowPos.x));
                    const clampedY = Math.max(0, Math.min(Math.max(0, window.innerHeight - h), state.debugWindowPos.y));
                    win.style.left = clampedX + 'px';
                    win.style.top = clampedY + 'px';
                    win.style.bottom = 'auto';
                    win.style.right = 'auto';
                };

                // Load initial position (clamped to current viewport)
                if (state.debugWindowPos) {
                    clampDebugWindowPos();
                }

                window.addEventListener('resize', clampDebugWindowPos);

                const beginDrag = (clientX, clientY) => {
                    isDragging = true;
                    startX = clientX;
                    startY = clientY;

                    const rect = win.getBoundingClientRect();
                    startLeft = rect.left;
                    startTop = rect.top;
                };

                const moveDrag = (clientX, clientY) => {
                    if (!isDragging) return;
                    const dx = clientX - startX;
                    const dy = clientY - startY;

                    let newLeft = startLeft + dx;
                    let newTop = startTop + dy;

                    const rect = win.getBoundingClientRect();
                    const winWidth = rect.width;
                    const winHeight = rect.height;

                    newLeft = Math.max(0, Math.min(Math.max(0, window.innerWidth - winWidth), newLeft));
                    newTop = Math.max(0, Math.min(Math.max(0, window.innerHeight - winHeight), newTop));

                    win.style.left = newLeft + 'px';
                    win.style.top = newTop + 'px';
                    win.style.bottom = 'auto';
                    win.style.right = 'auto';
                };

                const endDrag = () => {
                    if (!isDragging) return;
                    isDragging = false;
                    const rect = win.getBoundingClientRect();
                    state.debugWindowPos = {
                        x: Math.max(0, Math.min(Math.max(0, window.innerWidth - rect.width), rect.left)),
                        y: Math.max(0, Math.min(Math.max(0, window.innerHeight - rect.height), rect.top))
                    };
                    saveGame();
                };

                function onMouseMove(e) {
                    moveDrag(e.clientX, e.clientY);
                }

                function onMouseUp() {
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                    endDrag();
                }

                function onTouchMove(e) {
                    if (!isDragging) return;
                    const touch = e.touches && e.touches[0];
                    if (!touch) return;
                    if (e.cancelable) e.preventDefault();
                    moveDrag(touch.clientX, touch.clientY);
                }

                function onTouchEnd() {
                    document.removeEventListener('touchmove', onTouchMove);
                    document.removeEventListener('touchend', onTouchEnd);
                    document.removeEventListener('touchcancel', onTouchEnd);
                    endDrag();
                }

                handle.addEventListener('mousedown', (e) => {
                    if (e.button !== 0) return;
                    if (e.target && e.target.closest('.debug-control-btn')) return;

                    beginDrag(e.clientX, e.clientY);
                    document.addEventListener('mousemove', onMouseMove);
                    document.addEventListener('mouseup', onMouseUp);
                    e.preventDefault();
                });

                handle.addEventListener('touchstart', (e) => {
                    if (e.target && e.target.closest('.debug-control-btn')) return;
                    const touch = e.touches && e.touches[0];
                    if (!touch) return;

                    beginDrag(touch.clientX, touch.clientY);
                    document.addEventListener('touchmove', onTouchMove, { passive: false });
                    document.addEventListener('touchend', onTouchEnd);
                    document.addEventListener('touchcancel', onTouchEnd);
                    if (e.cancelable) e.preventDefault();
                }, { passive: false });
            }

            // --- 2. Minimize & Close (Hide) ---
            if (state.debugWindowMinimized) {
                win.classList.add('minimized');
                if (minBtn) minBtn.textContent = '➕';
            }

            if (minBtn) {
                minBtn.addEventListener('click', () => {
                    const isMin = win.classList.toggle('minimized');
                    minBtn.textContent = isMin ? '➕' : '➖';
                    state.debugWindowMinimized = isMin;
                    saveGame();
                });
            }

            if (closeBtn) {
                closeBtn.addEventListener('click', () => {
                    if (window.debug && typeof debug.disable === 'function') {
                        debug.disable();
                    }
                });
            }

            // --- 3. Tab Switching ---
            const tabBtns = win.querySelectorAll('.debug-tab-btn');
            const tabPanels = win.querySelectorAll('.debug-tab-panel');

            tabBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const tabName = btn.getAttribute('data-debug-tab');
                    
                    tabBtns.forEach(b => b.classList.toggle('active', b === btn));
                    tabPanels.forEach(p => {
                        const isTarget = p.id === `debug-tab-${tabName}`;
                        p.classList.toggle('active', isTarget);
                    });
                });
            });

            // Keyboard shortcut (Shift + D) toggle logic:
            // 一般ユーザーの誤操作防止のため、debug.enable() 等で state.debugMode === true になっている場合のみ動作
            document.addEventListener('keydown', (e) => {
                if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
                    // 開発者モードが無効な場合は何もしない
                    if (!state.debugMode) return;

                    // 有効中のみウィンドウの表示/非表示をトグル
                    state.debugWindowVisible = !state.debugWindowVisible;
                    self.updateDebugVisibility(true);
                    if (window.saveGame) saveGame();
                }
            });
        }
    };

    Object.assign(uiManager, window.uiManager);
    window.uiManager = uiManager;
    window.updateUI = (force = false, speedStatus = 0) => uiManager.update(force, speedStatus);
    window.updateAutobuyerUI = (force = false) => uiManager.updateAutobuyerUI(force);
    window.showOfflineReport = () => uiManager.showOfflineReport();
    console.log("UI: Phase 2 Optimized Version Loaded.");
})(window);
