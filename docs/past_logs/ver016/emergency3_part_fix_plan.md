# 開発実装計画書: 実績判定バグおよび供犠リソース跳ね上がりバグの修正

開発用サブエージェント（dev）は、本計画書の指示に従い、実績の条件判定修正および供犠リセット時のリソース表示ラグ・バグを修正してください。

---

## 1. 修正タスク

### 🛠️ タスク①: 実績「論理の超越」 (reach_e1e100) 判定条件の修正
* **対象ファイル**: `data/database.js`
* **原因**: 実績解除条件である「錆を ee100（$10^{10^{100}}$）以上集める」に対し、常用対数（pointsLog）の目標判定が `100`（実際の値は e100 相当）になっており、誤判定を引き起こしています。
* **修正内容**:
  L209 付近の `reach_e1e100` の `check` 関数において、判定数値を `100` から `new Decimal("1e100")`（対数 $10^{100}$）へ修正します。

```diff
-        { id: 'reach_e1e100', icon: '🌌', name: '論理の超越', desc: '錆を ee100 以上集める', hint: '論理的な限界を超越した莫大な錆の海を築く', effect: "全次元生産 10倍", check: (s) => Decimal.gte(s.pointsLog, 100) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
+        { id: 'reach_e1e100', icon: '🌌', name: '論理の超越', desc: '錆を ee100 以上集める', hint: '論理的な限界を超越した莫大な錆の海を築く', effect: "全次元生産 10倍", check: (s) => Decimal.gte(s.pointsLog, new Decimal("1e100")) , visibilityCheck: (s) => s.infinityCount >= 1 || Decimal.gte(s.pointsLog, 308.25) },
```

---

### 🛠️ タスク②: 供犠（Sacrifice）リセット時の保留ポイントバッファ初期化漏れ修正
* **対象ファイル**: `logic/challenge_logic.js`
* **原因**:
  * 錆の生産時に、低生産量時の精度維持のために `state.pendingPointsLog`（保留中生産バッファ）に一時的に錆が蓄積されます。
  * 供犠（Sacrifice）リセット時、従来のロジックでは `layer !== 'sacrifice'` の判定によって `state.pendingPointsLog` がリセットされず、**リセット前の莫大な生産保留量が残ったままになっていました。**
  * その結果、リセット直後の次のフレームで、保留されていた古い生産量が全額加算され、保有する錆の数値（pointsLog）だけが一瞬で元に戻る（跳ね上がる）という不整合バグを発生させていました。
* **修正内容**:
  L106〜111付近の `applyReset` 処理にて、`layer === 'sacrifice'` の際にも、保有錆と保留生産量バッファをリセット（`startPointsLog` と `-Infinity`）するように条件分岐を拡張します。

```javascript
            // 修正前
            if (layer !== 'sacrifice') {
                state.pointsLog = startPointsLog;
                state.pendingPointsLog = new Decimal(-Infinity);
                state.sacrificeMultiplierLog = new Decimal(0);
                if (layer === 'infinity' || layer === 'eternity' || layer === 'crystallization') state.tickReductionCount = 0;
            }

            // 修正後
            if (layer !== 'sacrifice') {
                state.pointsLog = startPointsLog;
                state.pendingPointsLog = new Decimal(-Infinity);
                state.sacrificeMultiplierLog = new Decimal(0);
                if (layer === 'infinity' || layer === 'eternity' || layer === 'crystallization') state.tickReductionCount = 0;
            } else {
                // sacrifice（供犠）リセット時も、保有錆および保留中の生産量バッファは初期化する
                state.pointsLog = startPointsLog;
                state.pendingPointsLog = new Decimal(-Infinity);
            }
```

---

## 2. 検証タスク
- 修正後、`node -c data/database.js` および `node -c logic/challenge_logic.js` にて構文チェックを実施してください。
- 動作を確認し、完了報告を行ってください。
