import { useEffect, useRef, useState } from 'react';
import type { SpinPrize, SpinResponse } from '../../shared/api';
import { RARE_SKINS, SPIN_WHEEL } from '../../shared/skins';
import { SkinIcon } from '../components/SkinIcon';
import { GhostButton, PrimaryButton } from '../components/ui';
import { api, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';
import { sfxEmpty, sfxTick, sfxWin, unlock } from '../lib/sound';
import { useReducedMotion } from '../lib/hooks';
import { timeLeft } from '../lib/time';

const SLICE = 360 / SPIN_WHEEL.length;
const SPIN_MS = 4200;

const rareName = (id: string) =>
  RARE_SKINS.find((s) => s.id === id)?.name ?? id;

/** Point on the wheel: angle in degrees clockwise from the top. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)] as const;
};

const Wheel = ({ angle }: { angle: number }) => (
  <div className="relative w-full max-w-[280px] aspect-square mx-auto">
    <svg
      viewBox="0 0 200 200"
      className="wheel w-full h-full"
      style={{ transform: `rotate(${angle}deg)` }}
      aria-hidden
    >
      <defs>
        <linearGradient id="rare-slice" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b57bff" />
          <stop offset="1" stopColor="#7af0ff" />
        </linearGradient>
      </defs>
      {SPIN_WHEEL.map(({ slice }, i) => {
        const [x1, y1] = at(i * SLICE - SLICE / 2, 92);
        const [x2, y2] = at(i * SLICE + SLICE / 2, 92);
        const big = slice.kind === 'points' && slice.amount >= 500;
        const fill =
          slice.kind === 'rare'
            ? 'url(#rare-slice)'
            : big
              ? 'var(--color-primary)'
              : i % 2
                ? 'var(--color-surface)'
                : 'var(--color-tile-hidden)';
        const ink =
          slice.kind === 'empty'
            ? 'var(--color-text-muted)'
            : big || slice.kind === 'rare'
              ? 'var(--color-on-primary)'
              : 'var(--color-primary)';
        const [tx, ty] = at(i * SLICE, 64);
        return (
          <g key={i}>
            <path
              d={`M100 100L${x1} ${y1}A92 92 0 0 1 ${x2} ${y2}z`}
              fill={fill}
              stroke="var(--color-background)"
              strokeWidth="1.5"
            />
            <g transform={`rotate(${i * SLICE} ${tx} ${ty})`}>
              {slice.kind === 'rare' ? (
                <>
                  <path
                    transform={`translate(${tx - 9} ${ty - 16}) scale(.75)`}
                    d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"
                    fill="#ffffff"
                  />
                  <text
                    x={tx}
                    y={ty + 12}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="800"
                    fill={ink}
                  >
                    RARE
                  </text>
                </>
              ) : (
                <text
                  x={tx}
                  y={ty + 5}
                  textAnchor="middle"
                  fontSize={slice.kind === 'empty' ? 10 : 15}
                  fontWeight="800"
                  fill={ink}
                  fontFamily="var(--font-display)"
                >
                  {slice.kind === 'empty' ? 'EMPTY' : slice.amount}
                </text>
              )}
            </g>
          </g>
        );
      })}
      <circle
        cx="100"
        cy="100"
        r="93"
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="3"
      />
      {SPIN_WHEEL.map((_, i) => {
        const [x, y] = at(i * SLICE + SLICE / 2, 93);
        return <circle key={i} cx={x} cy={y} r="2.6" fill="#fff3d6" />;
      })}
    </svg>
    {/* The hub and pointer stay still while the wheel turns under them. */}
    <span className="absolute inset-0 m-auto w-[22%] h-[22%] rounded-full bg-background border-[3px] border-primary flex items-center justify-center">
      <SkinIcon skin="lantern" className="w-3/5 h-3/5" />
    </span>
    <svg
      viewBox="0 0 24 24"
      className="wheel-pointer absolute left-1/2 -translate-x-1/2 -top-2 w-8 h-8"
      aria-hidden
    >
      <path d="M4 3h16l-8 17z" fill="var(--color-text)" />
    </svg>
  </div>
);

const Prize = ({ prize }: { prize: SpinPrize }) => {
  if (prize.kind === 'points')
    return (
      <p className="prize-pop text-center">
        <b className="block font-display text-4xl text-primary points-glow">
          +{prize.amount}
        </b>
        <span className="text-text-muted">points, in your wallet.</span>
      </p>
    );
  if (prize.kind === 'empty')
    return (
      <p className="prize-pop text-center">
        <b className="block font-display text-2xl">EMPTY</b>
        <span className="text-text-muted">
          Nothing today. Spin again tomorrow.
        </span>
      </p>
    );
  return (
    <div className="prize-pop flex flex-col items-center gap-1 text-center">
      <span className="rare-glow w-24 h-24 rounded-full flex items-center justify-center">
        <SkinIcon skin={prize.skin} className="w-16 h-16" />
      </span>
      <b className="font-display text-2xl">
        RARE: {rareName(prize.skin).toUpperCase()}
      </b>
      <span className="text-text-muted">
        Yours for {timeLeft(prize.until)}. Wearing it now.
      </span>
    </div>
  );
};

