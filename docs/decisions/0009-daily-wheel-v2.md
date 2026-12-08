# 0009: A new spin wheel every day, points under 100

**Status:** Accepted
**Date:** 2026-12-08
**Phase:** 05-build (founder request, after PR #24)
**Evidence:** ADR 0008; founder review of the merged wheel
**Supersedes:** the fixed 8-slice wheel and its 25–500 point slices in ADR 0008

## Context
The founder asked for a bigger wheel with more prizes and more empty slices, a pointer that swings on its pivot, a smoother spin, a different wheel every day, and spin points always under 100. They also asked for the practice buttons stacked under the board, a more inviting CTA than "Skip practice", and screens that fit Reddit's mobile and desktop webviews.

## Options considered
| Option | For | Against |
|---|---|---|
| Random wheel per spin | Most variety | Players can't see a day's wheel before spinning; the server must store each layout |
| **One wheel per UTC day, seeded from the date** | Same for everyone that day, nothing to store, easy to test | Layout is predictable if someone reads the code (outcomes still come from server dice) |
| CSS transition for the spin | Simple | Can't drive pointer physics or sync clicks to pegs |
| **requestAnimationFrame + spring pointer** | Pointer flicks on each peg, clicks in sync, smooth quartic ease-out | A little more code |

## Decision
`dailyWheel(day)` (src/server/core/wheel.ts): 16 slices, 1 rare (2%), 4–6 empty (30% together), the rest points drawn from 5–95, weighted by 1/amount and shuffled per day. The server sends `wheel` in `SpinResponse`. The client turns the wheel for 6s with a quartic ease-out and simulates a hinged pointer pushed by the pegs. The wheel is sized `min(100%, 460px, 100dvh − 355px)`, so the spin panel fits 360×640 phones up to desktop without scrolling. The practice CTA is "Face today's real traps →", stacked above "How to play".

## Why
- Under 100 points per spin keeps the wallet driven by playing (a run earns 100–500), not spinning.
- A per-day seed gives "new wheel tomorrow" without storage; the dice stay on the server.

## Consequences
- Expected value per spin is about 14 points (60-day average), down from about 61 under ADR 0008.
- Tests: wheel invariants over 60 days, points < 100, bigger amounts less likely, and route tests that aim the dice at the day's real slices (`rollFor`). Dev: `/__dev/rand?kind=rare|empty|points`.
- A spin already made on deploy day keeps its prize, but its slice index refers to the old wheel (only matters if deployed mid-day).

## Follow-up (same day)
- Spin and Shop are hidden while playing (the practice board and a live run), so nothing pulls focus from the board. They come back on the result, home, placement and reveal screens.
- The ambient drone is replaced by a light, thrilling music loop (synthesised, A minor, 104 BPM: heartbeat kick, syncopated bass, arpeggio plucks, hats, low pad, a rising tick every fourth bar). Notes are scheduled at absolute audio-clock times. The music ducks under trap sounds and spin wins, and the existing speaker toggle mutes it.
