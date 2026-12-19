# FairLoad: Project Report

**ATLAS Hackathon 2026, Round 1, topic MG4 (Team Workload Balancer)**
Live app: https://fairload-one.vercel.app · Code: https://github.com/MeetKhatri-7/fairload
Status on 19 Dec 2026, 16:57 IST: the app is built, tested, reviewed and deployed. The submission documents are waiting on the survey numbers and the video.

---

## 1. What FairLoad is

Student project teams split work by who speaks up first. Overload stays hidden until the night before, and nobody re-plans when someone gets sick. FairLoad is a planner for one student team that:

1. **Collects the team:** each member's skills (1 to 5) and real free hours a day.
2. **Breaks the project down with AI:** Gemini turns a plain description into tasks, each with a skill, an hour estimate, a priority and what has to happen first. You can edit everything before anything is assigned.
3. **Assigns fairly, and says why:** each task goes to the best-skilled person who still has free time, with a reason such as "Design 5/5 · 25h free after this".
4. **Flags overload and deadline risk:** the "fair line" chart shows everyone's planned hours against their own free time (85% and 100% lines). A banner gives the verdict (On track, At risk or Will miss) and names the cause.
5. **Re-plans in one click:** "Someone can't work?" moves only the work that no longer fits and shows exactly what moved. Demo result: "Moved 1 task (6h). Deadline: At risk → On track."

**Key design decision:** the AI only writes the task list. Assignment, overload and risk are plain, tested rules, so every result can be explained and is the same each time.

---

## 2. Development report

### Stack
| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript | One project for pages and the API; free Vercel hosting |
| Styling | Tailwind CSS v4 | A "graph-paper notebook" look: navy ink, a highlighter yellow, and green/amber/red for load |
| AI | Google Gemini (`gemini-3.5-flash-lite`, with `gemini-3.1-flash-lite` as backup) | Free key. Answers in about 3–7 s; the first model tried took 52 s |
| Storage | The browser's localStorage, no login | Judges can open the link and use it straight away |
| Tests | Vitest | Fast unit tests for all the rules |
| Hosting | Vercel, deployed from GitHub on every push | Public link; the AI key is kept server-side only |

### How it was built
- **Process:** design document → 14-task plan → build task by task, writing the test before the code → independent review → fixes. The design and plan are in `docs/superpowers/`.
- **Timeline (all 19 Dec, from git history):** setup at 10:37, rule engine done by 11:02, AI and pages by 11:27, live on Vercel with Gemini working by 11:41, review fixes by 12:02, submission kit at 12:06. That's **19 commits**.
- **Size:** about 2,000 lines of app code and 620 lines of tests across 46 source files.

### Main parts
| Area | Files | What it does |
|---|---|---|
| Rule engine | `src/lib/engine/` (capacity, loads, assign, risk, rebalance) | Free time per person, load %, fair assignment with reasons, the risk verdict, minimal-change re-planning |
| AI | `src/lib/ai/`, `src/app/api/breakdown/route.ts` | Prompt, structured JSON output, cleaning the AI's answer, a backup model, a 10-task starter plan if the AI fails, 6 requests per minute per visitor |
| Data | `src/lib/store.ts`, `src/lib/demo.ts`, `src/lib/dates.ts` | Saving and loading with full shape checks, the "Team Nova" demo, safe date handling |
| Screens | `src/app/` (landing, team, project, dashboard, error page) | The three-step flow: Team → Project → Dashboard |

### Problems hit and solved
| Problem | Fix |
|---|---|
| The first Gemini model took 52 s; `2.5-flash` isn't available to new keys | Switched to flash-lite models with a backup, an 18 s limit per model, and a starter-plan fallback |
| The demo looked unfair (strong people at 90%, others at 17%) | Doubled how much free time counts against skill in the assignment score |
| The project page was 50 px too wide on phones | Controls now wrap; every page was checked at 375 px |
| React warned about setting state inside an effect | Rewrote the store with `useSyncExternalStore` |
| Tooling conflicts (Vitest with Node types, ESM config) | Upgraded `@types/node` and renamed the config to `.mts` |

