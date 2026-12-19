# FairLoad: fair work for every student team

Built for the ATLAS Hackathon 2026 (Prompt to Product), topic **MG4 – Team Workload Balancer**.

A team leader describes the project. **Gemini** breaks it into tasks. A transparent algorithm assigns each task by skill and free time, explains every choice, flags overload and deadline risk, and **rebalances instantly** when someone can't work.

- **Live app:** https://fairload-one.vercel.app
- **Design:** `docs/superpowers/specs/2026-12-19-team-workload-balancer-design.md`
- **AI & Development Log:** `docs/AI_DEV_LOG.md`

## Run locally

```bash
cp .env.example .env.local   # add your GEMINI_API_KEY
npm install
npm run dev                  # http://localhost:3000
npm test                     # engine unit tests
```
