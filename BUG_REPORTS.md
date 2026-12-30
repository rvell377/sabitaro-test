# 超次元・錆太郎 不具合報告 (最新)

※詳細は `docs/past_logs/BUG_REPORTS.md` に集約・整理されました。
今後の開発タスクおよび未解決の課題については上記ファイルを参照してください。

## 📝 内部バージョン: v0.1.7.01

## 📝 報告テンプレート

新規の不具合や改善要望は、ゲーム内報告機能を使用するか、以下の形式をコピーして一番下に追記してください。

```markdown
---
### 📝 報告 (YYYY/MM/DD HH:MM)
- **カテゴリ:** [crash / balance / display / other]
- **内容:** (不具合の具体的な内容や再現手順)
- **デバッグデータ:** `{"pts":"(錆のLog10)","ip":"(IP)","ver":"0.1.6"}` (任意)
- **軽い分析:**
- **対応策案:**
```

---

## 🛠 優先度別・未解決課題リスト

---

### 📝 緊急度 1：最優先（進行不能・基幹機能の不全）

*(現在、緊急度1に分類されたすべての不具合（①〜④）の修正および単体・統合テストが完了しました。詳細は履歴を参照)*

---

### 📝 緊急度 2：重要（バランス崩壊・計算不整合・コンテンツ不足）

*(現在、緊急度2に分類されたすべての不具合（⑦〜⑨）の修正および単体・統合テストが完了しました。詳細は履歴を参照)*

---

### 📝 緊急度 3：一般（表示崩れ・操作性・UIレイアウト改善）

*(現在、緊急度3に分類されたすべての不具合（⑩〜⑭）の修正および単体・統合テストが完了しました。詳細は履歴を参照)*

---

### 📝 機能要望・コンテンツ拡充・仕様改善（Feature & Content Requests）

*(要望⑮・⑯・㉒は 2026/12/25 に、要望⑰・⑱・⑲は 2026/12/28〜12/30 の v0.1.7 公開までに実装・検証完了。詳細は履歴を参照)*

- **⑳ 新たなnewsを70個前後作成する — 一部実装済み（+24件完了 / 残り約45件、v0.1.8 予定）**
  - **カテゴリ:** other / content
  - **現状:** `v0.1.6.11`（2026/12/28）にて結晶化ネタの新規ニュース 24 件を追加済み（368 → 392 件）。
  - **残タスク:** `v0.1.8` に向けて残りの新規ニュース約 45 件（IC 11〜16・CT 5〜8・超次元職人ネタ等）を追加予定。

- **㉑ 錆の結晶化の実績を50個前後作成する — 一部実装済み（20個完了 / 残り約30個、v0.1.8 予定）**
  - **カテゴリ:** other / content
  - **現状:** `v0.1.6.11`（2026/12/28）にて結晶化基幹実績 20 個（`ach_cryst_1` 〜 `20`）を追加済み（総実績 107 → 131 個）。
  - **残タスク:** `v0.1.8` に向けて残りの結晶化実績約 30 個（高難度試練・自動サージ・彫刻極致・迷宮深層等）を追加予定。

---



## 📜 履歴 (整理済み・対応完了)

- **2026/12/28〜12/30**: 【`v0.1.7.00` 一般公開 ＆ `v0.1.7.01` 更新（要望⑰・⑱・⑲完了、⑳・㉑一部完了）】
  - 【解決・⑰】彫刻目録 10 種のインライン SVG アートワーク実装（`v0.1.6.10` / Headless Edge E2E 検証済み）。
  - 【解決・⑱】錆の結晶化リセット特別演出（錆太郎変身＋アメジストフラッシュ＋軽量 CSS 結晶破片パーティクル 14 片、設定 `resetTransformEffect` で ON/OFF 可）。
  - 【解決・⑲】`state.seenNewsIds` によるニュース閲覧種数トラッキング、新聞記事モーダル、およびニュース閲覧実績 4 種（`ach_news_10/30/50/100`）を実装。
  - 【進行中・⑳/㉑】結晶化ネタ新規ニュース 24 件（計 392 件）・結晶化基幹実績 20 種（`ach_cryst_1..20`、総実績 131 個）を実装。残りは `v0.1.8` へ引き継ぎ。
  - 【公開・追加】`v0.1.7.00` 本番公開（GitHub Pages ＆ Netlify 1 クリック引継ぎ）、`v0.1.7.01` RPS 表示修正・和数/華厳経表記・表示精度設定追加。詳細は `docs/past_logs/reports/SESSION_UPDATE_20261228.md` を参照。

