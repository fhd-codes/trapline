# 0007: Sound, motion, colourful skins and trap sounds

**Status:** Accepted
**Date:** 2026-12-08
**Phase:** 05-build (founder request)
**Evidence:** ADR 0006 (shop); DESIGN.md decisions log 2026-12-08
**Supersedes:** part of ADR 0006 (skins were amber-only)

## Context
The founder asked for a friendlier, more interactive feel: smooth animations, sound effects and background sound, more attractive (colourful) skins, and buyable sound effects that play when your trap catches someone.

## Options considered
| Option | For | Against |
|---|---|---|
| Audio files (mp3/ogg) | Rich, realistic | Licensing, bundle size, loading inside Reddit's webview |
| **Web Audio synthesis** | No assets or licences, tiny, instant | Sounds are stylised, not realistic |
| Per-tile token (re-rendered) | Simple | Jumps instead of moving |
| **One overlay token with a transform transition** | Smooth glide, cheap | Position maths depends on the 4px grid gap |
| Trap sound fixed when the trap is placed | Stable | A sound bought later wouldn't apply |
| **Owner's equipped sound looked up at catch time** | A purchase takes effect at once | The sound can change during the day |

## Decision
Synthesised Web Audio sounds with a remembered mute toggle, a gliding token plus pop-in numbers and marks and screen transitions (all off under prefers-reduced-motion), eight colourful illustrated skins, and a Trap sounds tab (Snap free; Beep, Boing, Honk, Squeak, Boom, Gong) whose equipped sound is sent with `killedBy.sound` and played on the caught player's screen.

## Why
- Synthesis avoids licensing and download size and works offline in the webview.
- The trap sound extends the core promise ("a real person got me"): the person who caught you now has a voice.
- Colour departs from DESIGN.md's amber-only rule by founder request; the guardrails (amber glow on the token, no Snare Red, skins never colour tiles or numbers) keep the "you vs. danger" signal readable.

## Consequences
- New key `trapSound`; `CaughtBy` gains `sound`; shop items gain `kind`. House traps always Snap.
- Ambient audio starts after the first tap (browser autoplay rules).
- Revisit if players find the ambient bed intrusive: default it off and keep effects on.
