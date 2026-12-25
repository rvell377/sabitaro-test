# 計画書: セーブデータのエクスポート圧縮と最適化

## 1. 現状の課題
* プレイ時間の増加や履歴ログ（`historyLog`）の蓄積に伴い、セーブデータのJSONテキストが肥大化します。
* 現在のエクスポート形式は、生のUTF-8文字列（JSON）にハッシュ署名を付与し、単純にXORマスクをかけてBase64エンコードしているだけであるため、データサイズが非常に大きく（数千〜数万文字以上）、プレイヤーがコピー＆ペーストして共有するのに不便です。

---

## 2. 類似インクリメンタルゲームの手法調査

インクリメンタル（放置）ゲームの多くは、セーブデータを共有可能なテキストにする際、以下のライブラリや技術を採用して劇的な圧縮を行っています。

| ゲーム名 | 使用されている主な圧縮手法 | 特徴 |
| :--- | :--- | :--- |
| **Antimatter Dimensions** | **LZ-String** | インクリメンタルゲームのデファクトスタンダード。文字列専用のLZW圧縮。 |
| **Synergism** | **pako (zlib) + Base64** | 高機能かつ極めて高い圧縮率を誇る。バイナリデータ処理が必要。 |
| **Cookie Clicker** | **独自デフレート / 難読化** | 各変数をデリミタ区切りにし、Base64エンコードして出力。 |

---

## 3. 実装アプローチの比較検討

本プロジェクトで採用可能なアプローチは以下の2つです。

### 案A: `LZ-String` の導入（推奨 🌟）
業界で最も広く使われている文字列専用圧縮ライブラリをCDN経由で導入します。

* **メリット**:
  * **完全な同期処理**: 圧縮・展開処理が完全に同期（非同期Promiseを使わない）で実行できます。そのため、既存のUIのイベントハンドラや `stateManager.exportSave()` の構造を変更せず、内部の処理を1行差し替えるだけで実装が完了します。
  * **軽量**: スクリプトサイズが非常に小さく、ブラウザのオーバーヘッドがありません。
  * **圧縮率**: 通常のJSON文字列に対して **60〜80% のサイズ削減** が見込めます。
* **デメリット**:
  * `index.html` にライブラリ用の `<script src="https://.../lz-string.js">` を1行追加する必要があります。

### 案B: ブラウザ標準 `CompressionStream` (Gzip/Deflate) の使用
外部ライブラリを一切使わず、現代のブラウザに組み込まれているネイティブ圧縮APIを使用します。

* **メリット**:
  * 外部ライブラリの読み込みが一切不要で、完全に自己完結します。
* **デメリット**:
  * **非同期（Promiseベース）**: `CompressionStream` はストリーム処理のため非同期で動作します。そのため、セーブ機能・ロード機能・エクスポート/インポートAPI、およびUIの「エクスポート」「インポート」ボタンのクリックイベントに至るまで、すべての呼び出し元を `async/await` へ書き換える大規模なリファクタリングが必要になります。

---

## 4. 具体的な実装設計（案Aを採用した場合）

### ① ライブラリの導入 (`index.html`)
`index.html` の他のスクリプト読み込み部に、軽量なLZ-Stringを配置します。

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/lz-string/1.5.0/lz-string.min.js"></script>
```

### ② エクスポート処理の改修（`state_manager.js`）
データをJSON化した後、`LZString.compressToBase64` を使って圧縮・エンコードします。

```javascript
exportSave: () => {
    const json = JSON.stringify(window.state, replacer);
    
    // JSONに署名を結合
    const signature = securityUtils.sha256(json + SALT);
    const securedData = json + "|" + signature;
    
    // LZ-Stringで圧縮し、Base64文字列としてエクスポート
    const compressed = LZString.compressToBase64(securedData);
    return "sbt3_" + compressed; // 新バージョン識別子「sbt3_」を付与
}
```

### ③ インポート処理の改修（`state_manager.js`）
インポートコードの接頭辞を判定し、新形式（`sbt3_`）であれば展開処理を行います。旧形式（`sbt2_` や生JSON）のロード互換性もそのまま維持します。

```javascript
importSave: (code) => {
    if (!code) return false;
    let trimmed = code.trim();
    let json = "";

    if (trimmed.startsWith("sbt3_")) {
        // 新・圧縮形式の処理
        const compressedData = trimmed.substring(5);
        const decompressed = LZString.decompressFromBase64(compressedData);
        
        // 最後の '|' でデータとハッシュに切り分け (前述のバグ対策も併用)
        const lastPipeIndex = decompressed.lastIndexOf('|');
        if (lastPipeIndex === -1) throw new Error("Invalid format");
        
        const saveJson = decompressed.substring(0, lastPipeIndex);
        const sig = decompressed.substring(lastPipeIndex + 1);
        
        // 署名検証
        const computed = securityUtils.sha256(saveJson + SALT);
        if (computed !== sig) {
            if (!confirm("⚠️ 警告: セーブデータの破損が検出されました。強制ロードしますか？")) return false;
        }
        json = saveJson;
    } else {
        // 既存の sbt2_ (非圧縮難読化形式) や生JSON形式のフォールバック処理
        // ...
    }
    
    // ...以降、JSON.parse や validateSaveState を実行
}
```

---

## 5. 移行互換性の保証
新仕様（`sbt3_`）への移行後も、プレイヤーが過去のセーブコード（`sbt2_` や生JSON）を入力した場合は、自動的に検知して復号・ロードできるように条件分岐（フォールバック）を実装します。これにより、アップデートによってプレイヤーのデータ移行が妨げられるトラブルを防ぎます。
