import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const Silhouette = () => (
  <div className="grid grid-cols-7 gap-1 w-40" aria-hidden>
    {Array.from({ length: 49 }, (_, i) => (
      <div
        key={i}
        className={`aspect-square rounded-sm border border-tile-edge ${
          i === 21 ? 'bg-primary' : i === 31 ? 'bg-accent' : 'bg-tile-hidden'
        }`}
      />
    ))}
  </div>
);

export const Splash = () => (
  <main className="flex flex-col justify-center items-center min-h-screen gap-5 px-6">
    <h1 className="font-display text-3xl text-center">TRAPLINE</h1>
    <Silhouette />
    <p className="text-center text-text-muted">
      Where will Reddit step? Trap it.
    </p>
    <button
      className="min-h-11 px-6 rounded-md bg-primary text-on-primary font-semibold hover:bg-primary-pressed cursor-pointer"
      onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
    >
      Play (1 min)
    </button>
  </main>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
