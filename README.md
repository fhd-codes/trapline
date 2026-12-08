# TRAPLINE

**Survive today's traps. Leave one for tomorrow's players.**

TRAPLINE is a daily game that runs inside a Reddit post. It's built on [Devvit Web](https://developers.reddit.com/docs) for the Reddit Game of the Day Hackathon 2026.
Every day there's one new 7×7 board, and every trap on it was set by another Redditor. You cross the board, then you set a trap of your own for the next players.

## How to play

1. **Open today's post** and tap **Play (1 min)**. If it's your first time, a 3×3 practice board teaches the rules by tapping. The **?** in the top bar opens a picture-only How to play screen at any time.
2. **Your run starts as soon as the board opens.** You begin on the start tile. Tap any glowing neighbour (diagonals count) to step there. The board shows **6 traps hidden**. You get **one run a day**.
3. **Read the numbers.** Each tile you stand on shows how many of this run's **6 traps** touch it (the 8 tiles around it):
   - `0` (grey) means nothing is next to you.
   - `1` (green), `2` (amber) and `3+` (red) mean that many traps are next to you.
   - **Mark suspected traps (optional).** Switch to **Mark trap** and tap any unvisited tile to mark it with a red **!** (up to 6). You can't step on a tile you marked. Marks are private: nobody else ever sees them, and they're only scored when your run ends.
4. **Reach the EXIT** on the right to escape, or step on a trap and get **CAUGHT**. Either way, you see one result card:
   - If you're caught, it names **who set the trap** (u/their-name), the trap's name, and how many players it has caught today.
   - It also shows your score, steps and streak.
5. **Set yours.** Tap any lit tile to place your one trap for the day, and give it a name if you want ("Pit of Regret"). From then on, other players' runs can draw your trap.
6. **Come back later.** Your home screen shows how many players your trap caught, including **"+N since you left"**. You can also:
   - Post a **Comment my catch** comment from your account. This is optional and you choose when.
   - Open **Yesterday's Reveal**, a heatmap of where everyone stepped and which traps got them.
   - Check the weekly **Runner** and **Trapper** leaderboards.
7. **A new board arrives at 00:00 UTC.** Playing on consecutive days builds your streak.

### Scoring
- **Run score:** 10 points per different tile you visit. Escaping adds +100, plus up to +40 for a short route (40 minus your moves).
- **Mark score** (added when the run ends, escaped or caught): +20 per mark on a real trap, −10 per wrong mark, +50 if all 6 traps are marked. The mark total never goes below 0. Your live score leaves marks out, so it can't tell you which marks are right.
- **Trapper score:** your trap's catches ÷ max(times drawn, 5) × 1000. The floor of 5 stops one lucky catch from topping the board.
- Both leaderboards are weekly and reset every ISO week.

### Shop
- Every finished run's score (path + marks) is also added to your **points**, which you spend in the **Shop** (Home → Shop).
- **Skins** (8 illustrated tokens): Lantern (free), Candle 150, Torch 300, Firefly 500, Moon 800, Ghost 1,000, Crown 1,500, Comet 2,000. Your skin replaces the lantern on the board and sits next to your name on both leaderboards.
- **Trap sounds**: Snap (free), Beep 100, Boing 200, Honk 300, Squeak 300, Boom 400, Gong 600. Each has a ▶ preview. **Your trap sound plays on the screen of whoever your trap catches**, and their result card names it. House traps always Snap.
- Spending never lowers your leaderboard score. Skins are cosmetic only and change nothing in play.
- Skins are colourful (DESIGN.md decisions log, 2026-12-08); on the board the token keeps an amber glow so you can always find yourself.

### Sound and motion
- Every sound is synthesised in the browser (Web Audio): footsteps that tense up as the danger number climbs, mark ticks, an escape chime, a coin sound in the shop, and a quiet dungeon drone with the odd water drip.
- The speaker in the top bar mutes everything; the choice is remembered.
- The token glides between tiles, numbers pop in, marks wobble in and screens rise in. All motion switches off under `prefers-reduced-motion`.

### Fair by design
- **Every board can be finished.** The server only accepts a trap into your run if a trap-free route to the exit still exists.
- **No trap ever touches the start tile.**
- **Your own trap is never drawn into your own run.**
- **Deadlier traps are drawn more often.** Each trap's weight is capped at 3× the median, so one trap can't dominate.
- **A new player still faces 6 traps.** When few players have set traps, house traps ("the Dungeon") fill the gaps.
- **Every map is generated from the date.** Everyone plays the same board that day, every day is different, and each map is checked to have a 7–10 move route and two separate paths.

## How it uses Reddit
- **Daily post:** a scheduled job posts each day's board at 00:00 UTC. It pins one comment that invites catch replies and lists yesterday's deadliest traps.
- **Real usernames:** they appear on every trap that matters (on the death card, in the Reveal, and on the leaderboards).
- **Comment my catch:** posts *as you* (`runAs: 'USER'`), only when you tap it. A score-only comment goes as a reply under the pinned comment. If you add your own message, it posts at the top level. This follows Reddit's [game score comment guidance](https://developers.reddit.com/docs/guides/best-practices/game-score-comments).

## Tech
| Layer | Stack |
|---|---|
| Client | React 19, Tailwind 4, Vite. An inline splash in the feed, and the expanded game. |
| Server | Hono on Devvit Web (serverless Node), Redis, scheduler |
| Rules | Every rule runs on the server. The client never receives the positions of traps it hasn't hit. |

```
src/server/core/   pure game logic: map generator, rules, trap sampling, scoring (unit-tested)
src/server/game/   game service on a Store interface, HTTP routes, daily job
src/server/routes/ Devvit wiring (redis, reddit, scheduler, menu, triggers)
src/client/        splash, practice, run, result, trap placement, home, reveal, leaderboards
tools/dev-server.ts  local browser harness (not shipped)
tests/e2e/         Playwright browser tests
```

## Develop
```bash
npm install
npm run test:unit                      # 41 unit + route tests
npm run test:types && npm run lint
npm run test:e2e                       # 9 browser tests on the local harness

npm run build && npm run dev:local     # play locally: http://localhost:5174/game.html?as=alice
#   ?as=<name> switches player; POST /__dev/seed?n=30 adds bot players,
#   POST /__dev/time?days=1 jumps to tomorrow, POST /__dev/reset clears everything
#   POST /__dev/points?as=alice&n=500 gives a player shop points

npm run login                          # devvit login
npm run dev                            # devvit playtest on your test subreddit
```
Needs Node 22.6 or later (CI uses Node 24). For the hackathon, the app is **uploaded and playtested, not published**.

## Docs
- Status tracker: [docs/STATUS.md](docs/STATUS.md)
- Spec: [docs/04-engineering/specs/0001-trapline-mvp.md](docs/04-engineering/specs/0001-trapline-mvp.md)
- QA report: [docs/05-quality/qa-report.md](docs/05-quality/qa-report.md)
- Design system: [DESIGN.md](DESIGN.md). Brand voice: [founder/brand.md](founder/brand.md)
- Decisions: [docs/decisions/](docs/decisions/). Hackathon compliance: [docs/01-validation/hackathon-rules.md](docs/01-validation/hackathon-rules.md)

## License
BSD-3-Clause. Parts of the scaffold come from Reddit's `devvit-template-react`. The Bungee and Inter fonts are under the SIL Open Font License and are self-hosted.
