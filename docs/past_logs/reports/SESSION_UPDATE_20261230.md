# 超次元・錆太郎 開発セッション更新レポート (2026/12/30)

本セッションでは、AI Agent 初期に作成された `agent/`・`docs/`・`.github/` の重複・陳腐化を解消するため、最新の実証研究（ETH Zurich 等 *Evaluating AGENTS.md*）および業界標準（`AGENTS.md` SSOT / Progressive Disclosure 4 層構造）に基づいて全面整理・最新化を実施しました。

---

## 1. 実施内容サマリー

### ① Layer 0 / Layer 1 の再編（SSOT 化・Progressive Disclosure 適用）
- **ルート `AGENTS.md` を新設（Layer 0 / 最小コア指示書）**:
  - 現行バージョン（公開 `v0.1.7` / 内部 `0.1.7.01`）、検証コマンド（`node -c`, `node scratch/run_all_tests.js`）、コードから推測できない固有境界条件（バックアップ・聖域保護・マイグレーション・2 系統バージョン・大規模作業の委譲）、タスク別 JIT リンク表のみを簡潔に集約。
- **`agent/AI_AGENT_GUIDELINES.md` を現代化（Layer 1 / オンデマンド運用ガイド）**:
  - Supermemory に記録されていた agy 用運用・監査ルール（大規模タスクの subagent 委譲による EOF 対策、subagent 5 分おき／バックグラウンド 20 分おきの定期監査、`docs/`＋Supermemory 二重記録）を正式統合。
  - 実ファイル構成（`logic/crystallization_logic.js`, `core/netlify_migration_bridge.js` 等）、実行ループ（20Hz ロジック / 10Hz UI）、モバイル UI 規約（`holdToConfirmReset` 尊重含む）、公開環境（本番/テスト GitHub Pages・Netlify 引継ぎブリッジ）、実機動作確認チェックリストを最新化。
- **`.github/copilot-instructions.md` を刷新**:
  - 2026/04（v0.1.1・単一 `main.js` 時代）の古い 275 行ガイドを廃止し、ルート `AGENTS.md` を参照する薄いラッパーへ軽量化。

### ② `docs/` のアーカイブ整理・重複解消（Layer 2 / Layer 3）
- **`docs/updating_now/` → `docs/past_logs/ver017/` へアーカイブ**:
  - 公開完了済みの v0.1.7 設計・計画書 9 ファイルを `docs/past_logs/ver017/` へ移動し、空になった `docs/updating_now/`（および macOS 隠しファイル `._*`）を削除。
- **旧エージェント資料・初期スクリプトを `docs/past_logs/legacy_agent_tools/` へアーカイブ**:
  - `agent/README.md`, `docs/AI_AGENT_GUIDELINES.md`, `docs/AGENT_GUIDELINES_JA.md`, `docs/gemini_system_prompt_ja.txt`, `docs/run_gemini_prompt.js`, `docs/run_gemini_prompt.py` を退避。
- **初期ドラフト退避**: `docs/ver0.2.0案.md` を `docs/past_logs/ver020_draft_20260615.md` へ移動し、現行ロードマップを `docs/ROADMAP_v0.2.0.md` に一本化。
- **完全重複ファイル 4 件の削除（SHA256 完全一致確認＆退避後）**:
  - `docs/past_logs/reports/QA_CURRENT_PROGRESSION_REPORT_20260617_copy.md`
  - `docs/past_logs/ver011/解決案_ee10以上の数値計算崩壊(ended).md`
  - `docs/past_logs/ver012/BREAK_ETERNITY_PLAN(ended).md`
  - `docs/past_logs/ver012/v0.1.2_PLAN(ended).md`

### ③ 現役ドキュメント・`BUG_REPORTS.md` の最新化
- `docs/README.md`: プロジェクト概要・公開先・全ドキュメント索引（Layer 1 マニフェスト）に特化。
- `docs/PROGRESS.md`: 2026/06/23 で停止していた履歴を 2026/12/30（`v0.1.7.00` 一般公開・`v0.1.7.01` 更新）まで最新化。
- `docs/ROADMAP_v0.2.0.md`: `v0.1.7` を Done 扱いとし、現在フェーズを `v0.1.7.01`、次期主軸を `v0.1.8` → `v0.1.9` → `v0.2.0` へ更新。
- `docs/PROGRESSION_PACING_SPEC.md`: 初回転生の旧 `e25` 残留箇所を `e20` へ統一し、第 8 章に `v0.1.6.09` 時点の解消済み再発防止記録である旨の注記を追加。
- `docs/CRYSTALLIZATION_TUTORIAL_AND_RESET_SPEC.md`: 2026/09/05 設計時仕様と `v0.1.7` 公開実装との差分参照注記を冒頭に追加。
- `BUG_REPORTS.md`: 要望 ⑰（彫刻イラスト）・⑱（結晶化特別演出）・⑲（ニュース閲覧種数＆実績 4 種）を完了履歴へ移動し、要望 ⑳（ニュース残り約 45 件）・㉑（結晶化実績残り約 30 個）を一部実装済み・`v0.1.8` 残タスクとして整理。

