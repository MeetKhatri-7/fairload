# FairLoad: fair work for every student team

**ATLAS Hackathon 2026: Prompt to Product, Round 1**
**Topic:** MG4 – Team Workload Balancer (Management)
**Team:** solo
**Live prototype:** https://fairload-one.vercel.app
**Source code:** https://github.com/MeetKhatri-7/fairload

---

## 1. Problem understanding

> Student project teams often distribute work unevenly and miss deadlines. *(MG4 problem statement)*

We narrowed the problem to **one situation**: a school or college project team of 3–6 students (Grades 11–12) with a fixed deadline, a leader, and members with different skills (coding, design, research, writing, presenting).

**Why these teams fail.** It's not laziness alone:
1. **Work is split by who speaks up**, not by skill and free time. One capable person ends up carrying the team.
2. **Overload is invisible.** Nobody can see that one person has 30 hours of work and 15 hours of free time until the night before.
3. **Nobody re-plans.** When someone has exams or falls sick, their tasks silently wait, and the deadline slips.
4. **"Equal" is the wrong goal.** A student with 2 free hours a day can't carry the same load as one with 4. The fair goal is load **in proportion to each person's free time**, matched to skill.

### Research and evidence

**Primary research: survey of classmates** *(fill in with real numbers only)*
- Responses: ___ students (Grade 11–12)
- ___% said one or two people did most of the work in their last group project
- ___% missed or nearly missed a deadline
- ___% said nobody re-planned when someone got busy or sick
- Average interest in a tool like this: ___ / 5
- A quote: "___"

**Published research (checked sources)**
- **Social loafing:** people put in less effort when working in a group than alone, especially when their own contribution isn't visible (Latané, Williams & Harkins, 1979, *Journal of Personality and Social Psychology*, 37(6), 822–832). A meta-analysis of 78 studies found the effect is robust across tasks and populations (Karau & Williams, 1993, *JPSP*, 65(4), 681–706).
  → FairLoad makes every person's contribution and load **visible** to the whole team.
- **Planning fallacy:** students consistently underestimate how long work will take. In one study, 37 students predicted their thesis would take 33.9 days on average, and it actually took 55.5 days (Buehler, Griffin & Ross, 1994, *JPSP*, 67(3), 366–381).
  → FairLoad warns **early** when the plan doesn't fit before the deadline, and names the bottleneck.

---

## 2. Proposed solution

**FairLoad** is a web app for the team leader.

1. **Team:** add teammates, their skill levels (0–5) and how many hours a day they can really give the project.
2. **Project:** describe the project in plain words and pick a deadline. **Gemini** breaks it into 6–15 concrete tasks, each with a skill, an hour estimate, a priority and what must be done first. The leader reviews and edits everything.
3. **Share out the tasks fairly:** one click assigns every task. **Every assignment explains itself**, e.g. *"Strongest available in Design · Design 5/5 · 16h free after this."*
4. **Dashboard:**
   - **Deadline status** (On track / At risk / Will miss), with the reason, e.g. *"Coding work needs 22h but members strong in Coding have only 15h."*
   - **The fair-line chart:** everyone's planned hours against their own free time, with an amber warning at 85% and a red line at 100%.
   - A task board (To do / Doing / Done) that updates load live.
5. **"Someone can't work?"** Pick who, from when, and for how many days. FairLoad moves **only the work that no longer fits** and shows exactly what changed: *"Moved 1 task (6h). Deadline: At risk → On track."*

**What's new about it**
- **Fair, not equal:** load is measured against each person's own free time.
- **Explainable:** every decision has a reason a student (or teacher) can read.
- **Minimal re-planning:** a change only moves what it must, so the team isn't reshuffled every time.

*(Screenshots: landing, team, AI breakdown, dashboard, the "what changed" panel, mobile.)*

---

## 3. Use of technology and AI

| Part | What it does | Why |
|---|---|---|
| **Gemini API** (`gemini-3.5-flash-lite`, backup `gemini-3.1-flash-lite`) | Turns the leader's plain-language description into a structured task list (JSON with a fixed schema) | Language understanding is exactly what AI is good at |
| **Assignment engine** (TypeScript) | Scores each person: `10 × skill level − 60 × how full they'd be − 100 if over their free time` | Deterministic: same input, same answer. Instant, explainable, never invents anything |
| **Risk engine** | 8 rules from "deadline passed" to "a skill is a bottleneck" | Names the problem, not just a colour |
| **Rebalance engine** | Takes only lowest-priority work off overloaded people, then re-places it fairly | Fewest possible changes |
| **Safety net** | Validates every AI answer (clamps hours, maps unknown skills, drops impossible dependencies); falls back to a starter plan if AI is down | The app never breaks in front of a user |

**Key design decision:** the AI *suggests* the tasks; it does **not** decide who does what. Assignment is transparent code, so results are fair, consistent and explainable, and the leader stays in control.

**Built with:** Next.js 16, React 19, TypeScript, Tailwind CSS, Vitest (78 automated tests, written before the code), deployed on Vercel. Data stays in the user's browser (no login needed).

---

## 4. Limitations and next steps
- Hour estimates from AI are guesses. The leader can edit them, and real progress could improve them.
- Round 1 keeps data in one browser. Next: a **share link** so each member updates their own free time.
- **Teacher view:** see every team's balance and contribution at a glance.
- Calendar sync for exams and holidays. Office and club teams.

---

## 5. AI & Development Log
*(Insert the full contents of `docs/AI_DEV_LOG.md`.)*
