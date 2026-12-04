# SPEC 0001: TRAPLINE MVP (Devvit Web daily game)
Status: Approved by founder 2026-12-04 (procedural maps, share-catch as user) · first drafted 2026-12-03 · /spec (file-only: no git repo / GitHub remote yet, so no issue was filed)
Sources: docs/03-product/design-trapline.md, docs/03-product/autoplan-review-trapline.md, docs/01-validation/validation-trapline.md (P1–P5), DESIGN.md, founder/brand.md

## Context (why)
- **Who:** Reddit players (daily-puzzle + leaderboard types, on phones), hackathon judges (who play alone from a demo link), the solo founder.
- **Now:** nothing exists. Greenfield. I searched the repo: only docs/, founder/, DESIGN.md, CLAUDE.md, no code.
- **Should be:** a playable daily Devvit Web game. Run the board → get caught by (or survive) real players' traps → set your trap → come back to see its catches. Next-day Reveal.
- **Why now:** Reddit Game of the Day Hackathon. Submit by **2026-12-08 12:00 PST** (hard cutoff 18:00 PST).
- **Done when:** the acceptance criteria below pass on a real playtest subreddit, with 20+ playtesters' traps seeded.

## Platform facts (verified via public sources 2026-12-03; re-verify on Day 1)
- Devvit Web config in `devvit.json` (`$schema`; must declare `post` and/or `server`; `redis` permission). Server is compiled to a single CJS bundle (`dist/server/index.cjs`). Source: reddit/devvit-docs `devvit_web_configuration.md`.
- Scheduled jobs: `devvit.json` → `scheduler.tasks` with cron strings, handled in a server route. Seen in several hackathon repos.
- User-attributed comments: `reddit.submitComment({ runAs: 'USER' })` needs the `SUBMIT_COMMENT` user action declared in `devvit.json`. App comments: `runAs: 'APP'`.
- Push notifications: **no Devvit API confirmed.** P2's reminder is OUT unless the official docs show one on Day 1.
- Inline vs expanded entry points: inline = in-feed splash, expanded = full-screen game. Source unverified (mirror), so confirm in the official docs.

## Scope
**In (MVP):** procedurally generated daily map (seeded by date), run (server-authoritative), trap placement + optional name, weighted trap sampling with a solvability check, catch counters, death card with owner, "since you left" banner, next-day Reveal heatmap, Runner + Trapper leaderboards (weekly), streak, tap-only tutorial, daily auto-post at 00:00 UTC, share-catch comment (opt-in, as user), pinned top-5 traps comment (as app), house traps for cold start.
**Out:** push notifications/reminders, nemesis, Sub-vs-Sub, cosmetics, flair, streak freeze, i18n.

## Architecture
```
Reddit post (inline splash) ──tap──▶ expanded webview (React + Vite, DESIGN.md tokens)
        │                                   │  fetch /api/*
        ▼                                   ▼
 scheduler 00:00 UTC ──▶ server (Hono, CJS) ──▶ Redis
   creates daily post        routes below         keys below
   + pins top-5 comment
```
Every rule lives on the server. The client never receives positions of unrevealed traps (anti-cheat).

## Data model (Redis)
| Key | Type | Content |
|---|---|---|
| `map:{day}` | string(JSON) | `{w:7,h:7,start:[x,y],exit:[x,y],walls:[[x,y]...]}`, made by `generateMap(seed(day))`, then cached |
| `post:{day}` | string | postId of the daily post |
| `traps:{day}` | hash | trapId → JSON `{owner, x, y, name, catches, draws, createdAt}` |
| `trapByUser:{day}` | hash | username → trapId (one trap/user/day) |
| `run:{day}:{user}` | string(JSON) | `{trapIds:[...6], path:[[x,y]...], status:'active'|'dead'|'escaped', killedBy?, score}` |
| `heat:{day}` | hash | `"x,y"` → steps |
| `lb:runner:{week}` | zset | user → best weekly run score (sum of daily) |
| `lb:trapper:{week}` | zset | user → weekly trapper score (see scoring) |
| `streak:{user}` | hash | `{last:day, count}` |
| `seen:{day}:{user}` | string | catches count last shown (for "+N since you left") |
| `shareOk:{user}` | string | `1` once the user has confirmed share-catch |

`day` = UTC date `YYYY-MM-DD`. `week` = ISO week `YYYY-Www`.

