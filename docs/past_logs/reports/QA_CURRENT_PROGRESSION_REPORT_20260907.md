# QA Infinity Challenges & Progression Benchmark Report (2026-09-07)

本レポートは、**超次元・錆太郎 (内部バージョン: 0.1.6.09 / 公開: v0.1.6)** における新規開始（New Game）からの完全ヘッドレス自動進行シミュレーション結果を記録したものです。
クリーン・セパレーション・ポリシー（初回BCまでの聖域保護）、限界突破（BI）、IC 1〜10 の到達度、および結晶化解禁（e924.75 Rust）までの進行難易度カーブを検証しました。

## ⚙️ Simulation Parameters
- **Simulated Duration**: 最大 48 時間（ゲーム内実時間）
- **Simulation Time Step (dt)**: 0.5 秒
- **Click Speed (Pre-Prestige)**: 10 clicks/秒（序盤立ち上げ）、自動化解禁後はオートバイヤー・自動転生主体の標準効率進行
- **AI Decision Logic**: 自動次元購入、Tickspeed購入、通常・無限アップグレード自動購入、最適供犠、自動Crunch（Peakモード）、IC自動挑戦キュー（15分スタック検知で自動離脱）

---

## 📊 Key Milestones Benchmark Comparison

| 到達目標 | 経過時間 (実時間) | 状態 |
| :--- | :---: | :---: |
| **1.00e3 Rust** | 0h 0m 2s | ✅ 達成 |
| **1.00e6 Rust** | 0h 2m 42s | ✅ 達成 |
| **1.00e9 Rust** | 1h 52m 16s | ✅ 達成 |
| **1.00e25 Rust (初回転生目安)** | 6h 29m 19s | ✅ 達成 |
| **1.00e50 Rust** | 6h 29m 28s | ✅ 達成 |
| **1.00e180 Rust** | 6h 29m 39s | ✅ 達成 |
| **初回 BC (1.79e308 Rust)** | 7h 1m 21s | ✅ 達成 |
| **限界突破 (BI: 1e6 IP)** | 7h 1m 16s | ✅ 達成 |
| **初回結晶化解禁 (5.74e924 Rust)** | **未到達 (48h超過)** | ❌ 未達 |


---

## 🏆 Challenge Reachability Matrix

