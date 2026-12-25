# QA Infinity Challenges Progression Report (2026-06-17)

This report presents the findings of a headless automated progression simulation of **Sabitaro v0.1.7**, tracing progression from a clean game state (New Game) through prestiges, infinities, and all levels of Infinite Challenges (IC 1 to 5 up to Level 8, and IC 6 to 10 up to Level 5).

## Simulation Parameters
- **Simulated Duration**: 48 Hours
- **Simulation Time Step (dt)**: 0.5 seconds
- **Click Speed (Pre-Prestige)**: 10 clicks/second
- **AI Decision Logic**: Automated purchase of dimensions, tick speed reductions, normal/infinity upgrades, optimal Sacrifice, Prestige, Crunch resets, and automated Infinite Challenge attempts.

---

## Challenge Reachability Matrix

| Challenge | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 | Level 8 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **IC 1** | Clear (9h 32m 12s) | Clear (10h 40m 18s) | Clear (10h 42m 47s) | Clear (10h 55m 29s) | Clear (11h 4m 32s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 2** | Clear (10h 39m 46s) | Clear (11h 0m 23s) | Clear (14h 23m 48s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 3** | Clear (10h 40m 17s) | Clear (11h 4m 17s) | Clear (14h 23m 59s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 4** | Clear (10h 41m 27s) | Clear (40h 23m 58s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 5** | Clear (10h 55m 22s) | Clear (11h 5m 2s) | Clear (40h 24m 13s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 6** | Clear (10h 42m 32s) | Clear (11h 5m 32s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 7** | Clear (10h 42m 33s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 8** | Clear (10h 42m 35s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 9** | Clear (40h 23m 57s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 10** | Clear (14h 7m 12s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 

## Detailed Challenge Goals & Balance Analysis

- **IC 1 (No Tickspeed Upgrades)**
  - Goal Logs: `[16, 80, 150, 220, 300, 450, 800, 1200]`
  - Reachability: Levels 1-8 are evaluated. Since Tickspeed is disabled, the progression is slightly slower but remains very straightforward due to scraper and resonance multipliers.

- **IC 2 (Production Decay over Time)**
  - Goal Logs: `[120, 220, 350, 500, 700, 924, 1600, 2600]`
  - Reachability: Levels 1-8 are evaluated. Since the decay is based on time since entering the challenge, keeping runs fast enables quick clears.

- **IC 3 (Dimensions 1-4 Only)**
  - Goal Logs: `[120, 160, 200, 250, 308, 360, 650, 1000]`
  - Reachability: Levels 1-8 are evaluated. The dimension restriction cuts off the highest tiers, but lower tier dimension multipliers are strong enough.

- **IC 4 (Dimension 1 Only)**
  - Goal Logs: `[16, 50, 80, 120, 200, 350, 750, 1200]`
  - Reachability: Levels 1-8 are evaluated.

- **IC 5 (Increased Cost Scaling)**
  - Goal Logs: `[200, 300, 420, 560, 750, 850, 1400, 2200]`
  - Reachability: Levels 1-8 are evaluated.

- **IC 6 (No Achievement Bonus)**
  - Goal Logs: `[250, 308, 600, 1100, 1800]`

- **IC 7 (Rust Gravity Debuff)**
  - Goal Logs: `[100, 400, 900, 1800, 3000]`

- **IC 8 (Reduced Sacrifice Efficiency)**
  - Goal Logs: `[150, 500, 1100, 2400, 4000]`

- **IC 9 (T8 Only, High Cost Scaling)**
  - Goal Logs: `[15, 80, 200, 500, 1000]`

- **IC 10 (No Multipliers)**
  - Goal Logs: `[20, 100, 400, 800, 1500]`

---

## Progression Bottlenecks & Audit Verdict

1. **Rust Crystallization (e924 Rust)**: We check if the player reached e924 Rust.
2. **Post-308.25 Progression**: Under the new balance adjustments (including BI upgrades and IC scaling rewards), we examine if progression flows smoothly.

---

## Log of Key Simulation Milestones
```text
[Time: 2h 16m 7s] Prestige Unlocked!
[Time: 9h 32m 10s] Infinity Reached!
[Time: 9h 32m 10s] ENTERING Challenge IC 1 Lv.1
[Time: 9h 32m 12s] Clear Challenge IC 1 Lv.1 in 2.0s!
[Time: 10h 39m 44s] ENTERING Challenge IC 2 Lv.1
[Time: 10h 39m 46s] Clear Challenge IC 2 Lv.1 in 1.5s!
[Time: 10h 40m 4s] ENTERING Challenge IC 3 Lv.1
[Time: 10h 40m 17s] Clear Challenge IC 3 Lv.1 in 13.0s!
[Time: 10h 40m 17s] ENTERING Challenge IC 1 Lv.2
[Time: 10h 40m 18s] Clear Challenge IC 1 Lv.2 in 1.0s!
[Time: 10h 41m 26s] ENTERING Challenge IC 4 Lv.1
[Time: 10h 41m 27s] Clear Challenge IC 4 Lv.1 in 1.0s!
[Time: 10h 42m 23s] ENTERING Challenge IC 6 Lv.1
[Time: 10h 42m 32s] Clear Challenge IC 6 Lv.1 in 9.5s!
[Time: 10h 42m 32s] ENTERING Challenge IC 7 Lv.1
[Time: 10h 42m 33s] Clear Challenge IC 7 Lv.1 in 1.0s!
[Time: 10h 42m 33s] ENTERING Challenge IC 8 Lv.1
[Time: 10h 42m 35s] Clear Challenge IC 8 Lv.1 in 1.5s!
[Time: 10h 42m 35s] ENTERING Challenge IC 1 Lv.3
[Time: 10h 42m 47s] Clear Challenge IC 1 Lv.3 in 12.0s!
[Time: 10h 55m 21s] ENTERING Challenge IC 5 Lv.1
[Time: 10h 55m 22s] Clear Challenge IC 5 Lv.1 in 1.0s!
[Time: 10h 55m 22s] ENTERING Challenge IC 1 Lv.4
[Time: 10h 55m 29s] Clear Challenge IC 1 Lv.4 in 6.5s!
[Time: 11h 0m 22s] ENTERING Challenge IC 2 Lv.2
[Time: 11h 0m 23s] Clear Challenge IC 2 Lv.2 in 1.0s!
[Time: 11h 4m 5s] ENTERING Challenge IC 3 Lv.2
[Time: 11h 4m 17s] Clear Challenge IC 3 Lv.2 in 12.5s!
[Time: 11h 4m 17s] ENTERING Challenge IC 1 Lv.5
[Time: 11h 4m 32s] Clear Challenge IC 1 Lv.5 in 14.5s!
[Time: 11h 4m 49s] ENTERING Challenge IC 5 Lv.2
[Time: 11h 5m 2s] Clear Challenge IC 5 Lv.2 in 13.0s!
[Time: 11h 5m 19s] ENTERING Challenge IC 6 Lv.2
[Time: 11h 5m 32s] Clear Challenge IC 6 Lv.2 in 12.5s!
[Time: 11h 6m 6s] Broke Infinity!
[Time: 11h 9m 30s] ENTERING Challenge IC 10 Lv.1
[Time: 11h 24m 31s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 11h 24m 31s] ENTERING Challenge IC 10 Lv.1
[Time: 11h 39m 31s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 11h 39m 31s] ENTERING Challenge IC 10 Lv.1
[Time: 11h 54m 32s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 11h 54m 32s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 9m 32s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 9m 32s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 24m 33s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 24m 33s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 39m 33s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 39m 33s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 54m 34s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 54m 34s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 9m 34s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 9m 34s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 24m 35s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 24m 35s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 39m 35s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 39m 35s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 54m 36s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 54m 36s] ENTERING Challenge IC 10 Lv.1
[Time: 14h 7m 12s] Clear Challenge IC 10 Lv.1 in 756.0s!
[Time: 14h 23m 47s] ENTERING Challenge IC 2 Lv.3
[Time: 14h 23m 48s] Clear Challenge IC 2 Lv.3 in 1.0s!
[Time: 14h 23m 48s] ENTERING Challenge IC 3 Lv.3
[Time: 14h 23m 59s] Clear Challenge IC 3 Lv.3 in 11.5s!
[Time: 15h 39m 37s] ENTERING Challenge IC 9 Lv.1
[Time: 15h 54m 37s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 15h 54m 37s] ENTERING Challenge IC 9 Lv.1
[Time: 16h 9m 38s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 16h 9m 38s] ENTERING Challenge IC 9 Lv.1
[Time: 16h 24m 38s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 16h 24m 38s] ENTERING Challenge IC 9 Lv.1
[Time: 16h 39m 39s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 16h 39m 39s] ENTERING Challenge IC 9 Lv.1
[Time: 16h 54m 39s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 16h 54m 39s] ENTERING Challenge IC 9 Lv.1
[Time: 17h 9m 40s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 17h 9m 40s] ENTERING Challenge IC 9 Lv.1
[Time: 17h 24m 40s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 17h 24m 40s] ENTERING Challenge IC 9 Lv.1
[Time: 17h 39m 41s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 17h 39m 41s] ENTERING Challenge IC 9 Lv.1
[Time: 17h 54m 41s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 17h 54m 41s] ENTERING Challenge IC 9 Lv.1
[Time: 18h 9m 42s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 18h 9m 42s] ENTERING Challenge IC 9 Lv.1
[Time: 18h 24m 42s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 18h 24m 42s] ENTERING Challenge IC 9 Lv.1
[Time: 18h 39m 43s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 18h 39m 43s] ENTERING Challenge IC 9 Lv.1
[Time: 18h 54m 43s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 18h 54m 43s] ENTERING Challenge IC 9 Lv.1
[Time: 19h 9m 44s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 19h 9m 44s] ENTERING Challenge IC 9 Lv.1
[Time: 19h 24m 44s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 19h 24m 44s] ENTERING Challenge IC 9 Lv.1
[Time: 19h 39m 45s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 19h 39m 45s] ENTERING Challenge IC 9 Lv.1
[Time: 19h 54m 45s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 19h 54m 45s] ENTERING Challenge IC 9 Lv.1
[Time: 20h 9m 46s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 20h 9m 46s] ENTERING Challenge IC 9 Lv.1
[Time: 20h 24m 46s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 20h 24m 46s] ENTERING Challenge IC 9 Lv.1
[Time: 20h 39m 47s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 20h 39m 47s] ENTERING Challenge IC 9 Lv.1
[Time: 20h 54m 47s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 20h 54m 47s] ENTERING Challenge IC 9 Lv.1
[Time: 21h 9m 48s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 21h 9m 48s] ENTERING Challenge IC 9 Lv.1
[Time: 21h 24m 48s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 21h 24m 48s] ENTERING Challenge IC 9 Lv.1
[Time: 21h 39m 49s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 21h 39m 49s] ENTERING Challenge IC 9 Lv.1
[Time: 21h 54m 49s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 21h 54m 49s] ENTERING Challenge IC 9 Lv.1
[Time: 22h 9m 50s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 22h 9m 50s] ENTERING Challenge IC 9 Lv.1
[Time: 22h 24m 50s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 22h 24m 50s] ENTERING Challenge IC 9 Lv.1
[Time: 22h 39m 51s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 22h 39m 51s] ENTERING Challenge IC 9 Lv.1
[Time: 22h 54m 51s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 22h 54m 51s] ENTERING Challenge IC 9 Lv.1
[Time: 23h 9m 52s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 23h 9m 52s] ENTERING Challenge IC 9 Lv.1
[Time: 23h 24m 52s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 23h 24m 52s] ENTERING Challenge IC 9 Lv.1
[Time: 23h 39m 53s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 23h 39m 53s] ENTERING Challenge IC 9 Lv.1
[Time: 23h 54m 53s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 23h 54m 53s] ENTERING Challenge IC 9 Lv.1
[Time: 24h 9m 54s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 24h 9m 54s] ENTERING Challenge IC 9 Lv.1
[Time: 24h 24m 54s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 24h 24m 54s] ENTERING Challenge IC 9 Lv.1
[Time: 24h 39m 55s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 24h 39m 55s] ENTERING Challenge IC 9 Lv.1
[Time: 24h 54m 55s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 24h 54m 55s] ENTERING Challenge IC 9 Lv.1
[Time: 25h 9m 56s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 25h 9m 56s] ENTERING Challenge IC 9 Lv.1
[Time: 25h 24m 56s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 25h 24m 56s] ENTERING Challenge IC 9 Lv.1
[Time: 25h 39m 57s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 25h 39m 57s] ENTERING Challenge IC 9 Lv.1
[Time: 25h 54m 57s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 25h 54m 57s] ENTERING Challenge IC 9 Lv.1
[Time: 26h 9m 58s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 26h 9m 58s] ENTERING Challenge IC 9 Lv.1
[Time: 26h 24m 58s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 26h 24m 58s] ENTERING Challenge IC 9 Lv.1
[Time: 26h 39m 59s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 26h 39m 59s] ENTERING Challenge IC 9 Lv.1
[Time: 26h 54m 59s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 26h 54m 59s] ENTERING Challenge IC 9 Lv.1
[Time: 27h 10m 0s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 27h 10m 0s] ENTERING Challenge IC 9 Lv.1
[Time: 27h 25m 0s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 27h 25m 0s] ENTERING Challenge IC 9 Lv.1
[Time: 27h 40m 1s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 27h 40m 1s] ENTERING Challenge IC 9 Lv.1
[Time: 27h 55m 1s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 27h 55m 1s] ENTERING Challenge IC 9 Lv.1
[Time: 28h 10m 2s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 28h 10m 2s] ENTERING Challenge IC 9 Lv.1
[Time: 28h 25m 2s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 28h 25m 2s] ENTERING Challenge IC 9 Lv.1
[Time: 28h 40m 3s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 28h 40m 3s] ENTERING Challenge IC 9 Lv.1
[Time: 28h 55m 3s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 28h 55m 3s] ENTERING Challenge IC 9 Lv.1
[Time: 29h 10m 4s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 29h 10m 4s] ENTERING Challenge IC 9 Lv.1
[Time: 29h 25m 4s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 29h 25m 4s] ENTERING Challenge IC 9 Lv.1
[Time: 29h 40m 5s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 29h 40m 5s] ENTERING Challenge IC 9 Lv.1
[Time: 29h 55m 5s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 29h 55m 5s] ENTERING Challenge IC 9 Lv.1
[Time: 30h 10m 6s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 30h 10m 6s] ENTERING Challenge IC 9 Lv.1
[Time: 30h 25m 6s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 30h 25m 6s] ENTERING Challenge IC 9 Lv.1
[Time: 30h 40m 7s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 30h 40m 7s] ENTERING Challenge IC 9 Lv.1
[Time: 30h 55m 7s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 30h 55m 7s] ENTERING Challenge IC 9 Lv.1
[Time: 31h 10m 8s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 31h 10m 8s] ENTERING Challenge IC 9 Lv.1
[Time: 31h 25m 8s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 31h 25m 8s] ENTERING Challenge IC 9 Lv.1
[Time: 31h 40m 9s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 31h 40m 9s] ENTERING Challenge IC 9 Lv.1
[Time: 31h 55m 9s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 31h 55m 9s] ENTERING Challenge IC 9 Lv.1
[Time: 32h 10m 10s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 32h 10m 10s] ENTERING Challenge IC 9 Lv.1
[Time: 32h 25m 10s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 32h 25m 10s] ENTERING Challenge IC 9 Lv.1
[Time: 32h 40m 11s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 32h 40m 11s] ENTERING Challenge IC 9 Lv.1
[Time: 32h 55m 11s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 32h 55m 11s] ENTERING Challenge IC 9 Lv.1
[Time: 33h 10m 12s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 33h 10m 12s] ENTERING Challenge IC 9 Lv.1
[Time: 33h 25m 12s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 33h 25m 12s] ENTERING Challenge IC 9 Lv.1
[Time: 33h 40m 13s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 33h 40m 13s] ENTERING Challenge IC 9 Lv.1
[Time: 33h 55m 13s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 33h 55m 13s] ENTERING Challenge IC 9 Lv.1
[Time: 34h 10m 14s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 34h 10m 14s] ENTERING Challenge IC 9 Lv.1
[Time: 34h 25m 14s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 34h 25m 14s] ENTERING Challenge IC 9 Lv.1
[Time: 34h 40m 15s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 34h 40m 15s] ENTERING Challenge IC 9 Lv.1
[Time: 34h 55m 15s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 34h 55m 15s] ENTERING Challenge IC 9 Lv.1
[Time: 35h 10m 16s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 35h 10m 16s] ENTERING Challenge IC 9 Lv.1
[Time: 35h 25m 16s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 35h 25m 16s] ENTERING Challenge IC 9 Lv.1
[Time: 35h 40m 17s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 35h 40m 17s] ENTERING Challenge IC 9 Lv.1
[Time: 35h 55m 17s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 35h 55m 17s] ENTERING Challenge IC 9 Lv.1
[Time: 36h 10m 18s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 36h 10m 18s] ENTERING Challenge IC 9 Lv.1
[Time: 36h 25m 18s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 36h 25m 18s] ENTERING Challenge IC 9 Lv.1
[Time: 36h 40m 19s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 36h 40m 19s] ENTERING Challenge IC 9 Lv.1
[Time: 36h 55m 19s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 36h 55m 19s] ENTERING Challenge IC 9 Lv.1
[Time: 37h 10m 20s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 37h 10m 20s] ENTERING Challenge IC 9 Lv.1
[Time: 37h 25m 20s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 37h 25m 20s] ENTERING Challenge IC 9 Lv.1
[Time: 37h 40m 21s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 37h 40m 21s] ENTERING Challenge IC 9 Lv.1
[Time: 37h 55m 21s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 37h 55m 21s] ENTERING Challenge IC 9 Lv.1
[Time: 38h 10m 22s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 38h 10m 22s] ENTERING Challenge IC 9 Lv.1
[Time: 38h 25m 22s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 38h 25m 22s] ENTERING Challenge IC 9 Lv.1
[Time: 38h 40m 23s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 38h 40m 23s] ENTERING Challenge IC 9 Lv.1
[Time: 38h 55m 23s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 38h 55m 23s] ENTERING Challenge IC 9 Lv.1
[Time: 39h 10m 24s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 39h 10m 24s] ENTERING Challenge IC 9 Lv.1
[Time: 39h 25m 24s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 39h 25m 24s] ENTERING Challenge IC 9 Lv.1
[Time: 39h 40m 25s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 39h 40m 25s] ENTERING Challenge IC 9 Lv.1
[Time: 39h 55m 25s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 39h 55m 25s] ENTERING Challenge IC 9 Lv.1
[Time: 40h 10m 26s] ABORTED Challenge IC 9 Lv.1 (Stalled for 15 mins)
[Time: 40h 10m 26s] ENTERING Challenge IC 9 Lv.1
[Time: 40h 23m 57s] Clear Challenge IC 9 Lv.1 in 811.0s!
[Time: 40h 23m 57s] ENTERING Challenge IC 4 Lv.2
[Time: 40h 23m 58s] Clear Challenge IC 4 Lv.2 in 1.0s!
[Time: 40h 23m 58s] ENTERING Challenge IC 5 Lv.3
[Time: 40h 24m 13s] Clear Challenge IC 5 Lv.3 in 15.0s!
```
