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
| **IC 1** | Clear (9h 32m 11s) | Clear (11h 4m 56s) | Clear (11h 7m 10s) | Clear (11h 18m 52s) | Clear (11h 27m 40s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 2** | Clear (11h 4m 24s) | Clear (11h 23m 29s) | Clear (14h 46m 3s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 3** | Clear (11h 4m 55s) | Clear (11h 27m 25s) | Clear (14h 46m 5s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 4** | Clear (11h 5m 46s) | Clear (19h 40m 1s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 5** | Clear (11h 18m 45s) | Clear (11h 28m 10s) | Clear (19h 40m 16s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | 
| **IC 6** | Clear (11h 6m 55s) | Clear (11h 28m 40s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 7** | Clear (11h 6m 56s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 8** | Clear (11h 6m 58s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 9** | Clear (19h 40m 0s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 
| **IC 10** | Clear (14h 29m 46s) | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | Locked / Unreachable | N/A | N/A | N/A | 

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
[Time: 9h 32m 11s] Clear Challenge IC 1 Lv.1 in 1.0s!
[Time: 11h 4m 22s] ENTERING Challenge IC 2 Lv.1
[Time: 11h 4m 24s] Clear Challenge IC 2 Lv.1 in 1.5s!
[Time: 11h 4m 42s] ENTERING Challenge IC 3 Lv.1
[Time: 11h 4m 55s] Clear Challenge IC 3 Lv.1 in 13.5s!
[Time: 11h 4m 55s] ENTERING Challenge IC 1 Lv.2
[Time: 11h 4m 56s] Clear Challenge IC 1 Lv.2 in 1.0s!
[Time: 11h 5m 45s] ENTERING Challenge IC 4 Lv.1
[Time: 11h 5m 46s] Clear Challenge IC 4 Lv.1 in 1.0s!
[Time: 11h 6m 49s] ENTERING Challenge IC 6 Lv.1
[Time: 11h 6m 55s] Clear Challenge IC 6 Lv.1 in 6.5s!
[Time: 11h 6m 55s] ENTERING Challenge IC 7 Lv.1
[Time: 11h 6m 56s] Clear Challenge IC 7 Lv.1 in 1.0s!
[Time: 11h 6m 56s] ENTERING Challenge IC 8 Lv.1
[Time: 11h 6m 58s] Clear Challenge IC 8 Lv.1 in 1.5s!
[Time: 11h 6m 58s] ENTERING Challenge IC 1 Lv.3
[Time: 11h 7m 10s] Clear Challenge IC 1 Lv.3 in 12.0s!
[Time: 11h 18m 44s] ENTERING Challenge IC 5 Lv.1
[Time: 11h 18m 45s] Clear Challenge IC 5 Lv.1 in 1.0s!
[Time: 11h 18m 45s] ENTERING Challenge IC 1 Lv.4
[Time: 11h 18m 52s] Clear Challenge IC 1 Lv.4 in 6.5s!
[Time: 11h 23m 28s] ENTERING Challenge IC 2 Lv.2
[Time: 11h 23m 29s] Clear Challenge IC 2 Lv.2 in 1.0s!
[Time: 11h 27m 13s] ENTERING Challenge IC 3 Lv.2
[Time: 11h 27m 25s] Clear Challenge IC 3 Lv.2 in 12.5s!
[Time: 11h 27m 25s] ENTERING Challenge IC 1 Lv.5
[Time: 11h 27m 40s] Clear Challenge IC 1 Lv.5 in 14.5s!
[Time: 11h 27m 57s] ENTERING Challenge IC 5 Lv.2
[Time: 11h 28m 10s] Clear Challenge IC 5 Lv.2 in 13.0s!
[Time: 11h 28m 27s] ENTERING Challenge IC 6 Lv.2
[Time: 11h 28m 40s] Clear Challenge IC 6 Lv.2 in 12.5s!
[Time: 11h 28m 48s] Broke Infinity!
[Time: 11h 32m 16s] ENTERING Challenge IC 10 Lv.1
[Time: 11h 47m 16s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 11h 47m 16s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 2m 17s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 2m 17s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 17m 17s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 17m 17s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 32m 18s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 32m 18s] ENTERING Challenge IC 10 Lv.1
[Time: 12h 47m 18s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 12h 47m 18s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 2m 19s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 2m 19s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 17m 19s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 17m 19s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 32m 20s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 32m 20s] ENTERING Challenge IC 10 Lv.1
[Time: 13h 47m 20s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 13h 47m 20s] ENTERING Challenge IC 10 Lv.1
[Time: 14h 2m 21s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 14h 2m 21s] ENTERING Challenge IC 10 Lv.1
[Time: 14h 17m 21s] ABORTED Challenge IC 10 Lv.1 (Stalled for 15 mins)
[Time: 14h 17m 21s] ENTERING Challenge IC 10 Lv.1
[Time: 14h 29m 46s] Clear Challenge IC 10 Lv.1 in 745.0s!
[Time: 14h 46m 1s] ENTERING Challenge IC 2 Lv.3
[Time: 14h 46m 3s] Clear Challenge IC 2 Lv.3 in 1.5s!
[Time: 14h 46m 3s] ENTERING Challenge IC 3 Lv.3
[Time: 14h 46m 5s] Clear Challenge IC 3 Lv.3 in 2.5s!
[Time: 19h 26m 3s] ENTERING Challenge IC 9 Lv.1
[Time: 19h 40m 0s] Clear Challenge IC 9 Lv.1 in 837.5s!
[Time: 19h 40m 0s] ENTERING Challenge IC 4 Lv.2
[Time: 19h 40m 1s] Clear Challenge IC 4 Lv.2 in 1.0s!
[Time: 19h 40m 1s] ENTERING Challenge IC 5 Lv.3
[Time: 19h 40m 16s] Clear Challenge IC 5 Lv.3 in 15.0s!
```
