# Devpost submission draft: TRAPLINE
Fill in the ⏳ fields after `devvit upload` and the playtest.

**Project name:** TRAPLINE
**Tagline:** Survive today's traps. Leave one for tomorrow's players.

## Links
- App listing: ⏳ `https://developers.reddit.com/apps/trapline` (exists after the first `devvit upload`; the app name may need to change if "trapline" is taken)
- Demo post: ⏳ `https://www.reddit.com/r/<playtest-sub>/comments/<id>` (**public subreddit, < 200 members**, or install devvit-dev-bot)
- Repository: https://github.com/fhd-codes/trapline
- Video (< 1 min, public on YouTube): ⏳

## Text description
TRAPLINE is a one-minute daily game where every trap is set by another Redditor.

Each day there's a fresh 7×7 board, generated from the date, so everyone plays the same one. You cross it from start to exit. The tile you stand on shows how many traps touch it. Step on one and you're **CAUGHT**, and the card tells you exactly who got you: *u/kale_bandit's "Pit of Regret", 47 caught today*.

Then it's your turn. You place one trap of your own, name it, and leave. When you come back, your trap has been working: *"Your trap caught 12 (+5 since you left)."* The next day's **Reveal** heatmap shows where all of Reddit stepped and which traps were deadliest.

**What makes it daily and Reddit-y**
- The content is made by the community: today's danger is literally other players.
- A new board every day at 00:00 UTC. A pinned daily comment lists yesterday's deadliest traps by username.
- **Comment my catch** posts your result as *you*, under the pinned comment, only when you tap it.
- Streaks, weekly Runner and Trapper leaderboards, and a next-day Reveal.

**Fair and polished**
- Every board can be finished: the server only accepts a trap if a trap-free route remains.
- Deadly traps are drawn more often, but capped so one trap can't dominate. When few players have set traps, house traps fill in.
- The server owns every rule, so trap positions never reach your browser.
- Built for phones: 44px+ tiles, it fits a 360px screen, full keyboard support, and reduced-motion support.

**Built with:** Devvit Web, React 19, Tailwind 4, Hono, Redis, the scheduler, user actions.

**Note for judges:** we followed the rule not to publish the app. Because unpublished apps aren't approved for user actions, Reddit posts "Comment my catch" comments from the app account until approval. In the published app, they post from the player's account.

## 60-second video script
1. (0–8s) The feed: the TRAPLINE splash. "Where will Reddit step? Trap it." Tap Play.
2. (8–25s) The run: tap tiles, numbers appear ("1 trap touching you"), and you get caught. The shake, then the **CAUGHT by u/…** card.
3. (25–38s) "Set yours →": tap a tile, name it "Ankle Biter", Arm trap.
4. (38–50s) The next day: home shows "caught 6, +4 since you left". Comment my catch, then the reply appears under the pinned comment.
5. (50–60s) Yesterday's Reveal heatmap and the Trappers leaderboard. End card: "TRAPLINE: a new board every day."
