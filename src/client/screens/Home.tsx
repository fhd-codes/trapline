import { useState, type MouseEvent } from 'react';
import { SHARE_MESSAGE_MAX, type MyTrap, type RunView } from '../../shared/api';
import { GhostButton, PrimaryButton } from '../components/ui';
import { Leaderboard } from './Leaderboard';
import { api, errorCopy } from '../lib/api';
import { mayPostAsUser, toast } from '../lib/platform';
import { useCountUp, useNextBoard } from '../lib/hooks';

type Props = {
  user: string | null;
  trap: MyTrap | null;
  run: RunView | null;
  onSetTrap: () => void;
  onReveal: () => void;
  onShop: () => void;
  points: number;
};

/** Come-back screen: your trap's catches, comment your catch, Reveal, leaderboards. */
export const Home = ({
  user,
  trap,
  run,
  onSetTrap,
  onReveal,
  onShop,
  points,
}: Props) => {
  const catches = useCountUp(trap?.catches ?? 0);
  const next = useNextBoard();
  const [msg, setMsg] = useState('');
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState(false);

  // Its own button, never bundled with another action, never required (Reddit score-comment policy).
  const comment = async (e: MouseEvent<HTMLButtonElement>) => {
    const native = e.nativeEvent;
    setPosting(true);
    try {
      if (!(await mayPostAsUser(native))) {
        toast('Comment permission needed.');
        return;
      }
      const r = await api.shareCatch(msg.trim());
      setPosted(true);
      toast(
        r.placement === 'reply'
          ? 'Posted under the pinned comment.'
          : 'Comment posted.'
      );
    } catch (err) {
      toast(errorCopy(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <section className="flex flex-col items-center gap-5 w-full fade-in">
      {trap ? (
        <div className="w-full max-w-[420px] rounded-lg bg-surface p-5 flex flex-col items-center gap-1 text-center">
          <p className="text-[0.75rem] tracking-[0.06em] uppercase text-text-muted">
            {trap.name ? `“${trap.name}”` : 'Your trap'}
          </p>
          <p className="text-lg">
            caught{' '}
            <b className="text-accent text-4xl font-extrabold align-middle">
              {catches}
            </b>
          </p>
          {trap.newSinceSeen > 0 && (
            <p className="text-primary font-semibold">
              +{trap.newSinceSeen} since you left
            </p>
          )}
          <p className="text-xs text-text-muted">
            Drawn into {trap.draws} run{trap.draws === 1 ? '' : 's'} today
          </p>
        </div>
      ) : (
        run &&
        run.status !== 'active' && (
          <PrimaryButton onClick={onSetTrap}>Set your trap →</PrimaryButton>
        )
      )}

      {trap && (
        <div className="w-full max-w-[420px] flex flex-col gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[0.75rem] tracking-[0.06em] uppercase text-text-muted">
              Say something (optional)
            </span>
            <input
              value={msg}
              maxLength={SHARE_MESSAGE_MAX}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="Come at me."
              className="min-h-11 rounded-md bg-surface border border-tile-edge px-3 text-text placeholder:text-text-muted focus:outline-2 focus:outline-primary"
            />
          </label>
          <GhostButton
            onClick={(e) => void comment(e)}
            disabled={posting || posted}
          >
            {posted ? 'Commented ✓' : 'Comment my catch'}
          </GhostButton>
          <p className="text-xs text-text-muted">
            Posts a comment from your account.
          </p>
        </div>
      )}

      <div className="w-full max-w-[420px] flex gap-2">
        <GhostButton onClick={onReveal} className="flex-1">
          Yesterday's Reveal
        </GhostButton>
        <GhostButton onClick={onShop} className="flex-1">
          Shop · <span className="text-primary tabular-nums">{points}</span>
        </GhostButton>
      </div>

      <Leaderboard user={user} />

      <p className="text-sm text-text-muted pb-4">
        Next board in <b className="text-text">{next}</b>
      </p>
    </section>
  );
};
