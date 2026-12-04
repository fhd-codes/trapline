# TRAPLINE: "Survive today's traps. Leave one for tomorrow's players."
Replaces NICHE (rejected: see 01-validation/uniqueness-check.md). Date: 2026-12-03

## The exact game
One daily Devvit post. Every player plays **two roles each day: Runner, then Trapper.**

**1. Run (about 60 s, turn-based, no reflexes)**
- A 7×7 dungeon grid, the same seeded layout for everyone today, with a start and an exit.
- You move one tile at a time. Every tile you stand on shows a **danger number**: how many traps are on the 8 tiles around you, as in Minesweeper. You have to reason, not guess.
- The traps were **placed by earlier players today.** Each run draws 6 traps from today's pool, weighted toward traps that catch more players, so the grid never fills up and the run is always survivable.
- Step on a trap → you're out, and you see the trap's owner: *"Caught by u/____'s trap (it has caught 214 people today)."*
- Score = tiles survived + an exit bonus + fewer moves = more points.

**2. Trap (10 s)**
- After your run, you place **one** trap on any tile except start and exit.
- Your trap enters today's pool. **Your Trapper score = how many later players it catches.** That number keeps growing all day, even while you're offline, so you check back.
- The mind game: you just ran the board, so you know where people *think* is safe. You put your trap there.

**3. Reveal (next day's post)**
- A heatmap of every path players walked, plus every trap and its catch count.
- "Deadliest Trap of the Day" with username credit, and "Bravest Run" (survived next to 3+ traps).
- The comments argue about the obvious safe corridor that turned out to be a minefield.

## Why it's Reddit-native
- Every player's daily content is made by other players, with no moderator effort and no content pipeline.
- Getting caught tells you whose trap it was. Comment threads like "u/xyz got me 3 days running" are built in.
- It works with **only 1 earlier player**. Judges always face real traps, so there's no cold-start problem (the problem that sank NICHE).

## What brings players back
| Hook | Mechanic |
|---|---|
| Open loop | Your trap's catch count ticks up all day. Notification: "Your trap caught 50 Redditors" |
| Daily | Run streak plus a "trap alive" streak |
| Rivalry | Your **nemesis** = the user whose traps caught you most this week |
| Weekly | Leaderboards for Survivor and Trapper (two ways to be good) |
| Variable reward | Every run is different: same map, different sampled traps |

## 5-day MVP
- In: seeded daily grid, danger numbers, run, place trap, weighted trap sampling, catch counters (Redis), next-day Reveal heatmap, two leaderboards, streak, 3-line tutorial.
- After the hackathon: nemesis, push notifications, themed weekly maps, special traps.

## Risks
- **Snowballing:** the same super-trap catches everyone. Fix: sampling is weighted but capped, and the trap's tile shows a slightly higher danger number.
- **Hard to read:** the tutorial is one forced 3×3 practice step.
