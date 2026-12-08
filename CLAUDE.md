# Project: TRAPLINE (Reddit Game of the Day Hackathon 2026)

## Workflow: follow the my-ai-team sequence
This project follows https://github.com/fhd-codes/my-ai-team (summary in docs/README.md):
IDEA → VALIDATE → ⛔Gate 1 → BRAND & DESIGN SYSTEM → PLAN → BUILD → QUALITY → SHIP → GO TO MARKET → ⛔Gate 2 → LOOP.
- Run phases in that order and write outputs to the folders the playbook names (docs/00-idea … docs/08-retros, founder/, docs/decisions/).
- The founder-* skills are not installed. Fetch each skill's SKILL.md from github.com/Jakeschincariol/founder-skill and follow it, then log the run in docs/skill-runs/log.md.
- Record every gate and big choice as an ADR in docs/decisions/.

## Status (2026-12-08)
- Gate 1: GO on TRAPLINE (docs/decisions/0002-gate1-trapline.md).
- Phase 3 Brand & design system: DONE (founder/brand.md, DESIGN.md).
- Phase 4 Plan: DONE (ADR 0003). Phase 5 Build: all merged to main: MVP PRs #1–#6 (ADR 0004) plus playtest features #20–#27 (ADRs 0005–0010: marks, shop, sound and skins, daily spin with rare skins and 60 trap sounds, a new 16-slice wheel each day and a music loop, top-bar play icons, ending a run early, 1-day and 2-day characters). Phase 6: local QA, /code-review and /qa done for #24, #25 and #27. Local dev: `npm run dev:watch`. CI is blocked by the GitHub billing lock; run the checks locally.
- Next: devvit login + playtest on Reddit (the founder's account is suspended, appeal sent 12-07), then video and Devpost submission. Tracker: docs/STATUS.md.
- Deadline: submit by 2026-12-08 12:00 PST (hard cutoff 6 PM PST).

## Design System
Read DESIGN.md before visual or UI work: it defines the fonts, colors, spacing, and
aesthetic direction. Ask the user before departing from it. When reviewing or QA-ing
UI, flag code that doesn't match DESIGN.md. Brand voice and copy rules: founder/brand.md.
