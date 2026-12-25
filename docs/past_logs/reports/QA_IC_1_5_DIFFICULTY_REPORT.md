# ⚔️ QA Progression Analysis: Optimal Difficulty Structure for Infinite Challenges 1-5 (IC 1-5)
**Date**: 2026-06-16  
**Auditor**: Sabitaro QA Subagent  
**Version**: Sabitaro v0.1.6/v0.1.7  
**Target File**: `docs/past_logs/reports/QA_IC_1_5_DIFFICULTY_REPORT.md`

---

## 📊 1. Executive Summary

This progression audit evaluates two difficulty design patterns for the expansion levels (Lv. 6-8) of Infinite Challenges 1 to 5 (IC 1-5) in **Sabitaro v0.1.7**:
- **Option A (Pre-Crystallization only)**: Squeezing all levels (Lv. 1-8) of IC 1-5 below the Rust Crystallization threshold ($e924$ Rust).
- **Option B (Mixed/Post-Crystallization split)**: Treating Lv. 1-5 (or 1-6) as Pre-Crystallization content, and high levels (Lv. 6-8) as Post-Crystallization content, scaling up to $e1000$ to $e3000+$ Rust.

### 🏆 Core Recommendation
We **strongly recommend Option B (Mixed/Post-Crystallization split)**. 

Headless automated progression simulations under maxed-out Pre-Crystallization parameters demonstrate that the severe debuffs in IC 1, 3, 4, and 5 impose **hard mathematical ceilings** on Rust production. Trying to squeeze Lv. 6-8 goals below these ceilings (Option A) would result in a severely cramped progression curve (especially for IC 4, where the limit is $e92$ Rust), ruining the sense of progression. 

Option B provides a natural progression loop: players hit a wall in the mid-to-high levels of Infinite Challenges, perform Rust Crystallization to obtain powerful reactor and gallery statue buffs, and return to conquer the high levels of the challenges.

---

## 🧪 2. Simulation Methodology & Parameters

To establish the absolute limits of Pre-Crystallization, we simulated the game inside a headless Node.js environment under a **maxed-out Pre-Crystallization state** (which represents the absolute limit of player power before performing Crystallization at $e924$ Rust):

### ⚙️ State Configuration
- **Infinity Points (IP)**: Tested at $e12$ (the maximum realistic Pre-Crystallization IP), $e20$, $e30$ (cheat/impossible Pre-Crystallization values), and $e100$ (Post-Crystallization IP).
- **Prestige Points (PP)**: $e150$ PP (starts at $-Infinity$ on challenge entry, but automatically accumulated during the run via the prestige autobuyer).
- **Upgrades**: All 26 Normal Upgrades purchased (including the 4 new BI upgrades `bi_rust_upg_1` to `bi_rust_upg_4`).
- **Infinity Upgrades**: All 18 Infinity Upgrades purchased (including `inf_unspent`, `inf_dim_pow`, `gal_polish`, and `passive_crunch`).
- **Achievements**: All 45 Pre-Crystallization achievements unlocked (providing massive passive multiplier boosts).
- **Autobuyers**: Auto-dimension, auto-tickspeed, and auto-sacrifice active.
- **Prestige Autobuyer**: Active, configured in dynamic time mode (resets every 10 simulated seconds to build up PP inside the challenge).
- **Crunch Autobuyer**: Disabled (to prevent exiting/clearing the challenge early, allowing Rust to run to its absolute maximum stall point).

Each simulation was run for **1.5 simulated hours** (5,400 ticks at $dt = 0.5$s) to ensure that the production curve completely flattened and stalled.

---

## 📈 3. Parameter Sweep Results

The maximum reachable Rust ($pointsLog$) inside each challenge across different IP levels under the redesigned balancing is documented below:

| Challenge | IP = e12 (Pre-Cryst Limit) | IP = e20 (Impossible Pre-Cryst) | IP = e30 (Impossible Pre-Cryst) | IP = e100 (Post-Cryst Layer) |
| :--- | :---: | :---: | :---: | :---: |
| **IC 1 (No Tickspeed)** | $e628.47$ | $e655.23$ | $e806.32$ | $e1272.71$ |
| **IC 2 (Time Decay)** | **$e1.00$** *(Stalled)* | **$e1.00$** *(Stalled)* | **$e1.00$** *(Stalled)* | **$e2600.00+$** *(Cleared)* |
| **IC 3 (Dim 1-4 Only)** | $e363.29$ | $e402.98$ | $e451.60$ | $e796.60$ |
| **IC 4 (Dim 1 Only)** | $e92.59$ | $e103.06$ | $e115.52$ | $e202.10$ |
| **IC 5 (Cost Scaling)** | $e863.75$ | $e947.31$ | $e1058.09$ | $e1814.56$ |

### 🛠️ Redesigned IC 2 (Time Decay) Stalling Mechanics
Under the previous linear decay, IC 2 was cleared easily because a fixed production floor (`pointsLog - 12`) guaranteed linear growth regardless of time. In the redesigned version:
1. **Quadratic Time Decay**: Dimension multiplier log is decayed by $0.02 \times T_{sec}^2$ where $T_{sec}$ is the elapsed seconds since entering the challenge.
2. **Level-Scaling Production Floor**: The production floor offset scales with the level attempted: `minRPSLog = safePointsLog - (12 + level * 3)` (where `level` is the completed levels of IC 2, i.e., $level=5$ for Lv. 6, yielding an offset of $27$).
3. **The Deadlock Effect**: 
   - **Lv. 5 (e308 Goal)** is successfully cleared in **1.0 to 1.5 seconds** before decay can accumulate.
   - **Lv. 6 (e924 Goal)** requires much more time under Pre-Crystallization constraints. Because of the scaling offset ($-27$ log), the initial production is extremely small and decays immediately, locking the player to the minimum production floor at $e1.00$ Rust. Progression from $e1.00$ at a rate of $10^{-26}$ Rust/sec would mathematically take $10^{27}$ seconds, effectively deadlocking the challenge.
   - **Post-Crystallization**: Massive reactor boosts (Goethite, Hematite, Magnetite) provide enough starting production multipliers to overwhelm the decay for hundreds of seconds, allowing easy clearing.

