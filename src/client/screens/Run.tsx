import { useState } from 'react';
import type {
  CaughtBy,
  MapView,
  MoveResponse,
  Pos,
  RunView,
} from '../../shared/api';
import { Grid } from '../components/Grid';
import { PrimaryButton } from '../components/ui';
import { api, ApiFailure, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';
import { useReducedMotion } from '../lib/hooks';

type Props = {
  map: MapView;
  run: RunView | null;
  onStarted: (run: RunView) => void;
  onEnd: (run: RunView, caught: CaughtBy | null) => void;
  /** 409: already ran today (e.g. in another tab). Acceptance #1: go Home. */
  onAlreadyPlayed: () => void;
};

/** Pre-run board + the live run. The run only starts (and counts) on "Start run". */
export const Run = ({ map, run, onStarted, onEnd, onAlreadyPlayed }: Props) => {
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<RunView | null>(run);
  const [phase, setPhase] = useState<'play' | 'shake' | 'dark'>('play');
  const reduced = useReducedMotion();

  const start = async () => {
    setBusy(true);
    try {
      const r = await api.startRun();
      setLocal(r.run);
      onStarted(r.run);
    } catch (err) {
      toast(errorCopy(err));
      if (err instanceof ApiFailure && err.status === 409) onAlreadyPlayed();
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
    if (res.status === 'dead') {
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

  return (
    <section
      className={`flex flex-col items-center gap-4 w-full ${phase === 'shake' ? 'shake' : ''} ${phase === 'dark' ? 'lights-out' : ''}`}
    >
      <p className="text-center text-lg min-h-7" aria-live="polite">
        {!local
          ? 'Cross to the EXIT. Six traps wait.'
          : local.status === 'active'
            ? dangerNow === 0
              ? 'Nothing touching you.'
              : `${dangerNow} trap${dangerNow > 1 ? 's' : ''} touching you.`
            : local.status === 'dead'
              ? 'Caught.'
              : 'Out!'}
      </p>
      <Grid
        map={map}
        mode={local && local.status === 'active' ? 'run' : 'static'}
        path={local?.path ?? [map.start]}
        dangers={local?.dangers ?? [0]}
        caught={caught}
        busy={busy}
        onTap={(p) => void step(p)}
        label="Today's board"
      />
      {!local ? (
        <div className="w-full max-w-[420px] flex flex-col items-center gap-2 pt-1">
          <PrimaryButton onClick={() => void start()} disabled={busy}>
            Start run
          </PrimaryButton>
          <p className="text-xs text-text-muted">
            One run a day. Numbers count nearby traps.
          </p>
        </div>
      ) : (
        <p className="text-sm text-text-muted">
          Steps {Math.max(0, local.path.length - 1)} · Score {local.score}
        </p>
      )}
    </section>
  );
};
