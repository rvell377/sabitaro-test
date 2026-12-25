# 超次元・錆び落とし職人・錆太郎 (Standalone Edition)

## 🌟 プロジェクト概要
本作は Team MMM による「錆太郎」シリーズの独立した第2弾プロジェクトです。宇宙規模で増殖する「錆」を削り落とす、超次元インクリメンタルゲームです。

**最大の特徴:**
- **超巨大数演算**: JavaScriptの限界（1.79e308）を常時突破するため、全ての計算を対数（Log10）ベースで実行。
- **階層型進行**: 錆転生（Prestige）、無限到達（Infinity）、永久腐食（Eternity）と幾重にも重なるリセット階層。

---

## 📂 ディレクトリ詳細構造

```text
sabitaro_v011/
├── index.html          # ゲームのエントリポイント（HTML構造・UI定義）
├── main.js             # メインループ、初期化、時間管理、クリア判定
├── style.css           # 全レイアウト・アニメーション定義
├── break_eternity.js   # 巨大数演算ライブラリ（BigDouble相当のLog10演算）
│
├── core/               # システム基盤・セーブ・状態管理（Core）
│   ├── state_manager.js   # セーブ/ロード、State初期化、メイン管理
│   ├── state_migrations.js # セーブデータのバージョン移行ロジック
│   ├── security_utils.js  # セーブデータの暗号化・復号、完全性チェック
│   ├── math_utils.js      # 対数演算補助関数（addLog, subLog等）
│   ├── report_manager.js  # エラー検知、バリデーション、バグ報告生成
│   ├── debug_manager.js   # 開発者ツール、検証用コマンド(window.debug)
│   └── sound_manager.js   # BGM・SEのロード、再生、設定管理
│
├── logic/              # ゲームルール・演算（Model）
│   ├── game_logic.js      # 生産倍率、進行度管理、実績解除判定、初期リセット
│   ├── calc_logic.js      # 特化型数値計算（RPS, IP/s, EP/s, 倍率等）
│   ├── challenge_logic.js # 各種無限挑戦（IC）の制約・報酬ロジック
│   └── autobuyer_logic.js # 自動購入機（ディメンション、クランチ等）の動作ロジック
│
├── ui/                 # 描画・表示制御（View）
│   ├── ui_manager.js        # DOM操作、タブ切り替え、描画コントローラー
│   ├── ui_formatter.js      # テキスト/数値フォーマット補助（formatLog, formatTime等）
│   ├── ui_templates.js      # 各タブ（Milestone, Achievement等）のHTML生成テンプレート
│   ├── ui_mobile.js         # モバイル環境特化のナビゲーション・長押し（Hold-to-Confirm）
│   └── ui_crystallization.js # 結晶化（Crystallization）専用UI描画・制御
│
├── data/               # 静的データ定義
│   └── database.js        # 強化項目、IC、実績、マイルストーンの全定義
│
├── music/              # オーディオアセット（BGM）
├── images/             # グラフィックアセット
├── scratch/            # 実験・検証用の一時スクリプト置き場（progression_audit.js等）
├── back_ups/           # 修正時の退避用バックアップフォルダ
│
└── docs/               # 設計ドキュメント・ログ
    ├── PROGRESS.md        # 全体進捗・開発マイルストーン
    ├── BENCHMARKS.md      # 攻略スピード計測記録
    ├── ROADMAP_v0.2.0.md  # 将来の機能追加・バランス計画
    └── past_logs/ver014/IC_MULTI_LEVEL_DESIGN.md # Phase 4 IC詳細設計書
```

---

## 🛠 開発・保守フロー

本プロジェクトでは、バランスの崩壊を防ぎつつ機能を拡張するため、以下のフローを遵守します。

### 1. 開発サイクル: **Research -> Strategy -> Execution**
- **Research**: 既存の `logic/game_logic.js` と `data/database.js` を読み、追加機能がどの計算レイヤーに属するかを確認。
- **Strategy**: `docs/` 内の関連する計画書（難易度調整案等）を更新、または新規作成。
- **Execution**: `Plan -> Act -> Validate` の手順でコードを修正。

### 2. クリーン・セパレーション・ポリシーの遵守
- **原則**: 初回BC（Big Crunch）までのバランスを「聖域」として保護する。
- **実装**: 新規の強力なバフは必ず `gameLogic.isPostBC()` ガード内で計算する。
- **検証**: 変更後は必ず `speed(30)` 環境でベンチマークをとり、初回BCまでの16時間（v0.1.3.5基準）が変動していないか確認。

### 3. ステートの拡張と移行
- `state_manager.js` で `createInitialState` を更新した場合、必ず `loadGame` 内のマイグレーション処理（`migrateChallenges` 等）を確認・追加すること。
- 旧配列形式からオブジェクト形式（例: `challengeLevels`）への移行は、データ読み込み時に自動で行うロジックを必須とする。

### 4. UI更新のルール
- `ui/ui_manager.js` は 30fps（33ms）の描画スロットリングを行う。
- 負荷軽減のため、`lastHash` 等を用いた「差分検知更新」を積極的に活用する。

---

## 🛠 初回作業の確認フロー (重要)

開発者（特にAIエージェント）が作業を開始する際は、整合性を維持するため以下の手順を必ず遵守してください。

1.  **進捗確認**: `docs/PROGRESS.md` を読み、現在のバージョンと直近の到達点を確認する。
2.  **履歴確認**: `docs/past_logs/reports` の最新レポート（特に直近3回分の `SESSION_UPDATE_YYYYMMDD.md`）を読み、最新の構造変更や未解決の課題を把握する。
3.  **ターゲット選択**: 修正・拡張内容に応じて、適切な担当モジュールを特定する。
    -   UI・表示・演出 ➡️ `ui/` ディレクトリ (例: `ui/ui_manager.js`)
    -   計算・バランス・ロジック ➡️ `logic/` ディレクトリ (例: `logic/game_logic.js`)
    -   保存・初期化 ➡️ `core/` ディレクトリ (例: `core/state_manager.js`)
4.  **安全対策**: 大規模な変更の前には必ず `back_ups/` へ現状のファイルをバックアップすること。
5.  **ログの更新**: 作業完了後、`docs/past_logs/` の該当日のレポートに **「追記型（削除せず末尾に加筆）」** で成果を記録する。

---

## 📅 バージョン管理

- **公開バージョン（パブリック表記）:** `v0.1.6` (QoL Fixes, Balance Adjustments & Critical Bug Fixes)
- **内部バージョン（システム/ステート表記）:** `0.1.6.09` (`state.version` 保存値)
  - 内部バージョンは `X.Y.Z.AA` 形式の厳密な4部表記ルールに従います（末尾 `AA` はマイナーアップデートやパッチ/ビルド番号を示す2桁の数値）。
  - ロード時やUI描画時には、公開用表記（`v0.1.6`）と内部用表記（`0.1.6.09`）の間で自動的に相互変換・翻訳が行われます。

### リリース方針
1. **小修正 / パッチ (X.Y.Z.AA)**: 内部ビルド番号（末尾2桁）をカウントアップ（例: `0.1.6.00` から `0.1.6.01` など）。
2. **機能追加 / マイナー (vX.Y.Z)**: セマンティックバージョニング形式での公開アップデート。
3. **v0.1.7 アップデートに向けた準備**: 本ルールおよび関連するリファクタリングは、次期 `v0.1.7` アップデートのための結晶化の予備段階（事前準備）です。

---
**Team MMM - MMM Website Project**  
*技術的な質問や課題については `docs/PROGRESS.md` および `BUG_REPORTS.md` を参照してください。*
