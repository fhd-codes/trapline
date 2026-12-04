# TRAPLINE

**Run the board. Get caught by real players' traps. Set your own.**

TRAPLINE is a daily Reddit game built on [Devvit Web](https://developers.reddit.com/docs) for the Reddit Game of the Day Hackathon 2026.
Each day there is a new 7×7 board. You cross it from start to exit while a number tells you how many traps are next to you. Those traps were set by other Redditors.
After your run, you place one trap of your own, then come back to see how many players it caught. The next day, the **Reveal** heatmap shows where everyone stepped.

## How a day works

1. **Run:** tap neighbouring tiles. The number on each tile is how many traps touch it.
2. **Die or escape:** step on a trap and you'll see who set it and how many players it has caught.
3. **Trap:** put your one trap for the day on the board and give it a name if you want.
4. **Come back:** see "+N since you left", climb the Runner and Trapper leaderboards, and keep your streak going.
5. **Reveal:** the next day's post shows where all of Reddit walked.

Every map is generated from the date, so everyone plays the same board each day and no two days are the same.

## Tech

| Layer  | Stack                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------- |
| Client | React 19, Tailwind 4, Vite (inline splash + expanded game)                                        |
| Server | Hono on Devvit Web (serverless Node), Redis, scheduler                                            |
| Rules  | All game rules run on the server. The client never receives the positions of traps it hasn't hit. |

## Develop

```bash
npm install
npm run login        # devvit login
npm run dev          # devvit playtest on your test subreddit
npm run test:unit    # game logic tests
npm run test:types && npm run lint
```

Requires Node 22.6+ (CI uses Node 24).

## Docs

- Spec: [docs/04-engineering/specs/0001-trapline-mvp.md](docs/04-engineering/specs/0001-trapline-mvp.md)
- Design system: [DESIGN.md](DESIGN.md) · Brand voice: [founder/brand.md](founder/brand.md)
- Decisions: [docs/decisions/](docs/decisions/)
- Process: this project follows the [my-ai-team](https://github.com/fhd-codes/my-ai-team) playbook

## License

BSD-3-Clause. Parts of the scaffold come from Reddit's `devvit-template-react`.
