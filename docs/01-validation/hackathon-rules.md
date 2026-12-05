# Hackathon rules: compliance checklist
Source: official Devpost overview + Official Rules (fetched 2026-12-04). Earlier notes from 2026-12-03 came from web search.

## Dates
- Submissions close **2026-12-08 18:00 PST**. Judging runs 2026-12-09 to 12-16. Winners are announced around 12-17.
- The project must stay playable, free and unrestricted until judging ends (12-16).

## Hard requirements (status = checked against TRAPLINE)
| # | Requirement | How TRAPLINE meets it | Status |
|---|---|---|---|
| R1 | A new daily game built on **Devvit Web** with Interactive Posts | Devvit Web 0.15 template, inline + expanded post | ✅ |
| R2 | Runs on Reddit (not an external site) | Devvit app, no external hosting | ⏳ needs `devvit upload` + playtest |
| R3 | Follows Devvit Rules, Developer Terms and docs | user actions only on explicit taps, as user; no automated comments as the user | ✅ by design |
| R4 | **Do NOT publish** the app; upload + playtest is enough, and it may stay private | only `devvit upload`, never `devvit publish` (`npm run launch` must not be used) | ✅ rule noted |
| R5 | App listing link `developers.reddit.com/apps/{app-name}` | created on first upload | ⏳ founder |
| R6 | Demo post in a **public subreddit with < 200 members**, OR install `devvit-dev-bot` so admins can join | create r/<playtest sub>, make it public | ⏳ founder |
| R7 | **Detailed README.md in the root** describing the game and how to play | README.md | ✅ (keep updated) |
| R8 | Text description of features (Devpost form) | docs/07-marketing/devpost-submission.md draft | ⏳ |
| R9 | Optional video: **< 1 minute**, shows it running on the device, public on YouTube/Vimeo | script in the submission draft | ⏳ founder |
| R10 | English materials | yes | ✅ |
| R11 | Original work; only licensed assets | own code; Reddit template (BSD-3, notice kept); Bungee + Inter fonts (SIL OFL), self-hosted | ✅ |
| R12 | Free, no purchase | no payments | ✅ |
| R13 | Optional public repo link | github.com/fhd-codes/trapline | ✅ |

## Judging criteria → what we do about each
- **Delightful UX:** the game should be easy and fun to explore → tap-only tutorial, a 1-minute run, danger numbers, death card with the trap's owner.
- **Polish:** close to publishable, and judges understand it from the post alone → self-explanatory splash, no wall of text, fits the viewport.
- **Reddit-y:** community-minded, its own identity, not on-the-nose Reddit theming → the traps are set by other players (that's the community), comments are opt-in as the user, no Snoo or karma theme.
- **Daily content:** recurring and fresh → a generated map every day, a new trap pool, next-day Reveal.

## "Stand out" guidance from the overview
- Get players playing quickly; use contextual hints rather than walls of text.
- Clear visual identity, accessible contrast, legible text, responsive feedback.
- Daily content that's fair, solvable and well calibrated (solvable by construction ✅).
- Start screen: **name, description, date, attribution, stats**. No clutter during play.
- **One clear result card** with a next step (stats, streak, comment, subscribe). Don't stack several end screens.
- Avoid: "AI slop" (fit the UI in the viewport, unique identity, accessible), on-the-nose Reddit theming, common ideas (space shooters, clones, trivia).

## Platform note that affects judging
- An **unapproved** app's `runAs: 'USER'` posts from the app account (unless the owner acts). Since we must not publish, judges' share-catch comments will appear as the app. This is how the platform behaves, not something in our code. Mention it in the Devpost description.
