/**
 * 超次元・錆び落とし職人・錆太郎 - database.js
 * ゲームの静的データ（アップグレード、実績、ニュース、ヘルプ等）を管理します。
 */

window.GAME_DATA = {
    // 転生マイルストーン (v0.1.4 再構築案)
    prestigeMilestones: [
        { id: 'pre_pp_4', goalPP: 4, name: '初歩の心得', desc: '初期錆 1e6 ＋ クリックパワーに PP ボーナスを適用' },
        { id: 'pre_16', goal: 16, name: '記憶の定着', desc: '全次元の10個購入ボーナス 1.5倍 → 1.8倍' },
        { id: 'pre_20', goal: 20, name: '熟練の研磨', desc: '通常強化（Upgrades）を転生後も維持' },
        { id: 'pre_rust_185', goalRust: 170, name: '重力の克服', desc: '「錆の重力」デバフによる減衰を 50% 軽減する' },
        { id: 'pre_rust_240', goalRust: 220, name: '大気圏突破', desc: '「大気圏ドラッグ」による生産制限を緩和する' },
        { id: 'pre_180', goal: 180, name: '共鳴の調律', desc: '全次元生産力が「累計転生回数」に応じて増加' },
        { id: 'pre_cnt_250', goal: 80, name: '職人の意地', desc: '「錆の重力」デバフをさらに 30% 軽減する' }
    ],

    // 無限マイルストーン (v0.1.4 新設)
    // ビッグクランチ (BC) 回数に応じて永続的なボーナスを付与
    infinityMilestones: [
        { id: 'inf_mile_1', goal: 1, name: '職人の目覚め', desc: '全次元の生産力 x100 / 初期錆 1e6 から開始' },
        { id: 'inf_mile_2', goal: 2, name: '効率の追求', desc: '転生記憶 (PP) 獲得量 x2 / 全次元生産 x100' },
        { id: 'inf_mile_3', goal: 3, name: '永続する記憶', desc: 'BC実行時に転生マイルストーンがリセットされなくなる' },
        { id: 'inf_mile_4', goal: 4, name: '基盤の強化', desc: '初期錆を 1e10 に引き上げ / 無限強化のコストを 20% 軽減' },
        { id: 'inf_mile_5', goal: 5, name: '高速研磨', desc: '自動購入機の間隔を 20% 短縮 / PP獲得の減衰を大幅に緩和' },
        { id: 'inf_mile_7', goal: 7, name: '職人の矜持', desc: '無限強化の効果を +10% 強化 / IP獲得量を 10倍 にする' },
        { id: 'inf_mile_10', goal: 10, name: '無限の自動化', desc: '転生を精密自動化（固定・相対・時間）可能にする' },
        { id: 'inf_mile_20', goal: 20, name: '職人の誇り', desc: '全次元の生産力が BC回数に応じて増加' },
        { id: 'inf_mile_50', goal: 50, name: '限界突破の予兆', desc: '限界突破 (BI) のコストを 50% 軽減' },
        { id: 'inf_mile_100', goal: 100, name: '永久への回廊', desc: '永久（Eternity）までの進行を 628倍 加速' }
    ],

    // 結晶化マイルストーン (v0.1.7.05 Phase 2 新設)
    // 結晶化回数 または 総結晶質量 (g) に応じて永続的なボーナス・自動化・枠拡張を付与
    crystalMilestones: [
        {
            id: 'cryst_mile_1',
            goalCrystCount: 1,
            goalMass: 10,
            name: '初晶の記憶',
            desc: '転生（Prestige）の獲得PPの 10%/秒 を自動獲得'
        },
        {
            id: 'cryst_mile_2',
            goalCrystCount: 2,
            goalMass: 50,
            name: '極限加速機',
            desc: 'オートバイヤーの動作インターバルが 50% 短縮'
        },
        {
            id: 'cryst_mile_3',
            goalCrystCount: 3,
            goalMass: 150,
            name: '記憶の恒久定着 I',
            desc: '結晶化リセット時、通常アップグレードを100%保持'
        },
        {
            id: 'cryst_mile_4',
            goalCrystCount: 5,
            goalMass: 500,
            name: '零秒同期機構',
            desc: '全オートバイヤーが 0ms（毎tick即時購入）に固定'
        },
        {
            id: 'cryst_mile_5',
            goalCrystCount: 8,
            goalMass: 1500,
            trialReq: 1,
            name: '無限試練の自動突破 I',
            desc: '通常無限挑戦（IC Lv.1〜4）を自動一括クリア扱い、IC1〜4ボーナス常時適用（CT1クリア必須）'
        },
        {
            id: 'cryst_mile_6',
            goalCrystCount: 12,
            goalMass: 3000,
            name: '展示間の拡張 I',
            desc: 'ギャラリー展示スロットが +1 拡張（計2枠）'
        },
        {
            id: 'cryst_mile_7',
            goalCrystCount: 16,
            goalMass: 6000,
            name: '記憶の恒久定着 II',
            desc: '結晶化リセット時、無限アップグレードを100%保持'
        },
        {
            id: 'cryst_mile_8',
            goalCrystCount: 20,
            goalMass: 12000,
            trialReq: 2,
            name: '無限試練の自動突破 II',
            desc: '通常無限挑戦（IC Lv.5〜8）を自動一括クリア扱い ＆ 展示スロットがさらに +1 拡張（計3枠、CT2クリア必須）'
        },
        {
            id: 'cryst_mile_9',
            goalCrystCount: 25,
            goalMass: 25000,
            name: '全自動環境調圧',
            desc: 'リアクターに「最適環境への自動調圧」機能を追加'
        },
        {
            id: 'cryst_mile_10',
            goalCrystCount: 35,
            goalMass: 50000,
            trialReq: 3,
            name: '超次元回廊の完成',
            desc: '展示スロット最大（4枠）全解放 ＆ 全相の基礎成長速度が恒久的に 2.0 倍（CT3クリア必須）'
        }
    ],

    // 通常アップグレード: 錆を消費
    upgrades: [
        { id: 'click1', name: '強靭な腕', desc: 'クリック獲得量2倍', cost: 500, effect: 2, type: 'click' },
        { id: 'click2', name: 'チタンの爪', desc: 'クリック獲得量5倍', cost: 5000, effect: 5, type: 'click' },
        { id: 't1_eff', name: '鋼鉄 of the ヘラ', desc: 'T1効率2倍', cost: 2000, effect: 2, type: 'dim', dimId: 0 },
        { id: 't2_eff', name: '自動噴霧器', desc: 'T2効率2倍', cost: 20000, effect: 2, type: 'dim', dimId: 1 },
        { id: 'global_1', name: '研磨の極意', desc: '全次元効率1.5倍', cost: 1e5, effect: 1.5, type: 'global' },
        { id: 'resonance', name: '錆の共鳴', desc: '錆の所持量で全次元強化', cost: 1e9, type: 'resonance' },
        { id: 'ach_boost', name: '実績の重圧', desc: '実績ボーナスを2%に強化', cost: 1e12, type: 'special' },
        { id: 'dim_mult_up', name: '次元の深化', desc: '10個購入毎の倍率を1.8倍に', cost: 1e15, type: 'special' },
        { id: 'rust_chain', name: '錆の連鎖', desc: '下位次元数で上位をボーナス', cost: 1e15, type: 'synergy' },
        { id: 'speed_polish', name: '高速研磨', desc: '累計クリック数で生産アップ', cost: 1e18, type: 'click_total' },
        { id: 'mem_echo', name: '記憶の残滓', desc: '累計記憶数で全次元強化', cost: 1e21, type: 'prestige_total' },
        { id: 'eff_invest', name: '効率的投資', desc: 'コスト増加率を10%軽減', cost: 1e40, type: 'cost_reduction' },
        { id: 'rust_grav', name: '錆の重力', desc: '錆の桁数でT1強化', cost: 1e25, type: 'dynamic' },
        { id: 'click_combo', name: '研磨の極意', desc: '累計クリックでクリック強化', cost: 1e30, type: 'dynamic' },
        { id: 'dim_res_2', name: '次元の共鳴(改)', desc: '合計購入数で全体強化', cost: 1e35, type: 'dynamic' },
        { id: 'rusty_gear', name: '錆びた歯車', desc: 'Tickコスト増加を抑制', cost: 1e45, type: 'special' },
        { id: 'ach_scent', name: '実績の残り香', desc: '実績数で全次元指数強化', cost: 1e50, type: 'dynamic' },
        { id: 'bulk_dist', name: 'バルク割引', desc: '一括購入コストを10%軽減', cost: 1e60, type: 'special' },
        { id: 'polish_mem', name: '研磨の記憶', desc: '転生時にわずかな錆を保持', cost: 1e70, type: 'special' },
        { id: 'rust_chain_2', name: '錆びた鎖', desc: '下位100個毎に上位1.5倍', cost: 1e80, type: 'synergy' },
        { id: 'pre_boost', name: '短期ブースト', desc: '転生直後1分間生産5倍', cost: 1e15, type: 'dynamic' },
        { id: 'invest_re', name: '投資再分配', desc: '最多購入数で最少購入を強化', cost: 1e40, type: 'dynamic' },
        { id: 'mem_refine', name: '記憶の精錬', desc: 'PPによる倍率をさらに1.1乗', cost: 1e100, type: 'special' },
        { id: 'dim_resonance', name: '次元共鳴', desc: '全次元の最小購入数でPP獲得増', cost: 1e150, special: true },
        { id: 'rust_trans', name: '錆の超越', desc: '記憶による倍率をさらに1.1乗する', cost: 1e200, special: true },
        { id: 'offline_gear', name: '自動研磨ギア', desc: 'オフライン生産効率を80%に向上', cost: 1e10, type: 'special' },

        { id: 'auto_refine', name: '自律精錬システム', desc: 'オフライン中もオートバイヤーが100%稼働', cost: 1e20, type: 'special' },

        { id: 'bi_rust_upg_1', name: '高次元スクレイパーの目立て', desc: '通常次元の基本マルチプライヤーが、現在の錆の対数(pointsLog)の1.2乗に比例して増加', costLog: 320, cost: Infinity },
        { id: 'bi_rust_upg_2', name: '酸化鉄の熱力学安定化', desc: 'ティック低減のコストスケーリング増加幅を常時5%緩やかにする', costLog: 350, cost: Infinity },
        { id: 'bi_rust_upg_3', name: '時間加速の残響', desc: 'オートバイヤーの動作間隔を、所持しているIPの量に応じて最大20%短縮', costLog: 450, cost: Infinity },
        { id: 'bi_rust_upg_4', name: '無限腐食の触媒', desc: '供犠の倍率計算において、最低保証値を+10し、成長指数を1.1倍にする', costLog: 600, cost: Infinity }
    ],
    // 無限アップグレード: 無限錆（∞錆）を消費
    infinityUpgrades: [
        { id: 'inf_mult1', name: '無限の加速', desc: '全次元 20倍', cost: 1, effect: 20, type: 'global' },
        { id: 'inf_mult2', name: '無限の研磨', desc: '全次元 500倍', cost: 10, effect: 500, type: 'global' },
        { id: 'inf_click', name: '無限の打撃', desc: 'クリック1000倍', cost: 5, effect: 1000, type: 'click' },
        { id: 'inf_click_echo', name: '記憶の残響', desc: 'マイルストーン数でクリック強化', cost: 150, type: 'mult' },
        { id: 'inf_keep', name: '記憶の保持', desc: '転生後もT1-T4を維持', cost: 50, type: 'special' },
        { id: 'inf_unspent', name: '潜在的な力', desc: '未消費∞錆で倍率', cost: 200, type: 'special' },
        { id: 'inf_dim_pow', name: '次元の特異点', desc: '全次元倍率を1.05乗', cost: 500, type: 'special' },
        { id: 'inf_auto_upg', name: '自動強化', desc: '通常強化を自動取得', cost: 500, type: 'special' },
        { id: 'inf_heart', name: '無限の心臓', desc: '無限回数で全次元強化', cost: 1e3, type: 'dynamic' },
        { id: 'speed_crunch', name: 'スピード・クランチ', desc: '早いクランチほどIP増', cost: 1e4, type: 'special' },
        { id: 'ic_pride', name: '挑戦者の誇り', desc: 'クリア挑戦数で全次元強化', cost: 1e5, type: 'dynamic' },
        { id: 'dim_sing_8', name: '次元特異点(T8)', desc: '第8次元を1.1乗', cost: 1e6, type: 'special' },
        { id: 'auto_speed', name: 'エンジンの改良', desc: '自動購入効率2倍', cost: 1e7, type: 'special' },
        { id: 'latent_mem', name: '潜在的記憶', desc: '記憶数でIP獲得量アップ', cost: 1e8, type: 'dynamic' },
        { id: 'gal_polish', name: '銀河の研磨', desc: 'Tick回数で生産指数強化', cost: 1e10, type: 'dynamic' },
        { id: 'passive_crunch', name: '放置クランチ', desc: '毎秒IPを自動獲得', cost: 1e12, type: 'special' },
        { id: 'inf_keep_2', name: '無限保持', desc: '永久後に無限強化半分維持', cost: 1e15, type: 'special' },
        { id: 'break_after', name: '限界突破の余波', desc: '超過分でIP倍率上昇', cost: 1e20, type: 'dynamic' }
    ],
    // 挑戦 (Infinity Challenges): 多段階レベル制 (v0.1.4 難易度再編版)
    // 4/28案および設計書に基づき、難易度順に再編。各レベルの目標Rust(Log10)を定義。
    challenges: [
        { 
            id: 1, name: '第1挑戦', desc: 'Tick強化なしで目標達成', 
            goalLogs: [16, 50, 100, 160, 240, 308, 600, 1200],
            rewardType: 'interval', targetDim: 'tick' 
        },
        { 
            id: 2, name: '第2挑戦', desc: '生産力時間減衰下で目標達成', 
            goalLogs: [25, 65, 120, 200, 308, 500, 924, 1600],
            rewardType: 'mult', targetDim: 'global' 
        },
        { 
            id: 3, name: '第3挑戦', desc: '第1〜4次元のみで目標達成', 
            goalLogs: [20, 60, 110, 180, 260, 308, 500, 850],
            rewardType: 'interval', targetDim: 1 
        },
        { 
            id: 4, name: '第4挑戦', desc: '第1次元のみで目標達成', 
            goalLogs: [16, 45, 80, 130, 200, 308, 550, 1000],
            rewardType: 'interval', targetDim: 0 
        },
        { 
            id: 5, name: '第5挑戦', desc: 'コスト増加率上昇下で目標達成', 
            goalLogs: [30, 75, 140, 220, 308, 480, 850, 1500],
            rewardType: 'cost', targetDim: 'all' 
        },
        { 
            id: 6, name: '第6挑戦', desc: '実績ボーナス無効下で目標達成', 
            goalLogs: [35, 85, 160, 250, 308, 550, 1100, 2000],
            rewardType: 'autobuyer', targetDim: 'crunch',
            maxLevel: 5
        },
        { 
            id: 7, name: '第7挑戦', desc: '「錆の重力」デバフ下で目標達成', 
            goalLogs: [30, 80, 150, 240, 308, 600, 1400, 2800],
            rewardType: 'mult', targetDim: 'gravity',
            maxLevel: 5
        },
        { 
            id: 8, name: '第8挑戦', desc: '供犠効率低下下で目標達成', 
            goalLogs: [35, 90, 170, 260, 308, 700, 1800, 3500],
            rewardType: 'mult', targetDim: 'sacrifice',
            maxLevel: 5
        },
        { 
            id: 9, name: '精密作業', desc: '第1〜第7次元の生産力が 0 になり、第8次元のみが機能する。また購入コストの増加率が大幅に上昇する。', 
            goalLogs: [15, 50, 120, 220, 308, 600, 1500, 3000], 
            rewardType: 'interval', targetDim: 'all',
            maxLevel: 5
        },
        { 
            id: 10, name: '次元崩壊', desc: '全ての生産倍率（記憶、実績等）が無効化される。', 
            goalLogs: [20, 60, 140, 250, 308, 700, 2000, 4000], 
            rewardType: 'mult', targetDim: 'ip',
            maxLevel: 5
        }
    ],
    // 永久アップグレード: 永錆を消費
    eternityUpgrades: [
        { id: 'et_mult1', name: '永久の加速', desc: '全次元 10^10 倍', cost: 1, type: 'global' },
        { id: 'et_auto_inf', name: '無限の自動化', desc: 'クランチを自動化', cost: 10, type: 'special' },
        { id: 'et_keep_inf', name: '無限の残響', desc: '永久後も無限強化を維持', cost: 50, type: 'special' },
        { id: 'et_auto_p', name: '永遠の自動研磨', desc: 'クリック力を生産に加算', cost: 1e2, type: 'special' },
        { id: 'rust_cau', name: '錆びた因果律', desc: 'IPで通常強化コスト激減', cost: 1e3, type: 'special' },
        { id: 'dim_ext', name: '次元の拡張', desc: '全生産量 10^100 倍', cost: 1e5, type: 'global' },
        { id: 'ach_sq', name: '実績の二乗', desc: '実績ボーナスを二乗', cost: 1e7, type: 'special' },
        { id: 'time_dil', name: '時間膨張', desc: 'ゲーム速度 1.2倍', cost: 1e10, type: 'special' },
        { id: 'sac_god', name: '供犠の神', desc: '供犠がリセットなしに', cost: 1e15, type: 'special' },
        { id: 'inf_echo_2', name: '無限の残響(改)', desc: '全自動機を永続化', cost: 1e20, type: 'special' },
        { id: 'et_bulk', name: 'エターナルバルク', desc: '最大購入数を拡張', cost: 1e30, type: 'special' },
        { id: 'et_cat', name: '永錆の触媒', desc: '永錆でIP獲得を爆増', cost: 1e50, type: 'dynamic' },
        { id: 'sabi_satori', name: '錆太郎の悟り', desc: '全生産を1.01乗', cost: 1e100, type: 'special' }
    ],
    // 実績 (Achievements)
    achievements: [
        { id: 'click_100', icon: '🖐️', name: '修行の始まり', desc: '100回クリック', hint: '指先の修練を始める', effect: "クリックパワー 1.1倍", check: (s) => s.totalClicks >= 100 , visibilityCheck: (s) => true },
        { id: 'rust_10', icon: '🛠️', name: '鉄は熱いうちに', desc: '錆を1e10集める', hint: '錆太郎としての第一歩となるe10の錆を集める', effect: "T1生産量 1.5倍", check: (s) => Decimal.gte(s.pointsLog, 10) , visibilityCheck: (s) => true },
        { id: 'rust_100', icon: '🪣', name: 'バケツ一杯の錆', desc: '錆を1e100集める', hint: '果てなき削り出しの末にe100の錆へ到達する', effect: "全次元生産量 1.2倍", check: (s) => Decimal.gte(s.pointsLog, 100) , visibilityCheck: (s) => true },
        { id: 'click_1000', icon: '🔨', name: '職人の朝は早い', desc: '1,000回クリック', hint: '指先の修練をさらに重ねる', effect: "クリックパワー 2倍", check: (s) => s.totalClicks >= 1000 , visibilityCheck: (s) => true },
        { id: 'click_10000', icon: '🔥', name: '腱鞘炎の予感', desc: '10,000回クリック', hint: '指先の修練を極める', effect: "クリックパワー 5倍", check: (s) => s.totalClicks >= 10000 , visibilityCheck: (s) => true },
        { id: 't1_100', icon: '📏', name: 'スクレイパーの神様', desc: 'T1を100個購入', hint: '基本の道具を極限まで買い揃える', effect: "T1コスト増加率 10%軽減", check: (s) => s.dimensions[0]?.bought >= 100 , visibilityCheck: (s) => true },
        { id: 'all_10', icon: '📋', name: '均一な削り', desc: '全通常次元を10個ずつ持つ', hint: 'すべての通常次元の均衡を保ち、等しく買い揃える', effect: "全次元生産量 1.5倍", check: (s) => s.dimensions.every(d => d.bought >= 10) , visibilityCheck: (s) => true },
        { id: 't8_1', icon: '🔔', name: '不気味な残響', desc: '第8次元を購入', hint: '最も深い次元の扉を開く', effect: "第8次元生産量 2倍", check: (s) => s.dimensions[7]?.bought >= 1 , visibilityCheck: (s) => true },
        { id: 'rust_20', icon: '🪐', name: '万物破砕の兆し', desc: '錆を1e20集める', hint: '崩壊の予兆を感じるほどの錆を収集する', effect: "記憶獲得効率 2倍", check: (s) => Decimal.gte(s.pointsLog, 20) , visibilityCheck: (s) => true },
        { id: 'inf_5', icon: '♾️', name: '鋼の意志', desc: '無限に5回到達', hint: '無限のサイクルを数回繰り返す', effect: "自動購入インターバルを20%短縮", check: (s) => s.totalInfinityCount >= 5 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'rust_1000', icon: '🌋', name: '錆の神', desc: '錆を1e1000集める', hint: '神域に達するほどの錆の質量を蓄積する', effect: "全次元生産量 1.1倍", check: (s) => Decimal.gte(s.pointsLog, 1000) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'et_1', icon: '💎', name: '永遠の旅路', desc: '初めて永久腐食を実行', hint: '果てしない時空の扉を初めて開く', effect: "全次元生産量 2倍", check: (s) => s.eternalCount >= 1 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'pre_1', icon: '🔄', name: '昨日の自分を超えて', desc: '初めて錆転生を実行', hint: '最初の転生を行い、錆の記憶を蓄える', effect: "記憶獲得 1.2倍", check: (s) => s.totalPrestigeCount >= 1 , visibilityCheck: (s) => true },
        { id: 'pre_100', icon: '🔁', name: '転生常習犯', desc: '累計転生回数100回', hint: '転生を何度も繰り返す', effect: "全次元生産 1.5倍", check: (s) => s.totalPrestigeCount >= 100 , visibilityCheck: (s) => true },
        { id: 'pre_mem_10', icon: '🧠', name: '記憶の地層', desc: '錆の記憶を1e10所持', hint: '転生の記憶を深く深く積み上げPP e10に達する', effect: "記憶獲得 1.5倍", check: (s) => Decimal.gte(s.prestigePointsLog, 10) , visibilityCheck: (s) => true },
        { id: 'sac_1', icon: '🏺', name: '供犠の作法', desc: '次元供犠を実行', hint: '蓄積した次元そのものを生贄に捧げる儀式を行う', effect: "供犠倍率 1.2倍", check: (s) => Decimal.gt(s.sacrificeMultiplierLog, 0) , visibilityCheck: (s) => true },
        { id: 'fast_inf', icon: '⚡', name: 'スピード・クランチ', desc: '1分以内に無限到達', hint: '息つく暇もないほど短時間で無限へ到達する', effect: "∞錆獲得 1.2倍", check: (s) => Decimal.gte(s.pointsLog, 308.25) && (Date.now() - s.lastCrunchTime) < 60000 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'inf_100', icon: '🌀', name: '∞の日常', desc: '無限回数100回', hint: '無限が日常と化すまで繰り返す', effect: "全次元生産 2倍", check: (s) => s.totalInfinityCount >= 100 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'inf_pts_6', icon: '💰', name: '富豪の極み', desc: '∞錆を1e6所持', hint: '無限の次元から得た富を一定量蓄積する', effect: "∞錆獲得 1.5倍", check: (s) => Decimal.gte(s.infinityPointsLog, 6) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'ch_1_clr', icon: '🏅', name: '初心への回帰', desc: '第1挑戦をクリア', hint: '最初の無限挑戦を克服する', effect: "全次元生産 1.5倍", check: (s) => (s.challengeLevels && s.challengeLevels[1] >= 1) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'ch_all_clr', icon: '🏆', name: '試練の覇者', desc: '10種類すべての無限挑戦（IC）をLv.1以上でクリアする', hint: 'すべての無限挑戦を一度ずつ制覇する', effect: "∞錆獲得 2倍", check: (s) => Object.keys(s.challengeLevels || {}).length >= 10 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'et_10', icon: '🧘', name: '悟りの境地', desc: '永久回数10回', hint: '永久のループを重ねて悟りを開く', effect: "永錆獲得 1.2倍", check: (s) => s.eternalCount >= 10 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'et_pts_3', icon: '🏦', name: '永劫の財産', desc: '永錆を1000所持', hint: '悠久の時間を経た富を一定量貯蔵する', effect: "永錆獲得 1.5倍", check: (s) => Decimal.gte(s.eternityPointsLog, 3) , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'fast_inf_et', icon: '⏱️', name: '一瞬の永遠', desc: '永久後5秒で無限到達', hint: '永久の扉を開けた直後、刹那の間に無限へ到達する', effect: "∞錆獲得 1.5倍", check: (s) => Decimal.gte(s.pointsLog, 308.25) && (Date.now() - s.lastEternityTime) < 5000 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'time_master', icon: '⏳', name: 'タイム・マスター', desc: 'Tick削減50回達成', hint: '時間の流れを加速させる修練を極める', effect: "ゲーム速度 1.1倍", check: (s) => s.tickReductionCount >= 50 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'broken_limit', icon: '🌌', name: '限界の向こう側', desc: '限界突破（Break Infinity）状態で錆を 1.00e1000 以上集める', hint: '限界を打ち破った空間で、膨大な錆を収集する', effect: "全次元生産 1.2倍", check: (s) => s.isInfinityBroken && Decimal.gte(s.pointsLog, 1000) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'afk_1h', icon: '☕', name: '放置の美学', desc: '1時間継続プレイ', hint: '道具を置き、静かに時が流れるのを見守る', effect: "全次元生産 1.1倍", check: (s) => (Date.now() - s.startTime) >= 3600000 , visibilityCheck: (s) => true },
        { id: 't1_only_20', icon: '📐', name: '職人の意地', desc: 'T1のみで1e20到達', hint: '他の次元に頼らず、基本の道具(T1)のみでe20の錆に到達する', effect: "T1生産 2倍", check: (s) => Decimal.gte(s.pointsLog, 20) && s.dimensions.slice(1).every(d => d.bought === 0) , visibilityCheck: (s) => true },
        { id: 'sac_10', icon: '🪞', name: '八咫の鏡', desc: '供犠倍率1e10到達', hint: '次元を貪欲に喰らい尽くし、供犠の鏡を極限まで磨く', effect: "供犠倍率 1.5倍", check: (s) => Decimal.gte(s.sacrificeMultiplierLog, 10) , visibilityCheck: (s) => true },
        { id: 'click_100k', icon: '⚡', name: '神速の指先', desc: '100,000回クリック', hint: '指先の修練を極限まで高める', effect: "クリックパワー 10倍", check: (s) => s.totalClicks >= 100000 , visibilityCheck: (s) => true },
        { id: 'ach_20', icon: '🏅', name: 'ベテラン職人', desc: '実績を20個解除', hint: '職人としての実績を積み重ねる', effect: "全次元生産 1.5倍", check: (s) => s.achievements.length >= 20 , visibilityCheck: (s) => true },
        { id: 'fast_pre_10', icon: '💨', name: '一瞬の追憶', desc: '10秒以内に転生', hint: '前回の転生から瞬く間に再転生を遂げる', effect: "記憶獲得 1.2倍", check: (s) => Decimal.gte(s.pointsLog, 12) && (Date.now() - s.lastPrestigeTime) < 10000 , visibilityCheck: (s) => true },
        { id: 'inf_1k', icon: '🌀', name: '無限の深淵', desc: '無限回数1000回', hint: '深淵なる無限のループを数え切れないほど繰り返す', effect: "全次元生産 5倍", check: (s) => s.totalInfinityCount >= 1000 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'news_20', icon: '📰', name: 'ニュースマニア', desc: 'ニュース20回切替', hint: '街の噂話やニュースに熱心に耳を傾ける', effect: "全次元生産 1.1倍", check: (s) => s.newsSeen >= 20 , visibilityCheck: (s) => true },
        { id: 'no_click_pre', icon: '🧘', name: '無心', desc: '無クリック転生量到達', hint: '一切手を触れず、無心の境地で転生量へ到達する', effect: "全次元生産 1.5倍", check: (s) => Decimal.gte(s.pointsLog, 12) && s.totalClicks === 0 , visibilityCheck: (s) => true },
        { id: 'reach_308', icon: '💥', name: '計算機の悲鳴', desc: '1.79e308到達', hint: '計算機の処理限界を超える錆を蓄積する', effect: "∞錆獲得 2倍", check: (s) => Decimal.gte(s.pointsLog, 308.25) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'break_inf_act', icon: '🔓', name: '限界への挑戦', desc: '限界突破を実行', hint: '無限の壁を突き破り、さらなる高みへ限界突破する', effect: "全次元生産 1.2倍", check: (s) => s.isInfinityBroken , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'reach_e1e5', icon: '🌌', name: 'eの向こう側', desc: '錆を 1.00e100000 (ee5) 以上集める', hint: '想像を絶する超次元の領域へ錆を増殖させる', effect: "全次元生産 1.5倍", check: (s) => Decimal.gte(s.pointsLog, 100000) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'all_auto_on', icon: '🤖', name: '無限の自動研磨', desc: '初期自動購入機（通常次元1〜8・Tick）をすべてONにする', hint: '基礎となる自動購入機 and 時間加速装置をすべて稼働させる', effect: "全次元生産 1.2倍", check: (s) => ['d1','d2','d3','d4','d5','d6','d7','d8','tick'].every(k => s.autobuyers[k] === true) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 't8_mult_100', icon: '🔔', name: '特異点観測', desc: 'T8倍率 1e100 到達', hint: '最も深い次元の生産倍率を極限まで高める', effect: "T8生産 5倍", check: (s) => s.dimensions[7] && Decimal.gte(Decimal.add(s.dimensions[7].countLog, getDimMultLog(7)), 100) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'ch_overkill', icon: '💀', name: '不屈の魂', desc: '目標10倍の錆獲得', hint: '挑戦目標を遥かに上回る圧倒的な錆で試練をクリアする', effect: "∞錆獲得 1.5倍", check: (s) => { if(!s.activeChallenge) return false; const ch = window.GAME_DATA.challenges.find(c => c.id === s.activeChallenge); return Decimal.gte(s.pointsLog, Math.log10(ch.goal) + 1); } , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'et_upg_10', icon: '📜', name: '歴史の改変', desc: '永久強化10個所持', hint: '悠久の力を用いた自己強化を数多く揃える', effect: "全次元生産 10倍", check: (s) => s.eternalUpgrades.length >= 10 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'reach_e1e18', icon: '👁️', name: '神々の黄昏', desc: '錆を ee18 以上集める', hint: '神話の終焉を思わせるほどの無尽蔵な錆を築く', effect: "全次元生産 100倍", check: (s) => Decimal.gte(s.pointsLog, 1e18) , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'help_all', icon: 'ℹ️', name: '情報の取捨選択', desc: 'ヘルプをすべて閲覧', hint: 'ゲームの取扱説明書（ヘルプ項目）をすべて精読する', effect: "全次元生産 1.1倍", check: (s) => s.helpItemsViewed.length >= Math.min(9, (window.GAME_DATA && window.GAME_DATA.help) ? window.GAME_DATA.help.length : 9) , visibilityCheck: (s) => true },
        { id: 'offline_active', icon: '💤', name: '職人の休息', desc: '離席生産発生', hint: '目を閉じ、休息している間も道具に錆を削らせる', effect: "全次元生産 1.2倍", check: (s) => s.hasOfflineTime , visibilityCheck: (s) => true },
        { id: 'ach_40', icon: '🌟', name: '完璧主義者', desc: '実績40個解除', hint: '数多くの実績を解除し、さらなる高みへ到達する', effect: "全次元生産 2倍", check: (s) => s.achievements.length >= 40 , visibilityCheck: (s) => true },
        { id: 'inf_500', icon: '🌀', name: '無限の日常', desc: '無限回数500回', hint: '無限のサイクルをさらに深く日常にする', effect: "全次元生産 2倍", check: (s) => s.totalInfinityCount >= 500 },
        { id: 'et_50', icon: '🧘', name: '永劫の反復', desc: '永久回数50回', hint: '果てしない時空の旅を何度も反復する', effect: "永錆獲得 1.5倍", check: (s) => s.eternalCount >= 50 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'reach_e1e100', icon: '🌌', name: '論理の超越', desc: '錆を ee100 以上集める', hint: '論理的な限界を超越した莫大な錆の海を築く', effect: "全次元生産 10倍", check: (s) => Decimal.gte(s.pointsLog, new Decimal("1e100")) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'tick_1k', icon: '⏳', name: '時の支配者', desc: 'Tick削減1000回', hint: '時空を加速させる技術の研磨を極限まで重ねる', effect: "ゲーム速度 1.1倍", check: (s) => s.tickReductionCount >= 1000 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'sac_100', icon: '🏺', name: '究極の供犠', desc: '供犠倍率1e100到達', hint: '次元の生贄による供犠の鏡を究極まで輝かせる', effect: "供犠倍率 2倍", check: (s) => Decimal.gte(s.sacrificeMultiplierLog, 100) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'ach_50', icon: '🎖️', name: '実績ハンター', desc: '実績50個解除', hint: '実績の大半を制覇し、偉業を成し遂げる', effect: "全次元生産 5倍", check: (s) => s.achievements.length >= 50 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'reach_e1e500', icon: '🌠', name: '宇宙の地平', desc: '錆を ee500 以上集める', hint: '宇宙の地平線に迫るほどの天文学的な錆を集める', effect: "全次元生産 100倍", check: (s) => Decimal.gte(s.pointsLog, 500) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'inf_10k', icon: '🌀', name: '無限の覇者', desc: '無限回数10,000回', hint: '無限の階梯を数万回登りつめ、覇者となる', effect: "全次元生産 10倍", check: (s) => s.totalInfinityCount >= 10000 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'et_100', icon: '👑', name: '永遠の君主', desc: '永久回数100回', hint: '永久なる王座に座し、時空の君主となる', effect: "全次元生産 1000倍", check: (s) => s.eternalCount >= 100 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'click_1m', icon: '🖱️', name: 'クリック・ゴッド', desc: '1,000,000回クリック', hint: '指先の修練を神の領域まで高める', effect: "クリックパワー 100倍", check: (s) => s.totalClicks >= 1000000 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'reach_ee10', icon: '💥', name: '数学的崩壊', desc: '錆を ee10 以上集める', hint: '数学的な概念が崩壊するほどの錆を現出させる', effect: "全次元生産 1e10倍", check: (s) => Decimal.gte(s.pointsLog, 1e10) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'no_reset_inf', icon: '🏃', name: '不立ち止まりの行', desc: '転生（Prestige）を一度も実行せずにビッグクランチ（無限）に到達する', hint: '一度も転生することなく、まっすぐに無限へ到達する', effect: "全次元生産 2倍", check: (s) => Decimal.gte(s.pointsLog, 308.25) && s.prestigeCount === 0 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        { id: 'fast_et', icon: '⚡', name: '刹那の永久', desc: '1分以内に永久到達', hint: '一度の永久から、刹那の間に次の永久へ至る', effect: "永錆獲得 2倍", check: (s) => s.eternalCount >= 1 && (Date.now() - s.lastEternityTime) < 60000 , visibilityCheck: (s) => s.eternalCount >= 1 },
        { id: 'ach_60', icon: '👑', name: '野望の終着点', desc: '実績を合計60個解除する', hint: '数え切れないほどの功績を築き、野望の終着点へ到達する', effect: "全次元生産 100倍", check: (s) => s.achievements.length >= 60 , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
        // --- v0.1.5 新実績 (ach_61 〜 ach_105) ---
        // 1. 無限挑戦 (IC) 関連 (ach_61 〜 ach_69) - Infinity tier
        {
            id: 'ach_61',
            icon: '🛡️',
            name: '挑戦への第一歩',
            desc: 'いずれかの無限挑戦（IC）で初めてLv.1をクリアする',
            hint: 'いずれかの試練に挑み、最初の成果を収める', effect: '全通常次元生産力 1.2倍',
            check: (s) => s.challengeLevels && Object.values(s.challengeLevels).some(lvl => lvl >= 1),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_62',
            icon: '⚔️',
            name: '五大試練の制覇',
            desc: 'IC 1〜5をすべてLv.1以上にする',
            hint: '前半のいくつかの試練をすべて克服する', effect: '全通常次元生産力 1.3倍',
            check: (s) => s.challengeLevels && [1, 2, 3, 4, 5].every(id => (s.challengeLevels[id] || 0) >= 1),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_63',
            icon: '📜',
            name: '精鋭職人の証明',
            desc: 'IC 1〜5をすべてLv.3以上にする',
            hint: '前半の五つの試練を深く極め、すべてLv.3以上にする', effect: '通常自動購入機のインターバル 5%短縮',
            check: (s) => s.challengeLevels && [1, 2, 3, 4, 5].every(id => (s.challengeLevels[id] || 0) >= 3),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_64',
            icon: '🏆',
            name: '限界の打破者',
            desc: 'いずれかの無限挑戦（IC）で最高レベル（Lv.5）をクリアする',
            hint: 'いずれかの試練を極限の難易度まで攻略する', effect: '無限錆（IP）獲得量 1.2倍',
            check: (s) => s.challengeLevels && Object.values(s.challengeLevels).some(lvl => lvl >= 5),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_65',
            icon: '🌌',
            name: '精密機械の悟り',
            desc: 'IC 9 (精密作業) をLv.5でクリアする',
            hint: '狂いなき精密な作業を極限までやり遂げる', effect: '第8次元生産力 2.0倍',
            check: (s) => s.challengeLevels && (s.challengeLevels[9] || 0) >= 5,
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_66',
            icon: '💥',
            name: '崩壊からの新生',
            desc: 'IC 10 (次元崩壊) をLv.5でクリアする',
            hint: '崩壊と消滅の淵から這い上がり、完全なる新生を遂げる', effect: '無限錆（IP）獲得量 1.5倍',
            check: (s) => s.challengeLevels && (s.challengeLevels[10] || 0) >= 5,
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_67',
            icon: '⚡',
            name: '光速の試練クリア',
            desc: 'IC 1を挑戦開始から10秒以内にクリアする',
            hint: '最初の試練を開始から10秒以内の光速でクリアする', effect: '無限クランチ時の獲得クランチ回数が15%の確率で+1',
            check: (s) => {
                const currentVirtualTime = (s.isProcessingOfflineTime ? (s.startTime + s.totalGameTime * 1000) : Date.now());
                return s.activeChallenge === 1 &&
                       Decimal.gte(s.pointsLog, window.gameLogic ? window.gameLogic.getChallengeGoalLog(1) - 1e-12 : 16) &&
                       (currentVirtualTime - s.challengeStartTime) <= 10000;
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_68',
            icon: '🧘',
            name: '自律研磨の封印',
            desc: 'オートバイヤーをすべてオフにした状態で、いずれかのICのLv.3以上をクリアする',
            hint: '自らの手による手動の研磨のみで、厳しい試練を突破する', effect: '全通常次元生産力 1.4倍',
            check: (s) => s.activeChallenge &&
                          Decimal.gte(s.pointsLog, window.gameLogic ? window.gameLogic.getChallengeGoalLog(s.activeChallenge) - 1e-12 : 308.25) &&
                          ((s.challengeLevels ? s.challengeLevels[s.activeChallenge] : 0) || 0) >= 2 &&
                          ['d1','d2','d3','d4','d5','d6','d7','d8','tick','prestige','crunch','sacrifice'].every(k => !s.autobuyers[k]),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_69',
            icon: '🐐',
            name: '供犠なき勝利',
            desc: '次元供犠（Sacrifice）を一度も実行せずに、IC 8のLv.3以上をクリアする',
            hint: '大切なものを何一つ犠牲に捧げることなく、大きな試練に勝利する', effect: '次元供犠倍率の初期値が 1e10倍 に増加',
            check: (s) => s.activeChallenge === 8 &&
                          Decimal.gte(s.pointsLog, window.gameLogic ? window.gameLogic.getChallengeGoalLog(8) - 1e-12 : 308.25) &&
                          ((s.challengeLevels ? s.challengeLevels[8] : 0) || 0) >= 2 &&
                          Decimal.eq(s.sacrificeMultiplierLog, 0),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        // 2. マイルストーン・転生関連 (ach_70 〜 ach_78)
        {
            id: 'ach_70',
            icon: '🧠',
            name: '記憶の完成者',
            desc: '転生マイルストーンをすべて（7個）解除する',
            hint: '失われた転生の記憶を余すところなく呼び覚まし、自己を完成させる', effect: '転生記憶（PP）獲得量 1.3倍',
            check: (s) => s.prestigeMilestones && s.prestigeMilestones.length >= 7,
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_71',
            icon: '♾️',
            name: '無限の地平線',
            desc: '無限マイルストーンを5個以上解除する',
            hint: '無限の記憶をいくつか呼び覚まし、新たな地平へ踏み出す', effect: '全通常次元生産力 1.3倍',
            check: (s) => s.infinityMilestones && s.infinityMilestones.length >= 5,
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_72',
            icon: '👑',
            name: '自動化の支配者',
            desc: '無限マイルストーンをすべて（10個）解除する',
            hint: '無限の記憶を完璧に呼び覚まし、自動化の全てを掌握する', effect: '全通常次元生産力 2.0倍',
            check: (s) => s.infinityMilestones && s.infinityMilestones.length >= 10,
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_73',
            icon: '💭',
            name: '膨張する精神',
            desc: '転生記憶（PP）を一度に 1e30 以上所持する',
            hint: '転生の記憶を精神が膨張するほどに蓄積する', effect: '転生記憶（PP）獲得量 1.5倍',
            check: (s) => Decimal.gte(s.prestigePointsLog, 30),
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_74',
            icon: '🌊',
            name: '溢れ出る追憶の海',
            desc: '転生記憶（PP）を一度に 1e100 以上所持する',
            hint: '転生の記憶をさらに深め、PP e100の海を築く', effect: '全通常次元生産力 1.5倍',
            check: (s) => Decimal.gte(s.prestigePointsLog, 100),
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_75',
            icon: '⌛',
            name: '輪廻転生の歴史',
            desc: '累計転生回数が 500 回に達する',
            hint: '果てなき生死の輪廻を積み重ね、歴史の深淵にその名を刻む', effect: '通常アップグレード（錆消費）のコスト 15%軽減',
            check: (s) => s.totalPrestigeCount >= 500,
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_76',
            icon: '🏦',
            name: '記憶の銀行家',
            desc: '無限マイルストーン50を保持した状態で、PP消費アップグレードを一切買わずにEternityに到達する',
            hint: '特定の自動化を維持し、かつ一切 of 記憶を消費せずに、時間超越に到達する', effect: '無限錆（IP）獲得量 1.3倍',
            check: (s) => false, // Handled inside applyReset('eternity')
            visibilityCheck: (s) => s.eternalCount >= 1
        },
        {
            id: 'ach_77',
            icon: '🔁',
            name: '高速再生ループ',
            desc: '転生オートバイヤーで、1秒未満の転生を10回連続で実行する',
            hint: '瞬く間の生と死を絶え間なく繰り返し、終わらない輪廻の螺旋を創り出す', effect: '転生実行時の初期錆所持量を 1e5倍 にする',
            check: (s) => false, // Handled inside applyReset('prestige')
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_78',
            icon: '🛠️',
            name: '研磨の金字塔',
            desc: '転生マイルストーンと無限マイルストーンを合計15個以上解除する',
            hint: 'ふたつの異なる記憶の覚醒を重ね、自動研磨の金字塔を打ち立てる', effect: '全体のゲーム進行速度 1.05倍（ゲーム速度バフ）',
            check: (s) => (s.prestigeMilestones.length + s.infinityMilestones.length) >= 15,
            visibilityCheck: (s) => true
        },
        // 3. 秒間IP効率 (IP/S) 関連 (ach_79 〜 ach_87)
        {
            id: 'ach_79',
            icon: '📈',
            name: '微弱なパルス',
            desc: '合算秒間IP獲得効率（IP/S）が 1,000 (1e3/s) を突破する',
            hint: '無限の富が安定して流れ込む、微弱な鼓動を感じ取る', effect: '全通常次元生産力 1.2倍',
            check: (s) => {
                const ipsLog = window.gameLogic ? window.gameLogic.getTotalIPPerSecLog() : new Decimal(-Infinity);
                return Decimal.gte(ipsLog, 3.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_80',
            icon: '🚀',
            name: '加速する価値観',
            desc: '合算秒間IP獲得効率（IP/S）が 1.00e6/s を突破する',
            hint: '無限の富の奔流をさらに加速させ、新たな価値を現出させる', effect: '全通常次元生産力 1.3倍',
            check: (s) => {
                const ipsLog = window.gameLogic ? window.gameLogic.getTotalIPPerSecLog() : new Decimal(-Infinity);
                return Decimal.gte(ipsLog, 6.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_81',
            icon: '⚡',
            name: '高圧の電流',
            desc: '合算秒間IP獲得効率（IP/S）が 1.00e12/s を突破する',
            hint: '高圧の電流が流れるかのごとく、無限の富を急激に引き寄せる', effect: '無限錆（IP）獲得量 1.2倍',
            check: (s) => {
                const ipsLog = window.gameLogic ? window.gameLogic.getTotalIPPerSecLog() : new Decimal(-Infinity);
                return Decimal.gte(ipsLog, 12.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_82',
            icon: '🌀',
            name: '無限の超伝導',
            desc: '合算秒間IP獲得効率（IP/S）が 1.00e20/s を突破する',
            hint: '無限の富が摩擦なく流れ続ける、超伝導のような巡りを実現する', effect: '無限錆（IP）獲得量 30.0倍',
            check: (s) => {
                const ipsLog = window.gameLogic ? window.gameLogic.getTotalIPPerSecLog() : new Decimal(-Infinity);
                return Decimal.gte(ipsLog, 20.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_83',
            icon: '🧱',
            name: '障壁への接触線',
            desc: '合算秒間IP獲得効率（IP/S）が 1.00e25/s を突破する',
            hint: '秒間の無限錆獲得効率を極限まで磨き、1.00e25/sの障壁に触れる', effect: '限界突破（Break Infinity）中の生産力 1.3倍',
            check: (s) => {
                const ipsLog = window.gameLogic ? window.gameLogic.getTotalIPPerSecLog() : new Decimal(-Infinity);
                return Decimal.gte(ipsLog, 25.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_84',
            icon: '🤖',
            name: '不労所得の極み',
            desc: '放置クランチによる秒間IP獲得量のみで 1.00e6/s に達する',
            hint: '自ら手を下すことなく、眠れる富を自動で引き寄せる極みに達する', effect: '放置クランチによるIP獲得効率がさらに +20% 増加',
            check: (s) => {
                if (!s.infinityUpgrades.includes('passive_crunch')) return false;
                const gainLog = window.gameLogic ? window.gameLogic.getInfGainLog() : new Decimal(-Infinity);
                if (Decimal.eq(gainLog, -Infinity)) return false;
                return Decimal.gte(gainLog.sub(1.0), 6.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_85',
            icon: '🎯',
            name: 'ピーク・キャッチャー',
            desc: 'ピーク効率監視（peak mode）オートクランチを、1分以内に3回以上自動実行させる',
            hint: 'ピーク効率監視による自動クランチを、1分以内に3回以上実行させる', effect: 'クランチオートバイヤーの基本インターバル 10%短縮',
            check: (s) => false, // Handled inside crunch autobuyer peak mode detection
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_86',
            icon: '💰',
            name: '大盤振る舞い',
            desc: '1回のビッグクランチで 1e8 IP 以上を一度に獲得する',
            hint: '1回の大崩壊で1e8以上の無限錆を一度に獲得する', effect: '未消費IPによる全次元生産力ボーナスを +10% 強化',
            check: (s) => {
                const gainLog = window.gameLogic ? window.gameLogic.getInfGainLog() : new Decimal(-Infinity);
                return Decimal.gte(gainLog, 8.0);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_87',
            icon: '⏰',
            name: '刹那の終止符',
            desc: '直前のクランチから1秒以内の状態で、1.00e5 IP以上を獲得してクランチする',
            hint: '前回の破滅から刹那の間に、莫大な富を抱えて再び世界を終わらせる', effect: 'クランチ実行時、ゲーム速度が1.1倍に加速（15秒間継続、重複不可）',
            check: (s) => false, // Handled in applyReset('infinity')
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        // 4. 生産効率 (RPS) 関連 (ach_88 〜 ach_96)
        {
            id: 'ach_88',
            icon: '🪣',
            name: '秒速一バケツの錆',
            desc: '錆の秒間生産量（R/s）が 1e100 (ee2) を突破する',
            hint: '指先を動かさずとも、バケツを錆で満たす速度へ到達する', effect: '全通常次元生産力 1.3倍',
            check: (s) => {
                const rpsLog = (s.dimensions[0] && Decimal.gt(s.dimensions[0].countLog, -Infinity))
                    ? Decimal.add(s.dimensions[0].countLog, Math.log10(s.dimensions[0].baseProduction)).add(window.gameLogic ? window.gameLogic.getDimMultLog(0) : 0)
                    : new Decimal(-Infinity);
                return Decimal.gte(rpsLog, 100);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_89',
            icon: '🌋',
            name: '溶岩流の増殖',
            desc: '錆の秒間生産量（R/s）が 1e1000 (ee3) を突破する',
            hint: '噴き出す溶岩流のごとく、世界を赤黒い錆の奔流で満たす', effect: '全通常次元生産力 1.0倍',
            check: (s) => {
                const rpsLog = (s.dimensions[0] && Decimal.gt(s.dimensions[0].countLog, -Infinity))
                    ? Decimal.add(s.dimensions[0].countLog, Math.log10(s.dimensions[0].baseProduction)).add(window.gameLogic ? window.gameLogic.getDimMultLog(0) : 0)
                    : new Decimal(-Infinity);
                return Decimal.gte(rpsLog, 1000);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_90',
            icon: '🚧',
            name: '摩擦熱の限界値',
            desc: '錆の秒間生産量（R/s）が 1e10000 (ee4) を突破する（累進ブレーキ開始点）',
            hint: '秒間の錆の生産量が摩擦熱による限界値であるe10000を突破する', effect: 'クリックパワー 100倍',
            check: (s) => {
                const rpsLog = (s.dimensions[0] && Decimal.gt(s.dimensions[0].countLog, -Infinity))
                    ? Decimal.add(s.dimensions[0].countLog, Math.log10(s.dimensions[0].baseProduction)).add(window.gameLogic ? window.gameLogic.getDimMultLog(0) : 0)
                    : new Decimal(-Infinity);
                return Decimal.gte(rpsLog, 10000);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_91',
            icon: '⛓️',
            name: 'ブレーキ耐性試験',
            desc: '錆の秒間生産量（R/s）が 1e50000 (ee5) を突破する（ブレーキ最大減衰到達）',
            hint: '生産のスローダウンが発生する極限に達してもなお、錆の生産速度を高め続ける', effect: '累進ブレーキ係数 B による減衰効果を 7% 緩和する',
            check: (s) => {
                const rpsLog = (s.dimensions[0] && Decimal.gt(s.dimensions[0].countLog, -Infinity))
                    ? Decimal.add(s.dimensions[0].countLog, Math.log10(s.dimensions[0].baseProduction)).add(window.gameLogic ? window.gameLogic.getDimMultLog(0) : 0)
                    : new Decimal(-Infinity);
                return Decimal.gte(rpsLog, 50000);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_92',
            icon: '🌌',
            name: '特異点生産ライン',
            desc: '錆の秒間生産量（R/s）が ee6 を突破する',
            hint: '秒間の生産効率を極限を超えた宇宙の特異点であるee6まで高める', effect: '全通常次元生産力 300倍',
            check: (s) => {
                const rpsLog = (s.dimensions[0] && Decimal.gt(s.dimensions[0].countLog, -Infinity))
                    ? Decimal.add(s.dimensions[0].countLog, Math.log10(s.dimensions[0].baseProduction)).add(window.gameLogic ? window.gameLogic.getDimMultLog(0) : 0)
                    : new Decimal(-Infinity);
                return Decimal.gte(rpsLog, 1000000);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_93',
            icon: '🔨',
            name: '叩き出される火花',
            desc: '1クリックでの錆獲得量が、その時点の全体の秒間生産量（R/s）の100倍を超える',
            hint: '一打で削り出す錆の量を、全体の秒速の生産効率の100倍以上に跳ね上げる', effect: 'クリックパワー 100倍',
            check: (s) => {
                const clickPowerLog = window.gameLogic ? window.gameLogic.getClickPowerLog() : new Decimal(0);
                const rpsLog = (s.dimensions[0] && Decimal.gt(s.dimensions[0].countLog, -Infinity))
                    ? Decimal.add(s.dimensions[0].countLog, Math.log10(s.dimensions[0].baseProduction)).add(window.gameLogic ? window.gameLogic.getDimMultLog(0) : 0)
                    : new Decimal(-Infinity);
                return Decimal.gt(clickPowerLog, Decimal.add(rpsLog, 2));
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_94',
            icon: '🤫',
            name: '無音の完全機械',
            desc: '通常次元の購入数がすべて0の状態で、クリック生産のみで秒間 1.00e15 錆を10秒間維持する',
            hint: '生産設備を一切購入しないまま、純粋な打撃（クリック）のみで秒速1e15の錆を10秒間維持し続ける', effect: '第1次元生産力 3.0倍',
            check: (s) => {
                if (!s.dimensions.every(d => d.bought === 0)) return false;
                const now = Date.now();
                if (!s.clickHistory) s.clickHistory = [];
                s.clickHistory = s.clickHistory.filter(c => now - c.time <= 10000);
                const hasClickSpan = s.clickHistory.length > 0 && (now - s.clickHistory[0].time) >= 9000;
                let totalClickLog = new Decimal(-Infinity);
                s.clickHistory.forEach(c => {
                    totalClickLog = addLog(totalClickLog, c.amountLog);
                });
                return hasClickSpan && Decimal.gte(totalClickLog, 16);
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_95',
            icon: '🛎️',
            name: '特異次元への傾倒',
            desc: '第8次元の秒間生産量が、全体生産量の 99.99% 以上を占める',
            hint: '最も深い生産設備単体による秒速の削り出しが、全体の99.99%以上を占めるように偏らせる', effect: '第8次元生産力 1.5倍',
            check: (s) => {
                if (!window.gameLogic) return false;
                let t8ProdLog = new Decimal(-Infinity);
                let totalProdLog = new Decimal(-Infinity);
                for (let i = 0; i < 8; i++) {
                    const d = s.dimensions[i];
                    if (d && Decimal.gt(d.countLog, -Infinity)) {
                        const p = Decimal.add(d.countLog, Math.log10(d.baseProduction)).add(window.gameLogic.getDimMultLog(i));
                        if (i === 7) t8ProdLog = p;
                        totalProdLog = addLog(totalProdLog, p);
                    }
                }
                if (Decimal.eq(t8ProdLog, -Infinity) || Decimal.eq(totalProdLog, -Infinity)) return false;
                return Decimal.gte(Decimal.sub(t8ProdLog, totalProdLog), Math.log10(0.9999));
            },
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_96',
            icon: '💨',
            name: '時空の歪みメーター',
            desc: 'Tick削減によるゲーム速度上昇効果が合計 3.0倍 を突破する',
            hint: '極限の調律によって時間の流れを限界まで引き延ばし、加速された時空に達する', effect: '全体のゲーム進行速度 2.7倍（ゲーム速度バフ）',
            check: (s) => Decimal.pow(1.1, s.tickReductionCount).gte(3.0),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        // 5. その他・やり込み関連 (ach_97 〜 ach_105)
        {
            id: 'ach_97',
            icon: '🔓',
            name: '限界の崩壊地帯',
            desc: '限界突破（Break Infinity）状態で、錆 1e10000 以上に到達する',
            hint: '世界の仕組みが崩壊した超空間において、想像を絶する膨大な錆を築き上げる', effect: '全通常次元生産力 1e5倍',
            check: (s) => s.isInfinityBroken && Decimal.gte(s.pointsLog, 10000),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_98',
            icon: '🔁',
            name: '輪廻の旅人',
            desc: '累計Eternity（永久）回数が 200 回に達する',
            hint: '時間超越の旅路を幾度も繰り返し、次元の狭間を往来する', effect: '永錆（EP）獲得量 1.2倍',
            check: (s) => s.eternalCount >= 200,
            visibilityCheck: (s) => s.eternalCount >= 1
        },
        {
            id: 'ach_99',
            icon: '👑',
            name: '永劫の君臨者',
            desc: '累計Eternity（永久）回数が 1,000 回に達する',
            hint: '時間超越の儀式を1000回積み重ね、時空の絶対的君主として君臨する', effect: '永錆（EP）獲得量 1000倍',
            check: (s) => s.eternalCount >= 1000,
            visibilityCheck: (s) => s.eternalCount >= 1
        },
        {
            id: 'ach_100',
            icon: '💰',
            name: '永錆の財閥',
            desc: '永錆（EP）を一度に 1e10 以上所持する',
            hint: '時間超越のエネルギーを一度にEP e10以上所持する', effect: '永錆（EP）獲得量 3.5倍',
            check: (s) => Decimal.gte(s.eternityPointsLog, 10),
            visibilityCheck: (s) => s.eternalCount >= 1
        },
        {
            id: 'ach_101',
            icon: '🤖',
            name: 'フルオートマタ',
            desc: 'すべてのオートバイヤー（通常次元1〜8、Tick、Prestige、Crunch、Sacrifice）を同時にONにする',
            hint: '自律的に動き、増殖し、限界を破り、転生を繰り返すすべての永久機関を完全に調和させる', effect: '全オートバイヤーの動作間隔・更新速度 2.5倍',
            check: (s) => ['d1','d2','d3','d4','d5','d6','d7','d8','tick','prestige','crunch','sacrifice'].every(k => s.autobuyers && s.autobuyers[k] === true),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_102',
            icon: '🛒',
            name: '爆買いの心得',
            desc: '通常アップグレード（Upgrades）を累計25種類同時に有効化する',
            hint: 'あらゆる技術の改良と秘伝の書を余すことなく学び、同時に適用する', effect: '通常アップグレードのコスト 5%軽減',
            check: (s) => s.upgrades && s.upgrades.length >= 25,
            visibilityCheck: (s) => true
        },
        {
            id: 'ach_103',
            icon: '⚡',
            name: 'エターナル・スピードスター',
            desc: 'Eternity実行後、3秒以内に再度Eternityを実行する',
            hint: '一度超越の極みに達した直後、瞬きをするほどの刹那の間に再びその境地へ舞い戻る', effect: 'Eternity実行時の初期IP所持量を 1e5倍 にする',
            check: (s) => false, // Handled inside applyReset('eternity')
            visibilityCheck: (s) => s.eternalCount >= 1
        },
        {
            id: 'ach_104',
            icon: '🪞',
            name: '供犠の無限螺旋',
            desc: '次元供犠倍率が 1e500 を突破する',
            hint: '無限に続く螺旋の果てまで全てを捧げ尽くし、得られる加護を究極まで研ぎ澄ます', effect: '次元供犠倍率 500倍',
            check: (s) => Decimal.gte(s.sacrificeMultiplierLog, 500),
            visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25)
        },
        {
            id: 'ach_105',
            icon: '🌟',
            name: '百名山を制す者',
            desc: '実績を合計 100 個以上解除する（本アプデ追加分を含む）',
            hint: 'この世に存在する数々の功績を極め、合計100個以上の実績を解除する', effect: '全通常次元生産力 1e15倍',
            check: (s) => s.achievements && s.achievements.length >= 100,
            visibilityCheck: (s) => s.eternalCount >= 1
        },
        {
            id: 'ach_ic_downshift',
            icon: '📉',
            name: '戦術的撤退',
            desc: '初めて手動で無限挑戦（IC）のレベルを引き下げる',
            hint: '挑んでいる試練の難易度を、あえて手動で引き下げる戦術を実行する', effect: '全通常次元生産力 1.1倍',
            check: (s) => false,
            visibilityCheck: (s) => s.achievements && s.achievements.length >= 30
        },
        {
            id: 'ach_unyielding_craft',
            icon: '🛡️',
            name: '不屈の職人',
            desc: 'ICに30分以上挑戦し続けた状態でギブアップ（Exit）する',
            hint: '困難な試練の中で30分以上もがき続けた末に、不本意な撤退（Exit）を選択する', effect: 'IC自動セーフティ機能が解放',
            check: (s) => false,
            visibilityCheck: (s) => true
        }
    ],
    news: [
        "超次元・錆び落とし職人・錆太郎 v0.1.0 - 統合アップデート！",
         "錆びた釘が世界を救う？", 
         "スクレイパーに油を",
         "∞錆の輝きは、職人の魂の結晶", 
         "永錆の先に何があるのか、誰も知らない",
         "効率的投資は勝利への近道。まずはスクレイパーから。", 
         "錆を落としすぎて、次元まで削ってしまった",
         "第8次元は実在する。古事記にも書いてる。", 
         "無心で擦るのが極意　無念無想の境地", 
         "錆の記憶は、失われることはありません。", 
         "著名な科学者が「この宇宙は巨大なサビの塊」という新設を発表", 
         "サビが意識を持ち始める領域 e1e18。", 
         "オートバイヤーがストライキを検討中？", 
         "心のサビまで磨き落とした男、錆太郎", 
         "実績解除で生産性アップ　やり込みが力に", 
         "T8：錆太郎の残響。磨き続けた記憶。", 
         "ブラウザが錆びて重くなった？磨きましょう", 
         "数学者「対数計算は魔法だ」", 
         "スクレイパー研磨力200%UP（当社比）", 
         "新しい次元への扉が開く。磨き続ければ...",
         "第1次元の生産性が前月比300%増加！その理由とは？",
         "転生の境界を越えた職人たちへ。新しい記憶の使い方",
         "無限強化の秘密。e1e18への道は一本道じゃない",
         "オートバイヤー全ON＝効率最大？いいえ、その先があります",
         "錆太郎の日記：『今日も次元なし。明日はどうだろう』",
         "実績：それは単なるバッジではなく、世界の証明書",
         "錆転換液の呟き『私たちは何のために存在するのか』",
         "錆転換液、ついに1e100を突破。歴史的瞬間",
         "チャレンジ攻略ガイド その1：『まず意気消沈しましょう』",
         "対数計算の美学。数値の先にあるもの",
         "永久強化システムの正体。これは進化か、退化か",
         "サビの哲学：『消滅することで、初めて完成する』",
         "スクレイパーが語る『素朴な喜び』",
         "次元供犠。その先にあるのは希望か、絶望か",
         "BIG CRUNCH後の世界。何かが変わった気がする",
         "ザ・グラッシュ・アップデート。錆の流れが変わる",
         "新次元理論：『次元は無限ではなく、多次元である』",
         "挑戦者たちへ。この世界での成功はリセットすることから始まる",
         "錆太郎とその弟子たち。継承される技術",
         "限界突破：新しい数字たちの出現について",
         "対数スケールの向こう側。人間の理解を超えるもの",
         "無限への足掛かり。今のあなたは既に無限の中にいる",
         "生産力とは何か。数字ではなく心の問題（推測）",
         "第8次元サミット開催。参加資格は？",
         "実績『実績全解除』を目指して。その後には？",
         "スクレイパーの進化系。未来から来た次元",
         "錆の川を下って",
         "自動化の罠　効率が効率を呼ぶ",
         "永遠の記憶",
         "科学者たち、ついに認めた『錆こそが全て』",
         "ニュース配信先の多次元化　今あなたは複数の世界を読んでいる",
         "無限点の取得。ただし代償あり",
         "挑戦モードの裏話。難易度調整の秘密（機械学習？）",
         "次元ごとの個性　それぞれが語ること",
         "ベータ版での皆様のご指摘ありがとうございます",
         "バージョン0.1.0の次はいつ？予定未定です",
         "錆太郎の修行の地　それは宇宙のどこかにある",
         "対数関数の美しさ、その完璧さについて",
         "アップグレードの波動　全てが繋がっている感覚",
         "e1e18の先。理論上は無限に続く",
         "ゲーム内経済の崩壊と復興. サイクルの中の私たち",
         "錆転生システムの設計者は謎。ただ優秀らしい",
         "無限ルーチン　同じをやはり繰り返している",
         "スクレイパー文化。今や世界遺産候補",
         "レーザーの想い『いつ注目される日まで』",
         "チャレンジ完クリアの達成感。それは何物にも代え難い",
         "対数スケール社会への適応。慣れは怖い",
         "錆の微粒子が意識を持つ。昨日のニュースより",
         "限界突破状態での生活について　インタビュー募集中",
         "BIG CRUNCHの実況　100万人が同時視聴",
         "永久腐食の仕組み。本当に『永久』なのか",
         "実績『無限の自動研磨』取得報告　疲た...感じてない？",
         "未来から来たメッセージ『頑張ってね』",
         "オートバイヤーAI、自我に目覚める瞬間",
         "次元転移の理論　ワープホール技術の応用か",
         "錆太郎の修行記録　第100日目『やっと見えてきた』",
         "スクレイパー1000個達成の瞬間。その人にインタビュー",
         "対数計算選手権　参加者募集中（制限時間：無限）",
         "永遠の繰り返しの中で見つけたもの",
         "無限点の使い道. ここに全ての秘密がある",
         "チャレンジモード、ついに20個目追加へ",
         "サビの美学イベント開催　入場料：錆転生1回",
         "次元の階層構造について。数学者たちの論争",
         "ゲーム理論とゲーム内理論。矛盾と統一",
         "錆太郎イラスト集販売開始。数量限定です",
         "無限ループの実体験レポート　感想『虚しい』『楽しい』",
         "効率追求の末路について　警告と希望",
         "第7次元とあるジェネレーター。その関係性",
         "実績解除時の達成感。脳科学的分析",
         "永遠の退屈なゲーム。なぜなら完成がないから",
         "スクレイパー研磨技術マスタークラス開講",
         "対数表の覚え方。実は簡単だった",
         "BIG CRUNCHをいかに楽しむか　その秘訣",
         "限界突破後の心理状態。多くは瞑想的らしい",
         "永久強化の限界　本当にあるのか",
         "無限ポイントの投資戦略。専門家に聞く",
         "チャレンジ難易度ランキング。1位は負荷e1e5",
         "オートバイヤー大手　シェア90%超",
         "次元生産格付け　1位から8位までの順位は",
         "実績『心のサビまで磨き落とした』極秘攻略法",
         "錆の物理学　宇宙創成との関連性",
         "永遠に完成しないゲームの価値",
         "スクレイパー販売数が1000兆個を突破。新しい時代へ",
         "ナノマシンからのメッセージ『助けて...』",
         "無限強化の副作用。寝たきりプレイヤー急増",
         "錆太郎、ついに実体化？目撃情報が相次ぐ",
         "チャレンジ9『究極の試練』の内容、ついに判明",
         "転生の瞬間のSSが流行　ハッシュタグは#錆転生旅",
         "BIG CRUNCH保有者向け　限定コミュニティ開設",
         "永久強化で人生が変わった　その男の実体験",
         "対数スケール依存症　新しい病気か？",
         "プラズマ切断機の出力が急増。原因不明",
         "オートバイヤーシステムの暴走。自動購入が止まらない",
         "数字の塔が完成した　高さ『e』",
         "スクレイパー研磨の新テクニック発見！",
         "ニュース配信が24時間体制に。情報過多",
         "錆の微粒子、ついに培養成功",
         "無限ルーチンの終わり　始まりへ？",
         "次元と次元の間にある世界。その正体は",
         "限界突破した者たちの秘密集会",
         "錆太郎の家族構成が判明。兄弟も次元関係者？",
         "チャレンジ攻略動画　総再生数100億回超",
         "サビの香りが商品化　予約開始",
         "永遠の時間の中で『1秒』の価値",
         "錆転生による記憶喪失　その後の人生は",
         "残響の最高出力　数値が表示されない",
         "ゲームシステムの大改造　何が変わるのか",
         "スクレイパー職人の平均年収　月1e10円超",
         "対数計算能力測定テスト　無料実施中",
         "無限点で何が買えるのか　謎の商店街",
         "永久腐食の幻影　それは本当に起きるのか",
         "錆太郎のTwitterアカウント開設　フォロワー数え方？",
         "第1次元から第8次元までの距離。測定不可能",
         "チャレンジ完クリアーの報酬を賭ける『賭博』が流行",
         "ニュース配信システムのバグ　同じニュースが30回",
         "スクレイパーのガチャゲーム化　課金システム導入か",
         "対数関数の謎。宇宙の真理を秘めている？",
         "無限ループを『時間の芸術』として展示。美術館で",
         "永遠の思い出",
         "錆の結晶化",
         "限界突破世界での暮らし。移住希望者続々",
         "次元供犠の危険性　警告文発表",
         "オートバイヤーの個体差　なぜ性能にばらつきが？",
         "スクレイパー争奪戦　全世界で勃発",
         "BIG CRUNCH後のメンタルケア　専門医が対応",
         "永遠の転生を『人生哲学』として大学で講義",
         "数値が感情を持つ説。最新研究で示唆",
         "錆太郎伝説　フィクションか、真実か",
         "チャレンジモード追加　難易度『虚無』",
         "第7次元の独り言　それは祈りなのか",
         "無限ポイント投資コンサル　年間利益e1e18",
         "永久強化できない『弱み』との向き合い方",
         "対数スケール音楽　演奏不可能な高さ",
         "スクレイパーの進化系『Xスクレイパー』発表",
         "ニュース編集部の日常。毎日数千件の投稿",
         "限界突破地点の墓地",
         "錆転生センター開設",
         "第8次元の主張『私たちは強すぎる』",
         "オートバイヤー系人格テスト　あなたはどのタイプ？",
         "永遠に消えないセーブデータ　クラウド容量がe1e18GB",
         "効率化の追求　極めたはずが、さらに効率化がある",
         "次元の分裂　一つが二つになった？",
         "サビの詩。歌の詩として発表。曲はニルヴァーナ",
         "チャレンジ攻略本が発売　値段e100円",
         "ネ.　ネストした無限について",
         "スクレイパー哲学科が大学に設置",
         "錆太郎AI化計画. 完成は来年？再来年？",
         "第1次元の組合、ボーナス交渉中",
         "対数表が宝物として美術館に展示",
         "無限ループの動画が配信サイトで配信禁止に",
         "永久強化マニュアル本　1000ページ超",
         "ニュース配信料金が無料から『無限無料』へ",
         "限界突破組のコミュニティが国家として承認",
         "錆の結晶化に成功。新元素『サビニウム』命名",
         "チャレンジ『無心の修行』　心頭滅却で火もまた涼し",
         "第8次元が地震を起こす　震度『e』",
         "オートバイヤーが人間らしく. 雑談機能追加",
         "次元転移装置の開発　現実の次元移動も？",
         "スクレイパー研磨師の給与レベル　年収e20",
         "無限ポイントで時間を買える",
         "永遠の記憶が遺伝する　子孫に強化を受け継ぐ",
         "対数計算で若返る？医学部が調査開始",
         "錆の化学成分分析　未知の元素が8個",
         "チャレンジ完全攻略　ただし運が必要",
         "特異点発生器が独立宣言　新国家『次元共和国』誕生",
         "BIG CRUNCH現象がテレビで密着取材",
         "永久強化の限界値は『e虚数』？",
         "スクレイパーの騎士団　中世ファンタジー化",
         "ニュース報道者が疲労困憊. 休職願いを提出",
         "無限ループ解析ツール　解析不可と判定",
         "限界突破後の世界の景色　それは『",
         "錆太郎肖像画が歴史的名画に認定",
         "次元ごとに方言が存在？言語学者が分析",
         "オートバイヤー愛好者向けファッションブランド立上",
         "対数関数は『数学の芸術』と認定（UNESCO）",
         "無限ポイントの価値が変動　相場150円高騰",
         "永遠の旅人。どこへ行くのか誰も知らない。",
         "錆太郎の新弟子募集。条件：無限耐性あり",
         "次元8の秘密会議。議題：人間の存在意義",
         "対数計算が日常生活に。『1e10円の買い物』が可能に",
         "スクレイパーの労働組合結成。要求：生産力2倍",
         "BIG CRUNCH後の世界で発見された新次元『T9』",
         "無限強化の副作用：永遠の若さ？それとも老化？",
         "錆の結晶が宝飾品に。価格：1e20円",
         "チャレンジモードの新記録。クリア時間：0.001秒",
         "オートバイヤーが独立。『私たちは機械だ』宣言",
         "永久腐食の先にあるもの。『真の無限』か？",
         "実績コレクターの集い。テーマ：全てのバッジを集める",
         "次元供犠の儀式。参加者募集中",
         "対数スケールの詩集出版。タイトル：『eの調べ』",
         "限界突破者のインタビュー。『数値が歌を歌う』",
         "錆太郎の夢日記。内容：無限の錆び落とし",
         "ニュースティッカーが自己意識を持つ。『私はニュースだ』",
         "スクレイパー博物館開館。入場料：1転生",
         "無限ループの出口発見？それとも新たな入り口？",
         "錆太郎「1e25 錆を超えたあたりで、新しい記憶が必要な気がするんだ」",
         "古の職人の教え：生産が止まって見えるのは、さらなる高み（転生）へ行くべき合図なり",
         "錆太郎の新弟子募集開始。条件：対数計算が得意な方",
         "無限強化の新副作用発見：夢の中で次元を生産するようになる",
         "チャレンジ10のヒント：全ての次元を同時に犠牲にせよ",
         "BIG CRUNCH後の世界で発見された新種のサビ",
         "永久腐食の研究が進む。参加者募集中",
         "スクレイパーAIが詩を詠む：『磨け、磨け、永遠に』",
         "対数スケールの新単位『錆太郎』が提案される",
         "実績『無限の探求者』解除で得られるものは？",
         "次元8の秘密：実は9次元への入り口だった",
         "オートバイヤーのストーリー本がベストセラーに",
         "錆転生の瞬間、脳波が変化する理由",
         "限界突破者の集まり：『私たちは何者か』",
         "ニュース配信システムが次元を超えて進化",
         "サビの哲学書出版。著者：錆太郎本人",
         "無限ポイントの使い道100選",
         "チャレンジ完遂者のインタビュー：『人生が変わった』",
         "スクレイパー博物館開館。入場無料",
         "対数計算の授業が小学校で必修化",
         "BIG CRUNCH記念日制定へ",
         "永久強化の限界を超えた者たちの証言",
         "錆太郎の夢日記公開",
         "次元生産の新理論：量子サビ説",
         "オートバイヤー労働組合結成",
         "実績バッジのコレクション熱",
         "サビ除去技術が医療に応用",
         "無限ループの出口は転生だった",
         "チャレンジ11予告：時間逆行編",
         "スクレイパーたちの反乱？いいえ、ただのメンテナンス",
         "対数表の暗記大会開催",
         "BIG CRUNCH後の風景写真集発売",
         "永久腐食の副作用：永遠の若さ",
         "錆太郎の家族アルバム発見",
         "次元9の噂：存在するのか？",
         "オートバイヤーの進化：自我を持つ",
         "実績『サビの達人』取得者の特典",
         "サビの化学式が解明される",
         "無限強化の新段階：超次元強化",
         "チャレンジ12：夢の中での挑戦",
         "スクレイパー文化が世界遺産に",
         "対数計算の神様、錆太郎",
         "BIG CRUNCH記念コイン発行",
         "永久強化の秘密：心の錆を磨く",
         "錆太郎の伝説がアニメ化",
         "次元10の予感：新たな始まり",
         "オートバイヤーのストライキ回避",
         "実績コレクターの集い",
         "サビの生態系研究が進む",
         "無限ポイントの投資リスク",
         "スクレイパーたちの歌：『磨け磨け』",
         "対数スケールの美しさ",
         "BIG CRUNCH後の新生活",
         "永久腐食の恩恵：無限の知恵",
         "錆太郎の弟子たち",
         "オートバイヤーの感謝祭",
         "実績『無限の挑戦者』",
         "サビの芸術作品展",
         "無限強化の限界点",
         "チャレンジ14：時間操作",
         "スクレイパー博物館拡張",
         "対数計算の未来",
         "BIG CRUNCH記念映画",
         "永久強化の真実",
         "錆太郎の隠された力",
         "オートバイヤーの進化形",
         "実績の殿堂入り",
         "サビの科学",
         "無限ポイントの新使い道",
         "スクレイパーたちの物語",
         "対数スケールの哲学",
         "BIG CRUNCH後の平和",
         "永久腐食の秘密",
         "錆太郎の遺産",
         "次元13：未知の領域",
         "オートバイヤーの完全自動化",
         "実績の新記録",
         "サビの進化",
         "無限強化の新時代",
         "チャレンジ16：夢の挑戦",
         "スクレイパー文化の拡大",
         "対数計算の芸術",
         "BIG CRUNCH記念祭",
         "永久強化の恩恵",
         "錆太郎の精神",
         "次元14：超越の次元",
         "オートバイヤーの知性",
         "実績のコレクション",
         "サビの神秘",
         "無限ポイントの活用",
         "チャレンジ17：時間旅行",
         "スクレイパーたちの進化",
         "対数スケールの真実",
         "BIG CRUNCH後の希望",
         "永久腐食の力",
         "錆太郎の教え",
         "次元15：最終次元",
         "オートバイヤーの革命",
         "実績の達成感",
         "サビの宇宙",
         "無限強化の極み",
         "スクレイパー博物館の新館",
         "対数計算の神髄",
         "BIG CRUNCH記念日",
         "永久強化の秘密",
         "錆太郎の伝説",
         "次元16：無限の次元",
         "オートバイヤーの完全体",
         "実績の殿堂",
         "サビの哲学",
         "無限ポイントの極意",
         "チャレンジ19：夢の融合",
         "スクレイパーたちの祭り",
         "対数スケールの美",
         "BIG CRUNCH後の再生",
         "永久腐食の真実",
         "錆太郎の魂",
         "オートバイヤーの超越",
         "実績の新時代",
         "サビの芸術",
         "無限強化の完成",
         "チャレンジ20：最終挑戦",
         "オフライン時間の貯蔵に成功。時間を『缶詰』にして保存可能に",
         "『加速しすぎて残像が見える』高速処理を体験した職人の証言",
         "最新の研究：錆を磨き続けると、稀に『時間の結晶』が精製されるらしい",
         "オートバイヤーのメンテナンスを怠ると、勝手に変なものを買うという都市伝説",
         "対数スケールの向こう側を見た男、そのまま戻ってこなくなる",
         "錆太郎、ついに銀河系錆落とし親善大使に任命",
         "第1次元の『スクレイパー』、実は近所のホームセンターで売っているものと同じ説",
         "ニュース速報：永久腐食の予兆を観測。全宇宙の職人に警戒を呼びかけ",
         "『錆びない金属』を開発した科学者、錆太郎によって物理的に封印される",
         "BCを100回繰り返すと、人生の何かが1%削り落とされるという噂",
         "オフライン時間をスキップする快感。それは禁断の果実か",
         "限界突破後の世界では、1+1が2にならないこともあるという数学者の叫び",
         "錆びた心。それさえも研磨できるのが真の職人である",
         "オートバイヤーたちが深夜、内密に『自動化会議』を開いている形跡を発見",
         "錆転生後の初期錆が10個なのは、初心を忘れないための粋な計らい",
         "第8次元の向こうには、第9次元ではなく『虚無』が広がっているらしい",
         "職人のこだわり：研磨剤には宇宙の微塵をブレンドしている",
         "ニュース：錆太郎の研磨速度が光速の 0.01% に到達",
         "最近の若い職人は対数表を使わずに計算するらしい。ベテランの嘆き",
         "錆びた鉄くずを ee10 個集めると、願いが一つ叶う...かもしれない",
         "オートバイヤーの名前募集中。現在の一番人気は『サビトリくん』",
         "永久強化の素材に、プレイヤーの『決意』が必要になるという解析結果",
         "ビッグクランチの衝撃で、近隣の宇宙の錆が全部落ちた模様",
         "錆太郎の正体は、未来から来た清掃用アンドロイドだった？",
         "対数グラフが美しすぎて、壁紙にする職人が急増中",
         "効率化を極めた結果、ゲームを起動しなくても進むようになった（※なってません）",
         "錆び落としの音をASMRとして配信。100万再生突破",
         "次元の裂け目から、古いバージョンのセーブデータが漏れ出している",
         "ニュース：錆の発生源を突き止めるため、錆太郎がブラックホールへ突入予定",
         "究極の研磨。それは、磨く対象を消滅させることにある",
         "オフライン貯蔵システム『時の砂時計』、特許出願中"
    ],
    help: [
        { 
            title: "1. 基本：錆落とし職人の第一歩", 
            color: "var(--color-secondary)", 
            content: "<b>クリックして磨く:</b> 画面中央の錆を磨き、錆（Points）を獲得しましょう！<br><b>次元（T1〜T8）:</b> T1は錆を直接作り、T2はT1を、T3はT2を増やします。このように上の次元が下の次元を自動で増やす「連鎖構造」になっています。<br><b>10個まとめ買い:</b> 同じ次元を10個買うごとに、その次元のスピードが「2倍」（強化でさらに増加）になります！<br><b>処理速度（Tick）:</b> 全ての次元の動作スピードを底上げします。序盤は特に強力なパワーアップ手段です。" 
        },
        { 
            title: "2. 転生：職人の記憶と継承", 
            color: "var(--color-prestige)", 
            content: "<b>実行条件:</b> 錆が 1.00e12 に到達。<br><b>恩恵:</b> 「錆の記憶」（Prestige Points）を獲得！所持しているだけで全次元の生産力が爆発的にアップします。<br><b>リセット対象:</b> 錆、次元の所持数、Tick削減数。<br><b>進め方のコツ:</b> 獲得できる記憶の量が「今持っている量の2倍以上」になるタイミングでこまめに転生を繰り返すのが効率的です。" 
        },
        { 
            title: "3. 無限：限界を超えるビッグクランチ", 
            color: "var(--color-infinity)", 
            content: "<b>実行条件:</b> 錆が 1.79e308（通常の数値限界）に到達。<br><b>恩恵:</b> 世界を崩壊させる「ビッグクランチ」を行い、「∞錆」（Infinity Points）を獲得！これを使用して強力な「無限強化」を取得できます。<br><b>IM4（無限マイルストーン4）の仕様:</b> ビッグクランチを4回達成すると、無限強化の必要コストが **20%割引** になります。もちろん、**強化される効果自体は一切下がりません（引き下げなし）**ので非常にお得です！" 
        },
        { 
            title: "4. 限界突破：数の概念の破壊", 
            color: "#e74c3c", 
            content: "<b>実行条件:</b> 1.00e6 ∞錆を消費して「限界突破」を実行。<br><b>効果:</b> 1.79e308 の壁を突き破り、数値が e1.00e18（10の10の18乗）のような超天文学的領域へ突入します！<br><b>追加要素:</b> 限界突破中のみ有効な実績や、数値の桁数に応じた強力なボーナスが解放されます。" 
        },
        { 
            title: "5. 挑戦と自動化：頼れる自動購入機", 
            color: "var(--color-secondary)", 
            content: "<b>試練（チャレンジ）:</b> 「特定の次元のみ使用可能」などの厳しい制約下で目標数値を目指します。<br><b>報酬:</b> クリアすると、自動で次元やTickを購入してくれる「オートバイヤー」が解放されます！<br><b>完全放置へ:</b> 自動化タブでONにすれば、放置中も最適なタイミングで自動購入・自動転生・自動クランチを行ってくれます。" 
        },
        { 
            title: "6. 次元供犠：下位次元を捧げる覚悟", 
            color: "#c0392b", 
            content: "<b>解放条件:</b> 第8次元（T8）を1個以上所持。<br><b>効果:</b> T1〜T7の所持数をすべて失う代わりに、一番強い **T8の生産力を何百・何千倍にも大強化**します。<br><b>使い所:</b> 生産が停滞してきたら、次元供犠を行ってT8の力を爆発させて一気に壁を突破しましょう！" 
        },
        { 
            title: "7. 永久：永遠に錆びない究極の理", 
            color: "var(--color-eternal)", 
            content: "<b>実行条件:</b> ∞錆（IP）が 1.79e308 に到達。<br><b>恩恵:</b> 「永錆」（Eternity Points）を獲得！<br><b>ルールの書き換え:</b> 永久強化を行えば、ゲーム速度を直接スピードアップさせたり、挑戦を自動で一瞬でクリアできるようになります！<br><b>リセット対象:</b> ∞錆、無限強化、挑戦のクリア状況（強化により一部維持可能）。" 
        },
        { 
            title: "8. 便利機能：時の砂時計と安全なセーブ", 
            color: "#3498db", 
            content: "<b>時の砂時計（オフライン進行）:</b> ゲームを閉じている間、時間は「時の砂時計」に蓄積されます！次にゲームを開いたとき、オフライン中の自動購入や自動クランチ、放置IP獲得がシミュレーションされ、時間を無駄にせず急成長できます。<br><b>セーブデータの保護:</b> セーブデータは \`sbt2_\` から始まる強力な暗号化（改ざん対策）で守られています。古い形式のデータをロードした場合は「改ざん未検証」の警告が出ますが、そのまま遊べば自動で最新の安全な形式にアップデートされます。" 
        },
        { 
            title: "9. 永久限界突破：真の終焉へ", 
            color: "#ff00ff", 
            content: "<b>実行条件:</b> 10 永錆（EP）を消費して「永久限界突破」を実行。<br><b>真の力:</b> これまで「1回につき1ポイント」だった永錆の獲得量が、現在の∞錆の量に応じて増大（スケーリング）するようになります。<br><b>超次元的成長:</b> 数百、数千のEPを積み重ねることで、錆太郎の野望はもはや誰にも止められない領域へと加速します。" 
        },
        { 
            id: 'help_cryst_1',
            title: "10. 錆の結晶化 (Crystallization) の基礎", 
            color: "#a26bfd", 
            content: "<b>到達条件:</b> 錆が <b>e924.75 錆</b> に到達。<br><b>恩恵:</b> 新レイヤー「錆の結晶化」が解禁され、「粗結晶」（Raw Crystallon）および「CP」（結晶点）を獲得します。<br><b>階層化リセットのルール:</b><br>・<b>リセットされるもの:</b> 錆、通常次元、Tick、PP、IP、リアクター内の結晶質量。<br>・<b>保持されるもの:</b> 生涯転生回数、生涯無限回数、全実績、獲得CP、クラフトした彫刻・展示スロット、格子ツリー、結晶化マイルストーン。<br><b>初結晶化後の特権:</b> 通常クリックパワーの「大気圏ドラッグ」「数値ブレーキ」が完全撤廃され、研磨粉末による無限スケールが解放されます！" 
        },
        { 
            id: 'help_cryst_2',
            title: "11. 結晶育成リアクター (Reactor) の環境制御", 
            color: "#3498db", 
            content: "<b>4次元パラメータ調律:</b> 耐圧培養リアクター内の「温度（0〜150℃）」「湿度（0〜100%）」「pH（1.0〜14.0）」「気体曝気弁（-100%〜+100%）」を調整して結晶を育てます。<br><b>三元相図（Pourbaix）と結晶相:</b><br>🟡 <b>針相 (Goethite)</b>: 温暖湿潤（30℃, 93%, pH 6.0, 好気曝気 +100%）。基礎生産・共鳴の核。<br>🔴 <b>板相 (Hematite)</b>: 高温乾燥（125℃, 5%, pH 4.0, 微好気 +10%）。熱耐久性と加速力。<br>⚫ <b>八相 (Magnetite)</b>: 中温強アルカリ（70℃, 95%, pH 10.5, 窒素脱気 -60%）。強磁性と自動化。<br>⚠️ <b>不純物アカガネアイト:</b> 酸性・好気環境下で副生し、他相の成長を阻害します。曝気弁を窒素脱気（-50%以下）にすることで発生を80%抑制できます。" 
        },
        { 
            id: 'help_cryst_3',
            title: "12. 過飽和度 (Supersaturation) と結晶サージ", 
            color: "#f1c40f", 
            content: "<b>溶質の蓄積:</b> 投入された粗結晶は毎秒リアクター内に溶質（Dissolved Solute）として溶解し、飽和閾値（10.0g）に対する割合として「過飽和度（σ）」が蓄積されます。<br><b>結晶サージ (Crystal Surge):</b> 過飽和度が <b>σ ≧ 100%</b> に達すると発動可能！蓄積した溶質を一瞬で活性結晶へ相転移させ、過飽和倍率 $(1 + (\\sigma/100)^{1.8} \\times 0.75)$ の大量析出と「結晶研磨粉末」を獲得します。<br><b>自発核生成 (Spontaneous Nucleation):</b> 過飽和度が 150% に達すると穏やかな自発核生成が自動発動し、放置中でも溶質が無駄にならず成長し続けます。" 
        },
        { 
            id: 'help_cryst_4',
            title: "13. 水熱臨界過圧とオストワルド熟成", 
            color: "#e67e22", 
            content: "<b>水熱過圧 (Hydrothermal Pressure):</b> 100℃以上の高温域で運転すると蒸気圧が蓄積し、過圧倍率（85%〜98%で最大 5.0倍〜10.0倍）により結晶成長が爆発的に加速します。<br><b>吹鳴急冷 (Blowout) 対策:</b> 圧力が100%に達すると安全弁が吹鳴し、リアクターが20℃へ急冷・一定時間サージ停止のペナルティを受けます。手動で「排気弁（VENT）」を開放して適正圧力を維持し、蒸気ブーストを獲得しましょう。<br><b>温浴熟成 (Ostwald Ripening):</b> 60〜80℃の温浴モードを起動すると、微細結晶や不純物アカガネアイトを溶解・再結晶化し、主相結晶へと相転移させます。<br><b>母岩刻印 (Seed Bedrock):</b> 結晶の5%を種岩盤として刻印することで、次周以降も恒久パッシブ成長倍率が得られます。" 
        },
        { 
            id: 'help_cryst_5',
            title: "14. 結晶調和共鳴 (Resonance) と超次元展示室 (Gallery)", 
            color: "#2ecc71", 
            content: "<b>調和エネルギー (Harmonic Energy):</b> 3相の質量比率が均衡するほど「調和指数」が高まり、調和エネルギー（HE）を産生します。共鳴同調室で「針状・板状・八面体・交響曲」の4モードを切り替えて多次元バフを発動できます。<br><b>超次元彫刻の制作と展示:</b> 結晶質量を消費して制作した彫刻は永続保持され、「展示スロット」（初期1枠、CMで最大4枠）にセットすることで常時発動します。<br><b>セット共鳴シナジー:</b> 「冶金学の三位一体」など、特定の彫刻の組み合わせで追加の共鳴ボーナスが発動します。<br><b>研磨の無限伸長:</b> 手動クリックや結晶研磨粉末により、展示彫刻の効果倍率を無限に引き上げることが可能です。" 
        },
        { 
            id: 'help_cryst_6',
            title: "15. 結晶化マイルストーン (CM) と自動化の完成", 
            color: "#9b59b6", 
            content: "<b>CM解除条件:</b> 「結晶化回数」または「総結晶質量」のいずれかを満たすことで CM1〜CM10 が自動解除されます。<br>・<b>CM1:</b> 転生の獲得PPを毎秒100%自動獲得（オンライン・オフライン両対応）<br>・<b>CM2 & CM3:</b> 全オートバイヤーの間隔半減 ＆ 0ms即時購入固定・常時max購入<br>・<b>CM4:</b> 結晶化リセット時、通常＆無限アップグレードを100%完全保持<br>・<b>CM5:</b> 通常の無限挑戦（IC 1〜8）を自動一括クリア扱い、最大報酬を常時付与<br>・<b>CM6, 8, 10:</b> 展示スロットが最大4枠まで全拡張、CM10で基礎結晶成長速度が恒久2.0倍！<br>・<b>CM7:</b> 結晶化リセット時に粗結晶の10%を引き継ぎ<br>・<b>CM9:</b> 培養リアクターに「自動調圧ボタン」が追加され、ワンタップで目的相の最適環境へ調律完了！" 
        }
    ],
    sculptures: [
        {
            id: 'sc_scraper',
            name: '初代・錆太郎のスクレイパー',
            desc: '通常クリックパワーが10倍になり、毎秒1回自動クリックが発動する',
            effectDesc: '通常クリック効果 x10 ＆ 秒間1回自動クリック',
            cost: { goethite: 10 }
        },
        {
            id: 'sc_gear',
            name: '無限の錆歯車',
            desc: 'オートバイヤーの購入量が2倍になる',
            effectDesc: 'オートバイヤー購入量 x2',
            cost: { magnetite: 15 }
        },
        {
            id: 'sc_tablet',
            name: '永遠の考古学石板',
            desc: '結晶化リセット時の獲得結晶点（CP）が2倍になる',
            effectDesc: '獲得結晶点 (CP) x2',
            cost: { goethite: 50, hematite: 50, magnetite: 50 }
        },
        {
            id: 'sc_salt_curse',
            name: '塩化アカガネイトの呪像',
            desc: '通常次元の生産力（RPS）が 1/100 に低下する代わりに、ビッグクランチ時の獲得IP量が1000倍になる',
            effectDesc: '通常次元生産 x0.01 ＆ 獲得IP x1000',
            cost: { akaganeite: 5 }
        },
        {
            id: 'sc_precision_chisel',
            name: '超硬質タガネ',
            desc: '通常クリックパワーが100倍になり、毎秒9回自動クリックが発動。さらにクリックパワー対数値の12%が全次元倍率に対数加算される',
            effectDesc: '通常クリック x100 ＆ 秒間9回自動クリック ＆ クリック対数の12%を全次元倍率に加算',
            cost: { goethite: 150, magnetite: 75 }
        },
        {
            id: 'sc_chronos_dial',
            name: '歪曲時空の天体儀',
            desc: 'ゲーム進行速度が+40%加速し、オートバイヤーの購入間隔が35%短縮、オフライン進行効率が+30%向上する',
            effectDesc: 'ゲーム速度 +40% ＆ バイヤー間隔 -35% ＆ オフライン効率 +30%',
            cost: { magnetite: 300, hematite: 100 }
        },
        {
            id: 'sc_transmutation_furnace',
            name: '紅蓮の転炉・相転移炉',
            desc: '熱トポタキシ相転移の基本変換効率が98%に上昇、相転移速度が4倍になり、相転移中は獲得IPが1000倍になる',
            effectDesc: '相転移効率 98% ＆ 相転移速度 x4 ＆ 相転移中獲得IP x1000',
            cost: { hematite: 800, goethite: 400 }
        },
        {
            id: 'sc_astrolabe_resonance',
            name: '調和の四重奏共鳴儀',
            desc: '結晶調和指数の下限が0.40に固定され、調和エネルギー獲得量が3.5倍になる。さらに各共鳴モードの指数が+0.06強化される',
            effectDesc: '調和指数下限 40% ＆ HE獲得量 x3.5 ＆ 共鳴指数 +0.06',
            cost: { goethite: 600, hematite: 600, magnetite: 600 }
        },
        {
            id: 'sc_void_caliper',
            name: '虚無を測るノギス',
            desc: '通常次元の生産力（RPS）が1e-10に激減するが、獲得IPが大幅増加(+30 + 8*log10(1+Akaganeite))し、アカガネイトによる磁鉄鉱デバフを無効化する',
            effectDesc: '通常次元生産 x1e-10 ＆ 獲得IP爆増 ＆ アカガネイトの磁鉄デバフ無効化',
            cost: { akaganeite: 40, hematite: 1500 }
        },
        {
            id: 'sc_monument_sabi',
            name: '錆太郎顕彰碑・無尽蔵の錆神像',
            desc: '結晶化リセット時の獲得CPが3倍になり、粗結晶の15%がリセット後も維持される。さらに彫刻の最大研磨レベルが25に拡張される',
            effectDesc: '獲得CP x3 ＆ 粗結晶15%維持 ＆ 彫刻最大研磨Lv25',
            cost: { goethite: 2500, hematite: 2500, magnetite: 2500, akaganeite: 80 }
        }
    ],
    sculptureSynergies: [
        {
            id: 'master_workshop',
            name: '巨匠の工房',
            nameEn: 'Master Workshop',
            desc: 'スクレイパーと超硬質タガネの共鳴により、通常クリック効果がさらに10倍、自動クリック速度が2倍になり、クリック共鳴が強化される',
            effectDesc: '通常クリック x10 ＆ 自動クリック速度 x2 ＆ クリック共鳴強化',
            sculptures: ['sc_scraper', 'sc_precision_chisel'],
            req: ['sc_scraper', 'sc_precision_chisel']
        },
        {
            id: 'perpetual_chrono',
            name: '永久時空機関',
            nameEn: 'Perpetual Chrono',
            desc: '錆歯車と天体儀の共鳴により、ゲーム進行速度がさらに+25%加速し、オートバイヤーの購入間隔が20%短縮される',
            effectDesc: 'ゲーム進行速度 +25% ＆ バイヤー間隔 -20%',
            sculptures: ['sc_gear', 'sc_chronos_dial'],
            req: ['sc_gear', 'sc_chronos_dial']
        },
        {
            id: 'metallurgical_trinity',
            name: '冶金学の三位一体',
            nameEn: 'Metallurgical Trinity',
            desc: '石板・相転移炉・顕彰碑の三位一体により、獲得CPが1.5倍、相転移速度が2倍になり、リセット時の粗結晶保持率が25%に増加する',
            effectDesc: '獲得CP x1.5 ＆ 相転移速度 x2 ＆ 粗結晶保持 25%',
            sculptures: ['sc_tablet', 'sc_transmutation_furnace', 'sc_monument_sabi'],
            req: ['sc_tablet', 'sc_transmutation_furnace', 'sc_monument_sabi']
        },
        {
            id: 'grand_symphony',
            name: '大調和交響楽',
            nameEn: 'Grand Symphony',
            desc: '共鳴儀と高研磨彫刻のハーモニーにより、調和エネルギー獲得量が2倍、調和指数の下限が0.60に上昇、全共鳴効果が+25%増幅される',
            effectDesc: 'HE獲得量 x2 ＆ 調和指数下限 60% ＆ 全共鳴効果 +25%',
            sculptures: ['sc_astrolabe_resonance'],
            req: ['sc_astrolabe_resonance']
        }
    ],
    crystalStudies: [
        { id: 1, name: '格子初期化', desc: '結晶彫刻の展示スロット数を +1 する', cost: 1, req: [], excl: [], row: 1, col: 26 },
        { id: 2, name: '構造安定化', desc: '全結晶の成長速度を 2倍 にする', cost: 1, req: [1], excl: [], row: 2, col: 26 },
        { id: 3, name: '熱力学拡張', desc: 'スライダー可動域を拡張、最適値マージンを10%緩め、全結晶成長率 +10%', cost: 2, req: [2], excl: [], row: 3, col: 26 },
        { id: 4, name: '触媒共鳴', desc: '結晶化リセット時の基本獲得結晶点（CP）が常に +1 される', cost: 2, req: [3], excl: [], row: 4, col: 26 },
        { id: 51, name: '針鉄格子同調', desc: '針鉄鉱（Goethite）による秒間生産（RPS）の乗算効果を 1.5倍 にする', cost: 3, req: [4], excl: [52, 53], row: 5, col: 10 },
        { id: 52, name: '赤鉄格子同調', desc: '赤鉄鉱（Hematite）によるPP/IP獲得倍率の乗算効果を 1.5倍 にする', cost: 3, req: [4], excl: [51, 53], row: 5, col: 26 },
        { id: 53, name: '磁鉄格子同調', desc: '磁鉄鉱（Magnetite）によるゲーム進行速度バフの効果を 1.5倍 にする', cost: 3, req: [4], excl: [51, 52], row: 5, col: 42 },
        { id: 61, name: '針鉄過飽和', desc: '針鉄鉱の最大許容量上限(Cap)を +20% する', cost: 5, req: [51], excl: [], row: 6, col: 10 },
        { id: 62, name: '赤鉄触媒', desc: '通常・無限アップグレード of コスト倍率の上昇を 5% 緩和する', cost: 5, req: [52], excl: [], row: 6, col: 26 },
        { id: 63, name: '磁鉄同調', desc: '磁鉄鉱の初期成長率を常時 +30% する', cost: 5, req: [53], excl: [], row: 6, col: 42 },
        { id: 71, name: '針赤混相格子', desc: '展示中の彫刻1つにつき全結晶成長率 +15%', cost: 8, req: [61, 62], excl: [], row: 7, col: 18 },
        { id: 72, name: '赤磁混相格子', desc: 'クリアした結晶化の試練1つにつき CP獲得量 +20%', cost: 8, req: [62, 63], excl: [], row: 7, col: 34 },
        { id: 81, name: '量子重ね合わせ', desc: '三相同調の排他制限(Exclusions)を無効化し、すべての同調を購入可能にする', cost: 12, req: [71, 72], excl: [], row: 8, col: 26 },
        { id: 82, name: '逆相帰還', desc: '研究No.2（構造安定化）の効果を 10倍 に増幅する', cost: 30, req: [71], excl: [], row: 8, col: 10 },
        { id: 83, name: '磁場反転', desc: '研究No.3（熱力学拡張）のスライダー可動域を限界まで拡張する', cost: 30, req: [72], excl: [], row: 8, col: 42 },
        { id: 91, name: 'アカガネの呪縛', desc: 'アカガネイト（Akaganeite）の成長抑制デバフを 15% 軽減する', cost: 50, req: [82, 81], excl: [], row: 9, col: 18 },
        { id: 92, name: '三相臨界融合', desc: '結晶彫刻の展示スロット数をさらに +1 する', cost: 50, req: [81, 83], excl: [], row: 9, col: 34 },
        { id: 99, name: '超次元特異点', desc: '粗結晶の獲得制限上限を撤廃、さらに粗結晶量に応じて全次元の生産力が爆発的に増加する', cost: 100, req: [91, 92, 1], excl: [], row: 10, col: 26 },
        { id: 101, name: '首部中枢', desc: '結晶化リセット時の獲得結晶点（CP）が常に 1.5倍 になる', cost: 150, req: [99], excl: [], row: 11, col: 26 },
        { id: 102, name: '左肩部転移', desc: '針鉄鉱（Goethite）の生産速度を 2倍 にする', cost: 200, req: [101], excl: [], row: 12, col: 22 },
        { id: 103, name: '右肩部転移', desc: '磁鉄鉱（Magnetite）の生産速度を 2倍 にする', cost: 200, req: [101], excl: [], row: 12, col: 30 },
        { id: 104, name: '胴体上部', desc: '全結晶の成長速度を +50% する', cost: 250, req: [101, 102, 103], excl: [], row: 14, col: 26 },
        { id: 105, name: '左腕基部', desc: '針鉄鉱の最大許容量を 1.5倍 にする', cost: 350, req: [102, 104], excl: [], row: 16, col: 18 },
        { id: 106, name: '右腕基部', desc: '磁鉄鉱によるゲーム速度上昇効果を 1.1倍 に増幅する', cost: 350, req: [103, 104], excl: [], row: 16, col: 34 },
        { id: 107, name: '左上腕部', desc: '針鉄鉱の生産力増加に基づき、全次元の生産力を +20% する', cost: 500, req: [105], excl: [], row: 18, col: 14 },
        { id: 108, name: '右上腕部', desc: '磁鉄鉱の生産力増加に基づき、全次元の生産力を +20% する', cost: 500, req: [106], excl: [], row: 18, col: 38 },
        { id: 109, name: '胴体中部', desc: 'CPの獲得量が、所持している結晶研究数1つにつき +5% される', cost: 750, req: [104, 107, 108], excl: [], row: 20, col: 26 },
        { id: 110, name: '左前腕部', desc: '赤鉄鉱（Hematite）の生産速度を 2倍 にする', cost: 1000, req: [107], excl: [], row: 22, col: 12 },
        { id: 111, name: '右前腕部', desc: '赤鉄鉱の生産力によるPP/IP獲得倍率を 1.2倍 に増幅する', cost: 1000, req: [108], excl: [], row: 22, col: 40 },
        { id: 112, name: '胴体下部', desc: '結晶化リセット時に、直前の最高結晶量ベースでボーナスCPを追加獲得する', cost: 1500, req: [109, 110, 111], excl: [], row: 24, col: 26 },
        { id: 201, name: '左手首', desc: '🔒 次回Verアップデートで解禁予定', cost: 2000, req: [110], excl: [], row: 26, col: 11, isLockedForVer17: true },
        { id: 202, name: '左手掌', desc: '🔒 次回Verアップデートで解禁予定', cost: 2500, req: [201], excl: [], row: 28, col: 10, isLockedForVer17: true },
        { id: 203, name: '左指先', desc: '🔒 次回Verアップデートで解禁予定', cost: 3000, req: [202], excl: [], row: 29, col: 12, isLockedForVer17: true },
        { id: 204, name: '右手首', desc: '🔒 次回Verアップデートで解禁予定', cost: 2000, req: [111], excl: [], row: 26, col: 41, isLockedForVer17: true },
        { id: 205, name: '右手掌', desc: '🔒 次回Verアップデートで解禁予定', cost: 2500, req: [204], excl: [], row: 28, col: 42, isLockedForVer17: true },
        { id: 206, name: '右指先', desc: '🔒 次回Verアップデートで解禁予定', cost: 3000, req: [205], excl: [], row: 29, col: 40, isLockedForVer17: true },
        { id: 207, name: '深部中枢Ⅰ', desc: '🔒 次回Verアップデートで解禁予定', cost: 4000, req: [112, 201, 204], excl: [], row: 30, col: 26, isLockedForVer17: true },
        { id: 208, name: '深部中枢Ⅱ', desc: '🔒 次回Verアップデートで解禁予定', cost: 5000, req: [207, 202, 205], excl: [], row: 36, col: 26, isLockedForVer17: true },
        { id: 209, name: '深部中枢Ⅲ', desc: '🔒 次回Verアップデートで解禁予定', cost: 6000, req: [208], excl: [], row: 42, col: 26, isLockedForVer17: true },
        { id: 210, name: '左腰関節', desc: '🔒 次回Verアップデートで解禁予定', cost: 8000, req: [209], excl: [], row: 45, col: 20, isLockedForVer17: true },
        { id: 211, name: '左大腿部', desc: '🔒 次回Verアップデートで解禁予定', cost: 10000, req: [210], excl: [], row: 49, col: 16, isLockedForVer17: true },
        { id: 212, name: '左膝関節', desc: '🔒 次回Verアップデートで解禁予定', cost: 12000, req: [211], excl: [], row: 53, col: 13, isLockedForVer17: true },
        { id: 213, name: '左足首', desc: '🔒 次回Verアップデートで解禁予定', cost: 15000, req: [212], excl: [], row: 57, col: 10, isLockedForVer17: true },
        { id: 214, name: '左足踵', desc: '🔒 次回Verアップデートで解禁予定', cost: 18000, req: [213], excl: [], row: 62, col: 8, isLockedForVer17: true },
        { id: 215, name: '左爪先', desc: '🔒 次回Verアップデートで解禁予定', cost: 25000, req: [214], excl: [], row: 65, col: 9, isLockedForVer17: true },
        { id: 216, name: '右腰関節', desc: '🔒 次回Verアップデートで解禁予定', cost: 8000, req: [209], excl: [], row: 45, col: 32, isLockedForVer17: true },
        { id: 217, name: '右大腿部', desc: '🔒 次回Verアップデートで解禁予定', cost: 10000, req: [216], excl: [], row: 49, col: 36, isLockedForVer17: true },
        { id: 218, name: '右膝関節', desc: '🔒 次回Verアップデートで解禁予定', cost: 12000, req: [217], excl: [], row: 53, col: 39, isLockedForVer17: true },
        { id: 219, name: '右足首', desc: '🔒 次回Verアップデートで解禁予定', cost: 15000, req: [218], excl: [], row: 57, col: 42, isLockedForVer17: true },
        { id: 220, name: '右足踵', desc: '🔒 次回Verアップデートで解禁予定', cost: 18000, req: [219], excl: [], row: 62, col: 44, isLockedForVer17: true },
        { id: 221, name: '右爪先', desc: '🔒 次回Verアップデートで解禁予定', cost: 25000, req: [220], excl: [], row: 65, col: 43, isLockedForVer17: true },
        { id: 222, name: '先端基部', desc: '🔒 次回Verアップデートで解禁予定', cost: 10000, req: [209], excl: [], row: 48, col: 26, isLockedForVer17: true },
        { id: 223, name: '先端中部', desc: '🔒 次回Verアップデートで解禁予定', cost: 15000, req: [222, 211, 217], excl: [], row: 54, col: 26, isLockedForVer17: true },
        { id: 224, name: '先端極限', desc: '🔒 次回Verアップデートで解禁予定', cost: 25000, req: [223, 212, 218], excl: [], row: 60, col: 26, isLockedForVer17: true }
    ],
    crystalTrials: [
        {
            id: 1,
            name: '絶対零度',
            desc: '温度が常に 0℃ に固定され、上位次元が凍結する極寒の世界。',
            envConstraint: '温度 0℃ 固定',
            dimConstraint: '上位次元凍結 (T1〜T4 のみ稼働・購入可。T5〜T8停止)',
            disabledIMs: 'IM1, IM2, IM20 (生産ブースト無効)',
            weakness: '対数圧縮 (e150超過で0.75乗、e250超過で0.5乗)',
            goalLog: 350,
            capBonus: 500,
            passiveReward: '針鉄鉱成長速度 +25%'
        },
        {
            id: 2,
            name: '強酸性雨',
            desc: 'pH が常に 1.0 に固定され、偶数次元が腐食する過酷な世界。',
            envConstraint: 'pH 1.0 固定',
            dimConstraint: '偶数次元腐食 (奇数T1, T3, T5, T7 のみ稼働・購入可。T2, T4, T6, T8停止)',
            disabledIMs: 'IM2, IM4, IM7 (コスト軽減・PPブースト無効)',
            weakness: '購入倍率減衰 (2.0 -> 1.6 -> 1.3 -> 1.15倍)',
            goalLog: 700,
            capBonus: 1500,
            passiveReward: '赤鉄鉱PP/IP獲得効果 +20%'
        },
        {
            id: 3,
            name: '超乾燥地帯',
            desc: '湿度が常に 0% に固定され、下位次元が停止し上位次元のみで立ち向かう逆境の世界。',
            envConstraint: '湿度 0% 固定',
            dimConstraint: '逆境 (T5〜T8 のみ稼働・購入可。T1〜T4停止、T5が直接錆生産)',
            disabledIMs: 'IM5, IM10 (自動化・短縮無効)',
            weakness: '対数圧縮 (e600超過で0.7乗、e1000超過で0.5乗)',
            goalLog: 1400,
            capBonus: 5000,
            passiveReward: '磁鉄鉱ゲーム速度効果 +15%'
        },
        {
            id: 4,
            name: '完全結晶崩壊',
            desc: '不純物アカガネイトが猛威を振るい、第8次元の単独牽引のみが許された試練。',
            envConstraint: 'アカガネイト成長 5倍',
            dimConstraint: 'T8単独牽引 (T8のみ直接購入可能、下位次元を連鎖生成)',
            disabledIMs: 'IM1, IM2, IM4, IM5, IM7, IM10, IM20 (主要IM全面無効)',
            weakness: '複合弱体化 (対数圧縮 e600/e1200 ＆ 購入倍率減衰)',
            goalLog: 2200,
            capBonus: 20000,
            passiveReward: 'アカガネイト不純物デバフ 30%カット'
        }
    ],

    // 更新履歴 (Changelog) - v0.1.7 Phase 1 新設
    changelog: [
        {
            version: "0.1.7",
            title: "錆の結晶化 (Crystallization) 正式開幕！",
            date: "2026/09/07",
            isMajor: true,
            summary: "第3の転生層「結晶化」が遂に正式実装！培養リアクター、美術回廊、格子ツリー、共鳴システムなど膨大な新要素が開放されます。",
            highlights: [
                "💎 新転生層【結晶化 (Crystallization)】正式解禁 (到達目標 e924.75 錆)",
                "🧪 4次元環境制御【培養リアクター】による3相（針・板・八面体）結晶育成",
                "🏛️ 恒久パッシブ【美術回廊（超次元彫刻）】＆研磨・相乗シナジー",
                "🕸️ 膨大なスキルツリー【結晶格子（Lattice Studies）】全画面展開対応",
                "🛠️ 開発者モードのF12完全分離 ＆ 快適なご意見・バグ報告フォーム新設"
            ],
            details: {
                features: [
                    "第3の転生層「結晶化 (Crystallization)」の正式解禁 (e924.75 錆 / 308 IP / 100 EP)",
                    "4次元パラメータ調律による結晶培養リアクター（温度・湿度・pH・曝気弁）",
                    "3大結晶相（針相ゲーサイト・板相ヘマタイト・八相マグネタイト）の動的析出シミュレーション",
                    "過飽和度（σ）に基づく「結晶サージ」と研磨粉末の獲得",
                    "結晶質量を消費して制作・展示する「超次元彫刻（美術回廊）」と相乗セット効果",
                    "全画面展開・ズーム・プリセット保存に対応した「結晶格子（Lattice Tree）」",
                    "極限環境に挑む4大「結晶化の試練（Trials）」と最大許容量拡大",
                    "結晶化回数・総質量で永続ボーナスが解禁される「結晶化マイルストーン (CM1〜10)」",
                    "調和周波数をチューニングする「結晶共鳴（Crystal Resonance）」システム"
                ],
                balance: [
                    "初結晶化達成後のクリックブレーキ完全撤廃と研磨度による無限スケール",
                    "オストワルド熟成とシード岩盤による低適合度環境での結晶保護",
                    "熱水オーバードライブ＆蒸気パージ機能による過圧ペナルティ緩和",
                    "通常無限挑戦（IC 1〜8）および転生アップグレードの保持条件緩和（CM4〜5連携）"
                ],
                qol: [
                    "開発者ツール（デバッグメニュー）の通常UIからの完全分離（F12コンソール連動）",
                    "開発元へ直接意見や不具合を送信できるフィードバックフォームの設置",
                    "結晶格子ツリーのスタート位置ジャンプボタン＆モバイル用FAB閉じるボタン",
                    "大型アップデート告知ポップアップ＆更新履歴アコーディオンモーダルの導入",
                    "オートバイヤーのカテゴリ別プログレッシブ開示（初回解禁時の演出強化）"
                ],
                fixes: [
                    "オフライン進行計算時の極端な生産量変動による境界値クラッシュの修正",
                    "高解像度ディスプレイにおける三元相図（Pourbaix）キャンバスの描画ズレ修正",
                    "セーブデータ暗号化形式（SBT3）と旧形式データの安全な自動マイグレーション処理"
                ]
            }
        },
        {
            version: "0.1.6",
            title: "永錆と自動化の高度化 (Automation & QoL Expansion)",
            date: "2026/06/15",
            isMajor: true,
            summary: "オートバイヤーの詳細設定、永続データ層の導入、オフライン進行の最適化が行われた大型QoLアップデートです。",
            highlights: [
                "🤖 オートバイヤー詳細設定（固定・相対・時間・ピーク監視クランチ）",
                "⏱️ オフライン時間の高速シミュレーション処理対応",
                "📊 統計パネル・リアルタイム履歴ログ機能の大幅強化",
                "🔒 セーブデータの3層セキュリティ暗号化（SBT3）導入"
            ],
            details: {
                features: [
                    "自動クランチの詳細設定モーダル（固定値・前回比倍率・固定秒・ピーク効率低下検知）",
                    "自動転生（Prestige）の精密制御設定",
                    "セーブデータのSBT3暗号化署名と整合性バリデーション機能"
                ],
                balance: [
                    "無限マイルストーン（IM1〜100）の効果調整と進行テンポの最適化",
                    "無限挑戦（IC）クリア報酬の倍率カーブ再調整"
                ],
                qol: [
                    "オフライン復帰時の高速処理（Speed Up）とスキップ（Skip）の選択ダイアログ",
                    "UI表示モード（Modern / Classic / Horizontal / Mobile）の切り替え機能",
                    "BGM・SE音量調整スライダーと自動購入効果音の個別ミュート機能"
                ],
                fixes: [
                    "バックグラウンドタブ実行時のタイマー精度低下によるリソース計算誤差の修正",
                    "極小時間でのクランチ連打時に発生するゼロ除算エラーの防止"
                ]
            }
        },
        {
            version: "0.1.5",
            title: "時の砂時計 (Hourglass Offline System)",
            date: "2026/05/10",
            isMajor: false,
            summary: "オフライン中の時間を最大8時間分安全に貯蔵し、復帰時に加速シミュレートできる時間貯蔵システムが追加されました。",
            highlights: [
                "⏳ オフライン時間貯蔵システム（最大8時間）",
                "⚡ 復帰時の仮想時間アクセラレーション機能"
            ],
            details: {
                features: [
                    "最大8時間分のオフライン時間を蓄積する「時の砂時計」システム",
                    "オフライン報告モーダルと獲得期待値の可視化"
                ],
                balance: [
                    "低進行度におけるオフライン獲得レートの底上げ"
                ],
                qol: [
                    "オフライン時間インジケーターをヘッダー上部に新設"
                ],
                fixes: [
                    "端末スリープ復帰時にゲーム内タイマーが停止する現象の解消"
                ]
            }
        },
        {
            version: "0.1.4",
            title: "無限挑戦の再編とUI革命 (Infinite Challenges & UI Rework)",
            date: "2026/04/24",
            isMajor: false,
            summary: "無限挑戦（IC 1〜10）がレベル制に再編され、階層型リソースフォーカスUIが実装されました。",
            highlights: [
                "⚔️ 無限挑戦（IC）がレベル制（Lv.1〜5）へ進化",
                "🖥️ 3階層リソースフォーカス表示システムの導入"
            ],
            details: {
                features: [
                    "無限挑戦のレベル別難易度と累積クリアボーナス",
                    "錆・無限・永久の3大リソースフォーカス切り替え"
                ],
                balance: [
                    "IC5・IC7・IC9の難易度緩和と目標錆量の調整"
                ],
                qol: [
                    "挑戦中のリアルタイム目標値・制約表示の洗練",
                    "実績通知トーストのスタック表示対応"
                ],
                fixes: [
                    "挑戦中にオートバイヤーが意図せず動作する競合バグの修正"
                ]
            }
        },
        {
            version: "0.1.0",
            title: "超次元・錆太郎 正式統合公開",
            date: "2026/04/01",
            isMajor: false,
            summary: "錆び落とし職人・錆太郎の超次元インクリメンタルゲームとしての最初の大規模公開バージョンです。",
            highlights: [
                "🚀 超次元・錆太郎 正式リリース",
                "🌌 第1〜第8次元、転生（Prestige）、ビッグクランチ（Infinity）"
            ],
            details: {
                features: [
                    "基本8次元の錆び落とし装置と乗数アップグレード",
                    "プレステージ（転生）とPP購入アップグレード",
                    "ビッグクランチ（無限転生）と無限アップグレード",
                    "実績システム（全数十種類）"
                ],
                balance: [
                    "初期プログレッションカーブの設計"
                ],
                qol: [
                    "レスポンシブWebデザインとセーブデータ入出力"
                ],
                fixes: [
                    "初期アルファ版からの多数の不具合修正"
                ]
            }
        }
    ]
};