# TRAPLINE: Plan review (condensed /autoplan: CEO → Design → Eng)
Date: 2026-12-03. Run automatically at the founder's request ("do everything auto").
**Not the full gstack pipeline.** The CEO method alone is 2,100 lines, and the outside (Codex) voice needs a git repo, which this folder isn't. These are single-reviewer findings, decided with the autoplan principles (completeness, pragmatic, explicit, bias to action). Restore point: `.gstack/tmp/autoplan/no-branch-autoplan-restore-20261203-180754.md`.

---
## Phase 1: CEO review (mode: selective expansion)
**Premises:** All 4 hold (confirmed by founder).
**Right problem?** Yes. The judging weighs polish and daily return. TRAPLINE's two roles give a reason to return without a content pipeline.

| # | Finding | Severity | Decision |
|---|---|---|---|
| C1 | The pitch can be read as "HauntArea + Minesweeper" | High | **Accepted:** lead every surface (post title, splash, Devpost title) with the Trapper role: "Where will Reddit step? Trap it." |
| C2 | The live counter only retains if players *see* it without replaying | High | **Accepted:** on reopening the post, the first screen is "Your trap: 47 catches (+12 since you left)". |
| C3 | The game should leave tomorrow's post ready by itself | Medium | **Accepted:** a scheduler job at 00:00 UTC creates the daily post (Devvit scheduler). Without it the game isn't "daily". |
| C4 | Expansion: "trap name" (players caught see "Caught by *The Pit of Regret* by u/x") | Low | **Accepted:** <1 h, big comment/meme value. Max 24 chars, filtered. |
| C5 | Expansion: nemesis, notifications, themed maps | n/a | **Deferred** (after the hackathon). |

**NOT in scope:** solvability-proven procedural maps, push notifications, nemesis, Sub-vs-Sub, cosmetics.
**What already exists:** the Devvit Web template (React + server + Redis + scheduler). Daily Dig and HauntArea repos as reference patterns. No project code yet.
**Dream-state delta (12 months):** a cross-subreddit trap league with seasonal maps. The MVP data model (traps keyed by day + owner) doesn't block that.

---
## Phase 2: Design review (run despite the scope detector saying "no UI": it's a game, the UI is the product)
| # | Finding | Decision |
|---|---|---|
| D1 | Judges must understand both roles in under 15 s | Tutorial = 3 forced moves on a 3×3 board, with 1 trap visible as a ghost. Then "Now you set one." Skippable after the first play. |
| D2 | Danger numbers must read at phone size | 7×7 grid fills the post width. Numbers ≥18 px, colour-coded 0–3+. Tap-to-move on adjacent tiles only, highlighted. |
| D3 | The death moment is the emotional peak | Shake + reveal of the trap card (owner, name, catch count) + "Your revenge: set a trap". Death leads straight into Trapper mode. |
| D4 | The Reveal is the Devpost screenshot | Heatmap: path density in warm tones, traps as skull markers sized by catches. Top-3 traps listed. |
| D5 | Empty/loading/error states | Pool <6 → house traps silently fill the gap. Network error on submit → retry with the move list kept locally. "Already played today" → straight to the trap stats + Reveal. |

---
## Phase 3: Eng review
**Architecture:** Devvit Web. Client: React (or plain TS + canvas-free DOM grid). Server routes: `GET /today`, `POST /run/start`, `POST /run/move`, `POST /trap`, `GET /reveal/:day`, `GET /leaderboard`. Redis is the only store.

**Data model (Redis)**
- `day:{d}:map`: seeded layout (start, exit, walls).
- `day:{d}:traps`: hash trapId → {owner, x, y, name, catches, draws}.
- `day:{d}:run:{user}`: the sampled trap ids + path (server-authoritative).
- `day:{d}:heat`: hash "x,y" → steps. `lb:{week}:runner` / `lb:{week}:trapper`: sorted sets.
- `user:{u}:streak`.

| # | Finding | Severity | Decision |
|---|---|---|---|
| E1 | Cheating: a client that knows trap positions can win | Critical | **Server-authoritative.** Sampled traps never go to the client. Each move is validated server-side, and the server returns the danger number or a death. |
| E2 | Run is blocked (no safe path) | High | When sampling, BFS from start to exit avoiding the sampled traps. Resample up to 10× and fall back to house traps. |
| E3 | Trap placed by a player on their own path / the same tile as another | Medium | Allowed (stacking is fine, it's one tile). Forbidden: start, exit, and tiles within 1 of start. |
| E4 | One trap per user per day; one run per day | High | Redis `SETNX` keys `day:{d}:ran:{u}`, `day:{d}:trapped:{u}`. |
| E5 | Weighted sampling dominated by one trap | Medium | Weight = (catches+1)/(draws+2), capped at 3× the median. Never sample the same tile twice in one run. |
| E6 | Concurrency on counters | Low | `HINCRBY` atomic ops only. |
| E7 | Day boundary mid-run | Low | The run is keyed to its start day and finishes against that day's data. |
| E8 | Trap names are user text | Medium | 24-char limit, profanity filter, rendered as plain text (no HTML). |

**Tests:** unit tests for sampling (BFS solvability, caps), danger-number calculation, scoring, and SETNX one-play rules. A manual QA script for tutorial → run → death → trap → reopen → counter.
**Performance:** about 10 Redis ops per move, fine at hackathon scale.

---
## Build plan (5 days)
| Day | Work |
|---|---|
| Thu Dec 3 (eve) | `npm create devvit` Web template, playtest subreddit, map seed + Redis schema |
| Fri Dec 4 | Server: run/move/trap routes, sampling + BFS, scoring, tests |
| Sat Dec 5 | Client: grid, moves, death card, trap placement, tutorial |
| Sun Dec 6 | Reveal heatmap, leaderboards, streak, "since you left" screen, daily scheduler post, polish |
| Mon Dec 7 | Seed with 20–30 playtesters, /qa, fixes, Devpost video + screenshots |
| Tue Dec 8 | Submit by 12:00 PST (6 h buffer) |

## Decisions surfaced for founder review (taste)
- **d1:** Trap names (C4) are in the MVP. Cut them if Sunday slips.
- **d2:** The design phase ran even though the detector found no UI scope.
- **d3:** The submit target is noon PST, not 6 PM.

## Consumer-panel amendments (2026-12-03)
Accepted P1–P5 from `docs/01-validation/validation-trapline.md`. Sunday's polish day adds: share-catch comment + pinned top-5 comment (P1), rate-based trapper ranking (P3), and a tap-only tutorial (P4). Day 1 adds: verify Devvit notification support (P2).
