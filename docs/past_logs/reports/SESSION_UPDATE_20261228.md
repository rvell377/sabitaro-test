# 超次元・錆太郎 開発セッション更新レポート (2026/12/28)

本セッションにおいて実施した **PC/モバイル UI ちらつき＆上部ヘッダー重なり解消**、**3軸包括独立監査**、**監査検出欠陥の完全修正（Phase A / Phase B）**、および **新機能①〜③の実装（Phase C）＋実機 E2E 検証（Phase D）** の成果をご報告いたします。

---

## 1. 実施内容サマリー

### ① UI ちらつき（レイアウトシフト）＆スマホ上部ヘッダー重なり解消
- `.top-controls .special-btn` の高さ固定（PC `100px` / モバイル `90px`）・`tabular-nums`・`.prestige-pulse` の枠幅/スケール変動撤廃・次元購入ボタンの差分 `.textContent` 更新・`.upgrade-grid { align-items: start; }` により、高速自動購入・リセット時のボタンサイズ変動を **0 / 174（0.0px）** に根絶。
- `.fixed-header` に `ResizeObserver` 動的同期（`--fixed-header-height`）＋モバイルヘッダーコンパクト化（高さ約 `60px` 削減）を導入し、`320px / 375px / 390px` 全18シナリオのヘッダー重なりを **16/18 FAIL → 18/18 PASS（0px 重なり）** へ解消。

### ② 3軸包括独立監査（`docs/past_logs/reports/QA_INDEPENDENT_AUDIT_REPORT_20261228.md`）
- 仕様・コンテンツ／数式・バランス・セーブ互換／実機UX の3軸で完全独立監査を実施し、Critical 8件・Major 9件・Minor 6群を特定。

### ③ Phase A（P0 致命的欠陥の根絶）
- **C1 (CT1/CT3/CT4 クリア不能解消)**: `applyTrialLogCompression` の圧縮指数を見直し、`getRustSoftcapLimit()` 上限 50,000 以内で適正育成による実走クリア可能・未育成ではクリア不可へ修正。
- **C2 (`getInfGainLog` の `-7.61 log10` IP 獲得崖解消)**: `crystCount === 0`・Post-BI の `R ∈ [308.25, 924.75]` 全域で厳密に単調非減少化（BI → 初回結晶化 150〜300h ペーシング維持）。
- **C3 (オフライン進行の CT 圧縮バイパス＆2重取り解消)**: `calculateOfflineProgress` に試練圧縮および CT3 `rustProducerId = 4` を適用し、60秒超復帰時の `storedOfflineTime` との2重適用を解消。
- **C4 (Study 99 シーケンスブレイク根絶)**: `req` を `[91, 92]` に分離し、SVG ループバック線を描画専用 `visualLoopbacks` へ分離。
- **C7 / C8**: 見習いチュートリアル Step 5・ヘルプ#2・関連実績の転生閾値を実装通り `1.00e20` へ統一、IM50 の Break Infinity 割引（`5.00e5 IP`）を UI へ正しく反映。

### ④ Phase B（P1 仕様整合・実績/強化・ヘルプ刷新・Minor 修正）
- 通常強化3件（`click_combo` → `連続研磨の極意`、`invest_re`、`auto_refine`）を実装。実績5件（`ach_77` `<=1500ms`、`ch_overkill` `goalLogs`参照、`reach_e1e500` 真の `ee500`、`ach_89` 1.15倍、`ach_ic_downshift` 1.1倍）を修正。
- `Shop.buyTick()` の IC5 割引適用、`buyDimension` プレビュー一致、`getTotalIPPerSecLog` の `ach_84` 反映、IC/CT 排他ガード、CT3/4 IM10 無効化統一、CT2 オストワルド熟成 `calcPh = 1.0`、`getNextGoalInfo` の `unlockedSculptures` & IC `maxLevel` 参照を修正。
- セーブ書き出し `clipboard.writeText` に `.catch()` フォールバックと日本語トースト追加。
- ヘルプ・結晶化チュートリアル・変更履歴から生 LaTeX (`$\sigma$` 等)・生 Markdown を完全除去し最新仕様へ更新（Eternity 移行はユーザー指示により次回 v0.2.0 予定として整理）。
- リアクター曝気二重 `%` 解消、モバイル挑戦ボタン `>= 44px`、質量上限時のサージボタン無効化＆警告、新規セーブ時のアップデートポップアップ重複抑制。

