# 🌀 迷宮型結晶格子ツリー（Labyrinthine Crystal Lattice / Lattice Maze）高度化開発 企画書

本企画書は、錆の結晶化システムにおける進行要素「結晶格子ツリー（Lattice Studies）」について、コンテンツ量を大幅に拡張し、視覚的・戦略的にも「ツリー」および「迷宮（メイズ）」のような接続・ループ構造をもつシステムへと高度化するための開発計画です。
将来的な行・列のさらなる拡張にも自動で追従できる、動的スケーリング設計を組み込んでいます。

---

## 🎯 1. コンセプトと設計方針

### 1.1 基本コンセプト
* **前半（ Tier 1〜2 ）**: 上から下へ流れるシンプルで直感的なツリー構造。水平分岐（三相の選定）も左右対称に配置。
* **後半（ Tier 3〜4 ）**: 左右の分岐が交差する「クロス前提条件」、過去の Tier に戻って強化を適用する「フィードバックループ（逆行強化）」、最深部からスタートノードへの逆結合を要求する「環状ループ接続」を配置し、まるで迷路のように交差・循環する構造。
* **ビジュアルのプレミアム化**: 画面上にただカードを並べるのではなく、CSS Grid による配置指定と **SVG による動的なノード接続線の描画** を行い、SFのコンソールのような美しいビジュアルを実現します。

### 1.2 ネットワーク構造図（Lattice Map）

以下の構造に沿って研究を配置・接続します。点線は「逆行強化」または「逆回帰接続（ループバック）」を示します。

```mermaid
graph TD
    classDef default fill:#111,stroke:#333,stroke-width:2px,color:#eee;
    classDef root fill:#1a103c,stroke:#a26bfd,stroke-width:3px,color:#fff;
    classDef branch fill:#0d233a,stroke:#3498db,stroke-width:2px,color:#eee;
    classDef loop fill:#2c1330,stroke:#e74c3c,stroke-width:2px,color:#eee;
    classDef final fill:#2a0845,stroke:#f1c40f,stroke-width:3px,color:#fff;

    N1["No.1 格子初期化<br/>(Row 1, Col 3)"]:::root
    N2["No.2 構造安定化<br/>(Row 2, Col 3)"]
    N3["No.3 熱力学拡張<br/>(Row 3, Col 3)"]
    N4["No.4 触媒共鳴<br/>(Row 4, Col 3)"]

    N51["No.51 針鉄格子同調<br/>(Row 5, Col 1)"]:::branch
    N52["No.52 赤鉄格子同調<br/>(Row 5, Col 3)"]:::branch
    N53["No.53 磁鉄格子同調<br/>(Row 5, Col 5)"]:::branch

    N61["No.61 針鉄過飽和<br/>(Row 6, Col 1)"]
    N62["No.62 赤鉄触媒<br/>(Row 6, Col 3)"]
    N63["No.63 磁鉄同調<br/>(Row 6, Col 5)"]

    N71["No.71 針赤混相格子<br/>(Row 7, Col 2)"]
    N72["No.72 赤磁混相格子<br/>(Row 7, Col 4)"]

    N81["No.81 量子重ね合わせ<br/>(Row 8, Col 3)"]:::final
    N82["No.82 逆相帰還<br/>(Row 8, Col 1)"]:::loop
    N83["No.83 磁場反転<br/>(Row 8, Col 5)"]:::loop

    N91["No.91 アカガネの呪縛<br/>(Row 9, Col 2)"]
    N92["No.92 三相臨界融合<br/>(Row 9, Col 4)"]

    N99["No.99 超次元特異点<br/>(Row 10, Col 3)"]:::final

    N1 --> N2
    N2 --> N3
    N3 --> N4
    
    N4 --> N51
    N4 --> N52
    N4 --> N53

    N51 --> N61
    N52 --> N62
    N53 --> N63

    N61 --> N71
    N62 --> N71
    N62 --> N72
    N63 --> N72

    N71 --> N81
    N72 --> N81
    N71 --> N82
    N72 --> N83

    N82 -.->|逆行強化 10倍| N2
    N83 -.->|逆行強化 可動域極限| N3

    N82 --> N91
    N81 --> N91
    N81 --> N92
    N83 --> N92

    N91 --> N99
    N92 --> N99
    N1 -.->|逆回帰接続| N99
```

