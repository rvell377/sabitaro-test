# 超次元・錆太郎 多角的独立監査レポート (2026/12/28 第2回・最新コミット `5e5452b` 時点)

本レポートは、2026/12/28 の大規模修正・機能追加（コミット `2507318`〜`5e5452b`、内部 `0.1.6.10` / UI表記 `v0.1.7`）後の「超次元・錆び落とし職人・錆太郎 (`sabitaro_v011`)」に対し、**3つの独立した専門監査エージェント**（①数式・バランス・進行・セーブ互換監査、②仕様・コンテンツ・コード整合性監査、③実機UX・レイアウト・Headless Edge E2E監査）が本番コードを一切改変せず（Read-Only）に実施した多角的監査の統合結果です。

---

## 1. エグゼクティブ・サマリー（総合判定）

| 監査軸 | 判定 | サマリー |
| :--- | :---: | :--- |
| **③ 実機 UX・レイアウト・ランタイム E2E** | **PASS** | PC 3モード（Classic/Horizontal/Modern）× モバイル2解像度（375px/320px）× 全16タブ（計80画面）で `console.error: 0`、HTTP 404: `0`、横はみ出し `0`、ヘッダー重なり `0`、テキスト選択維持 PASS、自動BCちらつき `0px`、彫刻10種アートワーク・D&D・新聞モーダル・変身演出・長押しOFF・自動供犠・統計フィルタすべて PASS（軽微3件のみ）。 |
| **② 仕様・コンテンツ・コード整合性** | **WARN** | 前回監査の Critical 7/8 件および Major 大半の修正を確認。一方で **Eternity 未実装強化5件＋未定義 `et_keep_pp`** が未解消、新規に **`sc_gear` 無効化**・**`bi_rust_upg_4` 所持時の自動供犠停滞**・**結晶化後初回BC前の自動化ロック** を検出。 |
| **① 数式・バランス・進行・セーブ互換** | **FAIL** | JS構文 `20/20 PASS`、Pre-BC聖域・`getInfGainLog` 単調性・CT1〜4・セーブ往復 `sbt3_`/`sbt2_` は良好。一方で **`run_all_tests.js` が 13/18 PASS（5 FAIL）**。特に **`getDimMultLog` の `minL` クランプによる IC2/IC7/呪い無効化**、**Phase 9/10 スケール後退（`ee4` 未達）**、**Run 2〜6 ペーシング遅延**、**`timeWarp` 72h 回帰＆`'inf_upg'` バグ**、**Pre-Cryst リアクター操作3関数のバイパス**、**Eternity時のCM3保持漏れ** を検出。 |

> **総合所見**: UI・実機ランタイム品質（ちらつき根絶、モバイル表示、新機能群）は非常に高い水準で **PASS** しています。一方で、直近のバランス刷新（`4a1e338` 鉱物対数スケール・2〜20周目ソフトキャップ、`5e5452b` `minL` 下限・CM3保持）に伴う**数式・進行・自動化ロジックの副作用および回帰テスト5件の失敗**が発生しているため、次期正式化（`v0.1.7.00`）前に下記の Critical / Major 項目を解消することを推奨します。

---

## 2. テスト・検証マトリクス

- **JS構文チェック (`node -c`)**: **20 / 20 PASS**
- **一括回帰テスト (`node scratch/run_all_tests.js`)**: **13 / 18 PASS, 5 FAIL**
  - FAIL 内訳（実バグ・バランス回帰 3件）:
    1. `scratch/test_step3_pacing_validation.js` (14/23): Run 2〜5 が制限時間内に `e924.75` 未達、Run 6 が `15.95m`（目標 `1–10m` 超過）
    2. `scratch/test_step4_scale_audit.js` (40/43): Phase 9 `e7499.53`（`ee4` / `e8000` 未達）、Phase 10 `e49998.76`（`e50000` 未達）
    3. `scratch/test_sacrifice_and_timewarp.js` (41/43): 72h ワープ結果 `IP e12.05` (< `e15`), `Rust e293.19` (< `e600`)
  - FAIL 内訳（意図的仕様変更に伴う旧テスト陳腐化 2件）:
    4. `scratch/test_remaining_priority1_2_bugs.js` (52/55): 旧自動化アンロック/debugMode前提
    5. `scratch/test_phase3_pre_cryst_pacing.js` (43/45): 旧 `crystCount === 1` ソフトキャップ無適用前提
- **直近単独テスト 4スイート**: **4 / 4 PASS** (`test_six_playtest_bugs.js`, `test_cryst_clicks_auto_and_stats.js`, `test_ic_cooldown_and_gallery_fix.js`, `sim_cryst_curve_verify.js`)
- **Headless Edge E2E 実機監査**: **全80画面・全機能スイート PASS**（`console.error: 0`, `pageerror: 0`, `failedRequests: 0`, `overflow: 0`, `headerOverlap: 0`）

