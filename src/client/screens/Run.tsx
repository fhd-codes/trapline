import { useEffect, useRef, useState } from 'react';
import type {
  CaughtBy,
  MapView,
  MoveResponse,
  Pos,
  RunView,
  SkinId,
} from '../../shared/api';
import { Grid } from '../components/Grid';
import { PrimaryButton } from '../components/ui';
import { api, ApiFailure, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';
import { useReducedMotion } from '../lib/hooks';
import { TRAPS_PER_RUN } from '../lib/rules';
import {
  playTrapSound,
  sfxEscape,
  sfxMark,
  sfxStep,
  sfxUnmark,
} from '../lib/sound';

type Props = {
  map: MapView;
  skin: SkinId;
  run: RunView | null;
  onStarted: (run: RunView) => void;
  onEnd: (run: RunView, caught: CaughtBy | null) => void;
  /** 409: already ran today (e.g. in another tab). Acceptance #1: go Home. */
  onAlreadyPlayed: () => void;
  /** True while the run is live (started, not yet caught or out). */
  onLive?: (live: boolean) => void;
};

/** The live run. It starts (and counts) as soon as the board opens. */
export const Run = ({
  map,
  skin,
  run,
  onStarted,
  onEnd,
  onAlreadyPlayed,
  onLive,
}: Props) => {
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<RunView | null>(run);
  const [phase, setPhase] = useState<'play' | 'shake' | 'dark'>('play');
  const [mode, setMode] = useState<'step' | 'mark'>('step');
  const [startFailed, setStartFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const reduced = useReducedMotion();
  const live = local?.status === 'active';
  // Tell the app the moment the run goes live or finishes (before the
  // end-of-run animation), so Spin/Shop never act on a run that isn't live.
  useEffect(() => {
    onLive?.(live);
  }, [live, onLive]);
  useEffect(() => () => onLive?.(false), [onLive]);
  const starting = useRef(false);

  // Start on arrival. The ref stops a second start (StrictMode, re-render);
  // the server also answers a double start with 409.
  useEffect(() => {
    if (local || starting.current) return;
    starting.current = true;
    api
      .startRun()
      .then((r) => {
        setLocal(r.run);
        onStarted(r.run);
      })
      .catch((err: unknown) => {
        toast(errorCopy(err));
        if (err instanceof ApiFailure && err.status === 409) onAlreadyPlayed();
        else setStartFailed(true);
      });
  }, [local, attempt, onStarted, onAlreadyPlayed]);

  const retryStart = () => {
    starting.current = false;
    setStartFailed(false);
    setAttempt((a) => a + 1);
  };

  const toggleMark = async (at: Pos) => {
    if (busy || !local) return;
    setBusy(true);
    try {
      const r = await api.mark(at);
      if (r.marks.length > (local.marks?.length ?? 0)) sfxMark();
      else sfxUnmark();
      setLocal({ ...local, marks: r.marks });
    } catch (err) {
      toast(errorCopy(err));
    } finally {
      setBusy(false);
    }
  };

  const step = async (to: Pos) => {
    if (busy || !local) return;
    setBusy(true);
    let res: MoveResponse;
    try {
      res = await api.move(to);
    } catch (err) {
      toast(errorCopy(err));
      setBusy(false);
      return;
    }
    setLocal(res.run);
    if (res.status === 'alive') sfxStep(res.danger);
    if (res.status === 'dead') {
      // The trap owner's sound: what they bought in the shop.
      playTrapSound(res.trap.sound);
      // The one authored moment: snap red, shake, lights out, card rises.
      if (reduced) {
        setPhase('dark');
        setTimeout(() => onEnd(res.run, res.trap), 250);
      } else {
        setPhase('shake');
        setTimeout(() => setPhase('dark'), 160);
        setTimeout(() => onEnd(res.run, res.trap), 160 + 260);
      }
      return;
    }
    if (res.status === 'escaped') {
      sfxEscape();
      setTimeout(() => onEnd(res.run, null), 220);
      return;
    }
    setBusy(false);
  };

  const dangerNow = local?.dangers[local.dangers.length - 1] ?? 0;
  const caught =
    local?.status === 'dead'
      ? (local.path[local.path.length - 1] ?? null)
      : null;

  const marks = local?.marks ?? [];
  const active = local?.status === 'active';

  return (
    <section
      className={`flex flex-col items-center gap-4 w-full ${phase === 'shake' ? 'shake' : ''} ${phase === 'dark' ? 'lights-out' : ''}`}
    >
      <p className="text-center text-lg min-h-7" aria-live="polite">
        {!local
          ? startFailed
            ? "Couldn't light the lantern."
            : 'Lighting lantern…'
          : active
            ? mode === 'mark'
              ? 'Tap tiles you think hide traps.'
              : dangerNow === 0
                ? 'Nothing touching you.'
                : `${dangerNow} trap${dangerNow > 1 ? 's' : ''} touching you.`
            : local.status === 'dead'
              ? 'Caught.'
              : local.status === 'ended'
                ? 'Run ended.'
                : 'Out!'}
      </p>
      <div className="w-full max-w-[420px] flex items-center justify-between text-sm text-text-muted">
        <span>
          <b className="text-accent">{TRAPS_PER_RUN}</b> traps hidden
        </span>
        <span aria-label={`${marks.length} of ${TRAPS_PER_RUN} marks placed`}>
          Marked <b className="text-text">{marks.length}</b>/{TRAPS_PER_RUN}
        </span>
      </div>
      <Grid
        map={map}
        mode={active ? (mode === 'mark' ? 'mark' : 'run') : 'static'}
        path={local?.path ?? [map.start]}
        dangers={local?.dangers ?? [0]}
        marks={marks}
        skin={skin}
        caught={caught}
        busy={busy || !local}
        onTap={(p) => void (mode === 'mark' ? toggleMark(p) : step(p))}
        label="Today's board"
      />
      {startFailed && !local ? (
        <PrimaryButton onClick={retryStart}>Try again</PrimaryButton>
      ) : (
        active && (
          <div
            role="radiogroup"
            aria-label="Tap mode"
            className="w-full max-w-[420px] grid grid-cols-2 rounded-md border border-tile-edge p-1 gap-1"
          >
            {(['step', 'mark'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-11 rounded-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-primary ${
                  mode === m
                    ? m === 'mark'
                      ? 'bg-accent text-on-accent'
                      : 'bg-primary text-on-primary'
                    : 'text-text-muted'
                }`}
              >
                {m === 'step' ? 'Step' : 'Mark trap'}
              </button>
            ))}
          </div>
        )
      )}
      {local && (
        <p className="text-sm text-text-muted">
          Steps {Math.max(0, local.path.length - 1)} · Score {local.score}
        </p>
      )}
    </section>
  );
};
