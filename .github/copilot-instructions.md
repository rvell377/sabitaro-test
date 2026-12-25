---
name: sabitaro-workspace
description: 'Workspace instructions for 超次元・錆太郎 (Sabitaro v0.1.1) - an incremental game with logarithmic arithmetic for handling numbers beyond JavaScript limits.'
---

# 超次元・錆太郎 (Sabitaro) - AI Agent Workspace Guide

**Project:** Hyper-Dimensional Rust Scraper (Sabitaro Standalone Edition)  
**Version:** v0.1.7 (Crystallization & Challenge Extension)  
**Language:** JavaScript (Client), Japanese (Documentation & UI)  
**Status:** Active development with ongoing balance and content expansion  

---

## 🎯 Project Overview

A complex incremental/idle game where players control "Sabitaro" to remove rust scaling across multiple dimensions. The game uses **logarithmic arithmetic (Log10)** for all calculations to handle numbers beyond JavaScript's limits (1.79e308).

### Core Game Systems
- **3-Tier Reset Mechanics:** Prestige (錆転生) → Infinity/Big Crunch (∞錆) → Eternity (永久腐食)
- **8-Dimension Progression:** From basic Scrapers to Sabitaro's Echo
- **10 Infinity Challenges:** Strategic upgrades unlocked after resets
- **46 Achievements:** Game state progress tracking with bonuses
- **Auto-Report System:** Crashes/errors send snapshots to `report_server.js`

---

## 🔍 Onboarding Checklist (Required)

**Before ANY work, follow this exact sequence:**

1. **Check Current Progress**
   - Read: [docs/PROGRESS.md](../docs/PROGRESS.md) — overall project status & milestones
   - Status Location: Look for "Current Version" and current phase

2. **Review Recent Changes**
   - Read: Last 3 files from [docs/past_logs/SESSION_UPDATE_*.md](../docs/past_logs/)
   - Understand: Recent bug fixes, blockers, and architectural decisions

3. **Understand the Code**
   - Read: [main.js](../main.js) lines 1-100 (constants, game data structure)
   - Reference: [break_eternity.js](../break_eternity.js) if working with numerical systems
   - ⚠️ **Skip:** `GAME_DATA.news` and large data arrays (not essential for logic understanding)

4. **Create/Update Session Log**
   - Action: If no `SESSION_UPDATE_YYYYMMDD.md` exists for today, create it in [docs/](./docs/)
   - Format: `## [HH:MM] Task Description` with results appended throughout
   - Location: [docs/past_logs/SESSION_UPDATE_YYYYMMDD.md](../docs/past_logs/)

5. **Safety Protocol**
   - Before major changes: **Create backup** in [back_ups/](../back_ups/) with timestamp
   - After catastrophic errors: Check [docs/PROGRESS.md](../docs/PROGRESS.md) for "Emergency Maintenance" section

---

## 📁 Project Structure

```
sabitaro_v011/
├── index.html              # Game UI (HTML5)
├── main.js                 # Core game logic (65KB+, complex)
├── style.css               # Game-specific styles
├── break_eternity.js       # External lib for huge numbers (NEW in v0.1.1)
├── report_server.js        # Node.js server for auto-bug reports
├── BUG_REPORTS.md          # Issue tracking (open + resolved)
├── back_ups/               # Backup versions before major changes
├── images/                 # Game assets (sprites, icons)
├── docs/
│   ├── README.md           # This file + dev instructions
│   ├── PROGRESS.md         # Milestone/phase tracking
│   ├── BREAK_ETERNITY_PLAN.md  # Migration plan from Log10 → BreakEternity
│   └── past_logs/          # Daily session logs (SESSION_UPDATE_*.md)
└── past_files/             # Pre-release archived versions
```

---

## 🛠 Key Technical Patterns

### Numerical System (Critical)
- **Current (v0.1.1):** Log10-based arithmetic
  - `addLog(a, b)` / `subLog(a, b)` for safe addition/subtraction
  - Numbers stored as exponents: 1e100 → 100 (in log space)
  
