import { useEffect, useState } from 'react';
import type {
  ItemKind,
  ShopItem,
  ShopResponse,
  SkinId,
  TrapSoundId,
} from '../../shared/api';
import { SkinIcon, SoundIcon } from '../components/SkinIcon';
import { GhostButton } from '../components/ui';
import { api, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';
import { playTrapSound, sfxCoin, sfxTap, unlock } from '../lib/sound';
import { timeLeft } from '../lib/time';

/**
 * Spend points on token skins and trap sounds. Points come from finished
 * runs; spending never lowers a leaderboard. A trap sound plays on the
 * screen of whoever your trap catches.
 */
export const Shop = ({ onBack }: { onBack: () => void }) => {
  const [data, setData] = useState<ShopResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<ItemKind>('skin');
  const [fresh, setFresh] = useState<string | null>(null);
  // Rare loans end on a clock: re-check every 30s so an ended one locks.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let live = true;
    api
      .shop()
      .then((d) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const act = async (item: ShopItem) => {
    setBusy(true);
    try {
      const next = item.owned
        ? await api.equip(item.id)
        : await api.buy(item.id);
      setData(next);
      if (item.owned) {
        sfxTap();
        toast(`${item.name} on.`);
      } else {
        sfxCoin();
        setFresh(item.id);
        toast(
          item.kind === 'sound'
            ? `${item.name} bought. Your trap plays it now.`
            : `${item.name} bought. Wearing it.`
        );
      }
    } catch (err) {
      toast(errorCopy(err));
    } finally {
      setBusy(false);
    }
  };

  const preview = (id: TrapSoundId) => {
    unlock();
    playTrapSound(id);
  };

  const items = (data?.items ?? [])
    .filter((i) => i.kind === tab)
    .map((i) =>
      i.rare && i.owned && (i.until ?? 0) <= now
        ? {
            id: i.id,
            kind: i.kind,
            name: i.name,
            price: i.price,
            owned: false,
            rare: true,
          }
        : i
    );
  const equippedOf = (i: ShopItem) =>
    i.kind === 'skin' ? data?.equipped === i.id : data?.equippedSound === i.id;

  return (
    <section className="flex flex-col items-center gap-4 w-full max-w-[420px] screen-in">
      <h2 className="font-display text-2xl">SHOP</h2>
      <p className="text-text-muted text-center">
        <b className="text-primary text-3xl tabular-nums align-middle points-glow">
          {data?.points ?? '…'}
        </b>{' '}
        points to spend
      </p>
      <p className="text-xs text-text-muted -mt-2">
        Every run adds its score. Your rank never drops.
      </p>

      <div role="tablist" className="w-full grid grid-cols-2 gap-2">
        {(['skin', 'sound'] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => {
              sfxTap();
              setTab(k);
            }}
            className={`min-h-11 rounded-md font-semibold cursor-pointer border transition-colors duration-150 ${
              tab === k
                ? 'border-primary text-primary'
                : 'border-tile-edge text-text-muted'
            }`}
          >
            {k === 'skin' ? 'Skins' : 'Trap sounds'}
          </button>
        ))}
      </div>
      <p className="text-xs text-text-muted -mt-2 text-center">
        {tab === 'skin'
          ? 'Your token on the board and the leaderboards.'
          : 'Plays for whoever your trap catches.'}
      </p>

      {failed && <p className="text-text-muted">Couldn't open the shop.</p>}
      <ul className="w-full grid grid-cols-2 gap-2">
        {items.map((item, i) => {
          const on = equippedOf(item);
          const short = !item.owned && (data?.points ?? 0) < item.price;
          const locked = Boolean(item.rare) && !item.owned;
          return (
            <li
              key={item.id}
              style={{ animationDelay: `${i * 40}ms` }}
              className={`shop-card rounded-lg bg-surface p-3 flex flex-col items-center gap-2 ${
                on ? 'ring-2 ring-primary' : ''
              } ${fresh === item.id ? 'shop-fresh' : ''}`}
            >
              {item.rare && (
                <span className="-mb-1 rounded-full px-2 py-0.5 text-[0.65rem] font-extrabold tracking-[0.08em] text-on-primary bg-gradient-to-r from-[#b57bff] to-[#7af0ff]">
                  RARE
                </span>
              )}
              <span
                className={`shop-art w-16 h-16 rounded-full flex items-center justify-center ${item.rare ? 'rare-glow' : ''}`}
              >
                {item.kind === 'skin' ? (
                  <SkinIcon skin={item.id as SkinId} className="w-12 h-12" />
                ) : (
                  <SoundIcon
                    sound={item.id as TrapSoundId}
                    className="w-10 h-10"
                  />
                )}
              </span>
              <span className="font-semibold">{item.name}</span>
              <span className="text-sm text-text-muted tabular-nums">
                {item.rare
                  ? item.until
                    ? `Yours ${timeLeft(item.until)}`
                    : 'Daily spin only'
                  : item.price === 0
                    ? 'Free'
                    : `${item.price} pts`}
              </span>
              {item.kind === 'sound' && (
                <button
                  type="button"
                  onClick={() => preview(item.id as TrapSoundId)}
                  aria-label={`Play ${item.name}`}
                  className="min-h-9 px-4 rounded-full border border-tile-edge text-sm font-semibold text-text cursor-pointer hover:border-primary active:scale-[0.97] transition-transform focus-visible:outline-2 focus-visible:outline-primary"
                >
                  ▶ Play
                </button>
              )}
              <button
                type="button"
                disabled={busy || on || short || locked}
                onClick={() => void act(item)}
                className={`w-full min-h-11 rounded-md font-semibold cursor-pointer disabled:cursor-not-allowed transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-primary ${
                  on
                    ? 'text-primary'
                    : item.owned
                      ? 'border border-tile-edge text-text hover:border-primary'
                      : short || locked
                        ? 'border border-tile-edge text-text-muted'
                        : 'bg-primary text-on-primary hover:bg-primary-pressed'
                }`}
              >
                {on
                  ? item.kind === 'skin'
                    ? 'Wearing'
                    : 'Armed'
                  : item.owned
                    ? item.kind === 'skin'
                      ? 'Wear'
                      : 'Use'
                    : locked
                      ? 'Spin to win'
                      : short
                        ? `Need ${item.price - (data?.points ?? 0)}`
                        : 'Buy'}
              </button>
            </li>
          );
        })}
      </ul>
      <GhostButton onClick={onBack} className="w-full">
        ← Back
      </GhostButton>
    </section>
  );
};