/**
 * The daily spin: one free spin per day. Most slices pay points, two are
 * empty, and one in fifty lends you a rare skin for a day or two.
 *
 * `onStatus` keeps the app in step: `fresh` is true only for a spin just
 * made here (so a rare skin goes on), false for a status refresh.
 */
export const Spin = ({
  onClose,
  onStatus,
}: {
  onClose: () => void;
  onStatus: (r: SpinResponse, fresh: boolean) => void;
}) => {
  const reduced = useReducedMotion();
  const [data, setData] = useState<SpinResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [, tick] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const report = useRef(onStatus);
  const latest = useRef<SpinResponse | null>(null);
  // A spin the server has paid but the wheel hasn't shown yet.
  const unshown = useRef<SpinResponse | null>(null);
  useEffect(() => {
    report.current = onStatus;
  });

  const show = (d: SpinResponse) => {
    latest.current = d;
    setData(d);
    // Already spun: rest the wheel on today's slice. A new day: fresh wheel.
    if (d.slice !== null) {
      setAngle(-d.slice * SLICE);
      setRevealed(true);
    } else setRevealed(false);
    report.current(d, false);
  };
  const showRef = useRef(show);
  useEffect(() => {
    showRef.current = show;
  });

  useEffect(() => {
    let live = true;
    const refresh = () =>
      api
        .spinStatus()
        .then((d) => live && showRef.current(d))
        .catch(() => live && setFailed(true));
    void refresh();
    const clock = setInterval(() => {
      tick((n) => n + 1);
      // Past midnight UTC: a new spin is waiting.
      const d = latest.current;
      if (d && !d.ready && !unshown.current && Date.now() >= d.nextAt)
        void refresh();
    }, 30_000);
    const pending = timers.current;
    return () => {
      live = false;
      clearInterval(clock);
      pending.forEach(clearTimeout);
      // Closed mid-spin: the prize still counts, so tell the app now.
      if (unshown.current) report.current(unshown.current, true);
    };
  }, []);

  const spin = async () => {
    unlock();
    setSpinning(true);
    let res: SpinResponse;
    try {
      res = await api.spin();
    } catch (err) {
      toast(errorCopy(err));
      setSpinning(false);
      // Spun in another tab, say: show what that spin gave.
      void api
        .spinStatus()
        .then((d) => showRef.current(d))
        .catch(() => undefined);
      return;
    }
    unshown.current = res;
    latest.current = res;
    const slice = res.slice ?? 0;
    // Land inside the slice, never on a line, after five full turns.
    const jitter = (Math.random() - 0.5) * SLICE * 0.6;
    const target = (((-slice * SLICE + jitter - angle) % 360) + 360) % 360;
    setAngle(angle + 5 * 360 + target);
    const ms = reduced ? 0 : SPIN_MS;
    if (!reduced) {
      // Clicks that slow down with the wheel.
      let t = 0;
      for (let i = 0; t < ms - 300; i++) {
        timers.current.push(setTimeout(sfxTick, t));
        t += 45 + i * i * 0.9;
      }
    }
    timers.current.push(
      setTimeout(() => {
        unshown.current = null;
        setData(res);
        setSpinning(false);
        setRevealed(true);
        if (res.prize?.kind === 'empty') sfxEmpty();
        else sfxWin(res.prize?.kind === 'rare');
        report.current(res, true);
      }, ms)
    );
  };

  return (
    <section className="flex flex-col items-center gap-4 w-full max-w-[420px] screen-in">
      <h2 className="font-display text-2xl">DAILY SPIN</h2>
      <p className="text-text-muted text-center -mt-2">
        One free spin a day. Points, or a rare skin.
      </p>
      {failed ? (
        <p className="text-text-muted">Couldn't load the wheel.</p>
      ) : (
        <Wheel angle={angle} />
      )}
      <div className="min-h-24 flex items-center" aria-live="polite">
        {revealed && data?.prize && <Prize prize={data.prize} />}
      </div>
      {data?.ready && !revealed ? (
        <PrimaryButton onClick={() => void spin()} disabled={spinning}>
          {spinning ? 'Spinning…' : 'Spin'}
        </PrimaryButton>
      ) : (
        data && (
          <p className="text-sm text-text-muted">
            Next spin in <b className="text-text">{timeLeft(data.nextAt)}</b>
          </p>
        )
      )}
      <p className="text-xs text-text-muted text-center">
        Rare skins (Phoenix, Crystal, Aurora) land 1 spin in 50.
      </p>
      <GhostButton onClick={onClose} className="w-full" disabled={spinning}>
        ← Back
      </GhostButton>
    </section>
  );
};