- **2026/12/25**: 【夜間自律開発 Phase 1〜4 完遂（構造整理・未整理バグ5件＆QoL⑮⑯㉒解消・19h結晶化ペーシング調整）】
  - バックアップ: `back_ups/20261225_phase1_structure_cleanup/`, `20261225_phase2_ui_bugfixes/`, `20261225_phase3_pacing_rebalance/`, `20261225_phase4_docs_update/`。
  - 全プロダクションJS構文チェック 19/19 PASS、一括回帰テスト `node scratch/run_all_tests.js` 10/10スイート（414/414アサーション）PASS、独立最終監査 `scratch/test_final_overnight_audit.js` 43/43 PASS（0 NaNs）。詳細は `docs/past_logs/reports/SESSION_UPDATE_20261225.md` を参照。
  - 【解決・構造整理＆㉒】`docs/now_updating/`・`dev_plan.md`・`scratch/` 使い捨てファイル28件をアーカイブ整理。ガイドラインのバージョン・パス表記を最新化。`scratch/test_version_integrity.js` および `scratch/run_all_tests.js` を新設。
  - 【解決・未整理バグ4件】
    - 開発者ツール最小化不具合（`style.css` `#debug-floating-window.minimized` の `min-height: 0 !important` 上書き＋ボタンクリック時ドラッグ誤発火防止）。
    - 現場タブ BC 表示時の Tick / プレステ幅縮小（`.top-controls` を `repeat(2, minmax(0, 1fr))` へ修正＋転生非表示時 `:has()` 全幅対応）。
    - 自動クリック ON 時のクリック RPS 表示（`Calc.getAutoClickRate()` / `getAutoClickRPSLog()` 新設、ヘッダーおよびモダンサイドバーに表示）。
    - 実績解放以外のトースト見出し修正（`processToastQueue` で実績・マイルストーン・一般通知を判別、`description` フォールバック・`this.showToast` 呼び出し修正）。
  - 【解決・⑮】英語 Standard / Short Scale 表記（`getStandardSuffix` による tier 0〜999 / `10^3002` 対応、ロールオーバーバグ修正、オフラインモーダルの `state.notation` 参照修正）。
  - 【解決・⑯】彫刻目録のドラッグ＆ドロップ展示UI（HTML5 Drag & Drop による配置・入替・スロット間スワップ、`isDraggingSculpture` ガード付き、既存タップ操作維持）。
  - 【解決・未整理バランス報告（19h結晶化到達）】`crystCount === 0 && isInfinityBroken && R > 308.25` 専用の `Calc.applyPreCrystRustRateSoftcap`（通常生産・オフライン・手動クリックすべてに適用）および `Calc.getInfGainLog` の滑らかな Post-BI カーブを導入。聖域（`R <= 308.25`）と結晶化後（`crystCount >= 1`）を100%無傷のまま、BI→初回結晶化時間を `260.64h`（通常）/ `151.29h`（`ach_84`）へ是正。

