# AI エージェント詳細運用ガイドライン (`agent/AI_AGENT_GUIDELINES.md`)

本書は、ルート [AGENTS.md](../AGENTS.md) を補完する **オンデマンド運用リファレンス（Layer 1）** です。
大規模実装、サブエージェント委譲、定期監査、モバイル UI 改修、バージョン更新・公開作業を行う際に参照してください。

---

## 1. 大規模作業・サブエージェント運用と定期監査（agy 運用ルール）

### ① EOF エラー・コンテキスト肥大化対策
- 親エージェントで完結する軽い作業を超える大規模タスク（多ファイル改修、独立監査、大規模シミュレーション等）は、積極的にサブエージェントへ委譲する。
- サブエージェントへ渡すタスク量が実行時間内に収まるか事前に見積もり、肥大化しそうな場合はフェーズ分割して段階的に委譲する。
- 複数サブエージェントを並行稼働させる場合は、編集対象ファイルと責務（実装 / QA 検証 / 調査）を明確に分離し、競合を防ぐ。

### ② 定期監査の頻度
- **サブエージェント稼働中**: **5 分おき**程度を目安に進捗・エラー有無を確認する（`schedule` タイマー等を活用）。
- **バックグラウンドコマンド等の長時間実行中**: タイポ停止や無応答の再発防止のため、**20 分おき**程度を目安にログ・チェックポイント・実行状態を点検する。

### ③ サブエージェントの検証・報告義務
- 編集直前に `back_ups/YYYYMMDD_[目的]/` へ対象ファイルを退避する。
- 指示されたスコープ外のファイルは変更しない。
- 完了報告には「変更内容」「作成したバックアップフォルダ名」「`node -c` および関連テストの実行結果」を必ず含める。
- 親エージェントは成果物を取り込む前に、構文検証・統合テストが通ることを確認する。

### ④ 記録の徹底（リポジトリ + Supermemory 二重記録）
- 作業完了後は `docs/past_logs/reports/SESSION_UPDATE_YYYYMMDD.md` に追記型で記録する。
- 重要な設計判断・監査結果・実験方針・公開ステータスは、`docs/` に加えて Supermemory の該当プロジェクトスペース（`personal` / `repo_sabitaro_test__5f0b69a5077fa48c` 等）にも記録する。

---

## 2. コードベース構成とモジュール責務

| ディレクトリ / ファイル | 役割・概要 |
| :--- | :--- |
| `index.html` / `style.css` | UI 骨格、タブ・モーダル定義、PC（Classic/Horizontal/Modern）およびモバイル用スタイル。 |
| `main.js` | メインループ（ロジック 20Hz / 50ms、UI 描画 10Hz / 100ms スロットリング）、起動・オフライン追いつき起点。 |
| `break_eternity.js` | 巨大数演算ライブラリ（`Decimal` / Log10 演算）。 |
| `data/database.js` | 次元、強化、IC、結晶化（彫刻・研究・試練・マイルストーン）、実績、ニュース、ヘルプ、更新履歴の静的マスタ。 |
| `core/state_manager.js` | 初期状態作成、`CURRENT_VERSION` 定義、3層難読化付きセーブ/ロード、`#import=` 自動引継ぎ。 |
| `core/state_migrations.js` | 旧バージョンからのセーブデータ移行・整合性正規化。 |
| `core/security_utils.js` | エクスポート用暗号化・復号、完全性チェック（オートセーブ時は軽量化バイパスあり）。 |
| `core/math_utils.js` | 対数演算補助関数（`addLog`, `subLog` 等）。 |
| `core/sound_manager.js` | Web Audio API 効果音（SE）および BGM 再生管理（グローバル名は `window.SoundManager`）。 |
| `core/report_manager.js` | エラー検知、バグ報告生成（本番環境では `localhost:3000` 送信をガード）。 |
| `core/debug_manager.js` | 開発者ツール、`window.debug`（`speed`, `timeWarp` 等）。 |
| `core/netlify_migration_bridge.js` | 旧 Netlify ホスト（`mmm2025.netlify.app`）限定の 1 クリック `#import=` 引継ぎ／`?legacy=1` 旧版直起動ブリッジ。 |
| `logic/game_logic.js` | 生産・クリック・供犠・実績解除・通常購入ロジック。 |
| `logic/calc_logic.js` | RPS、IP/s、クリック威力、滑らかソフトキャップ、CT 対数圧縮・逆変換、次目標エンジン。 |
| `logic/challenge_logic.js` | 無限挑戦（IC 1〜10）・リセット処理・制約/報酬ロジック。 |
| `logic/crystallization_logic.js` | 結晶化リセット、培養リアクター、過飽和サージ・自動サージ、彫刻・研磨、格子ツリー、試練（CT 1〜4）、CM。 |
| `logic/autobuyer_logic.js` | 次元・Tick・転生・BC・供犠の自動購入ロジック。 |
| `ui/ui_manager.js` | DOM 制御、タブ切替、差分描画コントローラー、トースト、新聞モーダル、リセット変身演出。 |
| `ui/ui_formatter.js` | 巨大数表記（Scientific / Engineering / Standard / 和数・華厳経）および表示精度（従来・6桁・9桁）、時間フォーマット。 |
| `ui/ui_templates.js` | ヘッダー、次元カード、強化、実績、マイルストーン、挑戦、ヘルプ、更新履歴の描画テンプレート。 |
| `ui/ui_mobile.js` | モバイルボトムナビ、浮遊サブナビ、長押しリセット（Hold-to-Confirm）制御。 |
| `ui/ui_crystallization.js` | 結晶化タブ専用 UI（リアクター、ギャラリー D&D・入替、格子ツリー SVG 接続線、試練、解説モーダル）。 |

