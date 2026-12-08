# 0006: A points shop for cosmetic token skins

**Status:** Accepted
**Date:** 2026-12-08
**Phase:** 05-build (founder request)
**Evidence:** DESIGN.md colour rules; README scoring; ADR 0005 (marks add to the run score)
**Supersedes:** none

## Context
The founder asked for a shop where players redeem points for skins that set them apart on the leaderboard.

## Options considered
| Option | For | Against |
|---|---|---|
| Spend leaderboard points | One number | Buying would push you down the weekly board; leaderboards reset weekly, so nothing big is ever affordable |
| **Separate lifetime points wallet** | Spending never hurts rank; saving across weeks feels like progress | A second number to explain |
| Coloured skins | Most familiar | DESIGN.md: amber means "you", red means danger; other colours blur that |
| **Amber glyph skins** | Stays inside the design system; readable at 46px tiles and in a list row | Fewer variations than colours |
| Real-money items (Devvit payments) | Revenue | Needs approval; wrong for a hackathon entry |

## Decision
A **lifetime points wallet** credited with each finished run's score, and a **Shop of six amber glyph skins** (Lantern free, Candle 150, Torch 300, Firefly 500, Moon 800, Crown 1,500). Buying equips the skin; owned skins can be switched any time. Skins show as your board token and next to your name on both leaderboards. Cosmetic only.

## Why
- Separating the wallet from the weekly score means a purchase never costs rank.
- Prices sit on a ladder from one good run (Candle) to about a week of play (Crown), which rewards returning daily.
- Purchases take points off first with an atomic decrement and refund on any failure, so a double tap can't spend twice or buy twice.

## Consequences
- New keys: `wallet`, `skins:<user>`, `skin`. New routes: `GET /api/shop`, `POST /api/shop/buy`, `POST /api/shop/equip`.
- Runs finished before this change didn't credit the wallet (no backfill).
- Revisit prices after real play data; they live in src/shared/skins.ts.
