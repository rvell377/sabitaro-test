# 超次元・錆太郎 包括的独立監査レポート (2026/12/28)

本レポートは、「超次元・錆び落とし職人・錆太郎 (`sabitaro_v011` / 内部 `0.1.6.09`, UI表記 `v0.1.7`)」に対し、**3つの独立した専門監査エージェント**（①仕様・コンテンツ監査、②数式・バランス・セーブ互換監査、③実機UX・ランタイム監査）が本番コードを一切改変せず（Read-Only）に実施した包括監査の統合結果です。

---

## 1. エグゼクティブ・サマリー（総合判定）

| 監査領域 | 判定 | サマリー |
| :--- | :---: | :--- |
| **ランタイム安定性・UI基盤** | **良好 (PASS)** | 全16タブ × 4 UIモード（PC Classic/Horizontal/Modern + Mobile 375px）で `console.error: 0`、HTTP 404: `0`、`NaN/undefined/ERR: 0`、横はみ出し `0/64`、回帰テスト `10/10` PASS、セーブ移行 `15/16` PASS。 |
| **数式・ゲーム進行バランス** | **要修正 (FAIL)** | **CT3/CT4 が理論上クリア不能**、`getInfGainLog` に **`-7.61 log10` のIP獲得崖**、**オフライン進行によるCT圧縮バイパス＆2重取り**など、進行根幹に関わる数学的欠陥を検出。 |
| **仕様・コンテンツ整合性** | **要修正 (FAIL)** | **Study 99 のツリー全スキップ（シーケンスブレイク）**、**未実装アップグレード8件**、**取得不能実績2件・誤爆1件**、**初見チュートリアル転生閾値矛盾 (`1e12` vs `1e20`)**、**IM50割引のUIブロック**、**ヘルプ/変更履歴の旧仕様残留・生LaTeX露出**を検出。 |

> **総合所見**: 描画・モバイルUI・セーブ暗号化・基本ループの安定性は非常に高水準に達しています。一方で、急速な拡張と複数回のバランス調整を経た結果、**「仕様書・説明文と実コードの乖離」**および**「試練・IP獲得・オフライン進行の数式エッジケース」**が蓄積しており、本番公開前に以下の Critical / Major 項目を計画的に解消することを強く推奨します。

---

## 2. 🔴 CRITICAL（進行不能・シーケンスブレイク・数式破綻・詐欺購入）

### C1. 結晶化の試練 CT3 (`e1400`)・CT4 (`e2200`) が数学的にクリア不可能（CT1 も過剰圧縮）
- **箇所**: `logic/calc_logic.js:879-917` (`applyTrialLogCompression`), `logic/calc_logic.js:1100-1114` (`getRustSoftcapLimit`)
- **証明**:
  - `applyTrialLogCompression` の平方根圧縮では、CT3 (`e1400`) 達成に `raw >= e539,332`、CT4 (`e2200`) 達成に `raw >= e2,287,099` が必要。
  - しかし `getRustSoftcapLimit()` は **`50,000` にハードキャップ** されているため、生産力が無限大でも CT3 は最大 **`~e887.7`**、CT4 は最大 **`~e909.0`** しか到達できない。
  - CT1 (`e350`) も `raw >= e28,601` を要し、Run 3 時点のソフトキャップ上限（`17,500`）および標準育成（`raw e1,786` → 圧縮 `e220.8`）では達成不能。
  - ※既存 `test_step4_scale_audit.js` は `state.trialLevels = {1:1, 2:1, 3:1}` をモックしていたため未検出だった。

### C2. `getInfGainLog()` の非単調な IP 獲得崖（`-7.61 log10` / 約4,080万倍の激減）
- **箇所**: `logic/calc_logic.js:488-496`
- **現象**: `crystCount === 0`・Post-BI において、`excessR ∈ [0, 60]` のブレンド式が `rawBonus` を圧縮するため、**`R = 308.25` で IP獲得 `10^11.68` なのに、`R = 368.25` まで伸ばすと `10^4.07` へ暴落**（`R ≈ 620` まで回復しない）。結果として `e308.25` 即クランチの方が遥かに稼げる逆転現象が発生。

### C3. オフライン進行による結晶化の試練（CT1/CT3/CT4）圧縮バイパス・即クリア脆弱性
- **箇所**: `logic/calc_logic.js:1165-1196` (`calculateOfflineProgress`)
- **現象**: `activeCrystalTrial` や `applyTrialLogCompression` を考慮せず `rustGainLog` を直接 `pointsLog` に加算するため、CT1/CT3/CT4 突入後にタブを閉じるだけで圧縮を無視して即座に目標突破できる（実測: CT1 `e100` → 1時間オフラインで `e507.82`）。

### C4. 結晶格子ツリー最終ノード Study 99 のシーケンスブレイク
- **箇所**: `data/database.js:1406`, `logic/crystallization_logic.js:686-690`
- **現象**: `buyStudy()` が `study.req.some(...)`（OR判定）であるにもかかわらず、Study 99 (`超次元特異点`) に SVG ループバック描画用の `1` が `req: [91, 92, 1]` として入っている。Study 1（1 CP）購入後、Study 2〜92 を完全スキップして Study 99 および 101〜112 へ直行可能。