---

## 🔍 4. Analysis of Design Options

### ❌ Option A: Pre-Crystallization Only (Failure Cases)
In this option, all levels (Lv. 1-8) of IC 1-5 must be beatable before the player reaches $e924$ Rust and crystallizes. 

- **IC 4 (Dimension 1 Only) Wall**: Under Pre-Crystallization constraints, the absolute maximum Rust reachable is **$e92.59$ Rust**. Because the cost of Dimension 1 scales exponentially (by a factor of $15$ or $13.5$ per 10 bought) and there is no dimension chain to multiply production, the player stalls when they can no longer afford D1. 
  - Squeezing levels 2-8 of IC 4 into the tiny window between $e16$ and $e92$ (e.g. goals like $30, 45, 60, 75, 85, 92$) makes the levels feel virtually identical, removing any sense of progression.
  - The existing goal for Lv. 2 is already $e250$ (or $e120$ in the v0.1.7 plan), which is **mathematically impossible** to clear pre-crystallization. We would have to heavily nerf the existing levels.
- **IC 3 (Dim 1-4 Only) Wall**: Stalls at **$e363.29$ Rust**. Lv. 6-8 goals would have to be squeezed below $e363$.
- **IC 1 (No Tickspeed) Wall**: Stalls at **$e628.47$ Rust**. Lv. 7-8 goals would have to be squeezed below $e628$.
- **IC 5 (Cost Scaling) Wall**: Stalls at **$e863.75$ Rust**.

Option A fails because it forces the developer to shrink the goals of later levels to match artificial, low boundaries, resulting in a flat and unrewarding difficulty curve.

---

###  Option B: Mixed/Post-Crystallization Split (Superior Design)
In this option, Lv. 1-5 (or 1-6) of IC 1-5 are Pre-Crystallization content (cleared before $e924$), while the higher levels (Lv. 6-8) are treated as Post-Crystallization content.

- **System Integration**: Option B integrates the new Crystallization system directly with the Infinite Challenges. The player hits a hard progression wall in the challenges, which motivates them to push for $e924$ Rust in the main game, trigger Crystallization, and use their new reactor buffers (Goethite, Hematite, Magnetite) and gallery statue buffs to return and demolish the higher levels of the challenges.
- **Scaling Freedom**: Goals for Lv. 6-8 can scale naturally into the thousands of orders of magnitude ($e1000$ to $e3000+$ Rust), giving a satisfying sense of late-game inflation.
- **Preserves Challenge**: Keeps the high levels of challenges actually challenging, requiring active parameter management in the Crystallization Reactor and strategic setup of exhibition gallery slots.

---

## 🛠 5. Recommended Goal Structure (goalLogs)

Based on Option B, we propose the following **goal scaling structure** for IC 1-5:

| Challenge | Lv. 1 | Lv. 2 | Lv. 3 | Lv. 4 | Lv. 5 | Lv. 6 (Transition) | Lv. 7 (Post-Cryst) | Lv. 8 (Post-Cryst) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **IC 1 (No Tickspeed)** | $16$ | $80$ | $150$ | $220$ | $300$ | **$450$** *(Pre-Cryst)* | **$800$** | **$1200$** |
| **IC 2 (Time Decay)** | $120$ | $220$ | $350$ | $500$ | $700$ | **$924$** *(Pre-Cryst)* | **$1600$** | **$2600$** |
| **IC 3 (Dim 1-4 Only)** | $120$ | $160$ | $200$ | $250$ | $308$ | **$360$** *(Pre-Cryst)* | **$650$** | **$1000$** |
| **IC 4 (Dim 1 Only)** | $16$ | $50$ | $80$ | $120$ | $200$ | **$350$** *(Post-Cryst)* | **$750$** | **$1200$** |
| **IC 5 (Cost Scaling)** | $200$ | $300$ | $420$ | $560$ | $750$ | **$850$** *(Pre-Cryst)* | **$1400$** | **$2200$** |

### 📝 Key Design Adjustments in the Table:
1. **IC 4 Goal Shift**: Squeezed Lv. 2-3 to $50$ and $80$ so they are cleared Pre-Crystallization. Lv. 4 ($120$) is shifted to Post-Crystallization since the Pre-Crystallization wall is at $e92$.
2. **IC 3 Goal Shift**: Lv. 6 goal set to $360$ (right at the limit of Pre-Crystallization), making it the ultimate Pre-Crystallization test for IC 3. Lv. 7-8 are shifted to Post-Crystallization.
3. **IC 5 Goal Shift**: Lv. 6 goal set to $850$ (near the pre-cryst wall of $e863$). Lv. 7-8 scale up into $e1400$ and $e2200$ to require post-crystallization boosts.

---

## 🏁 6. Conclusion & Next Steps

Option B is the mathematically correct and game-design-optimal choice for Sabitaro's progression. It respects the physical limits of the Pre-Crystallization engine while creating a compelling bridge into the Crystallization reactor and gallery systems.

### 📅 Next Action Items:
1. **Database Update**: Write the recommended `goalLogs` to `data/database.js` under Phase 1.3.
2. **Crystallization Reactor Integration**: Ensure that crystallization reactor buffs (Goethite/Hematite/Magnetite) and gallery statues are correctly hooked into `getDimMultLog`, `getClickPowerLog`, and autobuyer interval calculations.
