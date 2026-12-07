# QA report: TRAPLINE MVP (Phase 6)
Date: 2026-12-04. Tested locally: unit tests, route tests on an in-memory store, and Playwright on the local harness (`tools/dev-server.ts`).
**Not yet tested on Reddit itself.** That needs `devvit login` and a playtest subreddit (founder).

## Results
| Suite | Count | Result |
|---|---|---|
| Unit: map generator, rules, sampling, scoring, names, dates | 20 | ✅ |
| Route tests: all API routes on MemoryStore | 12 | ✅ |
| Daily job: post + pinned prompt | 5 | ✅ |
| Browser (Playwright, 360×740 phone; 3 clean runs in a row) | 8 | ✅ |
| `tsc --build`, ESLint, Vite build | — | ✅ |

## Acceptance criteria (spec 0001)
| # | Criterion | Evidence | Status |
|---|---|---|---|
| 1 | Second run the same day → 409; the UI shows the result/home screen | route test + e2e reload test | ✅ |
| 2 | No unrevealed trap coordinates reach the client during a run | route test walks a whole run and checks every response | ✅ |
| 3 | Every run has a trap-free route (1,000 runs × 30 maps; 365 maps valid) | unit tests | ✅ |
| 4 | B dies on A's trap → A's catches +1, A sees +1 since you left | route test | ✅ |
| 5 | Empty pool → still 6 traps (house traps) | unit test | ✅ |
| 6 | Placement on start/exit/wall/near-start → 400 | route test | ✅ |
| 7 | Daily job makes exactly one post, even when triggered twice or concurrently | daily tests | ✅ |
| 8 | Share-catch only on an explicit tap, posted as the user, never from the app account | route tests + e2e | ✅ (Reddit consent dialog untested) |
| 9 | 360px viewport: tiles ≥ 44px, grid fits without scrolling | e2e | ✅ after fix (was 43.4px) |
| 10 | First tap to first move ≤ 15s for new players | needs 3 real people | ⏳ |
| 11 | prefers-reduced-motion disables the shake | e2e + CSS | ✅ |

## Bugs found and fixed during QA
1. Tiles were 43.4px at 360px (below the 44px tap minimum). Fixed: page padding 16 → 8px, so tiles are 45.7px.
2. The inline splash overflowed short feed cards and hid the Play button. Fixed: compact layout under 520px tall; it fits 320px.
3. The keyboard focus ring was the browser's default blue. Fixed: the DESIGN.md 2px Lantern ring.
4. The first map generator made trivial boards (95% had a straight 6-move route). Fixed: wall segments; 7–10 move routes.
5. A crashed run start could lock a player out for the day. Fixed: a claim without a saved run can retry.
6. Dev-harness reset didn't clear state (test tooling only). Fixed.

## Design review (DESIGN.md)
- ✅ Two signal colours with fixed meanings; danger ramp with numerals; Bungee for display only; Inter tabular numbers.
- ✅ One primary button per screen; one end card; the death card names the owner (the "real person got me" moment).
- ✅ Motion: pulse, lantern, snap, shake (150ms/3px), lights-out, rise; all off under reduced motion.
- ⚠️ The DESIGN.md logo brief (an "A" as a snare triangle) isn't done; the wordmark is set in Bungee only.
- ⚠️ No app icon yet for the developers.reddit.com listing.

## Security review
- The server owns every rule: one run a day (atomic `hSetNX`), adjacency/wall checks, placement rules, and trap tiles that stay on the server.
- User text: trap names are filtered (length, control characters, blocklist), rendered as React text (no HTML injection), and markdown-escaped in comments.
- Score comments: only `runAs: 'USER'` on an explicit tap; there's no app fallback. The app only posts its own pinned prompt.
- The dev harness (`tools/`) isn't in the Devvit bundle (verified: no dev routes in `dist/server`). Only `dist/client` and `dist/server` are uploaded.
- The client makes no external network requests (fonts are self-hosted).

## Known limits
- The weekly trapper board can drift a few points when two catches land at the same moment (trap stats themselves are exact).
- The game always plays the current UTC day, even inside an older daily post.
- The trap-name blocklist is small and English-only.
- The app is unapproved during the hackathon, so "Comment my catch" posts appear from the app account for everyone except the owner (platform behaviour).
- Real-device checks are still pending: iOS/Android Reddit apps, inline height, `canRunAsUser` consent, toasts and the login prompt.