### C5. 効果が未実装（死蔵・フェイク購入）のアップグレード 8件
- **通常強化**: `click_combo`（`database.js:126`）, `invest_re`（`134`）, `auto_refine`（`140`）— いずれもロジック参照 0 件（なお `speed_polish` は説明「生産アップ」に対し実際はクリック威力加算）。
- **永久強化**: `et_mult1`（`229`）, `dim_ext`（`234`）, `sac_god`（`237`）, `et_bulk`（`239`）, `et_cat`（`240`）— 参照 0 件。逆に `challenge_logic.js` 3箇所が未定義ID `et_keep_pp` を参照。

### C6. 達成不能実績 2件・誤爆実績 1件・効果未実装実績 2件
- **`ach_77`（達成不能）**: `elapsed < 1000ms` 自動転生10連続を要求するが、`autobuyer_logic.js:217` に `1000ms` ハードガードがあるため100%取得不可。
- **`ch_overkill`（達成不能）**: 存在しない `ch.goal`（正しくは `goalLogs`）を参照して `NaN` になる。
- **`reach_e1e500`（誤爆）**: 説明は `ee500` だが実装が `pointsLog >= 500`（ただの `e500`）で恒久100倍バフが早期解放される。
- **`ach_89`（効果0%）**・**`ach_ic_downshift`（効果未適用）**。

### C7. 見習いチュートリアル＆ヘルプの転生閾値 4重矛盾（`e12` vs `e20` vs `e25`）
- **箇所**: `logic/calc_logic.js:419`（実コード `e20`）, `ui/ui_manager.js:2474-2485`（チュートリアル Step 5 `e12`）, `data/database.js:1197`（ヘルプ#2 `e12`）, `main.js:141`（`e25` `alert`）, `PROGRESSION_PACING_SPEC.md:30`（`e25`）
- **実機影響**: 新規プレイヤーが `1e12` 到達時点で「転生準備完了！錆転生を行って！」と案内されるが、`#prestige-btn` は `1e20` まで **`display: none`** のままで初見プレイヤーが混乱・詰まる。

### C8. IM50（Break Infinity 50%割引 `5e5 IP`）が UI ハードコードにより使用不可
- **箇所**: `logic/game_logic.js:43-46`, `ui/ui_templates.js:654-656`
- **現象**: ロジックは `5.00e5 IP` で解禁可能だが、UI が `>= 6`（`1.00e6`）をハードコードしているため割引購入できない。

---

## 3. 🟠 MAJOR（仕様・説明矛盾、機能欠陥、UX・バランス問題）

1. **オフライン進行の2重取り & 時間上限なし (`core/state_manager.js:480-485`, `main.js:31-33, 199-209`)**: 60秒超の復帰時、`storedOfflineTime` 加算と即時 `calculateOfflineProgress(gap)`（上限なし）が両方走る。
2. **`Shop.buyTick()` の IC5 割引適用漏れ (`logic/game_logic.js:163-167`)**: プレビュー計算には IC5 割引が入るが購入後の `tickCostLog` 更新に抜けており、150回購入でコストが `+52.5 log10` 過剰高騰する。
3. **IC と CT の同時稼働リーク (`crystallization_logic.js:735`, `challenge_logic.js:354`)**: IC 稼働中に CT 開始すると両方が同時にアクティブになる。
4. **CT 制約のバイパス＆環境設定バグ**:
   - `autobuyer_logic.js:206` が `Calc.hasInfinityMilestone` を使わず直接 `.includes('inf_mile_10')` するため CT3/CT4 で IM10 が無効化されない（`inf_mile_1/4/50` も同様の直接参照あり）。
   - `crystallization_logic.js:521` で CT2 オストワルド熟成時の `calcPh` が `7.0` になっている（他は `1.0`）。
   - `startTrial` (`750-756`) が存在しない `state.tempSetting/phSetting/humSetting` に書き込んでいる。
5. **IC 3・4・9・10 の到達不能問題**: 結晶化前ソフトキャップとは無関係に（ピークが `e308` 未満）、IC3 Lv.6〜8・IC4 Lv.5〜8・IC9 Lv.5・IC10 Lv.5 が現行バランスで未到達。また `calc_logic.js:360`（Next Goal）が IC 6–10 の `maxLevel: 5` を無視して Lv.6 を案内し続け、`calc_logic.js:270` が存在しない `craftedSculptures` を参照して彫刻目標で永久停止する。
6. **セーブ書き出しの未捕捉 Promise 例外 (`ui/ui_manager.js:2941`)**: `navigator.clipboard.writeText(code)` に `.catch()` がなく、クリップボード権限拒否環境（iframe / 非HTTPS等）で `NotAllowedError` となりセーブコードを受け取れない（英語 `alert("Copied")` / `prompt("Code:")` 混在）。
7. **ヘルプ・チュートリアル・変更履歴の旧仕様残留 & 生 LaTeX / 生 Markdown 露出**:
   - ヘルプ#10・結晶化チュートリアルP2・変更履歴が「ブレーキ完全撤廃・無限研磨」や旧 CM1〜10 仕様のまま。
   - `index.html:306-307, 1165` および `database.js` ヘルプに未レンダリングの生 LaTeX（`$\sigma$`, `$(1 + (\sigma/100)^{1.8} \times 0.75)$`）と生 Markdown（`**...**`, `` `sbt2_` ``）がそのまま表示。
   - ヘルプに「結晶格子ツリー」「結晶化の試練」「Standard表記」「彫刻D&D」「結晶化前の壁（IP蓄積で上限拡張）」の解説がない。
