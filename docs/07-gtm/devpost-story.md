## Inspiration
Daily puzzles are a ritual: one board, the same for everyone, and a score to compare. But on most of them you play *against the designer*. We wanted a daily game where you play against **Reddit itself**. What if the traps on today's board were set by the people who played yesterday? Then every time you get caught, there's a username behind it, and every trap you set is a small prank waiting for a stranger.

## What it does
**TRAPLINE** is a one-minute daily game that lives inside a Reddit post.

1. **Run.** A fresh 7×7 board every day at 00:00 UTC, the same for everyone. Cross it from start to exit. Each tile you step on shows how many hidden traps touch it. Mark the tiles you suspect, step around them, and reach the exit.
2. **Get caught.** Step on a trap and you're **CAUGHT**, and the card names who got you: *u/kale_bandit's "Pit of Regret", 47 caught today.*
3. **Rig it.** Then you set one trap of your own, name it, and leave. When you come back: *"Your trap caught 12 (+5 since you left)."*
4. **Come back.** A free daily spin on a new 16-slice wheel every day, points from every run, a shop with token skins and 60 trap sounds (your victims hear yours), streaks, weekly Runner and Trapper leaderboards, and a next-day Reveal heatmap of where Reddit stepped.

## How we built it
- **Devvit Web** for the post, with **React 19** and **Tailwind 4** on the client, and a **Hono** server with **Redis** for traps, scores, wallets and leaderboards.
- The **scheduler** makes the daily post and the pinned comment of yesterday's deadliest traps.
- The board is generated from the date, so everyone gets the same one without storing it.
- **The server owns every rule.** Trap positions never reach the browser; each step is checked on the server.
- Sound and music are synthesised with the **Web Audio API**, so there are no audio files to ship.
- 58 unit and route tests (Node's built-in test runner) plus 16 Playwright browser tests.

## Challenges we ran into
- **Keeping every board fair.** If players can place traps anywhere, they could wall off the exit. The server only accepts a trap if a trap-free route from start to exit still exists, and we added a worst-case test for it.
- **One trap shouldn't own the day.** Deadly traps are drawn more often but capped, and house traps fill in when few players have set any.
- **Fitting Reddit.** The game has to work inline in the feed and expanded, on a 360px phone and on desktop. Tiles are 44px or larger, and it supports the keyboard and reduced motion.
- **Hackathon rules.** Apps can't be published during judging, and unpublished apps aren't approved for user actions, so "Comment my catch" posts from the app account for now.

## What we learned
- Putting a username on a trap is the whole game. "Caught by a real person" makes players want to set a trap back.
- A daily game needs a reason to come back tomorrow, not just today's board: your trap's catches, the spin and the Reveal give you that.
- Doing all the checks on the server cost a little speed but made cheating and leaked answers much less likely.

## What's next
Push reminders when your trap catches someone, a spoiler-free share card, and real playtests with Reddit communities.
