# 0008: Daily spin, rare skins, 60 trap sounds, character token

**Status:** Accepted
**Date:** 2026-12-08
**Phase:** 05-build (founder request)
**Evidence:** ADR 0006 (shop), ADR 0007 (trap sounds); DESIGN.md decisions log 2026-12-08
**Supersedes:** part of ADR 0007 (seven short trap sounds; the lantern dot token)

## Context
The founder asked for: the shop's characters on the board (the default token was still a dot); trap sounds long enough (2-3s) that the caught player can tell them apart, and 50-60 of them; real buttons for Skip and the shop; and a daily spin reward that nudges like a notification when unused, paying points, sometimes nothing, and very rarely a skin for a day or two.

## Options considered
| Option | For | Against |
|---|---|---|
| Spin result picked on the client | Simple | Cheatable: points are spendable |
| **Server picks the slice, claims it with hSetNX** | One spin per day even with double taps or two tabs | One more endpoint |
| Rare skins sold at a high price | Simple shop rule | Not "rare": anyone with points has one |
| **Rare skins lent by the spin for 1-2 days** | Scarce and time-limited; brings players back | Loans need an expiry check on every skin read |
| Spin button in Home only | Less chrome | Missed by anyone mid-run or on practice |
| **Spin + Shop bar under the top bar on every screen, opened as overlays** | Always reachable; a live run stays mounted | Takes one row of height |

## Decision
`/api/spin` (GET status, POST spin), one per user per UTC day (`spin:{day}` hSetNX). An eight-slice wheel weighted out of 100: 25 / 50 / 100 / 200 / 500 points, two empty slices (32%), rare skin 2%. Rare skins (Phoenix, Crystal, Aurora) are loans stored as `rentals:{user}` → end time; `skinOf` falls back to the lantern once a loan ends, and they can't be bought. The board token always draws the equipped skin's illustration. Trap sounds grow to 60, each measured at 2.0-3.25s, and a new sound fades out the previous one.

## Why
- Server-side dice and an atomic claim keep spendable points honest.
- Loans keep rare skins rare and give a reason to come back daily, which suits a daily game.
- The wheel departs from DESIGN.md's "no casino reward animations" by founder request; it is kept restrained (one ease-out turn, peg clicks, no confetti) and respects prefers-reduced-motion.

## Consequences
- Odds live in one table (`SPIN_WHEEL` in src/shared/skins.ts) and are shown to players ("1 spin in 50").
- Tests: unit tests cover once-per-day, empty slice, rare loan lend/equip/expiry; an e2e covers the nudge, a forced rare spin and the board token. The dev server's `/__dev/rand` fixes the dice locally.
- Revisit the odds after launch with real point balances.