### ⑤ Phase C（新機能①〜③ ＆ 内部バージョン `0.1.6.10` 更新）
- **内部バージョン**: 最終チェックのため `0.1.6.xx` 系統を維持し **`0.1.6.10`**（公開 `v0.1.6`）へ更新。
- **新機能①（ニュースクリック →「超次元錆日報」新聞記事モーダル）**: 上部ニュースティッカークリックで現在表示中のニュースに対応する新聞記事モーダル（個別記事18本＋6カテゴリ自動生成で全ニュース対応、`state.seenNewsIds` 既読数トラッキング付き）を表示。
- **新機能②（リセット時の錆太郎変身＆自動復帰演出・設定 ON/OFF）**: 既存表情差分画像＋CSS 発光/結晶化アニメーションによる `prestige` / `infinity` / `crystallization` / `eternity` 変身演出を実装（リセット完了後約1秒で元へ自動復帰、将来専用画像へ1行差替可能、手動リセット時のみ発火、設定 `resetTransformEffect` で ON/OFF）。
- **新機能③（リセット長押し不要設定・設定 ON/OFF）**: 設定 `holdToConfirmReset`（モバイル長押し必須 ON/OFF）を追加。OFF 時はモバイルでも**確認ダイアログなしの即時ワンタップ実行**へリロード不要で切替可能。

---

## 2. 検証結果

- **全プロダクション JS 構文チェック (`node -c`)**: 0 エラー
- **一括回帰テスト (`node scratch/run_all_tests.js`)**: **13 / 13 スイート 100% PASS（0 failed）**
  - 新規追加スイート: `test_phaseA_p0_audit_fixes.js` (45/45 PASS), `test_phaseB_p1_audit_fixes.js` (43/43 PASS), `test_phaseC_new_features.js` (12/12 PASS)
- **Headless Edge CDP 実機 E2E 検証（PC `1280×800` ＆ モバイル `375×812`）**: **17 / 17 PASS（0 FAIL）**
  - 新聞モーダル開閉・スクロール、リセット変身→復帰＆OFF時無変化、長押しOFF即時ワンタップ転生、設定トグル＆挑戦ボタン `>= 44px`、生LaTeX/二重%ゼロ、コンソールエラー `0`、404 `0`、横はみ出し `0px`、ヘッダー重なり `0px`。

---

## 3. バックアップ一覧

- `back_ups/20261228_jitter_and_header_fix/`
- `back_ups/20261228_phaseA_p0_fixes/`
- `back_ups/20261228_phaseB_p1_fixes/`
- `back_ups/20261228_phaseC_new_features/`


---

## 4. 第2回多角的独立監査 ＆ ユーザー追加4件修正（`/goal` 完了追記）

第2回多角的独立監査（`docs/past_logs/reports/QA_INDEPENDENT_AUDIT_REPORT_20261228_v2.md`）およびユーザー追加報告4件に対し、以下を実施・検証完了しました。

### ① Phase 1（P0 数式・進行・自動化回帰の解消）
- **`getDimMultLog` の `minL` クランプ条件修正**: IC2/IC7/呪いデバフによる負の倍率が `1x` へ潰れないよう保護（`T1-T7 0x` 防止を維持）。
- **Phase 9/10 終盤スケール＆Run 2〜6 ペーシング回復**: Goethite 初期〜中盤カーブ、CT3/4 ソフトキャップ上限拡張、および `applyPreCrystRustRateSoftcap` の `crystCount` 1〜4 調整により、`test_step3_pacing_validation.js` **23/23 PASS**（Run 2: `16.97h`, Run 3: `3.77h`, Run 4: `17.50m`, Run 5: `15.58m`, Run 6: `6.47m`）および `test_step4_scale_audit.js` **43/43 PASS**（Phase 9 `ee4` 突破、Phase 10 `e74,885`）を回復。
- **自動化・彫刻バグ3件修正**: `bi_rust_upg_4` 所持時の自動供犠係数 `0.22` 同期、結晶化後〜初回BCまでのオートバイヤー稼働許可、彫刻 `sc_gear` の `'1'`/`'10'`/`'max'` 2倍購入修正。

### ② Phase 2（ユーザー新規報告4件の仕様改善・UX修正）
1. **複数結晶の並行保有・育成改善**: リアクターに相別上限比率 (`100%`/`50%`/`34%`)、部分還元 (`Action.reclaimCrystalMass` 25%還元・80%回収)、熱トポタキシ ON/OFF トグル（デフォルト OFF）、自動安全排気トグル（内圧 88% で吹鳴回避）、および4種環境プリセット（針鉄 / 赤鉄 / 磁鉄 / 3相均等）を追加。
2. **リアクター解説のクリック閲覧化**: `#btn-reactor-help-modal` を `<button>` 化し、PC/モバイル対応のクリック開閉モーダル `#reactor-help-modal`（5章＋最適環境目安表）を実装。
3. **「ヘルプをすべて閲覧」実績の個数一致**: `help_all` の上限 `Math.min(9, ...)` を撤廃し `GAME_DATA.help.length`（全 16 項目）と動的完全一致。ヘルプタブ上部にライブ進捗バッジ（`閲覧済み: X / 16`）を追加。
4. **更新履歴モーダルの視認性・スクロール根本修正**: `.changelog-entry { flex-shrink: 0; }` および `.changelog-modal-body { display: block; }` によりエントリー縦潰れを根絶。高コントラスト配色・開閉インジケーター（▶/▼）・v0.1.7 変更履歴の旧仕様記述最新化を適用。

