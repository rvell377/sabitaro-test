# セーブデータ書き出し・読み込み機能のバグ分析レポート

現在、ゲームデータの書き出し（エクスポート）と読み込み（インポート）が正常に機能しない問題について、ロジックを解析した結果、以下の原因が特定されました。

---

## 1. 致命的な原因: 区切り文字 `|` によるデータ破損（最大要因）

### 現象のロジック
セーブデータの保存・エクスポート時、改ざん防止のハッシュ署名を付与するため、以下の形式でデータを結合しています。

```javascript
// エクスポート・手動保存時の結合 (securedData)
const securedData = utf8Str + "|" + signature;
```

インポート・読込時には、この文字列を `|` でスプリットしてデータ部と署名部に分離しようとしています。

```javascript
// 読込時の分離 (importSave / loadGame)
const parts = rawData.split('|');
const saveJsonUtf8 = parts[0];
const sig = parts[1];
```

### 問題点
* **`split('|')` は文字列内のすべての `|` を対象に分割を行います。**
* セーブデータ（JSON文字列）の中に **文字としての `|` が1つでも含まれている場合**、配列（`parts`）は3つ以上の要素に分割されてしまいます。
* その結果、`saveJsonUtf8` は **最初の `|` より前のデータ（切り捨てられた不完全なJSONの断片）** になり、ハッシュ署名として `parts[1]` が割り当てられてしまいます。
* これにより、JSON構造が壊れて `JSON.parse` が構文エラーで失敗し、さらにハッシュ署名の照合（`computed !== sig`）も確実に失敗します。

> [!IMPORTANT]
> 特に、実績のデータやユーザーがテキストを入力できる領域（`devNotes` など）、あるいは将来のアップデート用テキストなどに `|` が混入すると、その瞬間にセーブデータの復元が不可能になります。

---

## 2. 考慮不足点: `JSON.stringify` における `Decimal` インスタンス判定

### 現象のロジック
`exportSave` や `saveGame` の内部で、`Decimal` オブジェクトを文字列にシリアライズするために以下の replacer が使われています。

```javascript
const replacer = (key, value) => {
    if (value instanceof Decimal) return value.toString();
    // ...
};
```

### 問題点
* JavaScriptの `JSON.stringify()` は、オブジェクト内に `toJSON` メソッドが存在する場合、**replacer 関数に値を渡す前に `toJSON()` を自動実行します。**
* `decimal.js` の `Decimal` インスタンスには `toJSON()` が実装されているため、replacer に値が渡る前にすでに `"10"` や `"e100"` といった **文字列（`string`）に自動変換されています。**
* したがって、`value instanceof Decimal` という条件分岐は **常に `false` となり実行されません。**
* 結果として自動的に `toJSON` が働くため挙動自体は壊れませんが、開発者が意図した通りのフィルターは通っていません。

---

## 3. 解決策（修正の方針）

指示に基づき、今回のセッションではコードの書き換えは行いませんが、今後修正を行う場合は以下の対策を適用することで、不具合を完全に解消できます。

### 対策①: `split('|')` を廃止し、末尾のハッシュ境界を正しく特定する
署名（`signature`）は SHA-256 ハッシュ（`|` を含まない64文字の16進数文字列）であることが保証されています。したがって、**「最後の `|`」を境界として分割する** 必要があります。

```javascript
// 修正案: 最後の '|' のインデックスを特定して分割する
const lastPipeIndex = rawData.lastIndexOf('|');
if (lastPipeIndex !== -1) {
    const saveJsonUtf8 = rawData.substring(0, lastPipeIndex);
    const sig = rawData.substring(lastPipeIndex + 1);
    // ...以降の検証へ
}
```

この修正により、セーブデータ内にどれだけ `|` が含まれていても、署名とJSONを安全かつ正確に分離できるようになります。
