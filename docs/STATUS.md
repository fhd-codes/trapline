# TRAPLINE: status tracker
The single place for what's done and what's pending. Last updated 2026-12-08 (PR #24 merged: daily spin, rare skins, 60 trap sounds).
Deadline: **2026-12-08 18:00 PST** (aim to submit by 12-08 12:00 PST).

## Phase tracker (my-ai-team)
| # | Phase | Status |
|---|---|---|
| 1–2 | Idea, Validate | ✅ |
| ⛔ | Gate 1 | ✅ GO (ADR 0002) |
| 3 | Brand & design system | ✅ |
| 4 | Plan | ✅ approved (ADR 0003) |
| 5 | Build | ✅ all merged to main: MVP (PRs #1–#6) + playtest features (PRs #20–#24, ADRs 0005–0008) · ⏳ runs on Reddit not yet verified |
| 6 | Quality | 🟡 local QA done ([qa-report](05-quality/qa-report.md)); PR #24 passed /code-review (7 fixed) + /qa (11/11 API checks, 1 UI fix) · ⏳ real-device playtest |
| 7 | Ship (upload + playtest, **NOT publish**) | ⬜ needs founder login |
| 8 | Go to market (Devpost) | 🟡 draft ready ([devpost-submission](07-marketing/devpost-submission.md)) |
| ⛔ | Gate 2 | after the hackathon |

## Build steps (spec 0001)
| # | Step | PR | Status |
|---|---|---|---|
| 1 | Scaffold + devvit.json | [#1](https://github.com/fhd-codes/trapline/pull/1) | ✅ |
| 2 | Map generator, rules, sampling, scoring + tests | [#2](https://github.com/fhd-codes/trapline/pull/2) | ✅ |
| 3 | Server routes + Redis | [#3](https://github.com/fhd-codes/trapline/pull/3) | ✅ |
| 5 | Daily post + pinned prompt (scheduler) | [#4](https://github.com/fhd-codes/trapline/pull/4) | ✅ |
| 4, 6, 7 | Client: run, result, trap, home, reveal, boards, practice, share UI + e2e | [#5](https://github.com/fhd-codes/trapline/pull/5) | ✅ |
| QA | Design/a11y/security review, README, docs | [#6](https://github.com/fhd-codes/trapline/pull/6) | ✅ |
| 8 | Seed playtest, real-device QA, video | — | ⏳ founder |

**Tests:** 52 unit/route + 15 browser (Playwright) passing locally on main (2bb772a). Types, lint and build are clean. GitHub Actions is still blocked by the account's billing lock (jobs never start).

## Founder to-do, in order
1. [x] Review and merge PRs #1 → #6 in order. Done; #20–#24 merged too.
2. [ ] Fix the GitHub billing lock so CI (unit + e2e jobs) runs.
3. [ ] `npm install && npm run login` (devvit login).
4. [ ] Create the playtest subreddit; **make it public with < 200 members** (or install `devvit-dev-bot`).
5. [ ] `npm run dev` (devvit playtest), or `npx devvit upload` then install on the sub. If the name "trapline" is taken, change `name` in devvit.json.
6. [ ] On the sub, use the mod menu item **"TRAPLINE: post today's board"**. Check the inline splash, the expanded game, Comment my catch (consent dialog), toasts, and the login prompt on **iOS + Android + desktop**.
7. [ ] Acceptance #10: watch 3 new people, from first tap to first move in ≤ 15s.
8. [ ] Seed 20+ real players' traps (friends, r/GameOnReddit, Devvit Discord) so judges meet real usernames.
9. [ ] Record the < 1 min video (script in the Devpost draft) and upload it publicly.
10. [ ] Fill in the Devpost form from `docs/07-marketing/devpost-submission.md` and submit by **12-08 12:00 PST**.
11. [ ] Optional: the developer feedback survey (Feedback award).
12. [ ] Never run `devvit publish` before judging ends.

## Playtest changes (2026-12-08, all merged to main)
- [PR #20](https://github.com/fhd-codes/trapline/pull/20): How to play screen, diagonal-moves hints, worst-case solvability test.
- [PR #21](https://github.com/fhd-codes/trapline/pull/21) (ADR 0005): runs start on arrival, "6 traps hidden" counter, private trap marks (+20 / −10 / +50 all six).
- [PR #22](https://github.com/fhd-codes/trapline/pull/22) (ADR 0006): points wallet from run scores, Shop with 6 token skins, skins on the board and leaderboards.
- [PR #23](https://github.com/fhd-codes/trapline/pull/23) (ADR 0007): animations, synthesised sound + mute, colourful skins (8), trap sounds in the shop that play for whoever your trap catches.
- [PR #24](https://github.com/fhd-codes/trapline/pull/24) (ADR 0008): the token is always the skin's character (Lantern included); 60 trap sounds, 2–3s each; Daily spin (once per UTC day: 25–500 points, 32% empty, 2% rare skin) with a nudging Spin button; Spin + Shop bar on every screen; rare skins Phoenix/Crystal/Aurora lent for 1–2 days; Skip practice is a real button.
- Blocker: the founder's Reddit account is suspended (appeal sent 12-07); upload needs a teammate's account or a successful appeal.

## Nice-to-have (only if time allows after the playtest)
- [ ] App icon + the DESIGN.md logo mark (an "A" as a snare triangle).
- [ ] Wordle-style spoiler-free share via `showShareSheet` on the result card.
- [ ] Bigger name blocklist / Reddit's own safety checks for trap names.
- [ ] Push-notification reminder (Devvit beta, needs approval; after the hackathon).

## Known limits / risks
- Not yet run on Reddit: webview height, consent and toasts are untested on real devices. **Biggest remaining risk.**
- Unapproved app: Comment my catch posts from the app account until Reddit approves the app (platform behaviour; the Devpost draft explains it).
- The weekly trapper board can drift a few points when two catches land at the same moment.
- The game plays the current UTC day even when an older post is opened.
- Spin odds (`SPIN_WHEEL` in src/shared/skins.ts) are untested with real point balances; revisit after the playtest.
- The loan and next-spin countdowns use the device clock (the server still enforces the real times).
- `game.js` has no content hash, so a browser may keep an old client for a while after a deploy.