### ③ Phase 3 & Phase 4（P1/P2 整理・テスト19/19完全復帰・ドキュメント同期）
- Pre-Cryst リアクター操作3関数＆Lattice/Trials サブタブの `crystallizationCount > 0` 統一、Eternity リセット時の CM3 保持、`debug.timeWarp()` の `'inf'` プレフィックス＆`Date.now` 仮想時刻同期＆回復ロジック修正。
- Eternity 未実装強化5件へ `comingSoon: true`（`v0.2.0 実装予定`・購入不可）適用、`speed_polish`/`ach_76`/結晶化チュートリアル整合、`window.SoundManager` タイポ修正、統計タブ `getMaxCrystalMassCap()` ＆研究分母 `30` 化、`getNextGoalInfo` IC スキップ修正、モバイル `.stat-filter-btn`/`#automation-tab select` の 44px 化、キャッシュバスト `?v=20261228g` 更新。
- 新規回帰テスト `scratch/test_audit_v2_and_user_fixes.js`（22/22 PASS）を追加し、陳腐化テスト2件を更新。

### ④ 最終検証結果（第2回 `/goal`）
- **全プロダクション JS 構文チェック (`node -c`)**: **20 / 20 PASS (0 エラー)**
- **一括回帰テスト (`node scratch/run_all_tests.js`)**: **19 / 19 スイート 100% PASS (0 failed)**
- **最終独立 Headless Edge E2E 監査**: **7 / 7 PASS（0 CRITICAL / 0 MAJOR / 0 MINOR）** — 80画面 `console.error: 0` / 404 `0` / overflow `0` / headerOverlap `0`、モバイル 44px 準拠 **180 / 180**。
- **バックアップ**: `back_ups/20261228_goal_phase1/`, `back_ups/20261228_goal_phase2_reactor/`, `back_ups/20261228_goal_phase2_ui/`, `back_ups/20261228_goal_phase3/`


---

## 5. v0.1.7 公開向け厳選コンテンツ実装（内部バージョン `0.1.6.11` / `/goal` 完了追記）

12/30 の一般公開に向けた v0.1.7 厳選コンテンツを実装・検証完了しました（公開表記 `v0.1.6` 維持、内部バージョン `0.1.6.11`・キャッシュバスト `?v=20261228h`）。

### ① 実装内容
1. **実績 24 個追加（107 → 131 個）**:
   - ニュース閲覧種数実績 4 個（`ach_news_10/30/50/100`、`state.seenNewsIds` 連動、穏健な生産/クリック倍率）。
   - 結晶化基幹実績 20 個（`ach_cryst_1..20`、初回/5/20回結晶化・各鉱物50g・3相同時保有・サージ/190%サージ・超臨界・熟成・岩盤刻印・彫刻1/5/10種・研磨Lv.5/10・格子研究10/25個・CT1〜4制覇、1個につき結晶成長速度 `+2%`）。
2. **既存 IC 6〜10 の Lv.6〜8 2段階解禁**:
   - `Calc.getChallengeMaxLevel(ch)` を新設し、Pre-Cryst は `Lv.5` 上限を維持、結晶化解放後（`crystallizationCount > 0`）に `Lv.6〜8`（`e550〜e4,000`）が開放される2段階上限設計を `calc_logic.js` / `challenge_logic.js` / `main.js` / `state_migrations.js` / `ui_manager.js` に統一。
3. **自動結晶サージ（Auto-Surge）**:
   - `reactorSettings.autoSurgeEnabled`（OFF/ON）と `autoSurgeThreshold`（`100% / 145% / 195%`）を追加し、150% 自発核発生より前に Cap 空き判定付き・無音で自動サージ発動。`#reactor-multi-crystal-controls` にモバイル 44px 準拠 UI を統合。
4. **結晶化ネタ新規ニュース 24 件（368 → 392 件）＆ 結晶化リセット特別演出**:
   - `triggerResetTransformEffect('crystallization')` 発動時に画面全体のアメジストフラッシュ＋軽量 CSS 結晶破片パーティクル 14 片（1.2 秒自動除去、`resetTransformEffect: false` で完全オフ）を追加。
5. **モバイル 44px 完全化 ＆ ロードマップ更新**:
   - 挑戦タブの難易度調整ボタン `#ch-down-1..10` / `#ch-up-1..10` をモバイル `44×44px` 化。
   - `docs/ROADMAP_v0.2.0.md` へ v0.1.8〜v0.1.9 拡張案（IC 11〜16 / IC Lv.9〜12 / CT 5〜8 / 新自動化群）を反映。

### ② 検証結果
- **全プロダクション JS 構文チェック (`node -c`)**: **20 / 20 PASS (0 エラー)**
- **一括回帰テスト (`node scratch/run_all_tests.js`)**: **20 / 20 スイート 100% PASS (0 failed)**（新設 `scratch/test_v017_final_content.js` 含む）
- **最終独立 Headless Edge E2E 監査**: **全80画面 `console.error: 0` / 404 `0` / overflow `0` / headerOverlap `0`**、全厳選コンテンツ（実績 131・ニュース 392・IC 6〜10 2段階解禁・Auto-Surge・結晶化演出）100% PASS、モバイル `#ch-down/up` 44px 修正済み。
- **バックアップ**: `back_ups/20261228_v017_content_ic/`, `back_ups/20261228_v017_autosurge_ver/`