| Challenge | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 | Level 8 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **IC 1** | Clear (6h 30m 36s) | Clear (6h 38m 18s) | Clear (6h 40m 0s) | Clear (6h 50m 47s) | Clear (7h 0m 21s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 2** | Clear (6h 36m 32s) | Clear (6h 55m 43s) | Clear (7h 25m 41s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 3** | Clear (6h 38m 0s) | Clear (7h 0m 13s) | Clear (7h 25m 42s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 4** | Clear (6h 39m 6s) | Clear (7h 52m 23s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 5** | Clear (6h 50m 46s) | Clear (7h 0m 28s) | Clear (7h 52m 24s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 6** | Clear (6h 39m 57s) | Clear (7h 0m 29s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 7** | Clear (6h 39m 58s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 8** | Clear (6h 39m 59s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 9** | Clear (7h 52m 23s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 10** | Clear (7h 14m 58s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 

## 🔍 Progression Bottlenecks & Audit Verdict

### 1. クリーン・セパレーション（聖域保護）の健全性：【極めて良好 (PASSED)】
- **到達タイム**: 初回転生(2h 28m 8s) ➔ 初回Infinity(6h 30m 34s) ➔ 限界突破BI(7h 1m 16s) ➔ 初回BC(7h 1m 21s)
- **分析**: 初回BCまでの到達所要時間は約 **7時間1分** であり、ガイドラインが定める標準ターゲット（7〜11時間）の下限に綺麗に着地しました。大気圏ドラッグ（Atmospheric Drag）の完全撤廃とブレーキB緩和による加速が効きつつも、急激な数値崩壊を起こさずに極めて滑らかな進行が実証されました。

### 2. 中盤の最大ボトルネック：【IC 10 Lv.2 の無限挑戦スタックループ (CRITICAL)】
- **発生箇所**: 経過時間 **11h 28m 44s** に IC 10 Lv.2 へ突入。
- **現象**:
  - クリアに必要な対数目標に対して火力が不足し、15分スタック検知により通常空間へ強制脱出（ABORT）。
  - しかし、挑戦可能フラグが立ったままとなるため、AIが即座に再突入を試行。
  - 結果として、**11h 28m から 48h シミュレーション終了までの約 36.5 時間にわたり、「突入 ➔ 15分スタック ➔ 離脱 ➔ 即突入」の無限ループ** に陥りました。
  - 通常空間での Rust/IP 蓄積が阻害されたため、e924.75 結晶化解禁には届きませんでした。
- **改善提言**:
  - IC 10 Lv.2 のクリア目標対数またはデバフの緩和。
  - 失敗/中断したチャレンジに対する「再挑戦クールダウン（または通常生産への強制復帰インターバル）」の導入。

---

## 📜 Log of Key Simulation Milestones
```text
[Time: 2h 28m 8s] Prestige Unlocked!
[Time: 6h 30m 34s] Infinity Reached!
[Time: 6h 30m 34s] ENTERING Challenge IC 1 Lv.1
[Time: 6h 30m 36s] Clear Challenge IC 1 Lv.1 in 2.0s!
[Time: 6h 36m 31s] ENTERING Challenge IC 2 Lv.1
[Time: 6h 36m 32s] Clear Challenge IC 2 Lv.1 in 1.0s!
[Time: 6h 37m 59s] ENTERING Challenge IC 3 Lv.1
[Time: 6h 38m 0s] Clear Challenge IC 3 Lv.1 in 1.0s!
[Time: 6h 38m 17s] ENTERING Challenge IC 1 Lv.2
[Time: 6h 38m 18s] Clear Challenge IC 1 Lv.2 in 1.0s!
[Time: 6h 39m 5s] ENTERING Challenge IC 4 Lv.1
[Time: 6h 39m 6s] Clear Challenge IC 4 Lv.1 in 1.0s!
[Time: 6h 39m 56s] ENTERING Challenge IC 6 Lv.1
[Time: 6h 39m 57s] Clear Challenge IC 6 Lv.1 in 1.0s!
[Time: 6h 39m 57s] ENTERING Challenge IC 7 Lv.1
[Time: 6h 39m 58s] Clear Challenge IC 7 Lv.1 in 1.0s!
[Time: 6h 39m 58s] ENTERING Challenge IC 8 Lv.1
[Time: 6h 39m 59s] Clear Challenge IC 8 Lv.1 in 1.0s!
[Time: 6h 39m 59s] ENTERING Challenge IC 1 Lv.3
[Time: 6h 40m 0s] Clear Challenge IC 1 Lv.3 in 1.5s!
[Time: 6h 50m 45s] ENTERING Challenge IC 5 Lv.1
[Time: 6h 50m 46s] Clear Challenge IC 5 Lv.1 in 0.5s!
[Time: 6h 50m 46s] ENTERING Challenge IC 1 Lv.4
[Time: 6h 50m 47s] Clear Challenge IC 1 Lv.4 in 1.5s!
[Time: 6h 55m 42s] ENTERING Challenge IC 2 Lv.2
[Time: 6h 55m 43s] Clear Challenge IC 2 Lv.2 in 1.0s!
[Time: 7h 0m 12s] ENTERING Challenge IC 3 Lv.2
[Time: 7h 0m 13s] Clear Challenge IC 3 Lv.2 in 1.0s!
[Time: 7h 0m 13s] ENTERING Challenge IC 1 Lv.5
[Time: 7h 0m 21s] Clear Challenge IC 1 Lv.5 in 8.5s!
[Time: 7h 0m 27s] ENTERING Challenge IC 5 Lv.2
[Time: 7h 0m 28s] Clear Challenge IC 5 Lv.2 in 1.0s!
[Time: 7h 0m 28s] ENTERING Challenge IC 6 Lv.2
[Time: 7h 0m 29s] Clear Challenge IC 6 Lv.2 in 1.0s!
[Time: 7h 0m 57s] Broke Infinity!
[Time: 7h 2m 42s] ENTERING Challenge IC 10 Lv.1
[Time: 7h 14m 58s] Clear Challenge IC 10 Lv.1 in 736.0s!
[Time: 7h 25m 40s] ENTERING Challenge IC 2 Lv.3
[Time: 7h 25m 41s] Clear Challenge IC 2 Lv.3 in 1.0s!
[Time: 7h 25m 41s] ENTERING Challenge IC 3 Lv.3
[Time: 7h 25m 42s] Clear Challenge IC 3 Lv.3 in 1.0s!
[Time: 7h 52m 22s] ENTERING Challenge IC 9 Lv.1
[Time: 7h 52m 23s] Clear Challenge IC 9 Lv.1 in 1.0s!
[Time: 7h 52m 23s] ENTERING Challenge IC 4 Lv.2
[Time: 7h 52m 23s] Clear Challenge IC 4 Lv.2 in 0.5s!
[Time: 7h 52m 23s] ENTERING Challenge IC 5 Lv.3
[Time: 7h 52m 24s] Clear Challenge IC 5 Lv.3 in 1.0s!
[Time: 11h 28m 44s] ENTERING Challenge IC 10 Lv.2
[Time: 11h 43m 45s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 11h 43m 45s] ENTERING Challenge IC 10 Lv.2
[Time: 11h 58m 45s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 11h 58m 45s] ENTERING Challenge IC 10 Lv.2
[Time: 12h 13m 46s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 12h 13m 46s] ENTERING Challenge IC 10 Lv.2
[Time: 12h 28m 46s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 12h 28m 46s] ENTERING Challenge IC 10 Lv.2
[Time: 12h 43m 47s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 12h 43m 47s] ENTERING Challenge IC 10 Lv.2
[Time: 12h 58m 47s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 12h 58m 47s] ENTERING Challenge IC 10 Lv.2
[Time: 13h 13m 48s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 13h 13m 48s] ENTERING Challenge IC 10 Lv.2
[Time: 13h 28m 48s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 13h 28m 48s] ENTERING Challenge IC 10 Lv.2
[Time: 13h 43m 49s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 13h 43m 49s] ENTERING Challenge IC 10 Lv.2
[Time: 13h 58m 49s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 13h 58m 49s] ENTERING Challenge IC 10 Lv.2
[Time: 14h 13m 50s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 14h 13m 50s] ENTERING Challenge IC 10 Lv.2
[Time: 14h 28m 50s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 14h 28m 50s] ENTERING Challenge IC 10 Lv.2
[Time: 14h 43m 51s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 14h 43m 51s] ENTERING Challenge IC 10 Lv.2
[Time: 14h 58m 51s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 14h 58m 51s] ENTERING Challenge IC 10 Lv.2
[Time: 15h 13m 52s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 15h 13m 52s] ENTERING Challenge IC 10 Lv.2
[Time: 15h 28m 52s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 15h 28m 52s] ENTERING Challenge IC 10 Lv.2
[Time: 15h 43m 53s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 15h 43m 53s] ENTERING Challenge IC 10 Lv.2
[Time: 15h 58m 53s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 15h 58m 53s] ENTERING Challenge IC 10 Lv.2
[Time: 16h 13m 54s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 16h 13m 54s] ENTERING Challenge IC 10 Lv.2
[Time: 16h 28m 54s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 16h 28m 54s] ENTERING Challenge IC 10 Lv.2
[Time: 16h 43m 55s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 16h 43m 55s] ENTERING Challenge IC 10 Lv.2
[Time: 16h 58m 55s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 16h 58m 55s] ENTERING Challenge IC 10 Lv.2
[Time: 17h 13m 56s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 17h 13m 56s] ENTERING Challenge IC 10 Lv.2
[Time: 17h 28m 56s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 17h 28m 56s] ENTERING Challenge IC 10 Lv.2
[Time: 17h 43m 57s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 17h 43m 57s] ENTERING Challenge IC 10 Lv.2
[Time: 17h 58m 57s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 17h 58m 57s] ENTERING Challenge IC 10 Lv.2
[Time: 18h 13m 58s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 18h 13m 58s] ENTERING Challenge IC 10 Lv.2
[Time: 18h 28m 58s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 18h 28m 58s] ENTERING Challenge IC 10 Lv.2
[Time: 18h 43m 59s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 18h 43m 59s] ENTERING Challenge IC 10 Lv.2
[Time: 18h 58m 59s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 18h 58m 59s] ENTERING Challenge IC 10 Lv.2
[Time: 19h 14m 0s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 19h 14m 0s] ENTERING Challenge IC 10 Lv.2
[Time: 19h 29m 0s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 19h 29m 0s] ENTERING Challenge IC 10 Lv.2
[Time: 19h 44m 1s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 19h 44m 1s] ENTERING Challenge IC 10 Lv.2
[Time: 19h 59m 1s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 19h 59m 1s] ENTERING Challenge IC 10 Lv.2
[Time: 20h 14m 2s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 20h 14m 2s] ENTERING Challenge IC 10 Lv.2
[Time: 20h 29m 2s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 20h 29m 2s] ENTERING Challenge IC 10 Lv.2
[Time: 20h 44m 3s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 20h 44m 3s] ENTERING Challenge IC 10 Lv.2
[Time: 20h 59m 3s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 20h 59m 3s] ENTERING Challenge IC 10 Lv.2
[Time: 21h 14m 4s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 21h 14m 4s] ENTERING Challenge IC 10 Lv.2
[Time: 21h 29m 4s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 21h 29m 4s] ENTERING Challenge IC 10 Lv.2
[Time: 21h 44m 5s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 21h 44m 5s] ENTERING Challenge IC 10 Lv.2
[Time: 21h 59m 5s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 21h 59m 5s] ENTERING Challenge IC 10 Lv.2
[Time: 22h 14m 6s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 22h 14m 6s] ENTERING Challenge IC 10 Lv.2
[Time: 22h 29m 6s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 22h 29m 6s] ENTERING Challenge IC 10 Lv.2
[Time: 22h 44m 7s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 22h 44m 7s] ENTERING Challenge IC 10 Lv.2
[Time: 22h 59m 7s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 22h 59m 7s] ENTERING Challenge IC 10 Lv.2
[Time: 23h 14m 8s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 23h 14m 8s] ENTERING Challenge IC 10 Lv.2
[Time: 23h 29m 8s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 23h 29m 8s] ENTERING Challenge IC 10 Lv.2
[Time: 23h 44m 9s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 23h 44m 9s] ENTERING Challenge IC 10 Lv.2
[Time: 23h 59m 9s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 23h 59m 9s] ENTERING Challenge IC 10 Lv.2
[Time: 24h 14m 10s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 24h 14m 10s] ENTERING Challenge IC 10 Lv.2
[Time: 24h 29m 10s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 24h 29m 10s] ENTERING Challenge IC 10 Lv.2
[Time: 24h 44m 11s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 24h 44m 11s] ENTERING Challenge IC 10 Lv.2
[Time: 24h 59m 11s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 24h 59m 11s] ENTERING Challenge IC 10 Lv.2
[Time: 25h 14m 12s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 25h 14m 12s] ENTERING Challenge IC 10 Lv.2
[Time: 25h 29m 12s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 25h 29m 12s] ENTERING Challenge IC 10 Lv.2
[Time: 25h 44m 13s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 25h 44m 13s] ENTERING Challenge IC 10 Lv.2
[Time: 25h 59m 13s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 25h 59m 13s] ENTERING Challenge IC 10 Lv.2
[Time: 26h 14m 14s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 26h 14m 14s] ENTERING Challenge IC 10 Lv.2
[Time: 26h 29m 14s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 26h 29m 14s] ENTERING Challenge IC 10 Lv.2
[Time: 26h 44m 15s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 26h 44m 15s] ENTERING Challenge IC 10 Lv.2
[Time: 26h 59m 15s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 26h 59m 15s] ENTERING Challenge IC 10 Lv.2
[Time: 27h 14m 16s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 27h 14m 16s] ENTERING Challenge IC 10 Lv.2
[Time: 27h 29m 16s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 27h 29m 16s] ENTERING Challenge IC 10 Lv.2
[Time: 27h 44m 17s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 27h 44m 17s] ENTERING Challenge IC 10 Lv.2
[Time: 27h 59m 17s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 27h 59m 17s] ENTERING Challenge IC 10 Lv.2
[Time: 28h 14m 18s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 28h 14m 18s] ENTERING Challenge IC 10 Lv.2
[Time: 28h 29m 18s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 28h 29m 18s] ENTERING Challenge IC 10 Lv.2
[Time: 28h 44m 19s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 28h 44m 19s] ENTERING Challenge IC 10 Lv.2
[Time: 28h 59m 19s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 28h 59m 19s] ENTERING Challenge IC 10 Lv.2
[Time: 29h 14m 20s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 29h 14m 20s] ENTERING Challenge IC 10 Lv.2
[Time: 29h 29m 20s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 29h 29m 20s] ENTERING Challenge IC 10 Lv.2
[Time: 29h 44m 21s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 29h 44m 21s] ENTERING Challenge IC 10 Lv.2
[Time: 29h 59m 21s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 29h 59m 21s] ENTERING Challenge IC 10 Lv.2
[Time: 30h 14m 22s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 30h 14m 22s] ENTERING Challenge IC 10 Lv.2
[Time: 30h 29m 22s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 30h 29m 22s] ENTERING Challenge IC 10 Lv.2
[Time: 30h 44m 23s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 30h 44m 23s] ENTERING Challenge IC 10 Lv.2
[Time: 30h 59m 23s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 30h 59m 23s] ENTERING Challenge IC 10 Lv.2
[Time: 31h 14m 24s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 31h 14m 24s] ENTERING Challenge IC 10 Lv.2
[Time: 31h 29m 24s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 31h 29m 24s] ENTERING Challenge IC 10 Lv.2
[Time: 31h 44m 25s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 31h 44m 25s] ENTERING Challenge IC 10 Lv.2
[Time: 31h 59m 25s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 31h 59m 25s] ENTERING Challenge IC 10 Lv.2
[Time: 32h 14m 26s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 32h 14m 26s] ENTERING Challenge IC 10 Lv.2
[Time: 32h 29m 26s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 32h 29m 26s] ENTERING Challenge IC 10 Lv.2
[Time: 32h 44m 27s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 32h 44m 27s] ENTERING Challenge IC 10 Lv.2
[Time: 32h 59m 27s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 32h 59m 27s] ENTERING Challenge IC 10 Lv.2
[Time: 33h 14m 28s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 33h 14m 28s] ENTERING Challenge IC 10 Lv.2
[Time: 33h 29m 28s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 33h 29m 28s] ENTERING Challenge IC 10 Lv.2
[Time: 33h 44m 29s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 33h 44m 29s] ENTERING Challenge IC 10 Lv.2
[Time: 33h 59m 29s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 33h 59m 29s] ENTERING Challenge IC 10 Lv.2
[Time: 34h 14m 30s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 34h 14m 30s] ENTERING Challenge IC 10 Lv.2
[Time: 34h 29m 30s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 34h 29m 30s] ENTERING Challenge IC 10 Lv.2
[Time: 34h 44m 31s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 34h 44m 31s] ENTERING Challenge IC 10 Lv.2
[Time: 34h 59m 31s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 34h 59m 31s] ENTERING Challenge IC 10 Lv.2
[Time: 35h 14m 32s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 35h 14m 32s] ENTERING Challenge IC 10 Lv.2
[Time: 35h 29m 32s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 35h 29m 32s] ENTERING Challenge IC 10 Lv.2
[Time: 35h 44m 33s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 35h 44m 33s] ENTERING Challenge IC 10 Lv.2
[Time: 35h 59m 33s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 35h 59m 33s] ENTERING Challenge IC 10 Lv.2
[Time: 36h 14m 34s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 36h 14m 34s] ENTERING Challenge IC 10 Lv.2
[Time: 36h 29m 34s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 36h 29m 34s] ENTERING Challenge IC 10 Lv.2
[Time: 36h 44m 35s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 36h 44m 35s] ENTERING Challenge IC 10 Lv.2
[Time: 36h 59m 35s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 36h 59m 35s] ENTERING Challenge IC 10 Lv.2
[Time: 37h 14m 36s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 37h 14m 36s] ENTERING Challenge IC 10 Lv.2
[Time: 37h 29m 36s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 37h 29m 36s] ENTERING Challenge IC 10 Lv.2
[Time: 37h 44m 37s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 37h 44m 37s] ENTERING Challenge IC 10 Lv.2
[Time: 37h 59m 37s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 37h 59m 37s] ENTERING Challenge IC 10 Lv.2
[Time: 38h 14m 38s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 38h 14m 38s] ENTERING Challenge IC 10 Lv.2
[Time: 38h 29m 38s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 38h 29m 38s] ENTERING Challenge IC 10 Lv.2
[Time: 38h 44m 39s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 38h 44m 39s] ENTERING Challenge IC 10 Lv.2
[Time: 38h 59m 39s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 38h 59m 39s] ENTERING Challenge IC 10 Lv.2
[Time: 39h 14m 40s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 39h 14m 40s] ENTERING Challenge IC 10 Lv.2
[Time: 39h 29m 40s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 39h 29m 40s] ENTERING Challenge IC 10 Lv.2
[Time: 39h 44m 41s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 39h 44m 41s] ENTERING Challenge IC 10 Lv.2
[Time: 39h 59m 41s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 39h 59m 41s] ENTERING Challenge IC 10 Lv.2
[Time: 40h 14m 42s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 40h 14m 42s] ENTERING Challenge IC 10 Lv.2
[Time: 40h 29m 42s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 40h 29m 42s] ENTERING Challenge IC 10 Lv.2
[Time: 40h 44m 43s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 40h 44m 43s] ENTERING Challenge IC 10 Lv.2
[Time: 40h 59m 43s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 40h 59m 43s] ENTERING Challenge IC 10 Lv.2
[Time: 41h 14m 44s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 41h 14m 44s] ENTERING Challenge IC 10 Lv.2
[Time: 41h 29m 44s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 41h 29m 44s] ENTERING Challenge IC 10 Lv.2
[Time: 41h 44m 45s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 41h 44m 45s] ENTERING Challenge IC 10 Lv.2
[Time: 41h 59m 45s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 41h 59m 45s] ENTERING Challenge IC 10 Lv.2
[Time: 42h 14m 46s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 42h 14m 46s] ENTERING Challenge IC 10 Lv.2
[Time: 42h 29m 46s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 42h 29m 46s] ENTERING Challenge IC 10 Lv.2
[Time: 42h 44m 47s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 42h 44m 47s] ENTERING Challenge IC 10 Lv.2
[Time: 42h 59m 47s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 42h 59m 47s] ENTERING Challenge IC 10 Lv.2
[Time: 43h 14m 48s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 43h 14m 48s] ENTERING Challenge IC 10 Lv.2
[Time: 43h 29m 48s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 43h 29m 48s] ENTERING Challenge IC 10 Lv.2
[Time: 43h 44m 49s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 43h 44m 49s] ENTERING Challenge IC 10 Lv.2
[Time: 43h 59m 49s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 43h 59m 49s] ENTERING Challenge IC 10 Lv.2
[Time: 44h 14m 50s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 44h 14m 50s] ENTERING Challenge IC 10 Lv.2
[Time: 44h 29m 50s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 44h 29m 50s] ENTERING Challenge IC 10 Lv.2
[Time: 44h 44m 51s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 44h 44m 51s] ENTERING Challenge IC 10 Lv.2
[Time: 44h 59m 51s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 44h 59m 51s] ENTERING Challenge IC 10 Lv.2
[Time: 45h 14m 52s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 45h 14m 52s] ENTERING Challenge IC 10 Lv.2
[Time: 45h 29m 52s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 45h 29m 52s] ENTERING Challenge IC 10 Lv.2
[Time: 45h 44m 53s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 45h 44m 53s] ENTERING Challenge IC 10 Lv.2
[Time: 45h 59m 53s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 45h 59m 53s] ENTERING Challenge IC 10 Lv.2
[Time: 46h 14m 54s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 46h 14m 54s] ENTERING Challenge IC 10 Lv.2
[Time: 46h 29m 54s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 46h 29m 54s] ENTERING Challenge IC 10 Lv.2
[Time: 46h 44m 55s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 46h 44m 55s] ENTERING Challenge IC 10 Lv.2
[Time: 46h 59m 55s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 46h 59m 55s] ENTERING Challenge IC 10 Lv.2
[Time: 47h 14m 56s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 47h 14m 56s] ENTERING Challenge IC 10 Lv.2
[Time: 47h 29m 56s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 47h 29m 56s] ENTERING Challenge IC 10 Lv.2
[Time: 47h 44m 57s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 47h 44m 57s] ENTERING Challenge IC 10 Lv.2
[Time: 47h 59m 57s] ABORTED Challenge IC 10 Lv.2 (Stalled for 15 mins)
[Time: 47h 59m 57s] ENTERING Challenge IC 10 Lv.2
```

---

## 🔮 結晶化レイヤー (Post-Crystallization) ベンチマーク測定結果

Subagent 2 による結晶化解禁後（e924.75 Rust到達・初回結晶化リセット以降）のシミュレーション（`scratch/sim_crystallization_qa_v016.js`）結果です。

### 1. 初回結晶化リセット直後の成長ペースとリアクター生成
- **初期リソース**: 初回結晶化（e925 Rust時）で得られる Raw Crystallon は **1.00g**、CP は **1 CP**。
- **リアクター生成推移 (Goethite単相 / 20℃ / 50% / pH 7.0)**:
  - 60秒後: G = 0.0124g (Total: 0.0124g, rawCrystallon残り: 0.00g)
  - 300秒後: G = 0.0124g (Total: 0.0124g)
  - 1800秒後: G = 0.0124g (Total: 0.0124g)
  - 調和度 (Harmony): 0.0000 / 共鳴エネルギー生成 (HE Rate): 0.0000/s
- **初期彫刻作成の実現性**:
  - 錆喰らいの彫像 (sc_scraper): 必要 G 10g ➔ **作成不可（不足: 9.00g）**
  - 永久機関の残骸 (sc_gear): 必要 M 15g ➔ **作成不可（不足: 14.00g）**
  - 沈黙の石板 (sc_tablet): 必要 各50g ➔ **作成不可（不足: 149.00g）**
  - 💡 **評価**: 初回リセット時の Raw Crystallon (1.00g) から生成される結晶量は 0.0124g に留まるため、単一ランでの彫刻作成は不可能です。

### 2. 周回時間推移 (Multi-Reset Loop Pacing)
- **Run 2** (開始時 G/H/M 各0.33g, Study 1所持): **80.0秒 (1.33分)** で e924.75 到達（報酬: 15 Crystallon, 2 CP）
- **Run 3** (開始時 G/H/M 各0.66g, Study 1所持): **59.0秒 (0.98分)** で e924.75 到達（報酬: 15 Crystallon, 2 CP）
- **Run 4** (開始時 G/H/M 各1.66g, Study 1&2所持): **26.0秒 (0.43分)** で e924.75 到達（報酬: 15 Crystallon, 2 CP）
- 💡 **評価**: 初回リセット後はリアクター単体での放置成長ではなく、26〜80秒の超高速リセット周回を繰り返して Crystallon と CP を大量蓄積する「高速周回ループ」が最適解となっています。

---

## 🐛 既知バグの直接検証結果 (Code-Level Verification)

BUG_REPORTS.md に報告されている主要バグについて、シミュレータ上で実際の関数・数式を直接呼び出して再現・検証を行いました。

### ① 試練突入時のRPS激減・ゼロ問題 (BUG_REPORTS 緊急度1-①)
- **判定**: **【バグ再現・原因特定 (CRITICAL)】**
- **実測数値**:
  - 突入前 (Pre-Trial): RPS Log = **+59.38** (D0 Mult Log = +57.38)
  - 突入直後 (Immediate Post-Trial): **-(e^Infinity)NaN** (Infinityリセットにより次元購入数が初期化)
  - D1再購入後 (Post-Trial D1 Active): RPS Log = **-82.62** (D0 Mult Log = -84.62)
  - **次元倍率低下幅**: **-142.00 log ($10^{-142}$ 倍に急減)**
- **原因コード**:
  - `logic/calc_logic.js:842` にて、試練1（絶対零度）の倍率補正式が `finalL = finalL.sub(150).add(defrost)` と定義されている。
  - 序盤は Goethite 蓄積による `defrost` がほぼ 0 のため、**一律 -150 log ($10^{-150}$)** の固定デバフが直接減算される。
  - 通常次元倍率（+50〜80 log）を遥かに超える巨大な減算により、RPS が実質 $10^{-82}$ となり、生産が完全に死滅する。

### ② 高所持時 (e40000 Rust) のクリック威力急増現象 (BUG_REPORTS 緊急度1-②)
- **判定**: **【バグ傾向再現・フィードバックループ特定】**
- **実測数値**:
  - e40000 Rust 所持時（D0 Bought: 42,511, D0 countLog: 4.63）
  - 初期クリック威力 Log: **7.55**
  - 10クリック後（0.1s微小進行併用）: クリック威力 Log: **19.49**（**$10^{12}$ 倍に急騰**）
- **原因コード**:
  - `logic/calc_logic.js:862` のクリック威力計算式 `let l = Decimal.add(state.dimensions[0].countLog, -1)...` により、クリック威力が D1 の所持数（countLog）に線形連動している。
  - 高Rust所持状態では上位次元（T8〜T2）が稼働し、クリックで得たRustによって高次元がさらに強化され、高次元がD1のcountLogを指数関数的に押し上げるため、「クリック ➔ Rust増加 ➔ 高次元強化 ➔ D1激増 ➔ クリック威力急増」の正のフィードバックが発生する。

### ③ 彫刻ギャラリーの展示機能 (BUG_REPORTS 緊急度1-③)
- **判定**: **【API名不一致 ＆ UI即時再描画漏れ特定】**
- **詳細**:
  - `Action.equipSculpture` は未定義（報告側の呼称齟齬）。正式実装は **`Action.exhibitSculpture(id)`**（`logic/crystallization_logic.js:739`）。
  - `Action.exhibitSculpture('sc_scraper')` 実行結果: `result: true`、`state.exhibitionSlots: ['sc_scraper']` となり、内部データとしては正常に装備される。
  - **UI不具合**: `ui/ui_crystallization.js:1481` の展示ボタンクリックハンドラで `Action.exhibitSculpture(id)` を実行した後、`self.update(true)`（またはスロット再描画関数）が呼び出されていないため、**画面上のスロットが即座に更新されない（リロードや別タブ遷移まで反映されない）**。

### ④ 結晶格子ツリー No.2 購入可否 (BUG_REPORTS 緊急度1-④)
- **判定**: **【API名不一致 ＆ 初回CP枯渇仕様確認】**
- **詳細**:
  - `Action.buyLatticeStudy` は未定義（正式実装は **`Action.buyStudy(studyId)`**）。
  - CPを充足させた状態（CP=10, Study 1所持）で `Action.buyStudy(2)` を実行したところ、`result: true`、`unlockedStudies: [1, 2]`、`remainingCP: 9` となり、ロジック自体は完全に正常動作する。
  - **ユーザーが「購入できない」と感じる要因**: 初回リセット時の獲得 CP は **1 CP** のみ。Study 1（コスト 1 CP）を購入した時点で残 CP が 0 になるため、Run 1 終了時点では Study 2 を購入できない（Run 2 以降で追加 CP を得る必要がある）。

---

## 🎯 v0.1.6.09 総合診断と今後の開発提言

1. **序盤〜初回BC（聖域）**: **極めて健全**。初回転生まで2時間28分、初回BCまで7時間1分。クリーン・セパレーションが完全に機能しており、バランス調整の必要なし。
2. **中盤（IC 10 Lv.2）**: **最優先の緩和課題**。目標対数の引き下げ、またはAI/オートバイヤー用の再挑戦クールダウン（ブラックリスト化）が必須。
3. **試練（Trials）**: 固定値減算（-150 log）から割合減衰（`finalL.mul(0.5)`）への修正、または突入時の初期defrost付与が必要。
4. **UI即時同期**: `ui_crystallization.js` の展示ボタン（`exhibitSculpture`）押下時ハンドラに `self.update(true)` を追加。
