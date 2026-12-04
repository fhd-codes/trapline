# ADR 0004: Build choices made during Phase 5
Date: 2026-12-04 · Status: Accepted (made autonomously overnight; founder to review)

## Decisions
1. **Share-catch follows Reddit's score-comment guide:** user-only; score-only comments reply to a pinned prompt; no app fallback. Reason: the docs say an app fallback gets apps rejected.
2. **No `devvit publish`:** the `launch` script was removed. Reason: the hackathon rules say upload and playtest only.
3. **Steps #4, #6 and #7 were built in one branch (PR #5):** the screens share one state machine, so splitting them would have meant throwaway glue code.
4. **A local browser harness plus Playwright** in place of Reddit-only testing: the founder's Reddit login isn't available overnight. Everything except the real Reddit webview is covered.
5. **The tutorial is skippable** (a "Skip" link). Reason: judges and returning players shouldn't be forced through it, and the hackathon guidance asks for minimal setup screens.
6. **The splash shows today's runs and traps counts** (a new `stats` field on `/api/today`), following the official "start screen: name, description, date, stats" guidance.
7. **No Wordle-style share sheet yet:** `showShareSheet` exists but was left out to keep scope tight. It's a candidate for after the playtest.

## Consequences
- PRs are stacked #1 → #5 (+ #6 quality). Merge them in order.
- Before submission, someone still has to test in the real Reddit app (see STATUS.md).