- **2026/09/07**: 【緊急度1・2 残余不具合改修完了（課題④・課題⑧・課題⑨）】
  - 事前バックアップ（`back_ups/20260907_fix_remaining_priority1_2_bugs/`）取得の上、課題④・課題⑧・課題⑨を改修。専用検証テスト（`scratch/test_remaining_priority1_2_bugs.js` 55/55 PASS）、既存回帰テスト6スイート（計299テスト項目すべて 100% PASS、累計354テスト全勝）によりデグレゼロ・完全動作を確認。
  - 【解決・④】**結晶格子ツリーがloadできない (緊急度1)**:
    - **根本原因**: 旧プロパティ名 `state.latticeStudies` からのマイグレーション欠落によりロード時に研究が初期化されていた不具合、セーブデータ内の研究IDに文字列型が混入することによる型不一致、ツリーDOM要素非表示時のSVG描画例外、プリセット読込時のCP不足による途中失敗を特定。
    - **改修内容**:
      1. `core/state_migrations.js`: 旧 `latticeStudies` を `unlockedStudies` へ移行・統合。文字列型IDの数値型キャスト、重複排除、無効ID除外、プリセットスロット（0〜2）の配列データサニタイズを実装。
      2. `logic/crystallization_logic.js`: `loadCrystalPreset(slotIdx, respecFirst)` を拡張。読込時に即時リスペック（CP全額返還）を先行実行するモードを追加し、前提条件順（トポロジカルソート）での安全な順次購入および詳細結果オブジェクト（`refundedCP`, `respecFirst` 等）の返却を実装。
      3. `ui/ui_crystallization.js`: `updateStudiesUI`, `updateLatticeUI`, `drawLatticeConnections` を try-catch で保護。ツリーオーバーレイ表示時（`openLatticeOverlay`）に `_lastLatticeHash` をリセットして確実な初回再描画を保証。
      4. `index.html` & UI: 習得済み研究が存在する場合のプリセット読込時に確認モーダル（`#modal-preset-load-confirm`）を表示し、「リスペックして適用」または「差分のみ追加」を選択可能に改修。サマリー表示コンテナ（`#cryst-lattice-summary-container`）を配置。
  - 【解決・⑧】**自動化スロット稼働数の上限超過表示 18/12等 (緊急度2)**:
    - **根本原因**: 結晶化マイルストーン CM8 達成時の付与キーが正当な `d1`〜`d8` ではなくゴーストキー `dim1`〜`dim8` となっていたこと、セーブデータ移行時にゴーストキーが残存していたこと、および `ui_manager.js` の `getActiveAutobuyerCount` が無効キーもカウントし、分母が固定値となっていたことを特定。
    - **改修内容**:
      1. `logic/crystallization_logic.js`: CM8 達成時のオートバイヤー付与処理を正当な `state.autobuyers[`d${i}`] = true;` に修正。
      2. `core/state_migrations.js`: マイグレーション時に `loaded.autobuyers` 内のゴーストキー（`dim1`〜`dim8`）を自動検知して削除。
      3. `ui/ui_manager.js`: 正当な12種（`d1`〜`d8`, `tick`, `crunch`, `prestige`, `sacrifice`）のみを対象とする厳格なカウントへ修正。解禁数算出関数 `getUnlockedAutobuyerCount()` を新設し、自動化タブの表示を動的解禁数（12種基準）と完全同期。
  - 【解決・⑨】**IC6以降はlv.5が現状maxなのにIC1~5のようにlv.8でmax表記される (緊急度2)**:
    - **根本原因**: `data/database.js` のチャレンジ定義で IC6〜IC10 に `maxLevel: 5` が未定義だったため、ハードコードされた `goalLogs.length`（8）が参照され、CM8 やチャレンジクリア時のレベル加算で Lv.5 を超過して Lv.8 まで上昇していた。
    - **改修内容**:
      1. `data/database.js`: IC6〜IC10 の定義に `maxLevel: 5` を明記。
      2. `core/state_migrations.js`: 既存セーブデータの `challengeLevels` および `challengeMaxLevels` において、IC6〜IC10 が Lv.5 を超過している場合に 5 へクランプ。
      3. `logic/crystallization_logic.js` & `logic/challenge_logic.js`: CM8 による IC 自動クリア設定レベルを `ch.maxLevel || 8`（IC6〜8は 5）にクランプ。
      4. `main.js`: チャレンジクリア時のレベル上昇上限を `ch.maxLevel || ch.goalLogs.length` にクランプ。
      5. `ui/ui_manager.js`: チャレンジカード描画時に `maxLvl = ch.maxLevel || ch.goalLogs.length` を参照。最大レベル到達時は「★ MAX」「MAX 達成済み」を表示し、ボタンラベルを「さらなる高みへ」に変更。手動レベル調整ボタンの上限も `maxLvl` でクランプ。

