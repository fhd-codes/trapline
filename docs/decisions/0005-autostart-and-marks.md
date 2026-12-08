# 0005: Auto-start runs, show the trap count, add private trap marks

**Status:** Accepted
**Date:** 2026-12-08
**Phase:** 05-build (founder playtest feedback, local build)
**Evidence:** founder playtest on the local harness; README scoring; DESIGN.md Do's and Don'ts
**Supersedes:** none

## Context
Local playtesting raised three asks: the "Start run" tap is a wasted step, players can't see how many traps are on the board, and there's no way to act on a deduction short of stepping. The founder asked for a flag feature that scores privately and feeds the leaderboard.

## Options considered
| Option | For | Against |
|---|---|---|
| Keep "Start run" | An accidental open doesn't spend the day's run | Extra tap; the splash's "Play (1 min)" is already the intent signal |
| Auto-start on the board screen | One less tap, faster to first move (acceptance #10) | Opening the board spends the run |
| Flags with a flag icon | Familiar | DESIGN.md bans Minesweeper flag iconography; reads as a clone |
| **Marks: red "!" ring, Step / Mark switch** | Same mechanic, on-brand, a big tap target on phones | One more control under the board |
| Long-press to mark | No extra control | Undiscoverable; conflicts with Reddit webview gestures |

## Decision
We chose **auto-start, a "6 traps hidden · Marked N/6" line, and private marks** placed through a Step / Mark switch. Scoring: +20 per right mark, −10 per wrong mark, +50 for all six, floored at 0, added to the run score when the run ends (escaped or caught).

## Why
- The splash's Play button already says "I'm playing", so the Start tap added nothing.
- Marks reward deduction from the numbers, the game's core skill, without changing the solvability guarantees.
- The wrong-mark penalty stops "mark six random tiles" from paying (about one in six tiles is a trap).
- Marks and their results are server-side and only scored after the run, so the live score can't leak which marks are right, and nobody else ever sees them.

## Consequences
- The runner leaderboard now includes mark points; the "fewest steps" reward is unchanged (the par bonus).
- Marks are capped at TRAPS_PER_RUN; the client mirrors that constant in src/client/lib/rules.ts.
- Revisit if players mark instead of playing (tune MARK_RIGHT / MARK_WRONG in src/server/core/scoring.ts).
