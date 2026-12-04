# NICHE: Validation (competitors, consumer panel, retention model, CFO)
Phase 2, run manually in founder-skill format. Note: the Devpost hackathon and gallery pages blocked automated fetching (HTTP 403). Competitor notes come from general knowledge of Reddit/Devvit games. **Check them against the live gallery before Gate 1.**

## Competitors (/founder-competitors)
| Pattern | Examples | Gap NICHE fills |
|---|---|---|
| Daily word puzzles | Wordle clones, Connections-likes (very common in Devvit galleries) | Solo, so the crowd doesn't matter. NICHE is *only* about the crowd |
| Crowd-answer games | Family Feud, "Wits & Wagers" | Reward the *most popular* answer. NICHE rewards the second guess and punishes the lone wolf |
| Lowest-unique-bid / Keynesian beauty contest | Game theory classic | Numbers only, no personality. NICHE uses free text with funny reveals |
| Collaborative canvases (r/place-likes) | Very common on Reddit | Spectacle, not a skill that compounds |
**Positioning:** "The daily game where being weird loses and being obvious loses too."

## Consumer panel (/founder-consumer, 5 simulated personas)
| Persona | Reaction | Plays tomorrow? |
|---|---|---|
| Wordle-daily casual (F, 34) | "30 seconds, and I *have* to see if anyone matched me." | Yes, for the reveal |
| Competitive leaderboard grinder (M, 22) | "Hive Rating that never resets = I'm in." | Yes |
| Lurker who never comments | "Twins list makes me want to reply to my twins." | Probably |
| Subreddit mod | "User prompts mean no work for me. Would install." | Installs |
| Skeptic | "Normalisation fails and I lose points for 'pepperoni' vs 'peperoni'." | Churn risk → appeal vote + visible merge rules |
Treat the panel as an upper bound, as the playbook says.

## Retention metrics: what a founder tracks, mapped to the game
| Founder metric | Target (hackathon window) | Game lever that moves it |
|---|---|---|
| **Activation**: first round completed | ≥70% of post openers | 3 text boxes, nothing else on screen |
| **D1 retention** | ≥40% | Reveal is locked until tomorrow (open loop) |
| **D7 retention** | ≥20% | Streak + freeze, 7-day prompt-author unlock |
| **D30 retention** | ≥10% | Hive Rating, Mind Twins, weekly flair |
| **DAU/MAU (stickiness)** | ≥0.35 | One round per day, never binge-able |
| **Core loop time** | <60 s to play, 3+ min on Reveal | Reveal is the "dwell" content |
| **Virality (K-factor)** | Comments per post ≥ 0.3 × players | Lonely Hall + Twins tagging |
| **UGC ratio** | ≥5 prompt submissions/day | Credit on the post itself |
| **Install spread** | Subreddits installed | Sub vs Sub rounds |
| **Hook model** (trigger → action → variable reward → investment) | n/a | Daily post → 3 answers → surprising twins/score → streak, rating, authored prompts |

## CFO / cost check (/founder-cfo)
Devvit hosting and Redis are provided by the platform, so infra cost is ~$0. Build cost: one solo dev with Claude, about 2–3 weeks for the MVP. No monetisation is needed for the hackathon. Later options: Reddit's developer funds / gold-gated cosmetic flair.
