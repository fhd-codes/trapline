import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { HealthResponse } from '../shared/api';

// Scaffold screen: proves client → server → context wiring. Real screens land in #4.
export const App = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  useEffect(() => {
    void fetch('/api/health')
      .then((r) => r.json() as Promise<HealthResponse>)
      .then(setHealth);
  }, []);
  return (
    <main className="flex flex-col justify-center items-center min-h-screen gap-3 px-6">
      <h1 className="font-display text-3xl">TRAPLINE</h1>
      <p className="text-text-muted">
        {health ? 'Board online.' : 'Lighting lantern…'}
      </p>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
