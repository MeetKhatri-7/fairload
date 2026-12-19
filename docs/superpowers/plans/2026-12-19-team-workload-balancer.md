# FairLoad (Team Workload Balancer) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A deployed web app where a student team leader describes a project, Gemini breaks it into tasks, a deterministic engine assigns them fairly by skill and free time with a reason for each, flags overload and deadline risk, and instantly rebalances when someone becomes unavailable.

**Architecture:** Next.js (App Router, TypeScript, Tailwind) on Vercel. All planning logic is pure TypeScript in `src/lib/engine/` (unit-tested with Vitest). The only server code is one route, `POST /api/breakdown`, that calls Gemini with a JSON schema and falls back to a built-in template. State is one `Workspace` object in localStorage, exposed through a React context, and seeded with a demo team.

**Tech Stack:** Next.js 15+ (App Router, `src/` dir), React, TypeScript, Tailwind CSS, `@google/genai`, Vitest, lucide-react. Hosting: Vercel (Git import from a public GitHub repo).

**Spec:** `docs/superpowers/specs/2026-12-19-team-workload-balancer-design.md`

## Global Constraints

- Submission closes **20 Dec 2026, 10:00 AM IST**. Code freeze at about **04:00 AM IST 20 Dec** (hour 18). Submit by 09:00 AM.
- Story and copy are about **student project teams** (Grade 11–12 / college), never offices.
- **Assignment, overload, risk and rebalancing are deterministic code. Gemini only produces the task breakdown.**
- `GEMINI_API_KEY` lives only in `.env.local` / Vercel env vars, never in client code. `.env*` is git-ignored.
- The app must work with no Gemini key and with Gemini down (template fallback plus a visible notice).
- A first-time visitor sees a fully populated demo dashboard, never an empty screen.
- Overload thresholds: **amber (near) at ≥ 85% of capacity, red (over) at > 100%.**
- AI task limits: 0.5–20 hours per task, and at most 20 tasks are kept.
- Dates are `YYYY-MM-DD` strings. Date math is done in UTC so time zones never shift a day.
- `docs/AI_DEV_LOG.md` gets an entry at the end of **every** task (format in Task 1). This is a hackathon rule.
- Never write invented statistics in app copy, the PDF or the pitch. Only real survey numbers and checked sources.
- Original work: everything beyond the `create-next-app` starter is written during the hackathon. The repo is public.

## Review Focus

1. **Deadline today or already past** → capacity is 0 for everyone. Expected: "Will miss" banner with a clear reason, no `NaN`/`Infinity` on screen, no crash. *(Tests in Task 2 and Task 4.)*
2. **Member with 0 h/day or unavailable on every remaining day** → gets no new tasks while anyone else has time. Shown as "No time left", not "Infinity%". *(Tests in Task 2 and Task 3.)*
3. **Gemini returns junk** (not JSON, unknown skills, dependency cycles, 100-hour tasks, fewer than 3 tasks) → cleaned up or template fallback, never a crash or an infinite loop. *(Tests in Task 3 for cycles, Task 7 for parsing.)*
4. **A task needs a skill nobody has** → still assigned (to whoever has the most free time) with an honest reason: "No one on the team has X". *(Test in Task 3.)*
5. **Corrupted or old localStorage, or storage blocked** → app loads the demo workspace instead of crashing. *(Test in Task 6.)*

---

## File Structure

```
src/
  lib/
    types.ts                 all shared types + DEFAULT_SKILLS
    dates.ts                 UTC date helpers
    engine/
      capacity.ts            memberCapacity
      loads.ts               computeLoads
      assign.ts              orderTasks, assignAll
      risk.ts                assessRisk
      rebalance.ts           applyTeamChange
      test-helpers.ts        makeMember, makeTask, makeWs fixtures
      *.test.ts              one test file per module
    ai/
      parse.ts               parseTasks (validate/clamp Gemini output)
      template.ts            templateTasks (fallback)
      prompt.ts              buildPrompt + response schema
      *.test.ts
    demo.ts                  createDemoWorkspace
    store.ts                 loadWorkspace / saveWorkspace / resetDemo
  components/
    workspace-provider.tsx   React context: useWorkspace()
    nav.tsx                  header with steps + Reset demo
    team/member-editor.tsx
    project/brief-form.tsx
    project/task-review-table.tsx
    dashboard/risk-banner.tsx
    dashboard/workload-card.tsx
    dashboard/task-board.tsx
    dashboard/unavailable-dialog.tsx
    dashboard/change-panel.tsx
  app/
    layout.tsx  page.tsx (landing)
    team/page.tsx  project/page.tsx  dashboard/page.tsx
    api/breakdown/route.ts
docs/
  AI_DEV_LOG.md
  research/survey-questions.md
  submission/  (Task 14)
```

