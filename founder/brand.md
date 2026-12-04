# TRAPLINE: Brand (/founder-brand)
Date: 2026-12-03. Inputs: docs/03-product/design-trapline.md, docs/01-validation/validation-trapline.md, founder/panel/results.md, docs/01-validation/uniqueness-check.md.
Positioning: *the daily game where you're the trap.* First audience: daily-puzzle players and leaderboard competitors on Reddit (the panel's keepers).

## 1. Name
| Candidate | Style | Says | Out loud / on a 32 px icon | Risk |
|---|---|---|---|---|
| **TRAPLINE** | descriptive-evocative | a line of traps, a daily route | crisp, 2 syllables, strong T | "trapline" is a real fur-trapping term. Mild, but don't use animal imagery |
| Tripwire | evocative | hidden danger | punchy | Many existing games/brands use it. Confusion risk HIGH |
| Gauntlet | evocative | run the gauntlet | strong | Generic, heavily used by existing games |
| Snare | short | trap | good icon | Weak, sounds passive |
| Footfall | evocative | where people step | soft | Doesn't say "trap" |
| Pitfall | evocative | trap | Taken by a classic video game. Reject |
| Mined | invented-ish | mines + "mine" (yours) | clever | Reads as crypto/mining |
| Step Lightly | phrase | caution | long for an icon | Weak search term |
| TrapDay | descriptive | daily trap | clear | Bland |
| Who Stepped | phrase | the social hook | fun | Long |

**Shortlist:** TRAPLINE (chosen), Snare, TrapDay.
**Checks (public search only, not legal advice):** web search found no game app or trademark named "Trapline". There's an old board game "Traplines" (2011, web-published) and a trapping education game. Low confusion in digital games.
- Before you rely on it beyond the hackathon, search USPTO (tmsearch.uspto.gov), Nice class 9 (game software) and 41 (online games). A trademark lawyer confirms. Nothing is registered until you register it.
- Domain/handles: not needed for a Devvit app. If you want them later: trapline.gg / @playtrapline (check availability, don't assume).

## 2. Voice & promise
**Promise:** *Every day, a new board built by real Redditors, and one minute to beat it or rig it.*

**Taglines:**
1. **"Survive today's traps. Leave one for tomorrow's players."** ← primary (Devpost title line)
2. "Where will Reddit step? Trap it."  ← in-game / post title
3. "Every trap has an owner."

**Voice: mischievous, terse, fair**
| Adjective | Do | Don't |
|---|---|---|
| Mischievous | "Caught. u/kale_bandit says hi 🪤" | Mean or insulting copy aimed at the player |
| Terse | 3–6 words per UI line | Paragraph instructions |
| Fair | "That tile showed 2. You had a choice." | Copy implying luck: "Unlucky!" |

**Before → after (from pitch.md):**
- Before: "Each tile shows how many traps are next to it (like Minesweeper). The traps were placed by other Redditors earlier today."
- After: "Numbers count nearby traps. Real people set them. Step smart."

## 3. Look (brief)
**Mood:** a dungeon at night lit by one lantern. Dark stone, warm light on safe tiles, hot red for danger. Readable at a glance on a phone inside Reddit's feed.

| Colour | Hex | Job | Contrast check |
|---|---|---|---|
| Night Stone | `#14161C` | background | `#F2EDE4` text on it = 15.5:1 ✅ AAA |
| Lantern | `#FFB547` | safe/revealed tiles, primary buttons, the player | `#14161C` text on it = 10.3:1 ✅ AAA |
| Snare Red | `#FF4D4D` | traps, deaths, danger 3+ | `#14161C` on it = 5.5:1 ✅ AA. Don't use white text on it (3.3:1 fails) |
| Bone (text) | `#F2EDE4` | body text | as above |

**Type (free, OFL):**
- Display: **Bungee** (Google Fonts): chunky, game-like, fine at 32 px.
- Text/numbers: **Inter** (Google Fonts), tabular numerals for danger numbers and counters.

**Logo brief:** a wordmark "TRAPLINE" with the "A" as a bear-trap-free jaw/snare *triangle* (no animal-trap imagery), or a single tile glyph with a tiny lantern. It must work at 32 px in Reddit's app-icon slot and as the post splash. Avoid skulls in the logo (keep skulls for in-game trap markers), and avoid anything that looks like Minesweeper's flag/mine iconography. Any generated concepts are concepts, not a final logo.

**First five touchpoints:**
1. **Post splash (in feed):** "Where will Reddit step? Trap it." + today's 7×7 silhouette + the "Play (1 min)" button.
2. **First run:** a tap-only tutorial with arrows, no paragraphs.
3. **Death card:** "Caught by u/X's *Pit of Regret*, 47 caught today" → "Set yours".
4. **Return screen:** "Your trap caught 12 while you were gone."
5. **Reply to a complaint ("that was luck!"):** "That tile showed 2. Tomorrow's board is fairer to the brave." Fair, never defensive.
