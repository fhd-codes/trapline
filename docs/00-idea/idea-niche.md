# NICHE: "Be rare. Not alone."
Phase 1 (Idea): /office-hours framing + founder-board review, run manually (founder-* skills not installed in this session).
Date: 2026-12-03

## The exact game
NICHE is a daily Devvit post game, one round per day.

1. **The prompt (00:00 UTC).** One post per day: *"Name a pizza topping."* / *"A word that rhymes with 'cat'."* / *"Something you'd find in a junk drawer."*
2. **You submit 3 answers.** They are auto-normalised (typos, plurals, synonyms are merged into one bucket).
3. **Scoring is the twist.** Each answer scores by how many players gave it:
   - **Alone (only you)** = 0 points. Nobody gets you.
   - **Niche (≤3% of players, but at least 2 people)** = 100. This is the target.
   - **Uncommon (3–15%)** = 40
   - **Mainstream (>15%)** = 5
   So you can't just type something weird. You have to predict the *second-most obvious thought* of thousands of strangers. It's a mind-reading game about Reddit.
4. **Locked until reveal.** You can't see any answers until the round closes. The open loop brings you back.
5. **The Reveal (next day).** The new day's post opens with yesterday's results: a ranked chart of every bucket, your "Niche twins" (the other 2–30 people who thought exactly like you, with usernames), and the day's "Lonely Hall" (best answers that scored 0). The Lonely Hall is where the comments go wild.
6. **Tomorrow's prompt is user-made.** Anyone with a 7-day streak can submit prompts. The community upvotes them, and the winning prompt runs with credit ("Prompt by u/…").

### Meta layers (what makes you come back)
| Layer | Mechanic |
|---|---|
| Daily | Streak + streak freeze (earned once every 7 days) |
| Weekly | Subreddit leaderboard, reset Monday. Top 10 get flair: "🎯 Niche Sniper" |
| Social | "Twin" bond: share a Niche bucket with the same user 3+ times and you become *Mind Twins*, shown on both profiles |
| Long term | **Hive Rating**: Elo-like skill at predicting the crowd. Grows slowly, never resets |
| Cross-community | Installable in any subreddit. A monthly "Sub vs Sub" round runs the same prompt in r/A and r/B and shows how differently the two communities think |

## Why Reddit, specifically
- It's about *the crowd*, and Reddit is the crowd. The results are content about the community itself.
- The Reveal is designed for comment threads ("who were the 4 people who said PINEAPPLE CHUNKS?").
- UGC prompts mean a subreddit can run it with no moderator effort.
- A round takes 30 seconds to play, and you can argue about it for 10 minutes.

## Founder-board review (simulated)
- **CEO:** Clear wedge. The 0-point "Alone" rule is the whole product: without it, it's just another trivia game. Keep it.
- **Skeptic:** Cold start. With 40 players, "≤3%" means one person, so nothing is Niche. → Fix: thresholds scale. Below 200 players, Niche = the 2–4 people sharing an answer.
- **Designer:** Reveal must be beautiful and shareable in one glance. It's the marketing asset.
- **Engineer:** Answer normalisation is the hard part. MVP: lowercase + stem + a small synonym map + Levenshtein ≤1. Disputed merges go to an "appeal" vote.
- **Verdict:** GO to validation.
