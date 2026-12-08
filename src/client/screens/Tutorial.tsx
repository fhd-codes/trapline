import { useState } from 'react';
import type { MapView, Pos } from '../../shared/api';
import { Grid } from '../components/Grid';
import { PrimaryButton } from '../components/ui';

/** 3×3 tap-only practice board. One scripted trap at the top middle. */
const MAP: MapView = { w: 3, h: 3, start: [0, 1], exit: [2, 1], walls: [] };
const TRAP: Pos = [1, 0];

const dangerAt = ([x, y]: Pos): number =>
  Math.max(Math.abs(x - TRAP[0]), Math.abs(y - TRAP[1])) === 1 ? 1 : 0;

export const Tutorial = ({
  onDone,
  onHelp,
}: {
  onDone: () => void;
  onHelp: () => void;
}) => {
  const [path, setPath] = useState<Pos[]>([MAP.start]);
  const [state, setState] = useState<'play' | 'caught' | 'done'>('play');

  const tap = (p: Pos) => {
    if (p[0] === TRAP[0] && p[1] === TRAP[1]) {
      setPath([...path, p]);
      setState('caught');
      return;
    }
    setPath([...path, p]);
    if (p[0] === MAP.exit[0] && p[1] === MAP.exit[1]) setState('done');
  };

  const line =
    state === 'caught'
      ? 'Caught! That 1 was a warning.'
      : state === 'done'
        ? 'Out. Real traps are next.'
        : path.length === 1
          ? 'The 1: one trap touches you.'
          : 'Tap glowing tiles. Diagonals count.';

  return (
    <section className="flex flex-col items-center gap-5 w-full fade-in">
      <h2 className="font-display text-2xl">PRACTICE</h2>
      <p className="text-lg text-center min-h-7" aria-live="polite">
        {line}
      </p>
      <div className="w-full max-w-[240px]">
        <Grid
          map={MAP}
          mode={state === 'play' ? 'run' : 'static'}
          path={path}
          dangers={path.map(dangerAt)}
          caught={state === 'caught' ? TRAP : null}
          onTap={tap}
          label="Practice board"
        />
      </div>
      {state === 'caught' && (
        <PrimaryButton
          onClick={() => {
            setPath([MAP.start]);
            setState('play');
          }}
        >
          Try again
        </PrimaryButton>
      )}
      {state === 'done' && (
        <PrimaryButton onClick={onDone}>Play today's board</PrimaryButton>
      )}
      {state === 'play' && (
        <div className="flex gap-6">
          <button
            className="text-sm text-text-muted underline cursor-pointer min-h-11"
            onClick={onHelp}
          >
            How to play
          </button>
          <button
            className="text-sm text-text-muted underline cursor-pointer min-h-11"
            onClick={onDone}
          >
            Skip
          </button>
        </div>
      )}
    </section>
  );
};