---

## 6. 長期放置・転生ジャンプ防止 ＆ CT 段階連動ソフトキャップ導入（内部バージョン `0.1.6.12`）

「結晶化 5 回で数日放置すると `e60,000` に到達し、錆転生でさらに大幅に伸びる」問題に対し、時間依存の蓄積暴走を塞ぐ改修を実施・検証完了しました（キャッシュバスト `?v=20261228i`）。

### ① 修正内容
1. **CT 段階連動ソフトキャップ＋CT4 制覇後緩やか解放** (`logic/calc_logic.js` `getRustSoftcapLimit()`):
   - Pre-CT1: **`e2,800`**（仕様 `<= e3,000` 厳守）、CT1 済: `e8,000`、CT2 済: `e45,000`、CT3 済: `e120,000`、CT4 制覇後: `e150,000` を基準に結晶化回数・総結晶質量・Study 99 で緩やかに **`e500,000`** まで解放。
   - 試練稼働中（`activeCrystalTrial`）は対数圧縮前の必要生パワー（CT1: `5k` / CT2: `10k` / CT3: `30k` / CT4: `60k`）を保証。
2. **共鳴ボーナス（HE）の CT 段階別キャップ＆ブレーキ前適用** (`logic/crystallization_logic.js`, `logic/calc_logic.js`):
   - `symphony` 共鳴をブレーキ B の前へ移動し、全 4 共鳴モード（`needle` / `plate` / `octa` / `symphony`）に CT 段階連動の有限上限を設定（Pre-CT1 では `symphony <= 1.25x`, `needle <= 1.5x`）。
3. **クリック威力の CT 上限連動** (`logic/calc_logic.js` `getClickPowerLog()`):
   - クリック／自動クリック経由のソフトキャップ突き抜けを遮断。

### ② 検証結果
- **一括回帰テスト (`node scratch/run_all_tests.js`)**: **21 / 21 スイート 100% PASS（0 failed）**
  - 新設 `scratch/test_v01612_idle_and_ct_caps.js`: **12 / 12 PASS**（結晶化 5 回・`HE = 1e9`・72 時間放置で `e2,804.9`、直後の錆転生後も `e2,803.1` に収束）。
- **バックアップ**: `back_ups/20261228_v01612_ct_idle_caps/`


---

## 7. IC 6〜10 Lv.6〜8 の目標再設計・報酬実装・UI記載（内部バージョン `0.1.6.13`）

結晶化後スケールに合わせて IC 6〜10 Lv.6〜8 の目標を Phase 7〜9 段階へ見直し、報酬ロジックと挑戦カードの UI 記載を実装・検証完了しました（キャッシュバスト `?v=20261228j`）。

- **目標 (`goalLogs` Lv.6 / 7 / 8)**:
  - IC 6: `e1,200 / e3,500 / e12,000`
  - IC 7: `e1,500 / e4,500 / e15,000`
  - IC 8: `e1,800 / e5,000 / e18,000`
  - IC 9: `e1,600 / e4,800 / e16,000`
  - IC 10: `e1,000 / e3,000 / e10,000`
- **報酬ロジック ＆ UI 記載**:
  - IC 6: IP 獲得 `×100 / ×1e4 / ×1e6`
  - IC 7: 全次元生産 `×1e5 / ×1e10 / ×1e20`
  - IC 8: 供犠倍率 `×1e4 / ×1e8 / ×1e15`
  - IC 9: 第 8 次元生産 `×1e6 / ×1e12 / ×1e25`
  - IC 10: 結晶化 CP 獲得 `+25% / +60% / +120%`
- **検証**: 全 21 スイート回帰テスト 100% PASS（`test_v017_final_content.js` 25/25 PASS、`test_step3` / `test_step4` / `test_v01612` 全 PASS）。バックアップ: `back_ups/20261228_v01613_ic6_10_rewards/`。


---

## 8. 全 CT 段階共通・滑らかソフトキャップ化 ＆ CM8 展示スロット修正（内部バージョン `0.1.6.14`）

Pre-CT1〜CT4 すべての段階で発生していた `getRustSoftcapLimit` 付近の垂直壁ドン・過度な RPS 急落（例: `2.32e2,802` 保有時に `1.01e2,800/s` へ張り付く現象）を解消し、CM8 展示スロット重複も修正しました（キャッシュバスト `?v=20261228k`）。

- **C1 連続・単調増加ソフトキャップ `Calc.applySmoothRustSoftcap()` 新設** (`logic/calc_logic.js`):
  - `getEffectiveRawRustRateLog()` / `calculateOfflineProgress()` / `getClickPowerLog()` の 3 箇所を単一関数へ統一。
  - `curP` 依存の急落（`factor = 1/(1 + delta*100)`）を撤廃し、`limit * 0.80` から滑らかに漸近圧縮することで、全 5 CT 段階（Pre-CT1: `2240→2877` / CT1: `6080→7787` / CT2: `36000→46040` / CT3: `96000→122751` / CT4: `0.80*L→1.035*L`）で垂直壁ドンと RPS 急落を根絶。
