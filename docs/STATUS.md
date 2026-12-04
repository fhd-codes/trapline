# TRAPLINE: status tracker
The single place for what's done and what's pending. Newest updates at the top of each section.
Deadline: **2026-12-08 18:00 PST** (target: submit by 12:00 PST).

## Phase tracker (my-ai-team)
| # | Phase | Status |
|---|---|---|
| 1–2 | Idea, Validate | ✅ |
| ⛔ | Gate 1 | ✅ GO (ADR 0002) |
| 3 | Brand & design system | ✅ |
| 4 | Plan | ✅ approved (ADR 0003) |
| 5 | Build | 🟡 in progress |
| 6 | Quality | ⬜ |
| 7 | Ship (upload + playtest, NOT publish) | ⬜ |
| 8 | Go to market (Devpost submission) | ⬜ |

## Build steps (spec 0001)
| # | Step | Branch / PR | Status |
|---|---|---|---|
| 1 | Scaffold + devvit.json | `chore/scaffold` #1 | ✅ code · ⏳ playtest sub needs founder |
| 2 | Core rules, mapgen, sampling, scoring + tests | `feat/core-logic` #2 | ✅ |
| 3 | Server routes + Redis | `feat/server-api` #3 | ✅ |
| 5 | Scheduler: daily post, pinned prompt | `feat/daily-post` | ✅ |
| 4 | Client: grid, run, death, trap | | ⬜ |
| 6 | Home, since-you-left, reveal, leaderboards | | ⬜ |
| 7 | Tutorial, motion, share-catch UI | | ⬜ |
| 8 | Seed playtest, QA, Devpost video | | ⬜ |

## Founder-only tasks (need your accounts)
- [ ] Fix the GitHub billing lock so Actions CI runs
- [ ] Merge PRs in order (#1 → #2 → #3 → …)
- [ ] `npm run login` (devvit login)
- [ ] Create the playtest subreddit; make it **public, < 200 members** (or install devvit-dev-bot)
- [ ] `npm run dev` / `devvit upload`; check the inline splash and expanded game on iOS + Android
- [ ] Seed 20+ playtesters' traps (friends, r/GameOnReddit, Discord)
- [ ] Record a < 1 min video, upload publicly
- [ ] Fill the Devpost form (draft: docs/07-marketing/devpost-submission.md)
- [ ] Optional: developer feedback survey (Feedback award)

## Known limits / risks
- Weekly trapper board can drift a few points when two catches land at the same moment.
- The game plays the current UTC day even when an older post is opened.
- Unapproved app: share-catch posts appear from the app account until Reddit approves the app (platform behaviour).
- CI is not running (GitHub billing lock). All checks have run locally only.
