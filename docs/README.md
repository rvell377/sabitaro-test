# 超次元・錆び落とし職人・錆太郎 (`sabitaro_v011`) — ドキュメント索引

本作は Team MMM による「錆太郎」シリーズの独立版インクリメンタルゲームです。
`break_eternity.js` による Log10 / `Decimal` 巨大数演算を基盤に、**錆転生（Prestige）→ 無限到達（Infinity / Big Crunch）→ 錆の結晶化（Crystallization）→ 永久腐食（Eternity）** の多層リセット構造を持ちます。

> **AI エージェント向け入口**: 作業ルール・検証コマンド・境界条件の正本はルートの **[AGENTS.md](../AGENTS.md)**（詳細運用は **[agent/AI_AGENT_GUIDELINES.md](../agent/AI_AGENT_GUIDELINES.md)**）を参照してください。

---

## 1. 現行バージョンと公開先

- **公開バージョン**: `v0.1.7`（Crystallization）
- **内部バージョン**: `0.1.7.01`（`core/state_manager.js` の `CURRENT_VERSION`）
- **本番 GitHub Pages**: `https://rvell377.github.io/rvell377-sabitaro/`（`rvell377/rvell377-sabitaro`）
- **テスト GitHub Pages**: `https://rvell377.github.io/sabitaro-test/`（`rvell377/sabitaro-test`）
- **旧 Netlify サイト**: `https://mmm2025.netlify.app/`（`core/netlify_migration_bridge.js` により 1 クリック `#import=` 引継ぎ＋`?legacy=1` 旧版直起動）

---

## 2. ドキュメント索引（Progressive Disclosure）

### 現役ドキュメント（`docs/` 直下）
| ファイル | 内容・読むタイミング |
| :--- | :--- |
| [PROGRESS.md](./PROGRESS.md) | プロジェクト全体の到達点・バージョン別マイルストーン履歴 |
| [ROADMAP_v0.2.0.md](./ROADMAP_v0.2.0.md) | `v0.1.8` → `v0.1.9` → `v0.2.0`（Eternity 拡張）の中長期開発計画 |
| [PROGRESSION_PACING_SPEC.md](./PROGRESSION_PACING_SPEC.md) | 全 10 フェーズの時間設計・保有 Rust カーブ・CM 再設計仕様・実測検証 |
| [BENCHMARKS.md](./BENCHMARKS.md) | 各バージョンの攻略スピード計測記録（聖域保護の基準） |
| [CRYSTALLIZATION_TUTORIAL_AND_RESET_SPEC.md](./CRYSTALLIZATION_TUTORIAL_AND_RESET_SPEC.md) | 結晶化レイヤーのリセット・マイルストーン・チュートリアル設計仕様書 |
| [../BUG_REPORTS.md](../BUG_REPORTS.md) | 未解決の不具合・機能要望リストと対応履歴 |

### アーカイブ（`docs/past_logs/`）
| ディレクトリ / ファイル | 内容 |
| :--- | :--- |
| `past_logs/reports/` | 日次セッション更新レポート（`SESSION_UPDATE_YYYYMMDD.md`）および独立 QA 監査レポート（`QA_*.md`） |
| `past_logs/ver011/` 〜 `past_logs/ver017/` | 完了済み各バージョンの設計書・実装計画書アーカイブ |
| `past_logs/legacy_agent_tools/` | 初期 AI エージェント時代の旧ガイドライン・Gemini API 実行スクリプト等 |
| `past_logs/ver020_draft_20260615.md` | 初期の `v0.2.0` 構想ドラフト（現行計画は `ROADMAP_v0.2.0.md` を参照） |
| `past_logs/BUG_REPORTS.md` | 過去の解決済み不具合報告アーカイブ |

---

## 3. ディレクトリ構成

```text
sabitaro_v011/
├── AGENTS.md                   # AI エージェント向けコア指示書（SSOT）
├── BUG_REPORTS.md              # 現行の不具合・機能要望トラッキング
├── index.html                  # UI 骨格・モーダル・モバイルナビ定義
├── main.js                     # メインループ（ロジック 20Hz / UI 10Hz）・起動・オフライン起点
├── style.css                   # PC（Classic/Horizontal/Modern）＆モバイルスタイル
├── break_eternity.js           # 巨大数演算ライブラリ
├── agent/                      # AI エージェント詳細運用ガイド（AI_AGENT_GUIDELINES.md）
├── core/                       # 状態管理・移行・暗号化・数学補助・音声・デバッグ・Netlify移行ブリッジ
├── logic/                      # 生産・計算・IC・結晶化・自動化ロジック
├── ui/                         # DOM制御・数値表記・テンプレート・モバイルUI・結晶化UI
├── data/                       # 静的マスタデータ（database.js）
├── music/ / images/            # BGM・グラフィックアセット
├── scratch/                    # 回帰テスト（run_all_tests.js 等）・シミュレーションスクリプト
├── back_ups/                   # 編集前バックアップ退避先（YYYYMMDD_[目的]/）
└── docs/                       # 現役ドキュメントおよび past_logs/ アーカイブ
```

---

## 4. 基本の開発・保守サイクル

1. **現状把握**: [AGENTS.md](../AGENTS.md) → [PROGRESS.md](./PROGRESS.md) → `docs/past_logs/reports/` の直近レポートを確認。
2. **安全退避**: 変更前に `back_ups/YYYYMMDD_[目的]/` へ対象ファイルをコピー。
3. **実装・検証**: 編集後に `node -c <file>` と `node scratch/run_all_tests.js`（全 22 スイート）を実行し、必要に応じて実機で起動・主要タブ・セーブ再読込を確認。
4. **記録**: `docs/past_logs/reports/SESSION_UPDATE_YYYYMMDD.md` へ追記型で成果を記録（重要判断・監査結果は Supermemory にも記録）。