- **CM8 展示スロット修正** (`logic/crystallization_logic.js`): `Math.max(slots, 3)` → `slots += 1`（Study 1 + CM6 + CM8 = 4 枠）。
- **検証**: 一括回帰テスト `node scratch/run_all_tests.js` **21 / 21 スイート 100% PASS**（`test_v01612_idle_and_ct_caps.js` 18/18 PASS）。バックアップ: `back_ups/20261228_v01614_smooth_softcap/`。

---

## v0.1.6.15 (2026-12-28) — BIボタン視認性改善 & CT中クリック正規換算

- **Break Infinity (BI) ボタンの表示条件改善** (`ui/ui_templates.js`):
  - 従来は `IP >= biCostLog` になるまで `#break-infinity-btn` が `display: none` のまま隠れており、IM50到達前にBIの存在や必要コスト（`1.00e6 ∞錆` / IM50達成で `5.00e5 ∞錆`）を把握できなかった。
  - 無限到達後（`infinityCount >= 1 || totalInfinityCount >= 1 || isInfinityBroken || IP >= 1`）からボタンを常時表示し、コスト未達時は disabled 状態で必要コストを明示するよう改善（無限到達前は引き続き非表示）。
- **結晶化の試練 (CT) 中の手動クリック・自動クリック正規換算** (`logic/game_logic.js`, `ui/ui_manager.js`):
  - 従来はクリック獲得分を `state.pointsLog` に直接加算していたため、次ティックの `Calc.applyTrialLogCompression(state.trialRawPointsLog, state.activeCrystalTrial)` による上書きで消失していた。
  - 共通ヘルパー `gameLogic.applyRustGain(gainLog)` を新設し、手動クリック（`ui/ui_manager.js`）および自動クリック（`logic/game_logic.js` `produce()`）の双方を経由させることで、CT中は `state.trialRawPointsLog` へ累積→対数圧縮を適用するよう統一。
  - CT1〜CT4 シミュレーションにより、クリック換算込みでも装備不足でのチーズクリアは不可（CT1 `e215/e350`, CT2 `e448/e700`, CT3 `e970/e1400`, CT4 `e1388/e2200`）かつ適正装備で正常クリアできることを確認。
