# Team Workload Balancer — Design

**Hackathon:** ATLAS Hackathon 2026: Prompt to Product, Round 1 (online, 24 h)
**Topic:** MG4 – Team Workload Balancer (Management)
**Builder:** solo
**Hard deadline:** submission closes **20 Dec 2026, 10:00 AM IST** (round opened 19 Dec, 10:00 AM IST)
**Working name:** FairLoad (proposal, easy to change)

---

## 1. Intent and the why

**Problem (from the brief):** Student project teams often distribute work unevenly and miss deadlines.
**What the brief asks for:** a planner that assigns tasks based on skills and available time, and flags workload overload.

**Narrowed situation (allowed by the rules; narrower is not penalised):** a student project team of a leader plus 3–5 members with different skills (coding, design, research, writing, presentation) working on a school or college project with a fixed deadline. The leader plans and the members do the work.

**Why teams actually fail** (this is what the product must address and the pitch should say):
1. Work is split by who speaks up or who's a friend, not by skill and free time, so one person ends up carrying the team.
2. Overload is invisible until the night before the deadline.
3. When someone becomes unavailable (exams, illness), nobody replans, so the deadline slips.
4. "Equal" is the wrong goal. The fair goal is load *proportional to each person's free time*, matched to skill.

**Who wins if it works:** the team leader (planning in minutes, not hours), the members (no one is crushed), and the teacher (the faculty judges) who wants projects on time and contribution that is fair and visible.

## 2. Goals

- The leader describes the project in plain words plus a deadline, and AI (Gemini) breaks it into concrete tasks with skill tags, hour estimates, priority and dependencies.
- The leader reviews and edits the AI's tasks before anything is assigned (the AI's estimates are guesses, and we say so).
- One click assigns every task to the best member, based on skill match and remaining capacity before the deadline.
- **Every assignment is explained** in one line, e.g. "Riya: strongest in Design (5/5), 6 h of free time left."
- Workload view: each member's assigned hours against their capacity, shown as a percentage bar. Amber means ≥ 85% and red means > 100% (overload).
- **Deadline risk** check: whether the plan fits before the deadline, and if not, what is at risk and why (e.g. "Coding needs 22 h, but coders have only 15 h free").
- **Signature feature: rebalance.** Mark a member unavailable for certain days and the app instantly recalculates and moves only the tasks that no longer fit. It then shows a clear "what changed" summary: which tasks moved, from whom to whom, and whether the deadline is now safe.
- Progress: tasks can be marked done, and load and risk update.
- Deployed publicly on Vercel with a pre-loaded demo team, so a judge clicking the link sees a full working example instantly. A "Reset demo" control restores it.
- Works if Gemini is down or rate-limited (fallback task breakdown).

## 3. Non-goals (for Round 1)

- Accounts, login and passwords.
- Real multi-user collaboration (except optional stage C below).
- Notifications, email, chat, calendar sync.
- Native mobile app (the site must look fine on a phone, though).
- Detailed per-hour scheduling or Gantt-level precision. Day-level is enough.

## 4. Anti-goals (would be failure even if it "works")

- A black box: an assignment that can't be explained.
- The AI doing the assigning and giving different answers on each click.
- A demo that breaks live (API failure, blank screen on first visit, empty state with no data).
- Running out of time for the PDF and the video. Judges may never open the site.
- Claiming the AI "knows" how long tasks take. It estimates, and the leader confirms.
- Generic office or project-management framing. The story is student teams.

## 5. Constraints

- 24 hours total, solo. Stop the build by about hour 18 to leave time for the PDF and the video.
- AI: **Google Gemini, free API key** (Google AI Studio). Free-tier rate limits apply. Use a fast "Flash" class model (builder verifies the current free model name). The key lives only in a server environment variable, never in the browser.
- Hosting: Vercel free tier, deployed from a GitHub repo. (Still to confirm that the user has GitHub and Vercel accounts.)
- Deliverables for submission: a **PDF** and a **60–90 second pitch video**. Top 15 teams advance.
- Judges: faculty and industry experts, scoring every topic with the same rubric.
- GitHub and Vercel accounts: confirmed available.

### 5.1 Official rules (from the Unstop round info)

**Judging weights:**

| Criterion | Weight | What earns it here |
|---|---|---|
| Problem Understanding | 15% | The 4 failure reasons (§1), "fair ≠ equal", the student-team focus |
| Innovation & Originality | 20% | Explainable assignments, instant rebalance with a "what changed" diff, deadline-risk bottleneck detection |
| Use of Technology / AI | 20% | Gemini structured task breakdown plus a deterministic engine, with the reason for that split explained; fallback |
| Prototype Quality | 20% | Works end to end on the live link, never empty, never breaks |
| Design & User Experience | 10% | Clear, polished dashboard; purpose obvious in 3 seconds; works on mobile |
| Research & Evidence | 10% | Real evidence (see §10.1). Never invented numbers. |
| Pitch & Communication | 5% | The 60–90 s video |

