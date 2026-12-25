# 🛠 デバッグUIフローティング化＆機能拡張・ロジック修正 開発計画書

本計画書は、デバッグウィンドウの改修、ゲーム速度一時停止時の挙動修正、オートバイヤー一括ON時の不具合改修、結晶化前ステージジャンプのバインド、リソース編集時の上書き・例外エラー改修、および実績システム周辺のQoL（UX向上、ヒント表示、獲得日時の記録・旧バージョン互換マイグレーション）と内部バージョン `v0.1.6.08` への引き上げを行うための手順をまとめたものです。
開発担当サブエージェント（`developer_subagent`）は、本手順に沿って安全に作業を実行してください。

---

## 📂 対象ファイル
1. **CSS:** `style.css` (デザイン追加)
2. **HTML:** `index.html` (UI構造移設)
3. **JS (Core):** `core/debug_manager.js` (デバッグコマンド)
4. **JS (UI):** `ui/ui_manager.js` & `ui/ui_templates.js` (UI連携、トースト/モーダルクリック消去、実績表示、日時/ヒント表示)
5. **JS (Main):** `main.js` (ゲーム速度0一時停止)
6. **JS (Logic):** `logic/autobuyer_logic.js` (デバッグバリアフリー)
7. **JS (State):** `core/state_manager.js` & `core/state_migrations.js` (バージョン引き上げ、互換マイグレーション)
8. **JS (Data):** `data/database.js` (実績のヒントプロパティ追加)

---

## 🛡️ 安全対策（作業開始直後の遵守事項）
- 既存ファイルを編集する前に、必ず対象ファイルを目的別バックアップフォルダ `back_ups/20260714_debug_ui_revamp/` にコピー退避してください。

---

## 📝 実実装ステップ (Implementation Steps)

### Step 1 〜 Step 8
（※これまでのステップは完了しており、前回の修正が正常に動作していることを検証済みです）

### Step 9. 実績システムのQoL改善と内部バージョン `v0.1.6.08` への引き上げ

1. **内部バージョンの引き上げ (`core/state_manager.js`):**
   - 7行目付近: `const CURRENT_VERSION = "0.1.6.07";` を `"0.1.6.08"` に引き上げます。
   - 初期状態 `initialState` のプロパティに `achievementDates: {}` を追加します。

2. **旧バージョン（v0.1.6.08以前）セーブデータの移行処理 (`core/state_migrations.js`):**
   - `migrate(loaded, initialState)` メソッド内にて、ロードされたデータに `loaded.achievementDates` が存在しない（＝古いバージョンデータ）場合、新たにロードした時点（ロード実行時の現在時刻 `Date.now()`）のタイムスタンプを、既存の解除済み実績すべてに一括で付与するマイグレーションロジックを実装します。
   - ロジック例:
     ```javascript
     if (!loaded.achievementDates) {
         loaded.achievementDates = {};
         if (Array.isArray(loaded.achievements)) {
             loaded.achievements.forEach(achId => {
                 loaded.achievementDates[achId] = Date.now();
             });
         }
     }
     ```

3. **実績獲得日時の自動同期処理の実装:**
   - ゲーム全体の `achievements.push(achId)` 処理に対して漏れなく日時を記録するため、実績獲得時（例: `ui_manager.js` の `showToast` の冒頭、またはセーブ保存 `saveGame` の実行前など）に、`state.achievements` に存在し、`state.achievementDates` に存在しない実績IDに対して自動的に `Date.now()` をバインドする自動同期ヘルパーを挿入します。

4. **実績獲得トーストのクリック消去対応 (`ui/ui_manager.js`):**
   - `processToastQueue` 内で生成されるトースト要素（`.toast`）に `click` リスナーをバインド。
   - クリックされた際に、自動フェードアウト用の `setTimeout` タイマーを `clearTimeout` し、即座にトーストを非表示・DOMから `remove` して次のトーストキューへ進める処理を実装します。

5. **オフラインモーダルの背景クリッククローズ対応 (`ui/ui_manager.js`):**
   - オフラインモーダルの最外枠オーバーレイ（`#offline-modal`）にクリックリスナーを登録。
   - クリックされたターゲットがモーダルダイアログ本体の外（背景の黒い部分）だった場合に、`closeOfflineModal()` を実行して閉じる処理を実装します。

6. **未解除実績のヒント＆解除済実績の獲得日時表示 (`ui/ui_templates.js`):**
   - `updateAchievementUI` 内にて：
     - 解除済みの実績カードには、獲得日時（例: `獲得日: 2026/07/15 12:34`）を表示する小テキスト要素をレイアウトに追加。
     - 未解除の実績カードには、ヒント（例: `ヒント: ${a.hint || '条件不明'}`）を表示する記述を追加。

7. **実績のヒントデータの追記 (`data/database.js`):**
   - `GAME_DATA.achievements` 内の各実績オブジェクトに、解除条件のガイドとなる `hint` プロパティを追記します。
   - 例: `{ id: 'click_100', name: '修行の始まり', ..., hint: '画面を一定回数クリックする' }`

---

## 🧪 テスト・検証基準 (Definition of Done)
1. **構文チェック:** 修正後の各JSファイルに対し `node -c` が通ることを確認。
2. **動作チェック:**
   - 実績解除トーストが表示された際、クリックすると即座に消えること。
   - オフラインモーダルのダイアログ外をクリックした際、モーダルが閉じること。
   - 解除済みの実績にホバーまたはカード内に獲得日時が表示され、未解除の実績にヒントが表示されること。
   - 古いバージョンのセーブデータ（`achievementDates` がないもの）をロードした際、エラーにならずロード時点の現在時刻が実績獲得日として表示されること。