---

## 3. 🔴 CRITICAL（1件）

### C1. [前回未解消] Eternity 強化 5件が未実装（効果ゼロ）＋未定義 ID `et_keep_pp` の参照
- **箇所**: `data/database.js:229, 234, 237, 239, 240` (`et_mult1`, `dim_ext`, `sac_god`, `et_bulk`, `et_cat`), `logic/challenge_logic.js:139, 146, 226` (`et_keep_pp`)
- **内容**: これら5件はロジック参照ゼロで購入しても EP を消費するだけで効果なし。逆に `challenge_logic.js` が未定義の `et_keep_pp` を参照している（Eternity 層は v0.2.0 延期予定だが、現行版でも購入可能またはコード残留しているため、封印するか実装の整理が必要）。

---

## 4. 🟠 MAJOR（12件）

### 数式・進行・ロジック系（9件）
1. **`getDimMultLog()` の `minL` クランプが IC2 / IC7 / 呪いデバフを無効化** (`logic/calc_logic.js:909-921`)
   - `pointsLog ∈ (240, 308.25]` において `minL >= 0` で無条件クランプされるため、本来負の倍率（`-288 log10` 等）になるべき IC2 減衰・IC7 重力・彫刻呪いが `0.00`（`1x`）に引き戻される。
2. **Phase 9 / Phase 10 の終盤 Rust スケール後退（`ee4` 10,000桁未達）** (`logic/calc_logic.js:465-481, 896-906`)
   - `4a1e338` の鉱物対数スケール化により、Phase 9 が `e7499.53`（目標 `e8,000〜e50,000` / `ee4` 突破）、Phase 10 が `e49998.76`（目標 `e50,000〜e150,000`）と目標レンジを下回った。
3. **結晶化 Run 2〜6 の周回ペーシング遅延** (`logic/calc_logic.js:1218-1274`, `logic/crystallization_logic.js:986-993`)
   - `test_step3_pacing_validation.js` で Run 2〜5 が時間内に `e924.75` 未達、Run 6 が `15.95m`（目標 `1〜10m`）。`sim_cryst_curve_verify.js` でも Run 2 が `30.00h`（目標 `18〜26h` 超過）。
4. **彫刻 `sc_gear`（無限の錆歯車）が `'1'` / `'10'` / `'max'` モードで実質無効** (`logic/game_logic.js:85-109, 161-177`)
   - `getAffordable()` が先に `'1'` や `'10'` で上限キャップするため、直後の `2 * pMult` 倍増が `Math.min(aff, baseQty)` で打ち消される。
5. **`bi_rust_upg_4` 所持時に自動供犠が停滞** (`logic/game_logic.js:24`, `logic/autobuyer_logic.js:292`)
   - `Action.sacrifice()` は `0.22 * countLog` を設定するが、`autobuyer_logic.js:292` が係数 `0.2` をハードコードしているため、`countLog` が約 1.1 倍になるまで自動供犠が再発火しない。
6. **結晶化リセット後〜初回 BC までの自動化ロックアウト** (`logic/autobuyer_logic.js:21`, `ui/ui_manager.js:720-740`)
   - `infinityCount <= 0` で `runAutobuyers` が早期 return するため、CM3/CM5/CM7/CM8 で解放・ON 表示されているオートバイヤーが結晶化直後の初回 BC まで一切稼働しない。
7. **Pre-Crystallization リアクター操作 3関数が `pointsLog >= 924.75` でガードをバイパス** (`logic/crystallization_logic.js:1353-1356, 1396-1399, 1419-1422`)
   - `ventReactorPressure`, `toggleReactorRipening`, `imprintSeedBedrock` が `crystallizationCount === 0` でも `pointsLog >= 924.75` で実行成功してしまう。
8. **Eternity リセット時に CM3 の `state.upgrades` 保持が欠落** (`logic/challenge_logic.js:154`)
   - `prestige`/`infinity`/`crystallization` には `hasCM3` ガードがあるが、`eternity` だけ `state.upgrades = []` を無条件実行。
9. **`debug.timeWarp()` の `'inf_upg'` プレフィックス不一致＆72h ワープ回帰** (`core/debug_manager.js:1272, 1276, 1309, 1425-1435`)
   - `Calc.getUpgradeCostLog` が `'inf'` を期待するところへ `'inf_upg'` を渡しており IM4/Study 62 割引を無視。また 72h ワープ終了時の 30 秒回復で自動転生が無効なまま `Rust e293.19`・`IP e12.05` に留まる。