**Submission:** one PDF covering problem understanding, proposed solution, a **publicly accessible prototype link**, and an **AI & Development Log**. Plus a separate 60–90 s pitch video. All links must be public.

**Rules:** AI tools are allowed, but an **AI & Development Log documenting their usage must be maintained and submitted**. Work must be original (no pre-built projects or plagiarism). Starting from the standard Next.js starter is fine; all app code is written during the hackathon.

**Consequence for the build:** keep `docs/AI_DEV_LOG.md` from the first step. Each build step appends an entry: time (IST), tool used (Claude Code, Gemini in the app), what was asked, what was produced, what the human reviewed or changed. The GitHub repo is public so commit history backs up the log.

## 6. Approaches (storage and collaboration)

| | Approach | Trade-off |
|---|---|---|
| **A** | Single leader. Everything is stored in the browser (localStorage). No login, no database. Pre-loaded demo team. | Fastest (about 10–12 h) and most reliable for a demo. Members can't update their own data. |
| B | Real accounts (Supabase database plus auth). Each member logs in. | Most realistic. Adds about 5–6 h and is the most likely place for a solo build to stall. Logins earn few judging points. |
| C | A plus a team share link: a small free database, and members open a link (no passwords) to update their own availability. | Adds about 2–3 h on top of A. |

**Picked: A. Add C only if we're ahead of schedule (about hour 14).** Reason: judges score the idea, the AI, the rebalance moment and the pitch. Logins add risk and almost no points.

## 7. Decided how

