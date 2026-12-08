import { useEffect, useState } from 'react';
import type { ShopItem, ShopResponse } from '../../shared/api';
import { SkinIcon } from '../components/SkinIcon';
import { GhostButton } from '../components/ui';
import { api, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';

/** Spend points on token skins. Points come from finished runs; the leaderboards never drop. */
export const Shop = ({ onBack }: { onBack: () => void }) => {
  const [data, setData] = useState<ShopResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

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
      toast(
        item.owned ? `${item.name} on.` : `${item.name} bought. Wearing it.`
      );
    } catch (err) {
      toast(errorCopy(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col items-center gap-4 w-full max-w-[420px] fade-in">
      <h2 className="font-display text-2xl">SHOP</h2>
      <p className="text-text-muted text-center">
        <b className="text-primary text-2xl tabular-nums align-middle">
          {data?.points ?? '…'}
        </b>{' '}
        points to spend
      </p>
      <p className="text-xs text-text-muted -mt-2">
        Every run adds its score. Your rank never drops.
      </p>
      {failed && <p className="text-text-muted">Couldn't open the shop.</p>}
      <ul className="w-full grid grid-cols-2 gap-2">
        {(data?.items ?? []).map((item) => {
          const on = data?.equipped === item.id;
          const short = !item.owned && (data?.points ?? 0) < item.price;
          return (
            <li
              key={item.id}
              className={`rounded-lg bg-surface p-3 flex flex-col items-center gap-2 ${
                on ? 'ring-2 ring-primary' : ''
              }`}
            >
              <SkinIcon skin={item.id} className="w-10 h-10" />
              <span className="font-semibold">{item.name}</span>
              <span className="text-sm text-text-muted tabular-nums">
                {item.price === 0 ? 'Free' : `${item.price} pts`}
              </span>
              <button
                type="button"
                disabled={busy || on || short}
                onClick={() => void act(item)}
                className={`w-full min-h-11 rounded-md font-semibold cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-primary ${
                  on
                    ? 'text-primary'
                    : item.owned
                      ? 'border border-tile-edge text-text hover:border-primary'
                      : short
                        ? 'border border-tile-edge text-text-muted'
                        : 'bg-primary text-on-primary hover:bg-primary-pressed'
                }`}
              >
                {on
                  ? 'Wearing'
                  : item.owned
                    ? 'Wear'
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