- **2026/09/07**: 【難易度調整 Step 1〜4 完遂 ＆ 課題⑤・⑥ 完全解決】
  - **課題⑤（高所持時クリック急増）および課題⑥（結晶化以降クリック威力過大）の完全解決・昇格**:
    - **【Step 1: 暴走防止基盤】**: `logic/calc_logic.js` にて D1 `countLog` の対数ソフトキャップ配備（300超で平方根圧縮、上限2000）およびブレーキB下限のCT連動化（基本0.10、CTクリア数に応じて最大0.30、旧1.0化撤廃）、研磨粉末ソフトキャップ（上限500）を実装。クリック自己暴走と ee308 への跳ね上がりを物理遮断。（`test_step1_balance.js`: 26/26 PASS）
    - **【Step 2: CM新定義＆制約】**: CM1〜CM10新定義（`trialReq`: CM5=CT1, CM8=CT2, CM10=CT3、IC自動クリア、展示枠拡張、0msオートバイヤー連動）を完全実装。（`test_step2_cm_rebalance.js`: 89/89 PASS）
    - **【Step 3: 周回ペーシング実証】**: 供犠（Sacrifice）処理バグ修正（pointsLog/次元購入数の不要初期化根絶）およびリアクター基礎自然成長（0.00035 g/s）導入により、Run 2（実測: 84,023秒 / 23.34h）〜 Run 6+（実測: 304秒 / 5.07m）の理想的な周回ペーシングを完全実証。（`test_step3_pacing_validation.js`: 23/23 PASS）
    - **【Step 4: スケール監査＆ee308暴走消滅】**: 極限スケールストレステスト（D1 countLog 100万、10,000回連続クリック）を実施。`clickPowerLog` は有限値・最大2,000 log未満、`pointsLog` 増加デルタ +0.00 log で完全安定し、ee308 暴走消滅を厳格検証。Phase 7（CT1未クリア）通常空間 Rust スケールが e925.00（<= e3,000 仕様に完全合致）に収まり、Phase 8（e4,088.58）、Phase 9（e40,088.83、★10,000桁/ee4 突破）、Phase 10（e50,003.25）の段階的健全拡大を立証。（`test_step4_scale_audit.js`: 43/43 PASS）
    - **【全回帰テスト完全合格】**: 全6テストスイート・計299テスト項目すべて 100.0% PASS を達成。デグレゼロと仕様完全適合を確立。
- **2026/09/07**: 【難易度調整 Step 1 暴走防止基盤の実装完了】事前バックアップ（`back_ups/20260907_balance_step1/`）取得の上、課題⑤・⑥の暴走防止基盤（クリック自己暴走ソフトキャップ ＆ ブレーキB下限再設定）を改修。専用検証テスト（`scratch/test_step1_balance.js` 26/26合格）、緊急度1テスト（`scratch/test_priority1_bugs.js` 66/66合格）、独立QA総合監査（`scratch/qa_independent_audit_v016.js` 52/52合格、計144テスト全勝）によりデグレゼロ・仕様完全適合を確認。
  - 【改修・①】**ブレーキB結晶化回数による1.0化（完全撤廃）の廃止**: `logic/calc_logic.js` の `getClickPowerLog` にて、結晶化5回でのブレーキ完全撤廃（`minB = 1.0`）を完全撤廃。結晶化後の基本下限を 0.10 とし、試練クリア状況（`trialLevels`）に連動して CT1クリアで 0.15、CT2で 0.20、CT3で 0.25、CT4で 0.30 と段階的に緩和（最大 0.30 に制限）。CT未クリア（Phase 6〜7）で ee308 へ吹き飛ぶ現象を物理遮断。
  - 【改修・②】**D1 countLog 正のフィードバック遮断（対数ソフトキャップ）**: `getClickPowerLog` 内で、D1 `countLog` が 300 までは線形寄与（創世期〜限界突破のプレイ感・聖域を100%保護）、300 超過分に対し `300 + Math.pow(excess, 0.5) * 5`（最大上限 2000）の対数ソフトキャップを配備。高次元買い占めによる自己暴走爆発を遮断。
  - 【改修・③】**研磨粉末（Polishing Powder）のソフトキャップ保護**: 研磨粉末の対数寄与に二段階ソフトキャップ（`logPowder > 100` で平方根圧縮、最大上限 500）を配備し、異常値による暴走を恒久保護。