## API (server routes)
| Method · path | Request | Response |
|---|---|---|
| GET `/api/today` | — | `{day, map, me:{played, run?, trap?:{x,y,name,catches,draws,newSinceSeen}, streak}, tutorialDone}` |
| POST `/api/run/start` | — | `{runId, start, dangerAtStart}` · 409 if already played today |
| POST `/api/run/move` | `{to:[x,y]}` | `{status:'alive', danger:n}` or `{status:'dead', trap:{owner,name,catches}}` or `{status:'escaped', score}` · 400 if not adjacent/wall |
| POST `/api/trap` | `{x,y,name?}` | `{trapId}` · 409 if one exists, 400 if on start/exit/within 1 of start/wall |
| POST `/api/share-catch` | `{}` | posts user comment (runAs USER) on today's post · 403 if user hasn't consented in UI |
| GET `/api/reveal/:day` | — | `{heat, traps:[{x,y,owner,name,catches}], top3}` (only for day < today) |
| GET `/api/leaderboard?board=runner|trapper` | — | top 20 + my rank |
| POST `/internal/scheduler/daily` | (cron `0 0 * * *`) | creates today's post, seeds house traps, pins top-5 comment on yesterday's post |

## Map generation (procedural, decided 2026-12-04)
- **Deterministic:** `seed = hash('trapline:' + day)` feeds a small seeded PRNG (mulberry32). Same day → same map for everyone; any day can be regenerated, so Reveal never breaks even if `map:{day}` is lost.
- **Grid:** 7×7. Start on a random left-column tile, exit on a random right-column tile.
- **Walls:** 6–10 walls placed at random. Never on start/exit or their 8 neighbours.
- **Validity (rejects and retries with `seed+n`, max 50 tries):**
  1. BFS shortest start→exit path is 6–9 moves (not trivial, not a maze).
  2. At least 2 tile-disjoint start→exit paths exist, so 6 traps can't wall off the map with no valid sample.
  3. ≥ 30 open tiles are legal trap spots.
- **Fallback:** if 50 tries fail, use 1 of 3 hand-made safety maps (`SAFETY_MAPS[dayIndex % 3]`). Logged as a warning.
- **House traps:** generated by the same PRNG on 6 legal tiles, keeping the solvability check.

## Game rules (exact)
- **Movement:** 8-neighbour moves onto non-wall tiles. Revisiting is allowed and costs a move.
- **Danger number** = count of the run's *sampled* traps in the 8 neighbours of the current tile.
- **Sampling at run start:** take 6 distinct-tile traps from `traps:{day}`, excluding the player's own.
  - Weight = `min((catches+1)/(draws+2), 3*median)`.
  - Check by BFS that a start→exit path avoiding them exists. Resample up to 10× if not.
  - Fill any shortfall from 6 fixed **house traps** per map (owner shown as "the Dungeon").
  - `draws++` for each sampled trap.
- **Death:** moving onto a sampled trap tile → `catches++` on that trap, run is dead, `heat` updated.
- **Run score:** `10 × tiles_visited_unique + (escaped ? 100 + max(0, 40 − moves) : 0)`.
- **Trapper score (leaderboard, P3):** `catches / max(draws, 5)`, ×1000, rounded. The `max(…,5)` floor stops a 1/1 trap from topping the board.
- **Placement rules:** not on start/exit/walls/within Chebyshev distance 1 of start. Stacking on another player's tile is allowed (stored separately, sampled as distinct tiles).
- **Trap name:** ≤24 chars, trimmed, passed through a profanity word-list. Rendered as text only.
- **Streak:** +1 when a run starts on consecutive UTC days. Otherwise it resets to 1.

## UI screens (DESIGN.md)
1. **Inline splash:** "Where will Reddit step? Trap it." + grid silhouette + "Play (1 min)".
2. **Tutorial** (first visit only): 3 tap-only steps on a 3×3 board with arrows.
3. **Run:** 7×7 grid, top bar (streak · day · your trap count), adjacent tiles pulse.
4. **Death card / Escape card:** owner chip, trap name, catches → "Set yours →".
5. **Trap placement:** red-tint grid, tap a tile → name field (optional) → "Arm trap".
6. **Home (already played):** "Your trap caught N (+M since you left)", share-catch button (opt-in), "Yesterday's Reveal", leaderboards.
7. **Reveal:** heatmap + traps sized by catches + top 3.

