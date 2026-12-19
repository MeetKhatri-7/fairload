# AI & Development Log: FairLoad

ATLAS Hackathon 2026: Prompt to Product, Round 1 (MG4 – Team Workload Balancer)

> Rule: "Participants are permitted to use AI tools during the development process but must maintain and submit an AI & Development Log documenting their usage."

Times are taken from the git commit history. This log records every place AI was used: to plan and write the product (Claude Code) and inside the product (Gemini API). Times are IST, 19–20 Dec 2026. Git commit history in the public repo backs up each entry.

**Format of each entry:** tool · what I asked · what AI produced · what I reviewed or changed · how it was verified.

---

### 0. Problem analysis, idea critique and design (10:00–10:40)
- **Tool:** Claude Code (Claude Opus 5.5)
- **What I asked:** Analyse the hackathon brief and topic MG4, give an honest critique of my idea (an AI that takes the team's details and the project, then distributes the work), and help me plan.
- **What AI produced:** A critique (my office-team scenario didn't match the "student teams" brief; "AI splits tasks" alone is a common idea), clarifying questions, three storage approaches, a written design doc, and a 14-step build plan.
- **What I decided:** Set the product in student project teams. Use Google Gemini (free key) for AI. Keep data in the browser (no login) for Round 1 and add a share link only if time allows. Keep the instant "someone's unavailable → rebalance" as the signature feature. I also gave AI the official judging criteria and rules, which changed the plan (this log, research survey).
- **Key design decision:** The AI only breaks the project into tasks. Assignment, overload and rebalancing are a deterministic, explainable algorithm, so results are consistent and every decision has a reason.
- **Verified by:** A separate AI reviewer read the design as if it had to build from it. Its open questions were answered before planning.

### 1. Project setup (10:30–10:55)
- **Tool:** Claude Code
- **What I asked:** Start step 1 of the plan.
- **What AI produced:** Next.js 16 + TypeScript + Tailwind project, Vitest test setup, this log, and the survey questions in `docs/research/survey-questions.md`.
- **What I reviewed or changed:** Created the public GitHub repo and the Vercel project myself, and added my Gemini key as a Vercel environment variable (never committed). Live at https://fairload-one.vercel.app. _(Survey: to confirm when sent.)_
- **Verified by:** `npm test` passes.

### 2. Core engine: capacity and workload (10:38–10:40)
- **Tool:** Claude Code
- **What I asked:** Build the data model and the rules for each member's free time and workload.
- **What AI produced:** `src/lib/types.ts`, `src/lib/dates.ts`, `src/lib/engine/capacity.ts`, `src/lib/engine/loads.ts`, and 17 unit tests written *before* the code (test-driven).
- **Rules (my decisions in the design):** free time counts from today up to the day before the deadline, minus days away. Amber warning at 85% of free time, red overload above 100%. Dates use UTC so a time zone can never shift a day.
- **Verified by:** tests failed first (code missing), then all 17 passed.

### 3. Fair, explainable assignment (10:56–10:58)
- **Tool:** Claude Code
- **What I asked:** Assign every task to the best person by skill *and* free time, explain each choice, and never pile everything onto the strongest person.
- **What AI produced:** `src/lib/engine/assign.ts` with 16 tests written first. Tasks are ordered so dependencies come first, then by priority and size; dependency loops can't freeze it. Each member is scored as `10 × skill level − 30 × how full they'd be − 100 if it pushes them over 100%`.
- **Every assignment has a reason**, e.g. "Strongest available in Coding · Coding 5/5 · 7h free after this". If nobody has the skill, it says so honestly and gives it to whoever has the most free time.
- **Verified by:** tests failed first (module missing), then 33/33 passed, including "spreads load instead of piling onto the specialist".

### 4. Deadline risk with a named bottleneck (10:58–11:00)
- **Tool:** Claude Code
- **What I asked:** Tell the leader early whether the team will make the deadline, and *why not* if it won't.
- **What AI produced:** `src/lib/engine/risk.ts` with 10 tests written first. It checks 8 rules in order: deadline passed, not enough total time, someone overloaded with nobody free to help, someone overloaded, a skill bottleneck (e.g. "Design work needs 6h but members strong in Design have only 5h"), someone near their limit, unassigned tasks, otherwise on track.
- **What I reviewed or changed:** made sure the app never shows "Infinity%" when someone has no free time; it says "no free time left" instead.
- **Verified by:** tests failed first, then 43/43 passed.

### 5. Instant rebalance (the signature feature) (11:00–11:02)
- **Tool:** Claude Code
- **What I asked:** When someone becomes unavailable or leaves, fix the plan with the *fewest possible changes* and say exactly what changed.
- **What AI produced:** `src/lib/engine/rebalance.ts` with 9 tests written first. It only takes work off people who are now over their free time (lowest priority first, then smallest), leaves everyone else's tasks alone, never moves finished work, and keeps in-progress work unless the person has no time at all. It then places the freed tasks with the same fair scoring and writes a summary like "Moved 2 tasks (7h). Deadline: At risk → On track."
- **What I reviewed or changed:** "Deadline before" means the risk the change *would* cause if nobody re-planned, so the summary shows the real problem and the fix.
- **Verified by:** tests failed first, then 52/52 passed.

### 6. Demo team and saving in the browser (11:02–11:09)
- **Tool:** Claude Code
- **What I asked:** A realistic sample team so judges see a working plan instantly, plus saving that never crashes.
- **What AI produced:** `src/lib/demo.ts` (Team Nova: 5 fictional Grade 12 students building "EcoWatt", a school energy-saving website, with 14 tasks), `src/lib/store.ts` (saves to the browser; falls back to the demo if saved data is corrupt or storage is blocked), `src/components/workspace-provider.tsx`, and 12 tests written first.
- **What was reviewed or changed:** the first demo plan looked unfair: Kabir had 17% of his time used while Zoya had 90%. Claude caught this while inspecting the output and doubled the load weight in the scoring (30 → 60), so the demo is now spread between 37% and 65%. I also checked the demo story: "Arjun has exams for 5 days" → At risk → one 6h task moves to Kabir → On track.
- **Verified by:** tests failed first, then 64/64 passed. Lint clean.

### 7. Gemini task breakdown with a safety net (11:09–11:17)
- **Tools:** Claude Code (to write it) and **Gemini API (used inside the app)**
- **What I asked:** Let the leader describe the project in plain words and have Gemini turn it into tasks with skills, hours, priority and dependencies. It must never break the demo.
- **What AI produced:** `src/app/api/breakdown/route.ts` (server-only, so the key is never in the browser), `src/lib/ai/prompt.ts`, `src/lib/ai/parse.ts`, `src/lib/ai/template.ts`, and 14 tests written first.
- **How Gemini is used:** structured JSON output with a fixed schema. The system instruction tells Gemini it is planning for a high-school team with classes and homework. The prompt asks for 6–15 concrete tasks, a skill from the team's own list, 0.5–20 hours each, and dependencies only on earlier tasks.
- **Safety net:** every Gemini answer is checked: hours are clamped, unknown skills are mapped ("ui design" → Design), bad dependencies are dropped, and junk is rejected. If Gemini fails, times out (25 s) or there is no key, the app uses a starter template and tells the user.
- **Verified by:** tests failed first, then 78/78 passed. Tested the live route: invalid input is rejected, and the fallback works.

### 8. Look and feel, landing page (11:17–11:20)
- **Tool:** Claude Code (with a front-end design guideline)
- **What I asked:** A clean, friendly design for students that doesn't look like a generic template.
- **What AI produced:** a "graph-paper notebook" look: navy ink on a light grid, a yellow highlighter colour for anything that just changed, and the same green / amber / red everywhere for OK / near the limit / overloaded. Fonts: Bricolage Grotesque for headings, Atkinson Hyperlegible (designed for readability) for text. The signature element is the **"fair line" chart**: everyone's workload as bars against a dashed 100%-of-free-time line.
- **Landing page:** the problem in one sentence, the live demo team's chart, and the three features.
- **Verified by:** checked in the browser. Lint is clean.

### 9. Team page (11:20–11:22)
- **Tool:** Claude Code
- **What AI produced:** `src/app/team/page.tsx` and `src/components/team/member-editor.tsx`. Add, edit and remove teammates. Each has a role, a leader flag (only one), free hours per day, and a 0–5 level for each skill. Custom skills can be added.
- **Design decision:** if a plan already exists, any team change (hours, skills, removing someone) goes through the same minimal-change rebalance, so the plan never silently breaks.
- **Verified by:** checked in the browser (cards, editor, skill levels). Lint clean.

### 10. Project brief and AI task review (11:22–11:24)
- **Tool:** Claude Code
- **What AI produced:** `src/app/project/page.tsx`, `src/components/project/brief-form.tsx`, `src/components/project/task-review-table.tsx`. The leader writes the project in plain words and picks a deadline, then presses **"Break it down with AI"**. They can edit every suggested task (title, skill, hours, priority), delete or add tasks, and then press **"Share out the tasks fairly"**.
- **Design decision:** the screen says plainly that hours are AI estimates and that nothing is assigned until the leader confirms. A badge shows whether tasks came from Gemini or the starter plan.
- **Verified by:** in the browser, with Gemini unavailable the starter plan and a notice appear, and the rows are editable.

### 11–12. Dashboard and the "Someone can't work?" re-plan (11:24–11:27)
- **Tool:** Claude Code
- **What AI produced:** `src/app/dashboard/page.tsx` and components for the deadline banner, the fair-line chart, a card per teammate (percent of free time used, hours, away days, tasks), and a task board (To do / Doing / Done) where every task shows **"Why: …"**. There is also the **"Someone can't work?"** dialog (who, from when, how many days, why) and a **"what changed"** panel that lists every moved task (from → to) and the deadline status before → after. Moved tasks flash with a highlighter colour.
- **Verified by:** in the browser on the demo team: marking Arjun away for 5 days of exams gives "Moved 1 task (6h). Deadline: At risk → On track." *Build the saving-tips page* moves from Arjun to Kabir, and Arjun drops to 11h of his 15h free (73%). Marking a task Done lowers the person's bar live.

### 7b. Choosing the right Gemini model (11:30–11:41)
- **Tool:** Claude Code, testing the Gemini API with my key
- **What happened:** the first model from the SDK's docs (`gemini-3.8-flash`) worked but took **52 seconds**, which is far too slow for a live demo. Claude timed the available fast models on the real prompt: `gemini-3.5-flash-lite` returned 11 valid tasks in about 6.5 s and `gemini-3.1-flash-lite` 10 tasks in about 5 s. `gemini-2.5-flash` is no longer available to new keys.
- **Decision:** use `gemini-3.5-flash-lite`, fall back to `gemini-3.1-flash-lite` if it fails, then to the starter plan. Each model gets 18 s at most.
- **Verified by:** local API call returned `source: gemini` with 9 tasks and sensible dependencies (e.g. "Write the project report" after "Gather energy use data").

### 13. Quality check (11:41–11:55)
- **Tool:** Claude Code, driving a real browser
- **What was checked:** saved data corrupted on purpose → the app recovers to the demo team. Deadline set to today plus a teammate with 0 free hours → "Will miss the deadline", "No time left", and no "NaN"/"Infinity" anywhere on screen. Phone width (375px) on every page.
- **Found and fixed:** the project page was 50px wider than a phone screen (the task controls didn't wrap). Fixed and re-checked: no horizontal scrolling.
- **Verified by:** 78/78 tests, lint clean, live site deploys and returns Gemini tasks.

### 14. Independent code review and fixes (11:55–12:25)
- **Tool:** a separate, fresh Claude reviewer that read all the code with no memory of writing it, then Claude Code to fix what it found
- **What the reviewer checked:** the five risky situations from the plan (deadline today, someone with no free time, bad AI answers, a skill nobody has, damaged saved data). All five passed.
- **What it found, and the fixes (each fix has a test that failed before it and passes after):**
  1. *Critical:* clearing the deadline field could crash the dashboard. Dates are now validated everywhere, and an error page lets you restore the demo.
  2. The banner said "Rebalance to fix" with no button for it. Added **"Rebalance now"**, and re-planning can now also move in-progress work when that's the only way.
  3. The saved demo team "aged" day by day and would read "At risk" during the demo. It's now rebuilt for today's date.
  4. The AI endpoint could be spammed and use up the free Gemini quota. Added a limit of 6 requests per minute per visitor, and length limits.
  5. Changing someone's skills didn't update their tasks or the "Why" text. Both are fixed.
  6. Damaged saved data could still crash in one case. Each saved item's shape is now checked.
- **Left for later (minor):** five small issues (e.g. a tab left open past midnight keeps yesterday's date), listed in the repo.
- **Verified by:** 92/92 tests, lint clean, browser check with no console errors.