### Independent code review
A fresh reviewer that hadn't seen the code being written read all of it. It found 1 critical and 4 important problems, plus one more that I upgraded because it could crash the app. All were fixed, each with a test that failed first:
- **Critical:** clearing the deadline could crash the dashboard → dates are validated everywhere, and an error page restores the demo.
- **"Rebalance to fix" had no button** → added **Rebalance now**, which can also move in-progress work.
- **The demo "aged" each day** and would show "At risk" during judging → it's rebuilt for today.
- **The AI endpoint could be spammed** → 6 requests per minute per visitor, and skill names capped in length.
- **Skill changes didn't update tasks** → work moves and the reasons refresh.
- **Damaged saved data could crash** → every saved item is now checked.

---

## 3. Test report

**Result: 92 of 92 tests pass** (11 files, about 0.6 s). Lint is clean. Live pages all return 200.

### Automated tests
| File | Tests | What they prove |
|---|---|---|
| `engine/assign.test.ts` | 16 | Dependency order, best skill wins, free time spreads work, a missing skill goes to whoever has the most time, reasons text, no crash on circular dependencies |
| `engine/rebalance.test.ts` | 12 | Only work that no longer fits moves; removed members' tasks are re-assigned; in-progress work moves only when needed; skill loss moves work; the change summary is accurate |
| `engine/risk.test.ts` | 10 | All 8 risk rules in order (deadline passed, not enough hours, overload nobody can absorb, overload, skill bottleneck, someone near their limit, unassigned work, on track); no "Infinity" text |
| `engine/capacity.test.ts` | 9 | Free hours counted from today to the deadline, minus days away |
| `engine/loads.test.ts` | 8 | Load %, the 85% and 100% lines, people with 0 hours |
| `store.test.ts` | 11 | Save/load, damaged or old data falls back to the demo, a stale demo is rebuilt for today |
| `ai/parse.test.ts` | 11 | Bad AI answers are cleaned: hours clamped, unknown skills matched, wrong dependencies dropped, fewer than 3 tasks rejected |
| `demo.test.ts` | 5 | The demo starts On track, and Arjun away for 5 days goes At risk → On track by moving one 6 h task |
| `dates.test.ts` | 4 | Invalid or empty dates never crash |
| `ai/template.test.ts` | 3 | The fallback plan is valid |
| `server/rate-limit.test.ts` | 3 | Request limit per visitor and window |

### Risky situations checked on purpose
| Situation | Result |
|---|---|
| Deadline is today | "Will miss", no crash |
| Someone has 0 free hours | Shown as "No time left", no NaN or Infinity |
| Gemini down or returns junk | Starter plan with a clear notice; every task editable |
| A skill nobody on the team has | Assigned to whoever has the most time, and the reason says so |
| Damaged saved data | Falls back to the demo |

### Manual browser checks
- **Local and live site:** landing → team → project (real Gemini breakdown in 3.5 s on the live site) → dashboard → "Someone can't work?" → change panel. No console errors.
- **Phone width (375 px):** every page fits with no sideways scrolling.

### Known minor issues (not fixed, low impact)
1. If **everyone** is away for the whole window, work is reshuffled between people with 0 hours (it still says "Will miss").
2. Clearing the hours box while typing snaps it to 0.5.
3. A tab left open past midnight keeps yesterday's date until reloaded.
4. Two tabs open at once: the last one to save wins.
5. A small code tidy-up on the team page.

---

## 4. Submission status

| Item | Status |
|---|---|
| Public prototype link | ✅ https://fairload-one.vercel.app |
| AI & Development Log | ✅ `docs/AI_DEV_LOG.md` (entries 0–14, times from git) |
| Problem understanding and solution text | ✅ drafted in `docs/submission/pdf-content.md` |
| Research citations | ✅ Latané 1979, Karau & Williams 1993, Buehler et al. 1994 (checked) |
| Survey numbers | ⏳ waiting on real responses (never invented) |
| Screenshots | ✅ 7 in `docs/submission/screenshots/` |
| Final PDF | ⏳ built once the survey numbers are in |
| Pitch script | ✅ `docs/submission/pitch-script.md` (75 s) |
| Pitch video (60–90 s, public link) | ⏳ you record it |
| Submit on Unstop | ⏳ before 20 Dec, 10:00 AM IST (aim for 09:00) |
