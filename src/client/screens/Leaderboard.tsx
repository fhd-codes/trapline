import { useEffect, useState } from 'react';
import type { Board, LeaderboardResponse } from '../../shared/api';
import { api } from '../lib/api';
import { SkinIcon } from '../components/SkinIcon';

export const Leaderboard = ({ user }: { user: string | null }) => {
  const [board, setBoard] = useState<Board>('runner');
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .leaderboard(board)
      .then((d) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [board]);

  const rows = (data?.top ?? []).slice(0, 10);
  const meInTop = rows.some((r) => r.user === user);

  return (
    <section
      className="w-full max-w-[420px] flex flex-col gap-2"
      aria-label="Weekly leaderboards"
    >
      <div role="tablist" className="flex gap-2">
        {(['runner', 'trapper'] as const).map((b) => (
          <button
            key={b}
            role="tab"
            aria-selected={board === b}
            onClick={() => {
              if (b === board) return;
              setData(null);
              setFailed(false);
              setBoard(b);
            }}
            className={`flex-1 min-h-11 rounded-md font-semibold cursor-pointer border ${
              board === b
                ? 'border-primary text-primary'
                : 'border-tile-edge text-text-muted'
            }`}
          >
            {b === 'runner' ? 'Runners' : 'Trappers'}
          </button>
        ))}
      </div>
      <p className="text-xs text-text-muted">
        This week
        {board === 'trapper' ? ' · catches per draw' : ' · total score'}
      </p>
      {failed && <p className="text-text-muted">Couldn't load the board.</p>}
      {!data && !failed && <p className="text-text-muted">Loading…</p>}
      {data && rows.length === 0 && (
        <p className="text-text-muted">No one yet. Be first.</p>
      )}
      <ol className="flex flex-col gap-1">
        {rows.map((r) => (
          <li
            key={r.user}
            className={`flex items-center gap-3 rounded-md bg-surface px-3 min-h-11 ${
              r.user === user ? 'border-l-4 border-primary' : ''
            }`}
          >
            <span className="w-6 text-text-muted">{r.rank}</span>
            <SkinIcon skin={r.skin} title={r.skin} />
            <span className="flex-1 truncate">u/{r.user}</span>
            <span className="font-extrabold">{r.score}</span>
          </li>
        ))}
        {data?.me && !meInTop && (
          <li className="flex items-center gap-3 rounded-md bg-surface px-3 min-h-11 border-l-4 border-primary">
            <span className="w-6 text-text-muted">{data.me.rank}</span>
            <SkinIcon skin={data.me.skin} title={data.me.skin} />
            <span className="flex-1 truncate">u/{data.me.user} (you)</span>
            <span className="font-extrabold">{data.me.score}</span>
          </li>
        )}
      </ol>
    </section>
  );
};
