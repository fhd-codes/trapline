---
# gstack: design-md-format=spec
name: TRAPLINE
description: A lantern-lit dungeon at night. Dark stone, warm safe light, hot red danger. Tense, terse, mischievous.
colors:
  primary: "#FFB547"
  on-primary: "#14161C"
  primary-pressed: "#FFD98A"
  surface: "#1E2129"
  background: "#14161C"
  tile-hidden: "#2A2E38"
  tile-edge: "#3A3F4B"
  text: "#F2EDE4"
  text-muted: "#A39E94"
  accent: "#FF4D4D"
  on-accent: "#14161C"
  success: "#5FD3A3"
  warning: "#FFB547"
  error: "#FF4D4D"
typography:
  display:
    fontFamily: Bungee
    fontWeight: 400
    fontSize: clamp(1.75rem, 6vw, 2.5rem)
    letterSpacing: 0.02em
  body:
    fontFamily: Inter
    fontSize: 1rem
    lineHeight: 1.4
  label:
    fontFamily: Inter
    fontSize: 0.75rem
    letterSpacing: 0.06em
  mono:
    fontFamily: Inter
    fontFeature: tnum
rounded:
  sm: 4px
  md: 8px
  lg: 14px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-pressed}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
---

# TRAPLINE

## Overview

**Creative North Star:** One lantern in a dark dungeon. The only light is what you've earned, and every trap has a name on it.
**The one thing to remember:** *"A real person got me."* The death card with the trap owner's username is the hero moment. Every screen builds toward it or follows from it.
**Product context:** A daily puzzle game inside a Reddit post (Devvit Web, React), phone-first, for daily-puzzle players and leaderboard competitors. Peers: Wordle, Connections, Devvit daily games.
**Mode per surface:**
- Splash in feed: Persuade.
- Run: Experience.
- Trap placement: Experience.
- Reveal and leaderboards: Read.