- **2026/09/07**: 【緊急度1 不具合・仕様改修完了】事前バックアップ（`back_ups/20260907_fix_priority1_bugs/`）取得の上、課題①〜③を改修。専用単体テスト（`scratch/test_priority1_bugs.js` 66/66合格）および独立QA総合監査（`scratch/qa_independent_audit_v016.js` 52/52合格、計118テスト全勝）によりデグレゼロ・仕様完全適合を確認。
  - 【解決・①】**結晶化の試練（CT1〜CT4）完全再構築＆RPSゼロ解消**:
    - `logic/calc_logic.js` 内の固定値対数減算（`sub(150)`, `sub(300)`, `sub(500)`）を完全撤廃。
    - 各試練の目標対数（CT1: e350, CT2: e700, CT3: e1400, CT4: e2200）に応じた動的対数圧縮（Smooth Power Compression式: $L_{comp} = L_{thresh} + (L_{raw} - L_{thresh})^{0.75}$）を `Calc.applyTrialLogCompression` として実装し、不連続なゼロ落ちを根絶。
    - 試練突入・退出処理（`Action.startTrial` / `exitTrial`）を「無限リセット」（IP、無限アップグレード、研究、彫刻、リアクター保持、次元と錆・PPを初期化）へ移行し、環境パラメータを試練固有値（CT1: 0℃、CT2: pH 1.0、CT3: 湿度 0%）に固定。
    - 次元パズル制約（CT1: T1-T4のみ、CT2: 奇数次元のみ、CT3: T5-T8のみかつT5直接錆生産、CT4: T8のみ直接購入可能で下位次元へカスケード連鎖）を `Calc.canBuyDimension` および `isDimensionActive` で実装。
    - 試練ごとの無限マイルストーン無効化テーブル（`DISABLED_IMS_PER_TRIAL`）を配備。CT2/CT4における購入倍率の減衰（`Calc.getDecayedDimMultLog`: 2.0→1.6→1.3→1.15）を実装。
    - 各試練の恒久クリア報酬（Capボーナス +500g, +1500g, +5000g, +20000g、CT1: 針鉄鉱成長+25%、CT2: 赤鉄鉱PP/IP効果+20%、CT3: 磁鉄鉱変換速度+15%、CT4: アカガネイト不純物デバフ30%カット）をゲーム内ロジックへ完全反映。
    - UIに試練カード制約・報酬バッジ表示、画面上部の常時表示脱出バー（`#active-crystal-trial-bar`、あきらめボタン付き）を設置。
  - 【解決・②】**彫刻ギャラリーの展示UI改善（入替モーダル・スロット自動同期）**:
    - `Calc.ensureExhibitionSlots` によるスロット自動拡張・同期を実装（初期1枠、マイルストーン・研究で最大4枠）。
    - 入替スロット指定 `Action.exhibitSculpture(id, targetSlotIndex)` を実装。
    - スロット満杯時も「展示する (入替)」ボタンを活性化。クリックでモーダル（`#modal-sculpture-replace`）が開き、展示中の彫刻を選択して即座に交代可能に改修。
  - 【解決・③】**結晶格子ツリーの進行・リスペックUI改善**:
    - `Action.respecStudiesImmediately` を実装し、結晶化リセットを待たずに即時全研究解除＆消費CP 100%全額返還を実現。通常ビュー（`#cryst-respec-immediate-btn`）および全画面オーバーレイ（`#cryst-respec-immediate-overlay-btn`）に「🔄 即時リスペック」ボタンを設置。
    - `Action.buyStudy` の引数を `Number(id)` に正規化し、型不一致による購入失敗を根絶。互換用エイリアス `Action.buyLatticeStudy` を配備。
    - 各ノードカード上に排他研究・前提未達・CP不足（あと何CP必要か）の進行ガイダンス表示を追加。