- **キャッシュバスト・バージョン更新**: `0.1.6.15` / `?v=20261228l`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261228_v01615_bi_and_ct_click/`
- **回帰テスト**: 全 21/21 スイート PASS（`test_phaseA_p0_audit_fixes.js` C8 46/46 PASS、`test_v01612_idle_and_ct_caps.js` 21/21 PASS）。

---

## v0.1.6.16 (2026-12-28) — CT残高巻き戻り修正・CT中RPS/クリック圧縮表示・自動サージ195%修正

- **結晶化試練 (CT) 中の残高巻き戻り修正（独立監査 #1・高）** (`logic/calc_logic.js`, `logic/game_logic.js`, `logic/challenge_logic.js`):
  - `Calc.invertTrialLogCompression(compressedLog, trialId)` と `Calc.syncTrialRawPoints()` を新設。
  - 購入処理（`Shop.buyDimension`, `Shop.buyTick`, `Shop.buyUpgrade`）およびリセット処理（`Challenge.applyReset`）で `state.pointsLog` を更新した直後に `state.trialRawPointsLog` を厳密逆関数で同期するよう修正。
  - CT1で所持錆11からT1(10)購入→+1クリックで正しく `2`（旧 `12`）となり、転生リセット後もリセット前蓄積が復活しないことを検証。
- **CT中のRPS `0.00` 化・オートクリック表示乖離の修正** (`logic/calc_logic.js`, `ui/ui_templates.js`):
  - `Calc.getTrialCompressedRateLog(rawRateLog, trialId)` を新設。`rawP - rawRateLog > 8` の領域では解析微分 `f(rawP) + log10(f'(rawP)) + (r - rawP)` を用いることで、`float64` 桁落ちによる `RPS: 0.00` 化を防止。
  - ヘッダーの `(+クリック: .../s)` も CT 中は `getTrialCompressedRateLog` を通して圧縮表示に統一し、保有錆（例 `e211`）と一致する実効レート（例 `e209.8/s`）を表示するよう修正。
- **自動サージ 195% の緩やかな溶解時の未発動修正（独立監査 #2・中）** (`logic/crystallization_logic.js`):
  - `autoSurgeEnabled && autoSurgeThreshold > 150` かつ結晶質量に空きがある間は、150%自発核生成を一時抑制して目標過飽和度（195%）まで蓄積できるように修正。
  - 粗結晶100・0.1秒刻み60秒シミュレーションで自動サージ195%が正常発動（4回発動）することを検証。
- **キャッシュバスト・バージョン更新**: `0.1.6.16` / `?v=20261228m`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261228_v01616_ct_sync_and_autosurge/`
- **回帰テスト**: 全 21/21 スイート PASS（`test_v01612_idle_and_ct_caps.js` 26/26 PASS）。
- **`debug.timeWarp()` の連続放置サブステップ化** (`core/debug_manager.js`):
  - オートクランチが発生しない連続放置中（`crunchesInProbe === 0`）に `produce()` をスキップしてIPのみ加算していた問題を解消し、サブステップで `stepOnce()` を実走するよう修正（実放置・倍速とT8→T1次元連鎖・滑らかソフトキャップ・パッシブIP/PPが完全一致）。

---

## v0.1.6.18 (2026-12-28) — 初見＋古参セーブ移行 独立監査フル改修（Critical 3 / High 9 / Medium 7）

- **Critical 3件の完全解消**:
  1. **CT2/CT3/CT4 結晶化直後ソフトロック解消** (`ui/ui_templates.js`): `infinityCount === 0` でも試練中に購入可能な上位次元を表示し、凍結次元ボタンは `disabled` + `❄️ 試練凍結` 表記へ統一。
  2. **結晶質量上限到達時の溶質・粗結晶サイレント消滅防止** (`logic/crystallization_logic.js`, `logic/calc_logic.js`): ライブ／オフライン双方の自発核生成で実析出量 `deposited > 0` の分だけ溶質を消費し、オフライン溶解も `maxSolute` 空き枠で制限。
  3. **`deepRestore` の `historyLog` 破壊＆`trialRawPointsLog: null` 誤変換修正** (`core/state_manager.js`, `core/state_migrations.js`): `historyLog` を `Decimal` 変換対象から除外し、`trialRawPointsLog: null` を保持。破損済み `historyLog` の自動修復も追加。
- **High ロジック・移行安全性（4件）**:
  - **古参 `e10,000` 結晶化前セーブの `getInfGainLog()` 暴走抑制** (`logic/calc_logic.js`): `R <= 924.75` は100%維持しつつ、超過分へべき乗ソフトキャップを適用（`e295 IP` → `e31.6 IP`）。
  - **CT中のオートクランチ一時停止** (`logic/autobuyer_logic.js`): `!state.activeCrystalTrial` ガードを追加し `e308` 無限ループを防止。
  - **CM1/2/3/5/7 獲得周の1周遅延解消** (`logic/crystallization_logic.js`): `applyCrystallizationReset` でカウント加算直後に `checkCrystalMilestones()` を実行。
  - **`importSave` の前セッションリーク防止＆`crystalMassCap` デフォルト `200.0` 統一** (`core/state_manager.js`, `core/state_migrations.js`)、`startTrial`/`exitTrial` のIM適用順序・環境復元。
- **High / Medium UI・誘導・ガイド整合性**:
  - **結晶研磨粉末のギャラリー消費ボタン実装** (`logic/crystallization_logic.js`, `ui/ui_crystallization.js`): `Action.polishSculptureWithPowder(id)` と `✨ 粉末研磨 (+100%XP)` ボタンを追加し、ガイド・ヘルプ14へパッシブ補正と併せて明記。
  - **CT進行バーの常時更新** (`ui/ui_manager.js`)、**`getNextGoalInfo` のCT最優先・`pre_cnt_250`順序・BI案内・CM `trialReq` 99%上限** (`logic/calc_logic.js`, `data/database.js`)。
  - **Study 3 / Study 83 のリアクター HTML スライダー可動域動的拡張**、**熱トポタキシ警告バナーの `topotaxyEnabled` 連動**、**CP獲得量表示の `Math.floor()` 統一**、**IC3/IC4 Lv.6〜8 報酬文言修正**、**CTカード `最大結晶質量Cap` 修正**、**OR前提研究エラー判定修正**、**`bi_rust_upg_1..4` のBC後常時表示**、**相別上限配分ボタン（100%/50%/34%）表記統一**。
- **新規回帰テスト**: `scratch/test_v01618_audit_remediation.js`（18/18 PASS）を `scratch/run_all_tests.js` へ登録し、全 **22/22 スイート PASS** を確認。
- **キャッシュバスト・バージョン更新**: `0.1.6.18` / `?v=20261228o`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261228_v01618_full_audit_fixes/`

---

## v0.1.6.19 (2026-12-28) — 高速処理チューニング（20Hzロジック・高速BC即時購入・オフライン軽量化）

- **メインロジックループの 50ms（20Hz）化 & UI 100ms スロットリング維持** (`main.js`):
  - 実測で1ティック合計 0.27ms と CPU 余裕が大きいため、メインループを `100ms` → `50ms`（20Hz）へ引き上げ、CM4（`0ms`）や `50ms` 自動購入の応答速度を2倍化。
  - DOM 描画（`uiManager.update`）は `uiUpdateAccumulator >= 0.095` で 100ms 毎（10Hz）のスロットリングを維持し描画負荷を据え置き。
  - 高速BC検知（`crunchSpeedStatus`）を1秒ローリングウィンドウ（3 BC/秒以上）へ改善し、通常1倍速でも正常作動するよう修正。
- **自動BC・自動転生直後の即時購入（1ティック空費解消）** (`logic/autobuyer_logic.js`):
  - `Auto.buyPostResetBasics(buyQuantity, now)` を新設し、自動BC・自動転生直後に新周の初期錆で次元・Tickを即時購入（`reward === 'max' || hasCM4`）。高速BC上限を 5 BC/秒 → 最大 20 BC/秒（4倍）へ向上。
- **オフライン高速処理の `checkMilestones()` 間引き & 高倍速サブステップ拡張** (`main.js`):
  - オフライン高速ループ（`ticksPerFrame = 50` @ 20Hz = 1,000 ticks/秒）では `checkMilestones()` を10ティック毎＋終了時に間引き。
  - `debugSpeed > 1` 時のサブステップ上限を `12` → `32` へ拡張し、高倍速時の自動購入・高速BC追随精度を改善。
- **キャッシュバスト・バージョン更新**: `0.1.6.19` / `?v=20261228p`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261228_v01619_highspeed_loop/`
- **回帰テスト**: 全 **22/22 スイート PASS**（`test_v01618_audit_remediation.js` 20/20 PASS、`test_stats_and_news_tracking.js` 12/12 PASS）。

---

## v0.1.6.20 (2026-12-29) — 温浴熟成の稼働条件修正・アカガネイト生成ロジック改修・CTクリア環境復元

- **温浴熟成（Ostwald Ripening）のアカガネイト有無判定 & 上限遵守** (`logic/crystallization_logic.js`, `ui/ui_crystallization.js`):
  - `Calc.isRipeningActive()` に `akaganeite > 0.001` 条件を追加し、アカガネイト `0g` 時の誤稼働表示を解消。
  - UI に「⏸️ 待機中 (アカガネイトなし)」表示を追加し、熟成転移の加算も `crystalMassCap` 上限を遵守するようガード。
- **アカガネイト生成ロジック改修** (`logic/crystallization_logic.js`):
  - 通常成長（`tickCrystallization`）で `rawCrystallon === 0` でも自然析出から発生し `remainingCap` を遵守するよう修正。
  - 自発核生成（`depositSpontaneousNucleationMass`）および結晶サージ（`triggerCrystalSurge`）でも、酸性・好気環境（`fitAkaganeite > 0.05`）時のみ析出量の一部（最大35%、窒素脱気で80%抑制）がアカガネイトとして副生するよう追加（通常の針・板・八の最適環境では `0g` 維持）。
- **CTクリア時のリアクター環境復元 & `crystalMassCap` フォールバック `200.0` 統一** (`logic/crystallization_logic.js`, `ui/ui_crystallization.js`)。
- **キャッシュバスト・バージョン更新**: `0.1.6.20` / `?v=20261228q`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261229_v01620_ripening_akaganeite/`
- **回帰テスト**: 全 **22/22 スイート PASS**（`test_v01618_audit_remediation.js` 24/24 PASS）。

---

## v0.1.6.21 (2026-12-29) — CM5（無限試練の自動突破 I）で常にBI維持

- **CM5 (`cryst_mile_5`) 常時 Break Infinity 維持** (`logic/crystallization_logic.js`, `logic/challenge_logic.js`, `data/database.js`):
  - CM5 所持時は結晶化リセット後・永久化リセット後・既存セーブ読込後を含め常に `state.isInfinityBroken = true` を維持するよう実装。
  - CM5 の説明文およびヘルプ #15（`help_cryst_6`）へ「常に無限限界突破(BI)状態を維持」を明記。
- **キャッシュバスト・バージョン更新**: `0.1.6.21` / `?v=20261228r`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261229_v01621_cm5_always_bi/`
- **回帰テスト**: `test_v01618_audit_remediation.js` 26/26 PASS、バージョン・関連スイート全 PASS。

---

## v0.1.6.22 (2026-12-29) — Netlify旧サイト→GitHub Pages 1クリック自動引継ぎ & 本番送信ガード

- **URL フラグメント (`#import=...`) による自動セーブ引継ぎ** (`core/state_manager.js`, `main.js`):
  - `stateManager.handleHashImport()` を新設し、起動時に `location.hash` の `#import=` を自動検出。
  - 取得直後に `history.replaceState` で URL ハッシュを除去（リロード再インポート防止）。移行先に既存セーブがある場合は確認ダイアログで誤上書きを防止。
- **Netlify 旧サイト用ブリッジスクリプト** (`core/netlify_migration_bridge.js`, `index.html`):
  - `mmm2025.netlify.app` 上でのみ作動（GitHub Pages / localhost / file: では完全無動作）。
  - `?legacy=1` 付きなら旧版をそのまま起動、セーブ無しなら即 `https://rvell377.github.io/rvell377-sabitaro/` へリダイレクト、セーブ有りなら **1クリック自動引継ぎ画面**（＋手動コピー＋`?legacy=1` リンク）を表示。
- **本番環境での `localhost:3000` 送信ガード** (`core/report_manager.js`): `localhost` / `127.0.0.1` / `file:` 以外では `fetch('http://localhost:3000/report')` をスキップ。
- **親サイト導線更新** (`C:\wanwan\mmm-website\wakatuya.html`): ボタン表記を「旧版データ引継ぎ / 旧版を開く」へ更新、コピーライト `2025-2026`。
- **キャッシュバスト・バージョン更新**: `0.1.6.22` / `?v=20261228s`（公開表記は 12/30 公開まで `v0.1.6` 維持）。
- **バックアップ**: `back_ups/20261229_v01622_hash_migration/`
- **回帰テスト**: `test_v01618_audit_remediation.js` 30/30 PASS、関連全スイート PASS。

---

## v0.1.6.23 (2026-12-30) — 公開前最終仕上げ7点 & v0.1.7 正式説明・更新履歴刷新

- **最終多角チェック仕上げ（Medium 4 / Low 3）**:
  1. `logic/challenge_logic.js`: オフライン高速処理中の自動リセットで実時刻 `state.lastUpdate` が仮想時刻へ上書きされないようガード。
  2. `logic/crystallization_logic.js`: CM8 所持時の結晶化リセットで IC5〜8 を `Calc.getChallengeMaxLevel(chObj)`（Lv.8）へ復元するよう修正。
  3. `ui/ui_manager.js`: 常時監視サイドバーの `クリック: +.../s` にも CT 圧縮レート（`Calc.getTrialCompressedRateLog`）を適用。
  4. `core/state_manager.js`: `importSave()` 成功時に `stateManager.isFreshSave = false` を設定し、Netlify 引継ぎ勢にも v0.1.7 アップデート案内モーダルが表示されるよう修正。
  5. `ui/ui_crystallization.js`: 粉末研磨ボタン単位を `g` → `個` へ統一、未実装研究メッセージを `v0.2.0以降` へ修正。
  6. `index.html`: ポータル戻るリンクを `../index.html` → `https://mmm2025.netlify.app/` へ変更（GitHub Pages 404防止）。
  7. `logic/calc_logic.js`: オフライン CT サマリーの増加量差分（`subLog`）およびオフライン温浴熟成の上限ガード・`reactorEverRipened = true` 同期。
- **v0.1.7 正式公開用テキストの刷新** (`data/database.js`, `index.html`):
  - 更新履歴 `v0.1.7` の日付を `2026/12/30` へ更新し、最新実装内容（自動サージ 100/145/195%・相別上限配分・粉末研磨・IC 6〜10 Lv.6〜8・新実績24種・BGM 11曲・20Hz高速処理・CM5常時BI・Netlify 1クリック引継ぎ等）へ全面刷新。大型アップデートモーダルも同期。
- **キャッシュバスト・バージョン更新**: `0.1.6.23` / `?v=20261230a`（公開昇格 `0.1.7.00` 直前の最終候補ビルド）。
- **バックアップ**: `back_ups/20261230_v01623_final_polish/`
- **回帰テスト**: 全 **22/22 スイート PASS**（`test_step2_cm_rebalance.js` 89/89 PASS）。

---

## v0.1.7.00 (2026-12-30) — 🎉 一般公開リリース（錆の結晶化 正式開幕！）

- **正式バージョン昇格**: `CURRENT_VERSION = "0.1.7.00"`（公開表記 **`v0.1.7`**、キャッシュバスト `?v=20261230b`）。
- **回帰テスト**: 全 **22/22 スイート PASS（0 failed）**。
- **公開先**:
  - 本番 GitHub Pages: `https://rvell377.github.io/rvell377-sabitaro/`（`prod main` プッシュ）
  - テスト GitHub Pages: `https://rvell377.github.io/sabitaro-test/`（`origin main` プッシュ）
  - Netlify 手動公開用クリーンフォルダ: `C:\wanwan\mmm-website-netlify-deploy-20261230\`（不要バックアップ・`.git` 等を完全除外し、`netlify_migration_bridge.js` による1クリック自動引継ぎ＋`?legacy=1` 旧版直起動を同梱）
- **バックアップ**: `back_ups/20261230_v01700_public_release/`

### 本番配信 最終疎通確認（2026-12-30 02:30 JST）
- ✅ `https://rvell377.github.io/rvell377-sabitaro/core/state_manager.js` → HTTP 200 (`CURRENT_VERSION = "0.1.7.00"`, コミット `8433f44`)
- ✅ `https://mmm2025.netlify.app/wakatuya.html` → HTTP 200（「旧版データ引継ぎ / 旧版を開く」導線反映済み）
- ✅ `https://mmm2025.netlify.app/sabitaro_v011/core/netlify_migration_bridge.js` → HTTP 200（`LEGACY_HOST = 'mmm2025.netlify.app'`・1クリック `#import=` 引継ぎ＋`?legacy=1` 旧版起動稼働確認）
- 全22回帰テスト PASS・本番／Netlify 双方の公開同期完了。