### 仕様・テキスト・バージョン整合系（3件）
10. **説明文と実装の乖離 2件**:
    - `speed_polish` (`data/database.js:122` vs `calc_logic.js:971`): 説明は「生産アップ」だが実装はクリック威力のみ。
    - `ach_76` (`data/database.js:419` vs `challenge_logic.js:56-61`): 説明は「PP消費アップグレードを買わず」だが実装は通常 Rust 強化4種を判定。
11. **結晶化チュートリアル＆変更履歴の旧仕様残留** (`index.html:1277, 1298-1300`, `data/database.js:1785, 1796, 1799`)
    - 「クリックブレーキ完全撤廃」「研磨度無限スケール」「旧 CM1〜5 マッピング」「結晶化条件に 308 IP / 100 EP」が残留。
12. **バージョン表記の分裂**:
    - ランタイム `0.1.6.10`（公開 `v0.1.6`）、UI/変更履歴/`PROGRESS.md` は `v0.1.7`、`agent/*`・`docs/README.md`・`BUG_REPORTS.md` は `0.1.6.09`、`PROGRESSION_PACING_SPEC.md` に初回転生 `e25` 残留。

---

## 5. 🟡 MINOR（11件）

1. **モバイルのタッチターゲット 44px 未満（5要素）**: `#stats` の `.stat-filter-btn` 4個（高さ `30px`）および `#automation-tab` のモード `<select>`（高さ `20px`）。
2. **`window.soundManager` の大文字/小文字ミス** (`logic/crystallization_logic.js:1381, 1424, 1507`): 正しくは `window.SoundManager` のため、サージ・排気・岩盤刻印の効果音が鳴らない。
3. **統計タブの関数名ミス＆分母過大** (`ui/ui_manager.js:2324, 2333`): `Calc.getCrystalMassCap()`（正しくは `getMaxCrystalMassCap()`）参照、および研究総数に v0.1.7 未解放24件を含む `54`（正しくは `30`）を使用。
4. **`getNextGoalInfo` が IC 6–10 Lv.5 達成後に IC 1–5 (Lv.6–8) をスキップ** (`logic/calc_logic.js:326-328`)。
5. **Modern モード `#dashboard-slot` の毎 tick `innerHTML` 再代入** (`ui/ui_manager.js:1753, 1823`): レイアウトシフト `0px`・選択保護済みだが、`textContent` 差分更新化で DOM 負荷をさらに削減可能。
6. **Pre-Cryst 時の Lattice / Trials サブタブ解禁基準のズレ** (`ui/ui_templates.js:832-837` は `pointsLog >= 924.75` でアンロック、リアクタースライダーは `crystallizationCount > 0` でロック)。
7. **旧回帰テスト 2スイートの陳腐化**: `test_remaining_priority1_2_bugs.js`, `test_phase3_pre_cryst_pacing.js`。
8. **`validateSaveState` のバージョン検証が死蔵** (`core/state_manager.js:467-470`: 代入後に検証)。
9. **Study 1 と CM6 の展示枠重複** (`logic/crystallization_logic.js:84-98`: `Math.max(slots, 2)`)。
10. **実績メタデータ小ミス**: `inf_500` の `visibilityCheck` 欠落、`all_auto_on` の英単語混入（`自動購入機 and 時間加速装置`）。
11. **表記・ロケール細部**: `debug_manager.js:539` の `アカガネアイト`、`ui_manager.js:3454` の `prompt("Code:")`、`debug_manager.js:1521` vs `1538` のシナリオプリセットトースト不一致（`1e5` vs `x2`）。

---

## 6. 推奨修正優先順位

1. **最優先（P0・ゲームプレイ破綻・回帰テスト修復）**:
   - `getDimMultLog` の `minL` クランプ条件修正（IC2/IC7/呪い保護）
   - Phase 9/10 鉱物スケール＆Run 2〜6 ペーシング再調整（`test_step3` / `test_step4` PASS 復帰）
   - `bi_rust_upg_4` 自動供犠係数同期、結晶化後オートバイヤーロックアウト解消、`sc_gear` 購入量計算修正
2. **高優先（P1・ガード統一＆デバッグ/仕様整合）**:
   - Pre-Cryst リアクター操作3関数の `crystallizationCount > 0` 統一、Eternity 時 CM3 保持、`timeWarp` `'inf'` プレフィックス＆回復ロジック修正
   - Eternity 未実装5件の扱い整理（v0.2.0 まで封印または実装）、`speed_polish`/`ach_76`/結晶化チュートリアル/変更履歴の文言整合
   - 陳腐化したテスト 2スイートの更新（`run_all_tests.js` **18/18 PASS** 回復）
3. **中優先（P2・磨き込み＆バージョン統一）**:
   - `window.SoundManager` タイポ修正、統計タブの Cap/研究分母修正、モバイル `.stat-filter-btn`/`<select>` の 44px 化、ユーザー最終確認後の `v0.1.7.00` 統一。