---

### Task 1: Project setup, repo, first deploy, log, survey

**Files:**
- Create: Next.js app in the project root, `vitest.config.ts`, `.env.example`, `docs/AI_DEV_LOG.md`, `docs/research/survey-questions.md`, `README.md`

**Interfaces:**
- Produces: `npm test` (Vitest, runs `src/**/*.test.ts`), `npm run build`, `npm run lint`.

- [ ] **Step 1: Scaffold** with `npx create-next-app@latest` (TypeScript, Tailwind, ESLint, App Router, `src/` dir, import alias `@/*`, package name `fairload`). If it refuses because `docs/` exists, scaffold into a temp dir in the scratchpad and move the files in.
- [ ] **Step 2: Add deps:** `npm i @google/genai lucide-react` and `npm i -D vitest`. Add the script `"test": "vitest run"`. `vitest.config.ts` resolves `@/` to `src/`.
- [ ] **Step 3: Write a sanity test** `src/lib/sanity.test.ts` (`expect(1+1).toBe(2)`). Run `npm test`. Expected: 1 passed. Delete it after Task 2 has real tests.
- [ ] **Step 4: `.env.example`** with `GEMINI_API_KEY=` and `GEMINI_MODEL=`. Make sure `.gitignore` covers `.env*` but not `.env.example`.
- [ ] **Step 5: Create `docs/AI_DEV_LOG.md`** with a header, the rule quote ("AI tools allowed; log must document usage"), and this entry format:

```markdown
### <n>. <task name> — <HH:MM IST>
- **Tool:** Claude Code (Opus 5.5) / Gemini API (in-app)
- **What I asked:** <1–2 lines>
- **What AI produced:** <files / features>
- **What I reviewed or changed:** <human decisions, fixes, rejections>
- **Verified by:** <tests / manual check>
```

  Add entry 0 for the planning session (problem analysis, idea critique, design doc, plan) dated 19 Dec 10:00–10:40 IST.