---

## 2. 検証結果

- **一括回帰テスト (`node scratch/run_all_tests.js`)**: **22 / 22 スイート PASS（0 failed / 126.3s）**
- **現役ドキュメント間リンク切れチェック**: **0 件（全リンク有効）**
- **バックアップ先**: `back_ups/20261230_agent_docs_cleanup/`


---

## 3. 過去バックアップ（`back_ups/`）・旧スナップショット（`past_files/`）の ZIP アーカイブ化

ユーザー指示に基づき、`.gitignore` 管理下の過去バックアップおよび旧バージョンファイルを整合性検証（ZIP エントリ数一致）付きで圧縮・整理しました。

### ① `back_ups/` のアーカイブ化
- **直近の 5 フォルダ**（`20261230_*`）は即時参照できるよう展開状態で維持。
- **過去 142 フォルダ（1,098 ファイル）**を `back_ups/archives/` へ 4 本の ZIP に統合：
  - `back_ups/archives/back_ups_202606.zip`: 56 フォルダ / 192 ファイル（`1.75 MB`）
  - `back_ups/archives/back_ups_202607.zip`: 10 フォルダ / 21 ファイル（`0.22 MB`）
  - `back_ups/archives/back_ups_202609.zip`: 32 フォルダ / 623 ファイル（`55.03 MB`）
  - `back_ups/archives/back_ups_202612_pre_v01700.zip`: 44 フォルダ / 262 ファイル（`4.15 MB`）

### ② `past_files/` のアーカイブ化
- 旧バージョン・旧デプロイ一式（計 380 ファイル）を 2 本の ZIP に統合：
  - `past_files/past_files_old_versions.zip`: 259 ファイル（`2.53 MB`）
  - `past_files/past_files_deploy_snapshot.zip`: 121 ファイル（`29.06 MB`）


---

## 4. `scratch/` 過去スクリプトの ZIP アーカイブ化 ＆ `origin main` プッシュ

- **バックアップ**: `back_ups/20261230_scratch_cleanup/`
- **現役維持（25 ファイル）**: `scratch/run_all_tests.js`、全 22 回帰テストスイート、`scratch/progression_audit.js`、`scratch/sim_step3_pacing.js`（`test_step3_pacing_validation.js` の依存先）。
- **ZIP アーカイブ化**: 旧フェーズ別スクリプト・旧 `scratch/archive/` 計 101 ファイルを `scratch/archive/scratch_legacy_pre_v01701.zip`（`369.3 KB`・エントリ数一致検証済み）へ集約し、元ファイルを整理。
- **検証**: `node scratch/run_all_tests.js` 実行（21/22 PASS、1 件は既知の Run 3 RNG 揺らぎのため `test_step3_pacing_validation.js` を再実行して確認）。


---

## 5. ヘルプ最新化・FAQ 追加・BI後〜結晶化前ガイド改善・報告用ステータスコピー実装

プレイヤーからの「e800 に届かない」問い合わせを受け、フォーム導線およびゲーム内ガイドの課題を解消しました（バックアップ: `back_ups/20261230_help_goal_feedback/`、キャッシュバスト `?v=20261230d`）。

- **公式ヘルプ最新化 (`data/database.js`)**:
  - ヘルプ #4（限界突破）: 初回結晶化前の錆上限が所持 ∞錆（IP）に連動する仕様（`1e20 IP`→`e790〜e800`、`1e24.5 IP`→`e924.75`）と、`passive_crunch` 購入後は自動 BC OFF で高錆維持放置が最速である旨を明記。
  - ヘルプ #8・#11〜#13: 和数・華厳経表記＆表示精度設定、Study 83 可動域拡張、4 種環境プリセット・熱トポタキシ ON/OFF・部分還元、自動結晶サージ（100/145/195%）、自動安全排気（88%）を反映（`GAME_DATA.help.length === 16` を維持し `help_all` 実績互換性を保持）。
- **FAQ セクション追加 (`index.html`)**:
  - ヘルプタブ内に `#help-faq-section`（`<details>` 折りたたみ Q1〜Q4、`min-height: 44px` モバイル準拠）を新設。
- **最優先目標ガイド改善 (`logic/calc_logic.js` `getNextGoalInfo`)**:
  - BI 達成後・初回結晶化前は `e700` 以上（および全 IC 完了時）で初回結晶化目標（`e924.75 錆 / 目安 1e24.5 IP`）と自動 BC OFF ヒントを表示するよう改善。
- **報告用ステータス 1 クリックコピー (`core/report_manager.js`, `ui/ui_manager.js`, `index.html`)**:
  - `reportManager.buildDiagnosticSnapshot()` / `copyDiagnosticSnapshot()` を新設し、ヘルプ・設定タブのフォームボタン横に `📋 報告用ステータスをコピー` ボタンを配置。
- **検証結果**: JS 構文チェック 4/4 PASS、新機能ユニット検証 ALL PASS、Headless Edge 実機起動・タブ遷移・FAQ/コピーボタン・セーブ読込・コンソールエラー 0 確認、一括回帰テスト **22/22 スイート PASS（0 failed）**。
