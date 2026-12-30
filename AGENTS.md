# AGENTS.md — 超次元・錆び落とし職人・錆太郎 (`sabitaro_v011`)

リポジトリ共通の AI コーディングエージェント向けコア指示書（SSOT）。
詳細な運用手順や背景仕様は、必要になった時点で下のリンクから読み込んでください。

## 現在の基準状態
- **公開バージョン**: `v0.1.7`（Crystallization）
- **内部バージョン**: `0.1.7.01`（`core/state_manager.js` の `CURRENT_VERSION`）
- **技術スタック**: Vanilla JavaScript / HTML5 / CSS3 + `break_eternity.js`（Log10 / `Decimal` 演算）
- **実行ループ**: `main.js` ロジック 20Hz（50ms） / `ui/ui_manager.js` DOM 更新 10Hz（100ms スロットリング）

## 検証コマンド（変更後に実行）
```powershell
# 1. 変更した JS ファイルの構文チェック
node -c <changed_file.js>

# 2. 一括回帰テスト（全 22 スイート）
node scratch/run_all_tests.js
```
UI や基幹ロジックを変更した場合は、回帰テスト通過に加えて**実機（ブラウザ / Headless）での起動・主要タブ操作・セーブ再読込・コンソールエラー 0** も確認する。

## 変更時の境界条件（コードから推測しにくい固有ルール）
1. **事前バックアップ**: 既存ファイルを編集する前に、変更対象を `back_ups/YYYYMMDD_[目的]/` へコピー退避する。`back_ups/` 内の既存ファイルは上書き・移動・削除しない。
2. **ワークスペース境界**: `sabitaro_v011` 外の親ディレクトリや無関係なフォルダは、明示的な指示がない限り変更しない。
3. **聖域保護（クリーン・セパレーション）**: 初回 Big Crunch（`1.79e308`）までのバランスを保護する。BC 後の強力なバフは `isPostBC()` 等で分離し、初回 BC ペーシングを崩さない。
4. **ステート移行**: `core/state_manager.js` の `createInitialState()` に項目を追加・変更した場合は、`core/state_migrations.js` に旧セーブからのマイグレーションを必ず追加する。
5. **バージョン 2 系統の整合**: 内部は `X.Y.Z.AA`（例: `0.1.7.01`）、UI 表示は `vX.Y.Z`（例: `v0.1.7`）。相互変換ロジックを壊さず、キャッシュバスト（`index.html` の `?v=...`）と `scratch/test_version_integrity.js` の整合を保つ。
6. **大規模作業の委譲と監査**: 親エージェントで完結する軽い作業を超える大規模タスクはサブエージェントへ委譲し（EOF・コンテキスト肥大化対策）、定期監査と二重記録を行う（詳細は `agent/AI_AGENT_GUIDELINES.md`）。

## タスク別の参照先（必要なときだけ読む）
| 目的 | 参照先 |
| :--- | :--- |
| サブエージェント運用・定期監査（5分/20分）・Supermemory 連携・モバイル UI 規約・公開フロー | `agent/AI_AGENT_GUIDELINES.md` |
| ディレクトリ構成と全ドキュメントの索引 | `docs/README.md` |
| 最新の到達点・直近の変更履歴 | `docs/PROGRESS.md` および `docs/past_logs/reports/` の直近 3 件 |
| 今後のロードマップ（v0.1.8〜v0.2.0） | `docs/ROADMAP_v0.2.0.md` |
| 進行時間設計・ベンチマーク・結晶化仕様 | `docs/PROGRESSION_PACING_SPEC.md`, `docs/BENCHMARKS.md`, `docs/CRYSTALLIZATION_TUTORIAL_AND_RESET_SPEC.md` |
| 未解決の不具合・機能要望 | `BUG_REPORTS.md` |

## 作業完了時の記録
- まとまった変更を行ったら、`docs/past_logs/reports/SESSION_UPDATE_YYYYMMDD.md` へ**追記型**で成果・バックアップ先・検証結果を残す。
- 重要な設計判断・監査結果・実験方針は、リポジトリの `docs/` とあわせて Supermemory の該当プロジェクトスペースにも記録する。