## Acceptance criteria
1. Playing twice on the same day from the same account: the second `/api/run/start` returns 409 and the UI shows the Home screen.
2. The network tab during a run never contains coordinates of unrevealed sampled traps.
3. For 365 consecutive generated days: every map passes the validity rules, the same day always gives the same map, and 1,000 simulated runs per map with random trap pools have a trap-free start→exit path 100% of the time (unit test).
4. A trap placed by user A is sampled for a later user B. B dying on it increments A's `catches` by exactly 1. A's next `/api/today` shows `newSinceSeen ≥ 1`.
5. With 0 player traps in the pool, a run still has 6 traps (house traps).
6. Trap placement on start, exit, a wall, or a start-adjacent tile returns 400.
7. At 00:00 UTC the scheduler creates exactly one post for the new day (idempotent: a second trigger makes no duplicate).
8. Share-catch only posts after the user taps a confirm button, and posts under the user's name.
9. On a 360 px-wide viewport, every grid tile is ≥44 px and the whole grid is visible without scrolling.
10. From first tap to first move takes ≤15 s for a new player (manual check with 3 people).
11. `prefers-reduced-motion` disables the shake.

## Testing
| Layer | What | Count |
|---|---|---|
| Unit | map generator (determinism, validity over 365 seeds, fallback), danger calc, BFS solvability, weighted sampling caps, scoring, placement validation, streak, name filter | ~20 |
| Integration (server routes + Redis mock) | start→move→death increments catches; double-play 409; scheduler idempotency | ~8 |
| Manual (playtest sub) | full loop on iOS + Android Reddit apps; tutorial timing; share comment | checklist |

## Rules for the implementing agent
- Follow DESIGN.md tokens exactly. Copy follows founder/brand.md voice (≤6 words per UI line).
- No client-side game authority. No trap coordinates in any response except the Reveal (past days) and the death trap.
- Don't add out-of-scope features. Log ideas in TODOS.md.

## Files (planned)
| File | Purpose |
|---|---|
| `devvit.json` | post entry points (inline splash, expanded game), server, redis, scheduler `0 0 * * *`, `SUBMIT_COMMENT` user action |
| `src/server/index.ts` | Hono app, route mounting |
| `src/server/routes/{today,run,trap,reveal,leaderboard,share,scheduler}.ts` | routes above |
| `src/server/core/{mapgen,prng,rules,sampling,scoring,keys,names}.ts` | pure game logic (unit-tested) |
| `src/client/{App,Splash,Tutorial,Grid,DeathCard,TrapPlace,Home,Reveal,Leaderboard}.tsx` | screens |
| `src/client/styles/tokens.css` | DESIGN.md tokens |
| `tests/*.test.ts` | unit + integration |

## Build order and effort
```
#1 Scaffold + devvit.json + playtest sub (2h)
 └▶ #2 core mapgen + rules/sampling/scoring + tests (8h)
     └▶ #3 server routes + Redis (5h) ─┬▶ #5 scheduler daily post + house traps (2h)
                                        └▶ #4 client grid/run/death/trap (8h)
                                              └▶ #6 home/since-you-left/reveal/leaderboards (5h)
                                                    └▶ #7 tutorial + motion + share-catch (4h)
                                                          └▶ #8 seed playtest + QA + Devpost video (6h)
```
Total about 40h across Dec 4–8 (+3h for procedural maps). Pure logic comes first because every screen depends on its rules being right.

## Risks and rollback
- **Devvit API differs from these assumptions:** verify on Day 1 (#1). If inline webviews can't hold the game, use the expanded entry only.
- **Generator makes dull or unfair maps:** the validity rules plus playtest review of the next 7 days' maps (a dev-only `/api/debug/map/:day` route, removed before submission). Fallback safety maps cover failures.
- **Bad balance (too deadly or too easy):** tune `6 traps` and the weight cap through constants in `rules.ts`. No migration needed.
- **Rollback:** the app is private to the playtest subreddit until submission. Revert = reinstall the previous version (`devvit upload`). Redis keys are per day, so a bad day's data can be deleted by its key prefix.

## Decisions (2026-12-04, founder)
1. **Maps are generated procedurally**, not picked from a pool of 14. Every day is new, and players can't learn the maps by heart. See ADR 0003.
2. **Share-catch posts as the user** (`runAs: 'USER'`, `SUBMIT_COMMENT`), after a one-time opt-in confirm. Comment text: "My trap \"{name}\" caught {n} players today. Can you dodge it?" This is more interactive than posting as the app: it shows the player's name in the thread, gets replies and upvotes the way a normal comment does, and invites people to answer it. It is also practical, because Devvit supports it with one declared permission. If the user action fails or is denied, fall back to an app comment that mentions u/{user}. The pinned daily top-5 comment stays `runAs: 'APP'`.