---

## 📂 2. 研究ノード（Lattice Studies）定義リスト

全16個の研究ノードを定義し、迷宮のようにつなぎ合わせます。

| ID | 名称 | Tier | 位置 (R, C) | コスト | 前提条件 (req) | 排他 (excl) | 効果概要 |
|---|---|---|---|---|---|---|---|
| **1** | **格子初期化** | Tier 1 | Row 1, Col 3 | 1 CP | なし | なし | 結晶彫刻の展示スロット数を +1 する |
| **2** | **構造安定化** | Tier 1 | Row 2, Col 3 | 2 CP | [1] | なし | 全結晶の成長速度を 2倍 にする |
| **3** | **熱力学拡張** | Tier 1 | Row 3, Col 3 | 3 CP | [2] | なし | スライダー可動域を拡張、マージンを10%緩和、成長速度 +10% |
| **4** | **触媒共鳴** | Tier 1 | Row 4, Col 3 | 4 CP | [3] | なし | 結晶化リセット時の基本獲得CPが常に +1 される |
| **51** | **針鉄格子同調** | Tier 2 | Row 5, Col 1 | 6 CP | [4] | [52, 53] | Goethite の秒間生産倍率(EPSバフ)を 1.5倍 にする |
| **52** | **赤鉄格子同調** | Tier 2 | Row 5, Col 3 | 6 CP | [4] | [51, 53] | Hematite による PP / IP 獲得量を 1.5倍 にする |
| **53** | **磁鉄格子同調** | Tier 2 | Row 5, Col 5 | 6 CP | [4] | [51, 52] | Magnetite によるゲーム進行速度バフの効果を 1.5倍 にする |
| **61** | **針鉄過飽和** | Tier 3 | Row 6, Col 1 | 10 CP | [51] | なし | 針鉄鉱の最大許容量上限(Cap)を +20% する |
| **62** | **赤鉄触媒** | Tier 3 | Row 6, Col 3 | 10 CP | [52] | なし | 通常・無限アップグレードのコスト倍率の上昇を 5% 緩和する |
| **63** | **磁鉄同調** | Tier 3 | Row 6, Col 5 | 10 CP | [53] | なし | 磁鉄鉱の初期成長率を常時 +30% する |
| **71** | **針赤混相格子** | Tier 3 | Row 7, Col 2 | 15 CP | [61, 62] | なし | 展示中の彫刻1つにつき全結晶成長率 +15% (クロス要件) |
| **72** | **赤磁混相格子** | Tier 3 | Row 7, Col 4 | 15 CP | [62, 63] | なし | クリアした試練1つにつき CP獲得量 +20% (クロス要件) |
| **81** | **量子重ね合わせ** | Tier 4 | Row 8, Col 3 | 25 CP | [71, 72] | なし | **三相同調の排他制限(Exclusions)を無効化** (全同調が可能に) |
| **82** | **逆相帰還** | Tier 4 | Row 8, Col 1 | 30 CP | [71] | なし | **No.2(構造安定化)の効果を10倍にする** (逆行フィードバック) |
| **83** | **磁場反転** | Tier 4 | Row 8, Col 5 | 30 CP | [72] | なし | **No.3(熱力学拡張)の効果を極限化** (pH 0-14, 温度 -50-300℃) |
| **91** | **アカガネの呪縛** | Tier 5 | Row 9, Col 2 | 50 CP | [82, 81] | なし | Akaganeite（アカガネイト）の成長抑制デバフを 15% 軽減する |
| **92** | **三相臨界融合** | Tier 5 | Row 9, Col 4 | 50 CP | [81, 83] | なし | 結晶彫刻の展示スロット数をさらに +1 する (合計最大3) |
| **99** | **超次元特異点** | Tier 5 | Row 10, Col 3 | 100 CP | [91, 92, 1] | なし | **Crystallon獲得上限解除 & 粗結晶量に応じて全次元生産が指数増加** (最深部かつNo.1への帰回接続) |