- **Future (Phase 4):** Break Eternity.js migration
  - Handles numbers beyond ee10 (10^10^10)
  - New Decimal type with higher precision
  - Status: Utility layer functions replaced ✓ | Game state migration pending

### Game State Structure
```javascript
{
  pts: <number>,                    // Current rust (log10)
  ip: <number>,                     // Infinity Points (log10)
  ep: <number>,                     // Eternity Points (log10)
  dims: [<dim0>, ..., <dim7>],      // 8 dimensions owned (log10)
  upgrades: {uid: true, ...},       // Purchased upgrades
  challenges: {cid: max_level, ...},// Challenge progress
  ach: <count>,                     // Achievement count
  ver: "0.1.1"                      // Game version
}
```

### Reset Mechanics (Understand these deeply)
1. **Prestige (Pts → Pts):** Consume rust, gain memory (1-3 per reset)
2. **Big Crunch (Pts → IP):** After Infinity Unlocked, consume all rust for ∞錆
3. **Eternity (All → EP):** After Eternity Unlocked, reset everything for Eternal Rust

---

## 🐛 Known Issues & Active Work

### Unresolved (Priority)
| Issue | Impact | Tracking |
|-------|--------|----------|
| ee10 range number precision | Prevents balance after dimension 8 | [BUG_REPORTS.md](./BUG_REPORTS.md) - Balance |
| Auto-purchase logic for Dims 2-8 | UI buttons inconsistent | [BUG_REPORTS.md](./BUG_REPORTS.md) - Purchase |
| Save export failure | Data loss risk | [BUG_REPORTS.md](./BUG_REPORTS.md) - Other |

### In Progress (Phase 4)
- ✅ Break Eternity.js integrated (v0.1.1)
- ✅ Utility functions replaced with Decimal
- ⏳ Game state migration (dimensions, costs, multipliers)
- ⏳ Full calculation refactor

---

## 📋 Common Tasks

### 🐛 Fixing Bugs
1. Locate in [BUG_REPORTS.md](../BUG_REPORTS.md) with category + debug data
2. Check [docs/past_logs/](../docs/past_logs/) for recent similar fixes
3. Edit [main.js](../main.js) with caution (preserve Log10 semantics)
4. **Test in-game** using debug data from bug report
5. Update [BUG_REPORTS.md](../BUG_REPORTS.md) → move to "Resolved" section
6. Log session: `## [HH:MM] Fixed: Issue XYZ`

### ✨ Adding Features
1. **Small features:** Direct edit [main.js](../main.js)
2. **Large features:** 
   - Create backup first: `back_ups/main_v011_[description]_backup.js`
   - Reference planned in [docs/PROGRESS.md](../docs/PROGRESS.md)
   - Test thoroughly for number precision
3. Update [BUG_REPORTS.md](../BUG_REPORTS.md) Feature Request section: mark with ✅

### 🔢 Working with Numbers
- Always use Log10 functions for sums/differences
- Never directly add/subtract logged numbers
- Check [break_eternity.js](./break_eternity.js) for Decimal API when Phase 4 active
- Verify calculations against [BREAK_ETERNITY_PLAN.md](../docs/past_logs/ver012/BREAK_ETERNITY_PLAN.md)

### 📝 Updating Documentation
- If architecture changes: Update [PROGRESS.md](../docs/PROGRESS.md) milestone section
- If bugs found: Add to [BUG_REPORTS.md](../BUG_REPORTS.md) as new report
- If debugging: Archive findings in [docs/past_logs/](../docs/past_logs/) session file

---

## 🔗 Key Files by Purpose

| Purpose | File | Notes |
|---------|------|-------|
| Game logic | [main.js](../main.js) | Lines 1-100: setup; 100-500: calculations; 500+: UI |
| Numerical system | [break_eternity.js](../break_eternity.js) | External dependency; under migration |
| Bug tracking | [BUG_REPORTS.md](../BUG_REPORTS.md) | Auto-updated by report_server |
| Migration plan | [docs/past_logs/ver012/BREAK_ETERNITY_PLAN.md](../docs/past_logs/ver012/BREAK_ETERNITY_PLAN.md) | Reference for Phase 4 work |
| Session notes | [docs/past_logs/](../docs/past_logs/) | Check last 3 for context |
| Game assets | [images/](../images/) | Don't modify without design review |

