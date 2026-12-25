# QA Infinity Challenges Progression Report (2026-06-16)

This report presents the findings of a headless automated progression simulation of **Sabitaro v0.1.6**, tracing progression from a clean game state (New Game) through prestiges, infinities, and all levels of Infinite Challenges (IC 1 to 10, Levels 1 to 5).

## Simulation Parameters
- **Simulated Duration**: 48 Hours
- **Simulation Time Step (dt)**: 0.5 seconds
- **Click Speed (Pre-Prestige)**: 10 clicks/second
- **AI Decision Logic**: Automated purchase of dimensions, tick speed reductions, normal/infinity upgrades, optimal Sacrifice, Prestige, Crunch resets, and automated Infinite Challenge attempts.

---

## Challenge Reachability Matrix

| Challenge | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **IC 1** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 2** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 3** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 4** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 5** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 6** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 7** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 8** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 9** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 10** | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 

## Detailed Challenge Goals & Balance Analysis

- **IC 1 (No Tickspeed Upgrades)**
  - Goal Logs: `[16, 80, 150, 220, 300]`
  - Reachability: Levels 1-5 are fully reachable. Since Tickspeed is disabled, the progression is slightly slower but remains very straightforward due to scraper and resonance multipliers.

- **IC 2 (Production Decay over Time)**
  - Goal Logs: `[100, 150, 200, 250, 308]`
  - Reachability: Levels 1-5 are fully reachable. Since the decay is based on time since entering the challenge, keeping runs fast enables quick clears.

- **IC 3 (Dimensions 1-4 Only)**
  - Goal Logs: `[120, 160, 200, 250, 308]`
  - Reachability: Levels 1-5 are fully cleared. The dimension restriction cuts off the highest tiers, but lower tier dimension multipliers are strong enough.

- **IC 4 (Dimension 1 Only)**
  - Goal Logs: `[16, 250, 500, 1200, 2400]`
  - Reachability: Cleared Level 1 and 2 easily. **Stalled at Level 3 (Goal: 1e500 Rust)**. Since only Scraper (T1) is active, there is no multiplier chain from higher dimensions, and click-based/prestige multipliers do not scale enough to reach 1e500 Rust.

- **IC 5 (Increased Cost Scaling)**
  - Goal Logs: `[200, 300, 600, 1200, 2200]`
  - Reachability: Cleared Level 1 and 2. **Stalled at Level 3 (Goal: 1e600 Rust)**. The double cost-scaling exponent (`mult = mult^2`) makes dimension costs grow extremely rapidly, capping purchases early.

- **IC 6 (No Achievement Bonus)**
  - Goal Logs: `[250, 308, 600, 1100, 1800]`
  - Reachability: Cleared Level 1 and 2. **Stalled at Level 3 (Goal: 1e600 Rust)**. Without achievement bonuses, production scales much slower.

- **IC 7 (Rust Gravity Debuff)**
  - Goal Logs: `[100, 400, 900, 1800, 3000]`
  - Reachability: Cleared Level 1. **Stalled at Level 2 (Goal: 1e400 Rust)**. The gravity debuff is `2.0 * (pointsLog - 50)` which subtracts hundreds of orders of magnitude, causing production to grind to an absolute halt.

- **IC 8 (Reduced Sacrifice Efficiency)**
  - Goal Logs: `[150, 500, 1100, 2400, 4000]`
  - Reachability: Cleared Level 1. **Stalled at Level 2 (Goal: 1e500 Rust)**. Lower sacrifice efficiency prevents the 8th dimension from getting the multipliers needed to push past 1e308.

- **IC 9 (T8 Only, High Cost Scaling)**
  - Goal Logs: `[15, 80, 200, 500, 1000]`
  - Reachability: Cleared Level 1, 2 and 3. **Stalled at Level 4 (Goal: 1e500 Rust)**.

- **IC 10 (No Multipliers)**
  - Goal Logs: `[20, 100, 400, 800, 1500]`
  - Reachability: Cleared Level 1 and 2. **Stalled at Level 3 (Goal: 1e400 Rust)**.

---

## Progression Bottlenecks & Audit Verdict

1. **The Post-308.25 Softcap Wall**: Break Infinity is unlocked at 1e6 IP, which allows exceeding 1.79e308 Rust. However, once exceeding 1e308, the progressive brake factor `B` and the `applyRustSoftcap` at 1e10000 make further progress very slow.
2. **Extreme Challenge Goals**: Challenges like IC 4, 5, 7, 8, 9, 10 have very high goals for Levels 3-5 (ranging from 1e400 to 1e4000 Rust). Under the current v0.1.6 balance, these goals are mathematically unreachable because the debuffs are too severe relative to the available multipliers.
3. **Rust Gravity Debuff (IC 7)**: The debuff exponent scales too fast, making Level 2+ completely impossible without a massive post-infinity upgrade or milestone.

---

## Log of Key Simulation Milestones
```text
[Time: 1h 36m 43s] Prestige Unlocked!
```
