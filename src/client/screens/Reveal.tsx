import { useEffect, useState } from 'react';
import type { RevealResponse } from '../../shared/api';
import { Grid } from '../components/Grid';
import { GhostButton } from '../components/ui';
import { api, errorCopy } from '../lib/api';
import { ownerLabel, prettyDay } from '../lib/rules';

export const Reveal = ({
  day,
  onBack,
}: {
  day: string;
  onBack: () => void;
}) => {
  const [data, setData] = useState<RevealResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api
      .reveal(day)
      .then(setData)
      .catch((e: unknown) => setErr(errorCopy(e)));
  }, [day]);

  return (
    <section className="flex flex-col items-center gap-4 w-full fade-in">
      <div className="text-center">
        <h2 className="font-display text-2xl">REVEAL</h2>
        <p className="text-text-muted">
          {prettyDay(day)}
          {data ? ` · ${data.runs} run${data.runs === 1 ? '' : 's'}` : ''}
        </p>
      </div>
      {err && <p className="text-text-muted">{err}</p>}
      {data && (
        <>
          <Grid
            map={data.map}
            mode="reveal"
            heat={data.heat}
            traps={data.traps}
            label="Where everyone stepped, and where the traps were"
          />
          <p className="text-xs text-text-muted">
            <span className="text-primary">Light</span> = steps ·{' '}
            <span className="text-accent">Red</span> = traps, bigger = more
            catches
          </p>
          <ol className="w-full max-w-[420px] flex flex-col gap-1">
            {data.top3.length === 0 && (
              <li className="text-text-muted text-center">
                No catches that day.
              </li>
            )}
            {data.top3.map((t, i) => (
              <li
                key={`${t.owner}-${t.x}-${t.y}`}
                className="flex items-center gap-3 rounded-md bg-surface px-3 min-h-11"
              >
                <span className="w-6 text-text-muted">{i + 1}</span>
                <span className="flex-1 truncate">
                  {ownerLabel(t.owner)}
                  {t.name && (
                    <span className="text-text-muted"> · “{t.name}”</span>
                  )}
                </span>
                <span className="font-extrabold text-accent">{t.catches}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <GhostButton onClick={onBack}>← Back</GhostButton>
    </section>
  );
};