8. **Eternity 条件 3重矛盾 & バージョン表記分裂**:
   - Eternity 条件が コード `e100 IP` / ヘルプ `1.79e308 IP` / ロードマップ `e924.75 IP` で不一致。
   - `CURRENT_VERSION = "0.1.6.09"`（公開 `v0.1.6`）に対し `index.html`・変更履歴は `v0.1.7` を名乗っている。
9. **個別アップグレード・研究の説明と実装の乖離**: `bi_rust_upg_2`（全次元にも適用）、`bi_rust_upg_4`（`+10` でなく `10^10` 倍）、`pre_boost`（5倍表記→実装2倍）、`rust_chain_2`（100個毎1.5倍表記→実装1000個毎1.2倍）、`inf_mile_7`（+10%表記→2乗）、`inf_keep_2`（半分維持表記→自身のみ）、Study 61/105（全体Capに乗算）、Study 107/108（固定1.2倍）、Study 112（自動溶解で0gになりやすい現在 `rawCrystallon` 参照）。

---

## 4. 🟡 MINOR（細部バグ・UX 磨き込み）

1. **リアクター曝気表示の二重 `%`**: `index.html:351` と `ui_crystallization.js:83` の重複により `+60% (好気酸化) %` と表示される。
2. **初回起動時のポップアップ重複**: 新規セーブで `#major-update-popup-modal` と `#tutorial-guide-container` が同時表示される。
3. **モバイル挑戦タブの 44px 未満ボタン**: `#handle-ch-1..10`（「挑戦開始」）が `28px` 高（他15タブはすべて 44px 以上で合格）。
4. **質量上限でのサージ空打ち**: `remainingCap === 0` でも `#btn-trigger-surge` が有効で、押すと溶質100%消費・獲得 `0g` になる。
5. **`validateSaveState` のバージョン検証が死蔵**: `loaded.version = CURRENT_VERSION` 代入後にチェックしているため欠損を検知しない。
6. **その他**: `buyDimension` の `t1_100` プレビュー不一致、`getTotalIPPerSecLog` の `ach_84` 漏れ、重複強化名（`研磨の極意`）、重複ステートフィールド（`totalCrystallizationCount` 等）、`アカガネイト` vs `アカガネアイト` 表記揺れ、ニュースの `v0.1.0` 残留、Study 1 と CM6 の展示枠重複（CM6 が無意味化）、モバイル版リアクター（5,310px）・ギャラリー（5,093px）の縦長スクロール密度。

---

## 5. テストカバレッジの穴（今後の自動化推奨）

現行 `scratch/run_all_tests.js`（10スイート・414アサーション）はすべて PASS しているが、以下の重要領域が未カバーであり、今回の Critical 欠陥を見逃す要因となった：
1. `Action.startTrial(1..4)` を実際に実行して CT1〜CT4 のクリア可能性を検証するテスト
2. `getInfGainLog()` の `R ∈ [308.25, 924.75]` における単調増加テスト
3. オフライン進行 vs オンライン進行の整合性・試練中オフライン保護テスト
4. IC 1〜10 クリア可能性の回帰スイート
5. 旧バージョンセーブ移行・`sbt3_`/`sbt2_` 往復テストの `run_all_tests.js` 組み込み

---

## 6. 推奨修正優先順位（ロードマップ案）

1. **最優先（P0・進行破綻の即時解消）**:
   - C1（CT1/CT3/CT4 圧縮式・ソフトキャップ見直し）
   - C2（`getInfGainLog` の非単調崖修正）
   - C3（オフライン進行への CT 圧縮適用＋2重取り解消）
   - C4（Study 99 `req` から `1` を分離しループバック専用プロパティ化）
   - C7（見習いチュートリアル・ヘルプの転生閾値を `e20` へ統一）
2. **高優先（P1・仕様整合＆UX改善）**:
   - C5/C6/C8（未実装強化8件・取得不能/誤爆実績・IM50 UI割引の修正）
   - Major 2〜7（`buyTick` IC5修正、IC/CT排他・IM無効化統一、Next Goal修正、セーブ書き出し `.catch()` フォールバック、ヘルプ最新化＆生LaTeX/Markdown除去）
3. **中優先（P2・バージョン統一＆磨き込み）**:
   - バージョン `0.1.7.00` 統一、Eternity 位置づけ整理、Minor 項目（二重 `%`、挑戦ボタン44px、サージ上限ガード等）、および上記5つの欠落テストスイート追加。