- **Split of responsibility (Claude's call, agreed in conversation):** the AI only does the language work, turning a project description into a structured task list. **Assignment, overload and rebalancing are a deterministic scoring algorithm**, which is instant, consistent, explainable and never invents anything.
- **Stack (Claude's call):** Next.js (App Router, TypeScript) plus Tailwind. Gemini is called from a Next.js server route. Deployed on Vercel.
- **Storage:** localStorage (approach A).
- **The leader is also a member (Claude's call):** in student teams the leader works too. The leader has skills and free hours like everyone else and appears in the workload cards and capacity math. The leader's default free hours in the demo are a little lower to reflect planning time.
- **Clock (checked):** work started 10:18 AM IST on 19 Dec, so the time plan in §11 holds as written.

## 8. How it works

### 8.1 Data

- **Team:** name.
- **Member:** name, role label, skills (skill → level 1–5 over a fixed skill list: Coding, Design, Research, Writing, Presentation, Testing, plus whatever the leader adds), hours free per day (weekday/weekend may be one number to keep it simple), unavailable dates.
- **Project:** title, description, start date (today), deadline.
- **Task:** title, short description, required skill (one main skill), estimated hours, priority (high/med/low), dependencies (other task ids), assignee, status (todo/doing/done), assignment reason.

### 8.2 Screens / flow

1. **Team:** add or edit members, their skills (sliders or 1–5 chips) and daily free hours. Mark unavailable days.
2. **Project brief:** title, description, deadline, then the "Generate tasks with AI" button.
3. **Review tasks:** an editable table of the AI's tasks (title, skill, hours, priority, depends-on). Add, delete and edit are allowed. Then the "Assign fairly" button.
4. **Dashboard (the main screen and the video's centrepiece):**
   - Deadline status banner: On track / At risk / Will miss, with a one-line reason.
   - Member workload cards: a load-vs-capacity bar, their tasks, an overload badge.
   - Task list or board with assignee, a "why" reason and status.
   - **"Someone's unavailable" action**: pick a member and dates, which triggers a rebalance and a "What changed" panel.
5. Landing area or header that makes the purpose obvious in 3 seconds, plus "Reset demo".

### 8.3 Capacity

capacity(member) = sum over the days from start to deadline of their free hours that day, with 0 on unavailable days. Done tasks don't count as remaining load.

### 8.4 Assignment algorithm (deterministic)

- Order tasks: respect dependencies (topological), then priority, then larger tasks first.
- For each task, score each member:
  `score = skillWeight × skillLevel(member, task.skill) − loadWeight × projectedLoadRatio(member after taking task)`
  with a strong penalty if taking it would push them over 100% capacity. Pick the highest score, with ties broken by lower current load.
- Record a human-readable reason from the factors (skill level, hours left, "only member with Coding ≥ 3", etc.).
- Weights are tuned by the builder so that a 5/5 specialist doesn't get everything (the demo must visibly spread load).

### 8.5 Overload and deadline risk

- A member is overloaded when assigned remaining hours exceed their capacity (red), and near overload at ≥ 85% (amber).
- Project risk:
  - **Will miss**: total remaining hours exceed total team capacity, or a member is overloaded with no one able to take the work.
  - **At risk**: any member is amber, or a skill's demand exceeds the capacity of members with that skill at level ≥ 3.
  - **On track** otherwise.
- The reason line names the bottleneck.

### 8.6 Rebalance

When availability changes (or a "rebalance" is requested): recompute capacities, keep done and in-progress tasks where they are if still possible, and reassign only the tasks that no longer fit (minimal changes). Show a diff: "Moved *Build login page* (4 h) from Arjun to Kabir; deadline status: At risk → On track." If nothing can fix it, say so honestly and name the shortfall.

### 8.7 AI (Gemini)

- Input: project title, description, deadline, the team's skill list (so tags match).
- Output: **structured JSON** (title, description, skill from the allowed list, estimatedHours, priority, dependsOn) using Gemini's JSON or schema output mode. Validate it and clamp the values (e.g. 0.5–20 h per task, 5–20 tasks).
- Fallback if the call fails, times out or returns invalid data: a built-in template breakdown (generic student-project phases mapped to skills, scaled to the deadline) plus a visible "AI unavailable, used template" notice.
- Optional, only if time allows: a short AI-written "plan summary" for the leader. Not required.

### 8.8 Demo data

A pre-loaded team, e.g. a 5-person Grade 12 team building a science-fair app or website: a leader plus a coder, designer, researcher and presenter with mixed skills and realistic free hours. Already generated tasks and assignments mean the dashboard is never empty. The demo should include a planted scenario that makes rebalance impressive (e.g. the coder has exams).

## 9. Stage C (only if ahead of schedule at about hour 14)

Store the team in a free hosted store (Supabase table or Upstash/Vercel KV) under a random team id. The leader gets a share link, and a member opens `/t/<id>` to edit their own free hours and unavailable days. The dashboard reads the shared copy. No passwords.

## 10. Submission deliverables

- **PDF:** problem and the why (the 4 failure reasons), who it's for, the solution, how the AI is used (and why assignment is not left to the AI), the algorithm in plain words, screenshots, the rebalance example, impact, limitations, future work (teacher view, share links, calendar sync, office teams), the live link.
- **AI & Development Log:** compiled from `docs/AI_DEV_LOG.md` into the PDF.

### 10.1 Research & Evidence (10%)

- **Primary evidence (the user's job, runs in parallel with the build):** a short Google Form survey of classmates (5–6 questions, e.g. "In your last group project, did one person do most of the work?", "Did your team miss or nearly miss a deadline?", "How was work divided?"). Send it in the first hours, then collect responses until about hour 16. Even 15–30 real responses are strong evidence. Report the real numbers only.
- **Secondary evidence:** published research on unequal effort in groups (e.g. "social loafing", the Ringelmann effect). Cite only sources that have been opened and checked; no invented statistics.
- Optionally, a quick test with 1–2 real student teams using the live app, with a quote.

### 10.2 Pitch video

- **Pitch video (60–90 s):** a hook on the problem (about 10 s), the leader typing a project and AI tasks appearing (about 15 s), one-click fair assignment with "why" reasons (about 15 s), "Arjun has exams" and an instant rebalance (about 20 s), impact and the close (about 10 s). The user records it. We'll prepare the script and the demo flow.

## 11. Time plan (IST, approximate)

| Hours | Work |
|---|---|
| 0–1 | Design (this doc), plan, project setup, GitHub and Vercel hello-world deploy |
| 1–4 | Data model, demo data, team screen, assignment algorithm plus capacity and risk |
| 4–7 | Gemini route with fallback, project brief and review-tasks screens |
| 7–11 | Dashboard, rebalance plus "what changed", polish the visual design |
| 11–14 | Testing scenarios, mobile check, deploy, fix bugs |
| 14–16 | Stage C if ahead, otherwise more polish |
| 16–18 | Freeze. Screenshots. |
| 18–22 | PDF and video script, the user records the video |
| 22–23 | Submit with a buffer before 10:00 AM |

## 12. Left to the builder

- Exact Gemini model name and SDK call shape (check current docs).
- Algorithm weights and tie-breaks, as long as the demo visibly spreads load and the reasons read naturally.
- Visual design and component library.
- Exact skill list defaults and the demo team's content.
- How dependencies affect day-level timing (a simple check is fine: a task can't start before its dependencies' estimated finish).
