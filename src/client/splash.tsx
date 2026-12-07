import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { TodayResponse } from '../shared/api';
import { api } from './lib/api';
import { expand } from './lib/platform';
import { boardNumber, prettyDay } from './lib/rules';

/** In-feed card: name, promise, date, stats, one button (hackathon "start screen" guidance). */
export const Splash = () => {
  const [t, setT] = useState<TodayResponse | null>(null);
  useEffect(() => {
    api
      .today()
      .then(setT)
      .catch(() => undefined);
  }, []);
  const walls = new Set((t?.map.walls ?? []).map(([x, y]) => `${x},${y}`));
  const played = Boolean(t?.me.run && t.me.run.status !== 'active');

  return (
    <main className="flex flex-col justify-center items-center h-screen overflow-hidden gap-3 px-6 py-3 [@media(max-height:520px)]:gap-2">
      <h1 className="font-display text-4xl [@media(max-height:520px)]:text-3xl text-center leading-none">
        TRAPLINE
      </h1>
      <p className="text-sm text-text-muted">
        {t ? `#${boardNumber(t.day)} · ${prettyDay(t.day)}` : ' '}
      </p>
      <div
        className="grid grid-cols-7 gap-1 w-36 [@media(max-height:520px)]:w-24"
        aria-hidden
      >
        {Array.from({ length: 49 }, (_, i) => {
          const x = i % 7;
          const y = Math.floor(i / 7);
          const id = `${x},${y}`;
          const isStart = t && t.map.start[0] === x && t.map.start[1] === y;
          const isExit = t && t.map.exit[0] === x && t.map.exit[1] === y;
          return (
            <div
              key={i}
              className={`aspect-square rounded-sm ${
                walls.has(id)
                  ? 'tile-wall'
                  : isStart
                    ? 'bg-primary'
                    : isExit
                      ? 'bg-tile-hidden tile-exit'
                      : 'bg-tile-hidden border border-tile-edge'
              }`}
            />
          );
        })}
      </div>
      <p className="text-center text-lg">Where will Reddit step? Trap it.</p>
      <p className="text-center text-sm text-text-muted max-w-xs [@media(max-height:520px)]:hidden">
        Cross a board rigged by real players. Then rig it back.
      </p>
      {t && (
        <p className="text-sm text-text-muted">
          <b className="text-text">{t.stats.runs}</b> runs ·{' '}
          <b className="text-accent">{t.stats.traps}</b> traps set today
          {t.me.streak > 0 && (
            <>
              {' '}
              · streak <b className="text-primary">{t.me.streak}</b>
            </>
          )}
        </p>
      )}
      <button
        type="button"
        className="min-h-12 px-8 rounded-md bg-primary text-on-primary font-semibold hover:bg-primary-pressed cursor-pointer active:scale-[0.98] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onClick={(e) => expand(e.nativeEvent)}
      >
        {played ? 'See your trap' : 'Play (1 min)'}
      </button>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