---

## ⚠️ Critical Constraints & Gotchas

1. **JavaScript Number Limits:** 1.79e308 is the hard ceiling
   - Numbers beyond this break all calculations
   - Always use Log10 comparison and arithmetic
   - Test with values like 1e100, 1e200, 1e308

2. **Dimension Cost Scaling:** Grows exponentially
   - Dim 0: 10¹ | Dim 7: 10²⁴
   - Multiplier: 10-100x per purchase
   - Easy to create "impossible" progression states

3. **Session/Achievement Persistence:**
   - localStorage key: may depend on version
   - Cross-version saves can corrupt due to schema changes
   - Always offer migration path in version updates

4. **Automation UI Consistency:**
   - Auto-buy buttons must exist for ALL resettable resources
   - Button IDs must match state keys exactly
   - Recent bug: Dims 2-8 auto-buy buttons were unsync'd with state

5. **Performance:** Large save files slow down export/import
   - Monitor [main.js](../main.js) for unoptimized loops in game loop
   - `setInterval` runs every 100ms—keep tight

---

## 🚀 Development Workflow

### Daily Standup (Before Starting)
```markdown
## [YYYY-MM-DD] Session: [Brief Goal]
- Check: PROGRESS.md status
- Review: Last 3 SESSION_UPDATEs for context
- Issue: Link to BUG_REPORTS or feature
- Backup: main_v011_[name]_backup.js created
```

### Commit-Like Practice (After Each Fix)
```markdown
## [HH:MM] Fixed/Added: [Name]
- Change: What changed in code
- Testing: How verified (debug data/manual)
- Status: Resolved/Pending/Blocked
```

### End of Session
```markdown
## Summary
- Completed: [x] Task 1, [x] Task 2
- Blocked: [ ] Task 3 (reason)
- Next: What to pick up next session
```

---

## 📞 Emergency Procedures

### Critical Bug (Game won't load / data loss)
1. Stop all changes
2. Restore last backup: `back_ups/main_v011_pre_be.js` or dated backup
3. Note incident in [PROGRESS.md](../docs/PROGRESS.md) "Emergency Maintenance"
4. Document root cause in session log

### Number Precision Error
1. Check if value > 1e100 (99 in log space)
2. Verify addLog/subLog used (not direct +/-)
3. Reference [docs/past_logs/ver011/解決案_ee10以上の数値計算崩壊.md](../docs/past_logs/ver011/解決案_ee10以上の数値計算崩壊.md) for ee10+ fixes
4. Consider BreakEternity.js migration if recurring

---

## 📚 Referenced Documentation

- [docs/README.md](../docs/README.md) — Full project overview (read first)
- [docs/PROGRESS.md](../docs/PROGRESS.md) — Phase tracking & milestones
- [docs/past_logs/ver012/BREAK_ETERNITY_PLAN.md](../docs/past_logs/ver012/BREAK_ETERNITY_PLAN.md) — Migration roadmap
- [BUG_REPORTS.md](../BUG_REPORTS.md) — Issue tracking with auto-reports
- [docs/past_logs/](../docs/past_logs/) — Session history (context for recent changes)

---

## 🎓 Tips for Success

✅ **DO:**
- Read the session logs before touching code
- Keep backups before major refactors
- Test with edge-case numbers (1e10, 1e100, 1e308)
- Update BUG_REPORTS as you go
- Use clear session logs for handoff clarity

❌ **DON'T:**
- Directly add/subtract numbers exceeding 1e50 (use Log10 functions)
- Assume UI and state are in sync (verify IDs)
- Skip testing after numerical changes
- Edit without understanding Log10 impact
- Break the session log chain

---

**Last Updated:** 2026-04-16  
**For Questions:** Review [docs/past_logs/](../docs/past_logs/) for similar scenarios  
**Maintenance:** Update this file when major workflow changes occur
