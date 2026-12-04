# TRAPLINE: Phase 2 validation (my-ai-team sequence)
Date: 2026-12-03. The founder-* skills are not installed, so each step is run manually in its format. Simulated results are an upper bound, not data.

## /founder-board (simulated)
- **CEO:** The best thing here is the two roles (prey + hunter). The counter that keeps ticking is a built-in reason to return. GO.
- **Skeptic:** "HauntArea already turns earlier players into hazards." → Our distinct part is *deliberate* trap placement scored by catches, plus a daily deduction board. Lead the pitch with the Trapper.
- **Designer:** The tutorial must teach both roles in under 15 s. The Reveal heatmap is the screenshot for Devpost.
- **Engineer:** Small: grid + Redis hashes + a weighted sample. Risk is balance, not code.
- **Verdict:** GO.

## /founder-competitors
See `uniqueness-check.md`. Nearest: HauntArea (ghost replays), Daily Dig (fixed traps), Daily Minesweeper / Crossmines (game-generated mines). No exact match found.

## /founder-consumer: REAL RUN (20 simulated players, --quick, seed 612467)
Skill: github.com/Jakeschincariol/founder-skill (founder-consumer, panel.py). Full results: `founder/panel/results.md`. "Buys" = would keep playing daily through week 1.

**Headline: 5 keep playing · 15 drop (25%).** Language models lean agreeable, so treat this as an UPPER bound.
- Players who stick: leaderboard competitors (2/3), daily-puzzle ritualists (2/4). They'd play about 12 of the first 30 days.
- Players lost: lurkers 0/4, comment regulars 0/4, novelty seekers 0/2.
- Ideal session length: 1–2 min/day, too long at 5+. The current ~70 s round fits.

**Why they drop (12 of 15 = habit):**
1. "I won't remember to come back tomorrow." / "Another streak is homework."
2. "Why would I care about strangers' traps?" (no social stake)
3. "Dying to a trap feels like luck." / "Minesweeper never clicked for me."

**What would flip a no (most repeated):** friends already playing and posting trap counts. A "your trap caught people overnight" ping. The drama living in the comments they already read. Proof that skill decides rank. A first run that needs no reading.

**Plan changes accepted (from the panel):**
| # | Change | Fixes |
|---|---|---|
| P1 | **Catch comments:** when your trap catches someone, a "share" button posts "u/A walked into my *Pit of Regret* 🪤 (47 caught)" as a comment on today's post (only with the player's consent). The daily post's pinned comment = live top-5 deadliest traps | Social stake, comment regulars, friends seeing it |
| P2 | **Return trigger:** the daily post lands in the subreddit feed at 00:00 UTC. The first screen = "Your trap caught N overnight". Opt-in Devvit reminder/notification IF the platform supports it (verify Day 1, else skip) | "Won't remember" |
| P3 | **Skill-based ranking:** Trapper board ranks by catch *rate* (catches/draws), not raw catches. Runner board rewards survival + efficiency. The tutorial shows that danger numbers make every death avoidable by reasoning | "Feels like luck" |
| P4 | **No-reading tutorial:** 3 tap-only steps with arrows, no paragraphs | Minesweeper-averse, busy players |
| P5 | **Target audience:** pitch to daily-puzzle + leaderboard players. Accept losing lurkers | Focus |

## /founder-pricing and /founder-offer
N/A for the hackathon: the rules require the game to be free. The "offer" is the pitch: *"Survive today's traps. Leave one for tomorrow's players."*

## /founder-cfo
Infra about $0 (Devvit hosts it). Cost is founder time: 5 days. Prize upside: $15k Best Daily Game, $1k Honorable Mention.

## Retention model (the founder metrics this game is designed around)
Hook model: trigger (daily post + "your trap caught N" check) → action (60 s run) → variable reward (different traps every run, surprise catch counts) → investment (your trap lives in the pool, streak, leaderboard rank). Targets are in `docs/03-product/design-trapline.md`.

## Gate 1
**GO.** See `docs/decisions/0002-gate1-trapline.md`.
