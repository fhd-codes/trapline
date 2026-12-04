# ADR 0003: MVP plan approved: procedural maps, share-catch as user
Date: 2026-12-04 · Status: Accepted

## Context
The draft spec (docs/04-engineering/specs/0001-trapline-mvp.md) left two questions open: 14 hand-made maps or procedural maps, and whether share-catch posts as the user or as the app.

## Decision
1. Maps are generated each day from a seeded PRNG keyed on the date, with validity checks and 3 hand-made safety maps as a fallback.
2. Share-catch posts as the user after an opt-in confirm. If that fails, it falls back to an app comment.

## Consequences
- Adds about 3h to build (#2). A new day always brings a new board, which helps retention.
- User comments add social proof in the thread and need the `SUBMIT_COMMENT` permission.
- The plan phase is closed. Next is Phase 5 Build.