- **2026/09/07**: 【緊急度3 バグ・QoL改修完了】事前バックアップ（`back_ups/20260907_fix_priority3_bugs/`）取得の上、課題⑩〜⑭を改修・単体＆シミュレーションテスト合格。
  - 【解決・⑩】**彫刻ギャラリーの展示スロットのホバーちらつき**: `style.css` の `.gallery-pedestal-card:hover` から要素サイズ・配置を揺らす `transform: translateY(-3px);` を削除し光彩表現に変更。`ui/ui_crystallization.js` の `updateGalleryUI` 内の主要コンテナ代入を差分更新化（`if (container.innerHTML !== newHTML)`）し、毎フレームの DOM 再生成による Hover Flapping を根絶。
  - 【解決・⑪】**現場タブ上部のデッドスペース解消**: `index.html` の固定2列インライングリッドを撤廃。`style.css` の `.top-controls` を `repeat(auto-fit, minmax(240px, 1fr))` のレスポンシブ Auto-Fit Grid に設定し、Modern モードでの `max-width: 600px` 制限を `100%` に解除して画面幅全体を均等活用。
  - 【解決・⑫】**次元自動購入の Instant 時「1個ずつ / Max」切り替え機能**: `core/state_manager.js` に `dimBuyMode: "max"` と `dimBuyModes: {}` を追加。`logic/autobuyer_logic.js` で instant 稼働時の購入数量を `dimMode === 'single' ? 1 : 'max'` に分岐。`ui/ui_templates.js` に一括制御バー（`toggle-dim-buy-mode-btn`）および各次元カード（T1〜T8）の個別切替ボタンを実装。
  - 【解決・⑬】**開発者ツールの統計ラベル・単位・結晶化メトリクス拡充**: `ui/ui_manager.js` の `DEBUG_STAT_FIELDS` にカテゴリ分類（基本、プレイ時間、転生・無限、永久・結晶化）、単位バッジ（回、秒、σ、ver）、詳細説明ツールチップを追加し、結晶化統計（結晶化回数、リアクター暴走回数、過飽和度）を追加。`generateDebugStatEditor` をカテゴリ別カードグリッド表へ刷新。`core/debug_manager.js` の `EDITABLE_STATS` も同期更新。
  - 【解決・⑭】**開発者ツールの画面追従可変高・リサイズ対応**: `style.css` の `#debug-floating-window` を `height: min(720px, 85vh); min-height: 400px; max-height: 92vh; resize: both;` に拡張し、他タブ表示時も高さをフル活用できるように調整。
- **2026/09/07**: 未整理の自動報告18件および既存課題（計22件）を分析・対応策案付きで優先度リスト（緊急度1〜3、機能要望）へ再分類・整理。
- **2026/09/07**: 緊急度1〜3にリストされていた対応済み課題（計14件）を検証完了として `docs/past_logs/BUG_REPORTS.md` へアーカイブ移動。
  - 【解決】`Calc is not defined` クラッシュ
  - 【解決】結晶化リセット後のICレベルアップ脆弱性
  - 【解決】転生・BCリセット後の次元倍率引き継ぎ不具合
  - 【解決】BC前後での実績バフ値の変動
  - 【解決】自動購入機（Autobuyer）一括ON時の精密購入不具合
  - 【解決】e700付近での進行停滞（通常強化追加）
  - 【解決】転生回数0回時のPMによる生涯転生回数参照不具合
  - 【解決】自動転生の動作不全（Fixed Gainモード導入）
  - 【解決】IC難易度調整の急上昇バランス問題（重力スケーリング緩和）
  - 【解決】クリック威力不足によるIM9進行停滞問題
  - 【解決】モバイル版表示でのトースト・オフライン高速表示の重複
  - 【解決】macOSローカル起動時の favicon.ico 読み込みエラー（Base64インライン化）
  - 【解決】実績「論理の超越」の成功判定バグ
  - 【解決】転生・供犠時の保有表示ラグ
  - 【解決】更新履歴モーダルのスクロール不可・見切れ不具合（Flexbox `min-height: 0;` / 排他アコーディオン）
- **2026/07/16**: 自動報告された未整理分7件を優先度リストに振り分け。
- **2026/07/14**: 自動報告された未整理分を優先度リストに振り分け。
- **2026/07/14**: 実績「叩き出される花火」の開始直後誤爆バグを解決済みとして整理。
- **2026/06/14**: v0.1.6 リリースに伴い、解決したすべての不具合を過去ログ `docs/past_logs/BUG_REPORTS.md` に集約。
- **2026/06/12**: 自動報告された新規不具合6件を優先度リストに振り分け。
- **2026/06/09**: v0.1.6 への更新に伴い、解決した不具合報告を過去ログに移動。
- **2026/06/08**: v0.1.4.1 への更新に伴い、新規報告エリアの項目を優先度リストへ振り分け。

## 📥 新規報告エリア (未整理)

*(現在、すべての報告が上記リストへ分類・整理・対応完了しています)*