**Reference sites:**
- [NYT Games design (Creative Review)](https://www.creativereview.co.uk/new-york-times-games-wordle-crossplay-design-jonathan-knight/): radical minimalism, a bounded session, one shared visual language.
- [Wordle](https://en.wikipedia.org/wiki/Wordle): a share grid without spoilers.
- Facebook Instant Games: 44 px minimum tap targets.
- Devvit inline vs expanded entry points. This came from an unverified mirror of Devvit's docs, so confirm in the official docs on Day 1.

**Key characteristics:**
- Near-black stage, so the grid glows.
- One warm colour means "safe / you", and one hot colour means "danger / them".
- Big tabular danger numbers you can read with a thumb over them.
- Almost no prose. Arrows and verbs only.

## Colors

**Strategy:** Restrained. Two signal colours on a dark neutral.
- `primary` (Lantern) is you, safe ground and every action.
- `accent` (Snare Red) is traps, death and other players' danger.
- They never swap meanings.

**Light or dark:** Dark. Players are on phones, often at night or on transit, and the dungeon mood depends on darkness.

**Neutrals and contrast:**
- Neutrals are cool slate (`background` → `surface` → `tile-hidden`), built up in steps of lightness rather than by inverting.
- `tile-hidden` on `background` is only 1.3:1. Hidden tiles always carry a 1px `tile-edge` border plus an inner shadow, so the grid reads without relying on fill.
- Measured contrast:
  - `text` on `background`: 15.5:1
  - `on-primary` on `primary`: 10.3:1
  - `on-accent` on `accent`: 5.5:1
  - `text-muted` on `surface`: 6.0:1
- Never put white text on Snare Red (3.3:1, fails).

**Danger-number ramp:**
- 0 = `text-muted`
- 1 = `success`
- 2 = `primary`
- 3 or more = `accent`

The colour is always paired with the numeral, so colour-blind players lose nothing.

## Typography

- **Bungee** (Google Fonts, OFL) for display only: the logo, the post title, "CAUGHT", round results. A chunky signage face that suits the dungeon/arcade register. Never use it for body text or numbers inside tiles.
- **Inter** (Google Fonts, OFL) for everything else. Tabular numerals (`tnum`) for danger numbers, counters and leaderboards, so digits don't jitter as counts climb.
- Danger numbers are 20–24px Inter at weight 800.
- Load only weights 400, 600 and 800, with `font-display: swap`.

## Layout

- The 7×7 grid fills the post width (max 420px) with 4px gutters. On a 360px phone each tile is about 46px, above the 44px tap minimum.
- **Top bar (one line):** streak, day number, your trap's live catch count.
- **Bottom thumb zone:** the primary action only.
- Density is tight in the grid and generous around it (`lg` margins).
- Inline mode shows the splash and a one-tap start. The run happens in expanded mode if Devvit's inline view is too short.

## Elevation & Depth

- Depth comes from light, not shadows.
- The revealed path is lit with a soft radial `primary` glow at 15% opacity, offset with the player.
- The death card rises on a `surface` card with a `0 12px 32px rgba(0,0,0,.5)` shadow.
- Hidden tiles: an inset shadow `inset 0 -2px 0 rgba(0,0,0,.35)`, so they read as raised stone.

## Shapes

- Tiles: `sm` (4px).
- Buttons: `md` (8px).
- Cards and sheets: `lg` (14px).
- The avatar/owner chip: `full`.
- A nested chip inside a card uses an inner radius of 14 − 8 = 6px.

## Components

- **Tile:**
  - States: hidden, reachable (pulsing `primary` edge), visited (danger number), current (lantern token), trap revealed (Snare Red skull, post-death or Reveal only).
  - Pressing scales it to 0.96. Only adjacent tiles accept taps.
  - Focus-visible ring: 2px `primary`.
- **Death card ("CAUGHT"):**
  - The hero component. Shows the owner chip (u/name), the trap name, and "47 caught today".
  - One button, "Set yours →". No dismiss X.
- **Trap placement:**
  - The grid in red-tint mode. Tap a tile, then "Arm trap".
  - An optional trap-name field: 24 characters, placeholder "Pit of Regret".
- **Return banner:** "Your trap caught 12 while you were gone". `primary` numerals, count-up animation.
- **Reveal heatmap:**
  - Path density from `surface` to `primary`.
  - Traps shown as red dots sized by catches.
  - A top-3 trap list underneath.
- **Leaderboard row:** rank, owner chip, metric in tabular numbers. Your row is highlighted with a `primary` left border.
- **Button primary:** `primary` on `on-primary`, minimum height 48px, one per screen.

## Do's and Don'ts

**Do:**
- Show a real username every time a trap matters (catch, death, Reveal).
- Keep each UI line to 6 words or fewer.
- Pair every colour signal with a number or icon.
- Keep one primary button per screen, in the thumb zone.
- Copy must be fair: "That tile showed 2."

**Don't:**
- Use Minesweeper's flag or mine iconography, or the grey Windows look.
- Use confetti, slot-machine sparkle or casino reward animations.
- Write tutorial paragraphs or modal walls of text.
- Use red for anything that isn't danger, or amber for anything that isn't you or safe.
- Use animal-trap imagery. "Trapline" also means fur-trapping, and this game isn't about that.

## Motion

- **Approach:** intentional. Quiet everywhere except one moment.
- **Easing:** ease-out `cubic-bezier(0.16, 1, 0.3, 1)` to enter and exit, ease-in-out `cubic-bezier(0.65, 0, 0.35, 1)` to move. Never ease-in.
- **Durations:**
  - Tile press: 120ms.
  - Lantern token moving one tile: 180ms.
  - Card or sheet: 300ms.
  - Count-up: 600ms.
- **The one authored moment:** getting caught.
  1. The tile snaps red.
  2. A 150ms screen shake (3px).
  3. 250ms of darkness: the lantern goes out.
  4. The death card rises with the owner's username typing on.

  Respect `prefers-reduced-motion`: no shake, cross-fade only.

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-03 | Initial design system created | /design-consultation from founder/brand.md, the consumer panel, and research on daily-game UI patterns (NYT Games, Wordle) |
| 2026-12-03 | The memorable thing is "A real person got me" | The founder's choice. The panel's "why care about strangers' traps" objection is answered by making the owner visible |
| 2026-12-03 | Dark theme, two signal colours | Phone at night; the dungeon mood; you vs. them stays unambiguous |
| 2026-12-08 | **Shop skins are colourful illustrations** (founder request), a departure from "amber only for you". Guardrails: the board token keeps an amber glow so "you" still reads at a glance; no skin uses Snare Red `#FF4D4D`; skins never colour tiles or numbers. Trap sounds and ambient audio are synthesised (Web Audio), muted with the top-bar speaker, and motion respects `prefers-reduced-motion`. | Founder |
| 2026-12-08 | **Daily spin, rare skins, character token** (founder request; the wheel, spin timing and the Spin/Shop row placement are superseded by the *Wheel v2* and *Play stays clean* rows below). The board token is always the skin's illustration, the free Lantern included (no more plain dot). A Daily spin + Shop button row sits under the top bar on every screen; while today's spin is unused the Spin button is filled amber and gives a short wiggle every 2.6s with a notification dot. The wheel is a departure from "no slot-machine or casino reward animations": kept restrained (one 4.2s ease-out turn, peg clicks, no confetti or flashing), its slices use surface tones and amber only, plus the skins' violet→cyan for the rare slice. Rare skins (Phoenix, Crystal, Aurora) are spin-only loans for 1–2 days. Trap sounds grew to 60, each 2–3s so the caught player can tell them apart. | Founder |
| 2026-12-08 | **Wheel v2** (founder request): 16 radial-label slices on a wheel sized to the viewport (fits 360×640 up to desktop without scrolling); a hinged pointer that pegs flick and that springs back; 6s rAF spin with quartic ease-out and peg-synced clicks; top prizes (75+) in amber, empty slices in Night Stone. Practice buttons stack under the board: "Face today's real traps →" (primary) then "How to play". | Founder |
| 2026-12-08 | **Play stays clean; music** (founder request): the Spin/Shop row is hidden on the practice board and during a run. Background audio is a light, thrilling synthesised loop (A minor, 104 BPM), quiet under the game sounds and ducked when a trap sound plays. | Founder |
| 2026-12-08 | **Play icons, character slices** (founder request; replaces *Play stays clean*'s hidden row): while playing, Spin/Shop are 32px round icons in the top bar (gift amber + dot when a spin waits; narrow phones show the streak as a flame + number). Mid-run they end the run after an "End this run?" sheet. The wheel shows two characters with "1 DAY" (violet→cyan) / "2 DAYS" (gold→pink) slices; spin curve cubic-bezier(0.3, 0, 0.08, 1). | Founder |
