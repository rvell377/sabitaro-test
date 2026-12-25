# UI 制御のモジュール化計画書 (UI Manager Extraction)

## 1. 現状の課題
現在、`main.js` は約 500 行に達しており、以下の 3 つの役割が混在しています。
1. **システム制御:** 初期化フロー、メインループ、タイマー管理。
2. **イベント仲介:** ユーザー操作を `gameLogic` へ伝える。
3. **UI 制御:** DOM 要素のキャッシュ、スタイル変更、動的 HTML 生成。

AI エージェントが UI を修正する際、誤ってメインループやイベント登録を破壊するリスクがあるため、これを分離します。

## 2. 実装案

### 2.1. 新規ファイル: `core/ui_manager.js`
このファイルに `uiManager` オブジェクトを定義し、以下のプロパティ/メソッドを持たせます。

- `uiManager.elements`: DOM 要素のキャッシュ。
- `uiManager.init()`: `generateElements` や `generateHelp` を実行。
- `uiManager.update(state, gameLogic)`: 毎フレームの UI 更新（現在の `updateUI`）。
- `uiManager.createParticle(x, y, text)`: 演出用ロジック。
- `uiManager.updateTabs(targetId)`: タブ切り替え制御。

### 2.2. `main.js` のスリム化
`main.js` は以下のような構造の「コントローラー」になります。

```javascript
document.addEventListener('DOMContentLoaded', () => {
    // 1. システムロード
    stateManager.loadGame();
    uiManager.init();
    
    // 2. イベント登録 (UI Manager の要素を使用)
    registerEvents();

    // 3. メインループ
    setInterval(() => {
        // ロジック実行
        gameLogic.runAutobuyers();
        gameLogic.produce(dt);
        
        // UI 更新 (ステートを渡す)
        uiManager.update(state, gameLogic);
    }, 100);
});
```

## 3. 分離によるメリット
- **デバッグの容易化:** 「表示が崩れた」なら `ui_manager.js`、「数値が増えない」なら `game_logic.js` と、修正対象が明確になります。
- **UI の着せ替え:** 将来的にデザインを大幅変更（React 化や別テーマ導入）する際、ロジックを触らずに UI 層だけを差し替え可能になります。

## 4. 移行スケジュール
1. **[Step 1]:** `core/ui_manager.js` の作成と要素キャッシュの移動。
2. **[Step 2]:** `updateUI` とそのサブ関数の移動。
3. **[Step 3]:** `index.html` での読み込み順更新と `main.js` からのコード削除。
4. **[Step 4]:** 動作確認（タブ切り替え、パーティクル、統計表示）。

## 5. 備考
この変更は **v0.1.4** の主要項目として実施し、v0.2.0 に向けた「クリーンなコードベース」の完成を目指します。