- [ ] **Step 6: Write `docs/research/survey-questions.md`**: a 6-question Google Form for classmates: (1) grade/stream, (2) "In your last group project, how was work divided?" (leader assigned / volunteered / whoever was free / it wasn't), (3) "Did one or two people end up doing most of the work?" (yes/somewhat/no), (4) "Did your team miss or nearly miss a deadline?" (yes/nearly/no), (5) "When someone got busy or sick, did the team re-plan their work?" (yes/no/no one noticed), (6) "Would you use a tool that splits tasks by skill and free time and warns about overload?" (1–5). **Hand this to the user right away** so they can send the form while the build continues.
- [ ] **Step 7: `git init`, first commit.** The user creates an **empty public GitHub repo** (`fairload`) on github.com and shares the URL. Add the remote and push (if git asks for credentials, the user runs `git push -u origin main` in their terminal).
- [ ] **Step 8: Vercel:** the user imports the repo at vercel.com/new, adds env var `GEMINI_API_KEY`, and deploys. Expected: the starter page loads at the public `*.vercel.app` URL. Record the URL in `README.md`.
- [ ] **Step 9: Log entry and commit.**

---

### Task 2: Types, dates, capacity, loads

**Files:**
- Create: `src/lib/types.ts`, `src/lib/dates.ts`, `src/lib/engine/capacity.ts`, `src/lib/engine/loads.ts`, `src/lib/engine/test-helpers.ts`
- Test: `src/lib/engine/capacity.test.ts`, `src/lib/engine/loads.test.ts`

**Interfaces:**
- Produces (`types.ts`, verbatim):

```ts
export const DEFAULT_SKILLS = ['Coding','Design','Research','Writing','Presentation','Testing'] as const;
export type Skill = string;
export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'doing' | 'done';
export interface Member { id: string; name: string; role: string; isLeader: boolean;
  skills: Record<Skill, number>;   // 0–5, missing = 0
  hoursPerDay: number; unavailable: string[]; }   // ISO dates
export interface Project { title: string; description: string; startDate: string; deadline: string; }
export interface Task { id: string; title: string; description: string; skill: Skill;
  estimatedHours: number; priority: Priority; dependsOn: string[];
  assigneeId: string | null; status: TaskStatus; reason: string; }
export type RiskStatus = 'on-track' | 'at-risk' | 'will-miss';
export interface Risk { status: RiskStatus; reason: string; }
export interface Move { taskId: string; taskTitle: string; hours: number; fromId: string | null; toId: string | null; }
export interface ChangeSummary { moves: Move[]; riskBefore: RiskStatus; riskAfter: RiskStatus; note: string; }
export interface Workspace { version: 1; teamName: string; skills: Skill[]; members: Member[];
  project: Project; tasks: Task[]; lastChange: ChangeSummary | null; aiSource: 'gemini' | 'template' | null; }
export interface MemberLoad { memberId: string; capacity: number; assigned: number;
  remaining: number; ratio: number; level: 'ok' | 'near' | 'over'; }
```

- Produces (`dates.ts`): `addDays(iso: string, n: number): string`, `daysInWindow(fromIso: string, toExclusiveIso: string): string[]`, `localTodayIso(): string` (browser-local date).
- Produces: `memberCapacity(m: Member, p: Project, today: string): number` and `computeLoads(ws: Workspace, today: string): MemberLoad[]`.
- Produces (`test-helpers.ts`): `makeMember(p: Partial<Member>): Member`, `makeTask(p: Partial<Task>): Task`, `makeWs(p: Partial<Workspace>): Workspace` (default project start `2026-12-19`, deadline `2026-12-24`).

**Capacity rule:** working days are `d` with `max(today, startDate) <= d < deadline` (the deadline day itself is excluded). Capacity is `hoursPerDay × (working days not in unavailable)`.
**Load rule:** `assigned` = sum of `estimatedHours` of the member's tasks with status ≠ `done`. `remaining = max(0, capacity − assigned)`. `ratio = capacity === 0 ? (assigned > 0 ? Infinity : 0) : assigned / capacity`. Level: `over` if ratio > 1, `near` if ratio ≥ 0.85, else `ok`.

- [ ] **Step 1: Write failing tests**

```ts
// capacity.test.ts  (today '2026-12-19', deadline '2026-12-24' → 5 days)
it('counts days from today up to but not including the deadline', () =>
  expect(memberCapacity(makeMember({hoursPerDay:3}), proj, '2026-12-19')).toBe(15));
it('subtracts unavailable days', () =>
  expect(memberCapacity(makeMember({hoursPerDay:3, unavailable:['2026-12-20','2026-12-21']}), proj, '2026-12-19')).toBe(9));
it('ignores unavailable days outside the window', () => /* ['2026-12-30'] */ toBe(15));
it('is 0 when the deadline is today or past', () => /* deadline '2026-12-19' and '2026-12-10' */ toBe(0));
it('counts from today when today is after startDate', () => /* today '2026-12-22' */ toBe(6));
it('daysInWindow does not shift across DST/time zones', () =>
  expect(daysInWindow('2026-03-28','2026-04-01')).toEqual(['2026-03-28','2026-03-29','2026-03-30','2026-03-31']));

// loads.test.ts
it('sums non-done task hours per member', ...);        // 4h todo + 3h doing + 5h done → assigned 7
it('marks near at exactly 85%', ...);                   // capacity 20, assigned 17 → 'near'
it('marks over above 100%', ...);                       // capacity 10, assigned 10.5 → 'over'; 10 → 'near'
it('zero capacity with work is over with Infinity ratio', ...);   // ratio Infinity, level 'over', remaining 0
it('zero capacity and no work is ok with ratio 0', ...);
```

- [ ] **Step 2:** `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement `types.ts`, `dates.ts`, `capacity.ts`, `loads.ts`, `test-helpers.ts`.
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Log entry and commit `feat: core types, capacity and load engine`.

---

### Task 3: Fair assignment engine

**Files:**
- Create: `src/lib/engine/assign.ts`
- Test: `src/lib/engine/assign.test.ts`

**Interfaces:**
- Consumes: `memberCapacity`, `computeLoads`, types.
- Produces: `orderTasks(tasks: Task[]): Task[]` and `assignAll(ws: Workspace, today: string, opts?: { keepExisting?: boolean }): Task[]`. `assignAll` returns a new array. Done tasks are untouched. With `keepExisting: true`, tasks that already have an assignee keep them (used by rebalance), and only unassigned non-done tasks are placed.

**Algorithm:**
- `orderTasks`: Kahn topological sort over `dependsOn` (ignore ids not present). Among ready tasks pick priority high > medium > low, then larger `estimatedHours`, then original index. If a cycle remains, append the remaining tasks in the same priority order (never loop).
- For each task in order, score every member, with `projected = (assignedSoFar + hours) / capacity` (Infinity if capacity 0):
  `score = 10 × level − 30 × min(projected, 3) − (projected > 1 ? 100 : 0)`. The highest wins. Ties go to the lower current ratio, then the member order.
- If **every** member has skill level 0 for the task: assign to the member with the most remaining hours.
- **Reason text** (exact templates, `R` = hours free after taking this task, rounded to 0.5):
  - normal: `` `${skill} ${level}/5 · ${R}h free after this` `` with the prefix `"Strongest available in ${skill} · "` when no other member with free time has a higher level.
  - nobody has the skill: `` `No one on the team has ${skill} — given to ${name}, who has the most free time (${R}h left)` ``
  - pushes over capacity: `` `Over capacity — no one has enough free time for this (${skill} ${level}/5)` ``

- [ ] **Step 1: Write failing tests**

```ts
it('gives a Coding task to the stronger coder when both are free', ...);       // expect assignee 'arjun' (5/5) over 'kabir' (3/5)
it('spreads load instead of piling onto the specialist', ...);
  // 4 Coding tasks × 4h; arjun 5/5 and kabir 3/5 each capacity 12 → each gets ≥ 1 task; nobody over
it('never assigns to a zero-capacity member while others have time', ...);
it('assigns a skill nobody has to the member with most free time', ...);
  // reason startsWith('No one on the team has Video')
it('orders dependencies first', ...);                                           // B dependsOn A → A before B in orderTasks
it('does not hang on a dependency cycle', ...);                                // A→B→A returns both tasks
it('keeps done tasks and their assignee untouched', ...);
it('keepExisting only fills unassigned tasks', ...);
it('reason shows skill level and free hours', ...);                             // matches /Coding 5\/5 · \d+(\.5)?h free after this/
it('is deterministic', ...);                                                    // two runs deep-equal
```

- [ ] **Step 2:** `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `assign.ts` exactly as described above.
- [ ] **Step 4:** `npm test`. Expected: all pass. If "spreads load" fails, adjust only the `30` load weight and record the final value in a code comment.
- [ ] **Step 5:** Log entry and commit `feat: explainable fair assignment engine`.

---

### Task 4: Deadline risk

**Files:**
- Create: `src/lib/engine/risk.ts`
- Test: `src/lib/engine/risk.test.ts`

**Interfaces:**
- Produces: `assessRisk(ws: Workspace, today: string): Risk`

**Rules (checked in this order; the first match wins):**
1. Remaining hours (non-done tasks) > 0 and the deadline is ≤ today → `will-miss`, reason `"The deadline has passed with ${h}h of work left."`
2. Total remaining hours > total team capacity → `will-miss`, reason `` `The plan needs ${need}h but the team has only ${have}h before the deadline.` ``
3. Any member `over`, and no other member has `remaining` ≥ the smallest non-done todo task of theirs → `will-miss`, reason names the member.
4. Any member `over` → `at-risk`, reason `` `${name} is overloaded (${pct}% of their free time). Rebalance to fix.` ``
5. For any skill with demand (non-done hours) > the capacity of members with that skill ≥ 3 → `at-risk`, reason `` `${skill} work needs ${d}h but members strong in ${skill} have only ${c}h.` ``
6. Any member `near` → `at-risk`, reason `` `${name} is close to their limit (${pct}%).` ``
7. Any non-done task with `assigneeId === null` → `at-risk`, reason `"Some tasks are not assigned yet."`
8. Otherwise `on-track`, `"Everyone has enough time before the deadline."`

`pct` is rounded to an integer. Infinity is never printed: use the text "no free time left" instead of a percentage.

- [ ] **Step 1: Write failing tests**, one per rule plus: `'zero-capacity overloaded member never prints Infinity'` (reason does not contain `Infinity` or `NaN`).
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Log entry and commit `feat: deadline risk with named bottleneck`.

---

### Task 5: Rebalance

**Files:**
- Create: `src/lib/engine/rebalance.ts`
- Test: `src/lib/engine/rebalance.test.ts`

**Interfaces:**
- Consumes: `assignAll(…, {keepExisting:true})`, `computeLoads`, `assessRisk`.
- Produces: `applyTeamChange(prev: Workspace, next: Workspace, today: string): Workspace`. `next` is `prev` with members edited (availability, hours, skills, or a member removed). It returns `next` with tasks rebalanced and `lastChange` set.

**Algorithm (minimal changes):**
1. Every non-done task whose assignee no longer exists → unassign.
2. For each member who is `over` in `next`: unassign their `todo` tasks one at a time (lowest priority first, then smallest hours) until they're ≤ 100% or have no `todo` left. `doing` tasks stay unless the member's capacity is 0.
3. `assignAll(next, today, {keepExisting:true})` places the unassigned tasks.
4. `moves` = the tasks whose `assigneeId` differs from `prev`. `riskBefore = assessRisk(prev)`, `riskAfter = assessRisk(result)`.
5. `note`: if no moves, `"No changes needed — the plan still fits."`, else `` `Moved ${n} task${s} (${h}h). Deadline: ${label(riskBefore)} → ${label(riskAfter)}.` `` Labels: On track / At risk / Will miss.

- [ ] **Step 1: Write failing tests**

```ts
it('no change → no moves and same tasks', ...);
it('unavailability moves todo work off the overloaded member', ...);    // moves.length ≥ 1, all fromId === 'arjun'
it('never moves done tasks', ...);
it('keeps doing tasks when member still has capacity', ...);
it('leaves unaffected members\' tasks where they are', ...);
it('removed member\'s open tasks all get reassigned', ...);              // no non-done task points to the removed id
it('note reports count, hours and risk change', ...);                 // 'Moved 2 tasks (7h). Deadline: At risk → On track.'
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Log entry and commit `feat: minimal-change rebalance with change summary`.

---

### Task 6: Demo team, storage, workspace provider

**Files:**
- Create: `src/lib/demo.ts`, `src/lib/store.ts`, `src/components/workspace-provider.tsx`
- Test: `src/lib/demo.test.ts`, `src/lib/store.test.ts`

**Interfaces:**
- Produces: `createDemoWorkspace(today: string): Workspace`, `emptyWorkspace(today: string): Workspace`.
- Produces (`store.ts`): `STORAGE_KEY = 'fairload_ws_v1'`, `loadWorkspace(today: string, storage?: Storage): Workspace` (demo if missing, unparseable, `version !== 1`, or storage throws), `saveWorkspace(ws, storage?)` (swallows errors), `resetDemo(today, storage?): Workspace`.
- Produces (`workspace-provider.tsx`, client component): `useWorkspace(): { ws: Workspace; today: string; ready: boolean; update(fn: (ws: Workspace) => Workspace): void; reset(): void; startEmpty(): void }`. It loads in `useEffect` (no SSR mismatch) and saves on every `update`.

**Demo content:** team "Team Nova", Grade 12. Project "EcoWatt — a website that helps our school cut electricity use", described in 3–4 sentences, start = today, deadline = today + 10 days. Members (fictional):

| Name | Role | Skills | h/day |
|---|---|---|---|
| Meera (leader) | Team lead | Research 4, Presentation 4, Writing 3 | 2 |
| Arjun | Developer | Coding 5, Testing 3 | 3 |
| Riya | Designer | Design 5, Coding 2, Presentation 2 | 3 |
| Kabir | Developer | Coding 3, Testing 4, Writing 2 | 3 |
| Zoya | Researcher | Writing 5, Research 4, Presentation 3 | 2 |

10–14 realistic tasks with dependencies, assigned via `assignAll`. Set `aiSource: 'template'`, because these tasks were hand-written (never claim the demo tasks came from Gemini).

- [ ] **Step 1: Write failing tests**

```ts
it('demo starts on track with everyone busy and nobody over', ...);
  // assessRisk(...).status === 'on-track'; every member has ≥1 task; no load level 'over'
it('demo tells the rebalance story', ...);
  // next = Arjun unavailable for today+2..today+4 (3 days)
  // assessRisk(next with old tasks).status !== 'on-track'
  // r = applyTeamChange(demo, next, today): r.lastChange.moves.length ≥ 1 and r.lastChange.riskAfter !== 'will-miss'
it('loadWorkspace falls back to demo on corrupt JSON', ...);  // storage stub returns '{oops'
it('loadWorkspace falls back to demo when storage throws', ...);
it('round-trips a saved workspace', ...);
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Tune the demo tasks' hours until "demo tells the rebalance story" passes.
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Log entry and commit `feat: demo team, storage and workspace provider`.

---

### Task 7: Gemini task breakdown with fallback

**Files:**
- Create: `src/lib/ai/parse.ts`, `src/lib/ai/template.ts`, `src/lib/ai/prompt.ts`, `src/app/api/breakdown/route.ts`
- Test: `src/lib/ai/parse.test.ts`, `src/lib/ai/template.test.ts`

**Interfaces:**
- Produces: `parseTasks(raw: unknown, skills: Skill[]): Task[] | null`, `templateTasks(project: Project, skills: Skill[]): Task[]`, `buildPrompt(project: Project, skills: Skill[]): string`, `RESPONSE_SCHEMA`.
- Produces the HTTP API: `POST /api/breakdown` with body `{ project: Project; skills: Skill[] }`. It returns `200 { tasks: Task[]; source: 'gemini' | 'template'; notice?: string }`, or `400 { error: string }` when the description is under 10 characters or over 2000.

**Gemini contract:** the model replies with `{ tasks: [{ title, description, skill, estimatedHours, priority, dependsOn: number[] }] }`, where `dependsOn` holds 0-based indices of **earlier** tasks. Use `responseMimeType: 'application/json'` plus `responseSchema`. Model from `process.env.GEMINI_MODEL`, defaulting to the current free Flash model. **Check the current model name and `@google/genai` call shape in Google's docs before coding; don't rely on memory.** Timeout 25 s.
The prompt says it is planning for a **high-school student team**, asks for 6–15 concrete tasks, realistic hours for students, `skill` from exactly this list `[…skills]`, that it respects the deadline `<date>` (N days away), and returns no text outside the JSON.

**parseTasks rules:** accept `{tasks: [...]}` or a bare array. Each item: `title` non-empty string (trimmed, ≤ 80 chars), `estimatedHours` coerced with `Number()`. Drop the item if the result isn't finite. Clamp to [0.5, 20] and round to 0.5. `skill`: exact match, then case-insensitive match, then contained-in either way (`"UI Design"` → `Design`), otherwise `Research` if present, else `skills[0]`. `priority` is one of three values, default `medium`. `dependsOn`: keep only integer indices `< own index` and map them to ids. Keep the first 20. Fewer than 3 valid tasks → `null`. Output tasks have `status:'todo'`, `assigneeId:null`, `reason:''`, and ids `t1…tn`.

**Route behaviour:** no key, an SDK error, a timeout, or `parseTasks` → `null` all return the template with `source:'template'`, `notice: "AI was unavailable, so a starter plan was used. You can edit every task."`. Log the error server-side, never return it to the client.

- [ ] **Step 1: Write failing tests**

```ts
it('parses a valid response', ...);                        // 6 tasks, ids t1..t6, status todo, assigneeId null
it('clamps hours', ...);                                    // 100→20, 0→0.5, '3'→3, 2.3→2.5
it('drops tasks with non-numeric hours', ...);
it('maps fuzzy skills', ...);                               // 'ui design'→'Design', 'Videography'→'Research'
it('drops forward/self/out-of-range dependencies', ...);   // task 2 dependsOn [0,2,5] → [id of task 0]
it('returns null for junk or too few tasks', ...);          // null, 'hi', {tasks:[1 valid]}
it('caps at 20 tasks', ...);
it('template gives 8–12 tasks using only team skills with valid deps', ...);
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `parse.ts`, `template.ts`, `prompt.ts`, `route.ts`.
- [ ] **Step 4:** `npm test`. Expected: pass. Then `npm run dev` and run:
  `curl -s -X POST localhost:3000/api/breakdown -H 'content-type: application/json' -d '{"project":{"title":"Science fair app","description":"A website that shows our school energy use and tips","startDate":"2026-12-19","deadline":"2026-12-29"},"skills":["Coding","Design","Research","Writing","Presentation","Testing"]}'`
  Expected: `"source":"gemini"` and 6–15 tasks (with the key in `.env.local`). Then rename the key temporarily. Expected: `"source":"template"` plus a notice.
- [ ] **Step 5:** Log entry (include the actual prompt text, since it's AI usage judges care about) and commit `feat: Gemini task breakdown with template fallback`.

---

### Task 8: App shell, visual design, landing page

Use the **frontend-design** skill for this task. Aim for a clean, confident, friendly look for students, not a generic admin template.

**Files:**
- Modify: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- Create: `src/components/nav.tsx`

**Interfaces:**
- Consumes: `WorkspaceProvider` (wraps the body in `layout.tsx`).
- Produces: the shared look (colors for ok/near/over and on-track/at-risk/will-miss as CSS variables or Tailwind theme: green / amber / red), and `Nav` with links **1 Team → 2 Project → 3 Dashboard** plus a "Reset demo" button (confirm first).

- [ ] **Step 1:** Landing `/`: product name, a one-line promise ("Fair work for every student team — planned by AI, balanced in one click"), the problem in one sentence, 3 feature tiles (AI task breakdown · Fair, explained assignments · Instant rebalance when someone's unavailable), primary CTA **"Open the live demo"** → `/dashboard`, secondary **"Plan my own team"** → `startEmpty()` then `/team`.
- [ ] **Step 2:** `npm run build && npm run lint`. Expected: no errors. Open `/` in the browser pane at 1280px and 375px wide. The purpose is clear in 3 seconds and nothing overflows.
- [ ] **Step 3:** Log entry and commit `feat: app shell and landing page`.

---

### Task 9: Team page

**Files:**
- Create: `src/app/team/page.tsx`, `src/components/team/member-editor.tsx`

**Interfaces:**
- Consumes: `useWorkspace`, `applyTeamChange`, `DEFAULT_SKILLS`.

- [ ] **Step 1:** List members as cards. Add, edit and remove members. Fields: name, role, leader toggle (only one leader; setting one clears the others), hours/day (0–12, step 0.5), and a 0–5 level per skill (clickable dots or a segmented control). Add a custom skill to `ws.skills`.
- [ ] **Step 2:** Any save that changes hours, skills or removes a member, when tasks exist, goes through `update(ws => applyTeamChange(ws, edited, today))`. The dashboard then shows the change. "Next: describe the project →" button.
- [ ] **Step 3:** Empty name is blocked inline. Removing a member requires a confirm.
- [ ] **Step 4:** `npm run build`. In the browser: add a member, change a skill, remove a member who has tasks, then open `/dashboard`. Their tasks are reassigned.
- [ ] **Step 5:** Log entry and commit `feat: team page`.

---

### Task 10: Project brief and task review

**Files:**
- Create: `src/app/project/page.tsx`, `src/components/project/brief-form.tsx`, `src/components/project/task-review-table.tsx`

**Interfaces:**
- Consumes: `POST /api/breakdown`, `assignAll`, `useWorkspace`.

- [ ] **Step 1:** Brief form: title, description (textarea, character counter, 10–2000), deadline (date input, min = tomorrow). **"Break it down with AI"** posts to the API, with a loading state "Gemini is breaking your project into tasks…" and the button disabled. On success, store the tasks and `aiSource`, and show `notice` as an amber note when present. If tasks already exist, confirm before replacing them.
- [ ] **Step 2:** Review table: editable title, skill (select from `ws.skills`), hours (0.5–20), priority, delete row, "+ Add task". "After: …" shows dependency titles read-only. Deleting a task removes its id from every `dependsOn`. A source badge reads "Generated by Gemini" / "Starter template".
- [ ] **Step 3:** **"Assign fairly"** sets `tasks = assignAll(ws, today)` and `lastChange = null`, then navigates to `/dashboard`. Disabled with a hint when there are no members or no tasks.
- [ ] **Step 4:** `npm run build`. In the browser: generate (real key), edit a task, delete a task, assign. The dashboard reflects the edits.
- [ ] **Step 5:** Log entry and commit `feat: project brief and AI task review`.

---

### Task 11: Dashboard

**Files:**
- Create: `src/app/dashboard/page.tsx`, `src/components/dashboard/risk-banner.tsx`, `workload-card.tsx`, `task-board.tsx`

**Interfaces:**
- Consumes: `computeLoads`, `assessRisk`, `useWorkspace`.

- [ ] **Step 1:** Header: project title, deadline, "N days left".
- [ ] **Step 2:** `RiskBanner`: status pill (On track / At risk / Will miss in green/amber/red) plus the reason sentence.
- [ ] **Step 3:** `WorkloadCard` for each member: name, leader badge, top skills, a bar of `assigned / capacity` (capped visually at 100%, with an overflow marker when over), "Xh of Yh", "No time left" when capacity is 0, and an over/near badge. Their tasks are listed below.
- [ ] **Step 4:** `TaskBoard`: tasks grouped To do / Doing / Done. Each shows title, skill chip, hours, assignee, the **reason in muted text ("Why: …")**, and a status select. Changing status updates loads and risk live.
- [ ] **Step 5:** Empty states: no members → link to `/team`; no tasks → link to `/project`. Skeleton while `!ready`.
- [ ] **Step 6:** `npm run build`. In the browser on the demo: banner on track, 5 cards, reasons visible, marking a task done lowers that member's bar.
- [ ] **Step 7:** Log entry and commit `feat: workload dashboard`.

---

### Task 12: "Someone's unavailable" and the change panel (signature feature)

**Files:**
- Create: `src/components/dashboard/unavailable-dialog.tsx`, `src/components/dashboard/change-panel.tsx`
- Modify: `src/app/dashboard/page.tsx`

**Interfaces:**
- Consumes: `applyTeamChange`, `addDays`.

- [ ] **Step 1:** Button **"Someone can't work?"** opens a dialog: member select, "from" date (default today), number of days (1–14), optional reason ("Exams", "Sick", "Family"). Confirm adds those dates to `unavailable`, runs `applyTeamChange`, and closes.
- [ ] **Step 2:** `ChangePanel` (shown when `lastChange` is set, dismissible): the `note` as a headline, then one row per move: "*Task* (4h) · Arjun → Kabir", plus before→after risk pills. Briefly highlight the moved tasks on the board (about 2 s ring).
- [ ] **Step 3:** Show unavailable days on the member card ("Away: 21–23 Dec") with an "×" to clear them, which also runs `applyTeamChange`.
- [ ] **Step 4:** `npm run build`. In the browser on a fresh demo (Reset demo): mark Arjun unavailable for 3 days from today+2. The panel lists moves, the banner ends not on "Will miss", and the numbers in the cards add up.
- [ ] **Step 5:** Log entry and commit `feat: instant rebalance when someone is unavailable`.

---

### Task 13: QA pass and production deploy (target: done by about 01:00 AM IST)

- [ ] **Step 1:** `npm test && npm run lint && npm run build`. Expected: all green.
- [ ] **Step 2:** Walk through each Review Focus item in the browser: deadline today, a member with 0 h/day, the AI fallback (bad key on a preview deploy or locally), the unknown-skill task, and corrupt localStorage (set `fairload_ws_v1` to `{oops` in the console and reload). Expected: no crash, no `NaN`/`Infinity` on screen.
- [ ] **Step 3:** Mobile at 375px: landing, dashboard, dialog. Nothing overflows horizontally.
- [ ] **Step 4:** Push to `main`. Vercel deploys. Open the public URL in a private window: the demo loads, AI breakdown works in production, and there are no console errors.
- [ ] **Step 5:** Log entry and commit `chore: QA fixes`.

**Hour-14 checkpoint (about 00:00 AM IST):** if Tasks 1–13 are done, decide on Stage C (share link, spec §9). It gets its own mini-plan then. If not, skip it.

---

### Task 14: Submission kit (start by 04:00 AM IST at the latest)

**Files:**
- Create: `docs/submission/pdf-content.md`, `docs/submission/pitch-script.md`, `docs/submission/screenshots/*.png`, `docs/submission/FairLoad-Submission.pdf`

- [ ] **Step 1:** Screenshots from the live site: landing, team, AI breakdown, dashboard on track, the change panel after rebalance, mobile.
- [ ] **Step 2:** `pdf-content.md` following the required sections: Problem Understanding (the 4 failure reasons, fair ≠ equal, **real survey results** from the user, checked sources), Proposed Solution (flow, screens, the algorithm in plain words, why AI breaks down and code assigns), **Prototype link** (public URL plus GitHub), the **AI & Development Log** (from `docs/AI_DEV_LOG.md`), limitations, and future work (share links, teacher view, calendar sync, offices).
- [ ] **Step 3:** Build the PDF (styled HTML → PDF). Check that every link is clickable and public in a private window.
- [ ] **Step 4:** `pitch-script.md`: a 75-second script with shot list matching spec §10.2, plus recording tips. The user records and uploads the video (public or unlisted link) and submits on Unstop before 09:00 AM.
- [ ] **Step 5:** Final log entry and commit.