---

## 3. モバイル UI 設計・実装ルール

`state.uiMode === 'mobile'` に関連する変更時は以下を維持する。

1. **タッチターゲット最小 44px**: ボタン・タブ・`<select>`・難易度調整ボタン等は高さ/幅 `44px` 以上を確保し、隣接要素に余白を設ける。
2. **ボトムナビ ＆ 浮遊サブナビ連動**: `#mobile-bottom-nav` の `data-group` とデスクトップ側サブタブの可視状態を同期し、再タップでサブナビを折りたためるようにする。
3. **リセット誤操作保護と設定尊重**: モバイル時の Prestige / Big Crunch / Crystallization / Eternity リセットは長押し（Hold-to-Confirm）で保護する。ただし `state.settings.holdToConfirmReset === false` の場合は即時ワンタップ実行を尊重する。
4. **手動 UI 選択の尊重**: `state.hasExplicitlySetUiMode === true` の場合、画面リサイズや起動時の自動判定による UI モード上書きを行わない。

---

## 4. バージョン管理・公開構成

### ① 2 系統バージョン表記
- **公開バージョン（UI・ドキュメント向け）**: `vX.Y.Z`（例: `v0.1.7`）
- **内部バージョン（`state.version`・セーブ保存向け）**: `X.Y.Z.AA`（例: `0.1.7.01`、末尾 2 桁がパッチ/ビルド番号）
- ロード時に `stateManager.toInternalVersion()` で正規化し、UI 描画時に `stateManager.toPublicVersion()` で公開表記へ変換する。
- バージョン更新時は `core/state_manager.js`、`index.html` のキャッシュバスト（`?v=YYYYMMDDx`）、`scratch/test_version_integrity.js`、および関連ドキュメントを同期する。

### ② 公開・デプロイ環境
- **本番 GitHub Pages**: `rvell377/rvell377-sabitaro`（`https://rvell377.github.io/rvell377-sabitaro/`）
- **テスト GitHub Pages**: `rvell377/sabitaro-test`（`https://rvell377.github.io/sabitaro-test/`）
- **旧 Netlify サイト**: `https://mmm2025.netlify.app/`（`core/netlify_migration_bridge.js` により GitHub Pages へ 1 クリック自動引継ぎ、`?legacy=1` で旧版直起動を維持）

---

## 5. 検証チェックリスト

1. **構文チェック**: 変更した全 JS ファイルに対して `node -c <file>` を実行し 0 エラーを確認。
2. **一括回帰テスト**: `node scratch/run_all_tests.js` を実行し、全 22 スイート PASS を確認。
3. **バランス影響確認**: `logic/calc_logic.js` や `logic/game_logic.js` を変更した場合は、関連シミュレーション（`scratch/progression_audit.js`, `scratch/test_step3_pacing_validation.js`, `scratch/test_step4_scale_audit.js` 等）で NaN・スタック・聖域崩れがないことを確認。
4. **実機動作確認**: UI や表示ロジックを変更した場合は、ゲーム起動・主要タブ操作・セーブ再読込・コンソールエラー 0 を確認する（回帰テスト PASS だけでは取りこぼす表示乖離やレイアウト崩れを検知するため）。
