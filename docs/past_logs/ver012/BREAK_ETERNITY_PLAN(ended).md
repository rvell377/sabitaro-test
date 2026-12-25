# 超次元計算刷新計画 (BreakEternity.js 移行)

## 1. 導入の背景と目的
現在のエンジンは `Math.log10` 値を JavaScript の `Number` 型で保持していますが、指数が `1e16`（ee16領域）を超えると精度落ちが発生し、`1.79e308` を超えると `Infinity` になり計算が不可能です。
`BreakEternity.js` を導入することで、以下の目標を達成します。

- **目標 1:** 数値限界を `ee1.79e308` (10^10^1.79e308) まで拡張。
- **目標 2:** ee16 以上の領域における加減算の精度維持。
- **目標 3:** 巨大数表記 (Standard/Scientific) の ee 対応。

## 2. 移行ロードマップ

### Phase 1: 環境整備 (完了)
- [x] `break_eternity.js` のプロジェクトへの導入。
- [x] `index.html` でのライブラリ読み込み設定。
- [x] 既存コードのバックアップ作成。

### Phase 2: ユーティリティ層の刷新 (完了)
- [x] `addLog`, `subLog`, `safeLog10AddOffset` の内部計算を `Decimal` 化。
- [x] `formatDecimal` の実装 (ee表記対応)。
- [x] ライブラリの API 仕様 (add/sub/mul) への適合。
- [x] 既存 `Number` ベース state との互換性のための `.toNumber()` ラップ。

### Phase 3: ゲーム状態 (State) の完全移行 (完了)
- [x] `state.pointsLog` などの主要な対数変数を `Decimal` オブジェクトに変更。
- [x] セーブ/ロード処理の修正 (`Decimal` は JSON 化できないため、文字列または mag/layer で保存)。
- [x] `addLog` 等の返り値を `Decimal` に変更し、`.toNumber()` の制約を撤廃。
- [x] 比較演算子 (`>=` 等) を `Decimal` 対応のヘルパー関数 (`decGte` 等) に置換。

### Phase 4: 計算ロジックの全面改修 (完了)
- [x] `getDimMultLog`, `produce`, `getAffordable` 内の計算を `Decimal` 演算に置き換え。
- [x] `Math.pow`, `Math.log10` を `Decimal.pow`, `Decimal.log10` に置換。
- [x] `getClickPowerLog` の `Decimal` 化と演算子 (`+`, `+=`) の排除。
- [x] 実績の二乗効果 (`ach_sq`) 等の対数空間における正しい演算への修正。

---

## 3. 実装の注意点 (ハマりどころ)
- **メソッド名:** `.plus()` ではなく `.add()`、`.times()` ではなく `.mul()` または `.times()`。
- **インスタンス化:** `Decimal.fromValue_noAlloc(v)` または `new Decimal(v)`。対数値から作る場合は `Decimal.pow(10, logV)`。
- **判定:** `isInfinite()` などのメソッドがない場合があるため、`isFinite(d.mag)` などプロパティを直接見る。
- **保存:** `localStorage` に保存する際は `state.pointsLog.toString()` で文字列化する必要がある。

## 4. 検証項目
- [x] **基本演算:** `addLog` で ee10 領域の加算が正しく行われるか。
- [x] **UI表示:** 巨大数が `e1.23e45` のような形式で表示されるか。
- [ ] **移行テスト:** v0.1.1 のセーブコードが正常に v0.1.2 仕様へ変換されるか。
