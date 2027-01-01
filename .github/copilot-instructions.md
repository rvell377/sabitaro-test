---
name: sabitaro-workspace
description: 'Workspace instructions for 超次元・錆太郎 (sabitaro_v011) — routes to root AGENTS.md as the single source of truth.'
---

# 超次元・錆太郎 (`sabitaro_v011`) — Copilot Workspace Instructions

本リポジトリの正式な AI エージェント指示書はルートの **[AGENTS.md](../AGENTS.md)** です。作業前に必ず参照してください。

## 最小サマリー
- **現行バージョン**: 公開 `v0.1.7` / 内部 `0.1.7.02`（Vanilla JS + `break_eternity.js`、`core/`・`logic/`・`ui/`・`data/` 分離構成）
- **変更前**: 対象ファイルを `back_ups/YYYYMMDD_[目的]/` へコピー退避する（既存バックアップの改変禁止）。
- **変更後**: 変更 JS に `node -c` を実行し、`node scratch/run_all_tests.js`（全 22 スイート）がすべて PASS することを確認する。
- **固有境界**:
  - 初回 Big Crunch（`1.79e308`）までのバランス（聖域）を保護する。
  - `core/state_manager.js` でステートを変更したら `core/state_migrations.js` に移行処理を追加する。
  - 公開表記 (`vX.Y.Z`) と内部表記 (`X.Y.Z.AA`) の自動変換整合を維持する。

## 詳細リファレンス
- 大規模作業・サブエージェント運用・定期監査・モバイル UI・公開フロー: [agent/AI_AGENT_GUIDELINES.md](../agent/AI_AGENT_GUIDELINES.md)
- プロジェクト構成・ドキュメント索引: [docs/README.md](../docs/README.md)
- 進捗・ロードマップ: [docs/PROGRESS.md](../docs/PROGRESS.md), [docs/ROADMAP_v0.2.0.md](../docs/ROADMAP_v0.2.0.md)
