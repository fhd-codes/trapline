# 0010: Spin/Shop icons while playing; leaving a run ends it; two characters on the wheel

**Status:** Accepted
**Date:** 2026-12-08
**Phase:** 05-build (founder request, after PR #25)
**Evidence:** ADR 0009; founder feedback ("I cannot see the shop or the spin buttons")
**Supersedes:** ADR 0009's "Spin and Shop are hidden while playing"; ADR 0008/0009's single rare slice

## Context
Hiding Spin and Shop during play made them unreachable for returning players: practice is done once, then runs start on arrival, so a player never saw the buttons until the run ended. The founder chose: small Spin/Shop icons in the top bar while playing, the full row on home and the other screens, and opening Spin or Shop mid-run submits the run as it stands. They also asked for a smooth spinner with plenty of empty and points slices, plus a 1-day and a 2-day character to win.

## Options considered
| Option | For | Against |
|---|---|---|
| Full row everywhere | Always visible | Clutters the board while playing |
| **Icons in the top bar while playing; full row elsewhere** | Always reachable, board stays clear | Smaller targets (40×44px) |
| Leaving a run pauses it | Kind | Breaks one-run-a-day (look at the Shop, come back) |
| **Leaving a run ends and scores it (after a confirm)** | Fair and simple; matches the founder's ask | A mis-tap could end a run, hence the confirm |
| Random character and loan on the rare slice | Surprise | You can't see what you might win |
| **Each character slice names its character and days** | What you see is what you win | Two slices fewer for points/empty |

## Decision
- **Top bar:** during practice and a run, small gift (with the notification dot) and bag icons. On narrow phones the streak shows as a flame and the number. Everywhere else: the full Daily spin + Shop row.
- **Ending a run:** mid-run, tapping either icon opens a confirm ("End this run?"). Confirming calls `POST /api/run/end`. The run becomes `ended` and banks the tiles walked only (no escape bonus, no mark points, no trap credit), so walking out never beats being caught. It is added to the wallet and runner board. The result card reads "RUN ENDED", and the Shop or Spin opens over it. In practice nothing is ended (there's no run).
- **Wheel:** 16 slices per day: a 1-day character (2%) and a 2-day character (1%), two different rare skins drawn on their slices with "1 DAY" / "2 DAYS"; 4–6 empty (30%); 8–10 points slices (5–95). The server lends exactly the slice's character and days.
- **Spin curve:** cubic-bezier(0.3, 0, 0.08, 1). A soft start (no instant jump to full speed), then a long glide. Measured headless: no backwards frames, no frame over 16.8 ms.

## Consequences
- `RunStatus` gains `ended`. Existing code treats any non-active run as finished (home, splash, one run a day).
- Help (?) and the sound toggle never end a run; only Spin and Shop do.
- Tests: end-run route (score, no further moves or runs, leaderboard, 401/404/409), wheel invariants for two characters, both loan lengths, and e2e for the icons, the confirm and the RUN ENDED card.

## Follow-up (code review, same day)
- **Paid once:** a finishing step and an end-run can race. Each must win `hSetNX settled:{day} user` before paying, and the loser gets 409 `run_over`.
- **No catch-dodging:** ending scores tiles only, so it never beats being caught. Ended runs show no mark result.
- **Icons only act on a live run:** the Run screen reports `live`. The icons are disabled while a run starts or plays its end animation, and a run that ends on its own closes any open confirm.
- **Already over elsewhere:** a 404/409 from `/api/run/end` reloads the app state before opening the panel.
- **The confirm is a real dialog:** focus moves in, Tab stays inside, Escape cancels, and focus returns to the opener.
- **Dev servers:** `dev:watch` restarts on code changes; `dev:local` (used by e2e) doesn't. The spin panel shows an error, not a blank wheel, if a reply has no wheel (an API older than the page).