---

## 📈 3. 将来の行・列の拡張性に対する設計（拡張性確保）

今後コンテンツのアップデートや新たな機能拡張により、行（Row）や列（Col）がさらに拡大される可能性を想定し、コードを一切書き換えることなく自動スケーリングされる柔軟な仕組みを実装します。

### 3.1 データベースの設計拡張
データベース（`data/database.js`）内の `crystalStudies` の各ノードオブジェクトに、論理上の位置を示す `row` と `col` プロパティを明示的に付与します。
```javascript
{ id: 1, name: '格子初期化', row: 1, col: 3, cost: 1, req: [], excl: [] },
{ id: 51, name: '針鉄格子同調', row: 5, col: 1, cost: 6, req: [4], excl: [52, 53] },
```

### 3.2 データベースの動的な CSS Grid テンプレートの構築
UI生成時（`updateLatticeUI` 内）に、データベース内に存在する最大行数・列数を実行時に動的に算出します。これにより、ハードコーディングを完全に排除します。

```javascript
// 最大行数・最大列数を動的に取得
const maxRow = Math.max(...GAME_DATA.crystalStudies.map(s => s.row || 1));
const maxCol = Math.max(...GAME_DATA.crystalStudies.map(s => s.col || 1));

const container = document.getElementById('cryst-studies-container');
if (container) {
    // 実行時に動的に列数・行数をスタイルに適用
    container.style.gridTemplateRows = `repeat(${maxRow}, auto)`;
    container.style.gridTemplateColumns = `repeat(${maxCol}, 1fr)`;
}
```
また、生成される各カードのDOMに対しても、データベースから読み込んだ `row` と `col` を動的に適用します。
```javascript
const card = document.createElement('div');
card.className = 'study-card';
card.style.gridRow = study.row;
card.style.gridColumn = study.col;
```
これにより、開発者がデータベースに `row: 11` や `col: 7` を持つ新規ノードを追加するだけで、レイアウトは自動的に新しいマス目を構築し、綺麗に等間隔配置されます。

### 3.3 相対位置計算による SVG コネクタの自動追従
SVG接続線の描画に使用する `drawLatticeConnections()` では、座標をハードコードせず、ブラウザ上に実際に配置された DOM 要素の物理位置 (`getBoundingClientRect()`) から相対座標を計算します。
これにより：
* 新しい行や列が追加され、画面が横・縦にスクロール拡張された場合でも、
* ウィンドウサイズが変更されてカード幅が伸縮した場合でも、
* モバイル表示でレイアウトが凝縮された場合でも、
すべての接続線は完全にノードの中心同士をズレなく自動で追従して結びます。

---

## 🛠 4. 実装ステップ

1. **Step 1: データベース拡張** (`data/database.js`)
   * `crystalStudies` の各ノードオブジェクトに `row` と `col` を定義し、全16ノードのデータを格納。
2. **Step 2: 成長・バフ処理の拡張** (`logic/crystallization_logic.js`)
   * 新しいノード（重ね合わせ、逆相帰還、磁場反転、特異点など）の効果計算ルーチンを実装。
3. **Step 3: 動的グリッドおよびSVG接続線描画** (`ui/ui_crystallization.js`)
   * 自動スケーリングGridレンダラーと、相対DOM算出を用いた `drawLatticeConnections()` を実装。
4. **Step 4: テスト・デバッグ**
   * 自動進行テストの整合性をチェックしデグレを保証。
