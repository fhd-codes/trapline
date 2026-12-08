import { useEffect, useRef, useState, type RefObject } from 'react';
import type { SpinPrize, SpinResponse, SpinSlice } from '../../shared/api';
import { RARE_SKINS } from '../../shared/skins';
import { SkinGlyph, SkinIcon } from '../components/SkinIcon';
import { GhostButton, PrimaryButton } from '../components/ui';
import { api, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';
import { sfxEmpty, sfxTick, sfxWin, unlock } from '../lib/sound';
import { useReducedMotion } from '../lib/hooks';
import { timeLeft } from '../lib/time';

const SPIN_MS = 6000;
/** Pointer physics: how far a peg pushes it, and its spring back. */
const MAX_FLICK = 28;
const SPRING = 700;
const DAMPING = 13;
/** A peg touches the pointer within this share of a slice. */
const CONTACT = 0.3;
/** Landing spread either side of a slice's centre: always clear of CONTACT. */
const LAND_JITTER = 0.5 - CONTACT - 0.05;

/** A reply carries a wheel to draw (an older server sends none). */
const hasWheel = (d: SpinResponse | null): d is SpinResponse =>
  !!d && Array.isArray(d.wheel) && d.wheel.length > 0;

const rareName = (id: string) =>
  RARE_SKINS.find((s) => s.id === id)?.name ?? id;

/** Point on the wheel: angle in degrees clockwise from the top. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)] as const;
};

/**
 * The spin's speed curve: cubic-bezier(0.3, 0, 0.08, 1). A short, soft
 * wind-up (no instant jump to full speed), then a long glide to a stop.
 */
const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (t: number) => {
    let u = t;
    for (let i = 0; i < 8; i++) {
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= (sx(u) - t) / d;
    }
    u = Math.min(1, Math.max(0, u));
    return ((ay * u + by) * u + cy) * u;
  };
};
const spinCurve = bezier(0.3, 0, 0.08, 1);

const sliceFill = (s: SpinSlice, i: number) =>
  s.kind === 'rare'
    ? s.days === 2
      ? 'url(#rare-slice-2)'
      : 'url(#rare-slice)'
    : s.kind === 'empty'
      ? 'var(--color-background)'
      : s.amount >= 75
        ? 'var(--color-primary)'
        : i % 2
          ? 'var(--color-surface)'
          : 'var(--color-tile-hidden)';

const sliceInk = (s: SpinSlice) =>
  s.kind === 'empty'
    ? 'var(--color-text-muted)'
    : s.kind === 'rare' || s.amount >= 75
      ? 'var(--color-on-primary)'
      : 'var(--color-primary)';

const Wheel = ({
  wheel,
  rest,
  disc,
  pointer,
}: {
  wheel: SpinSlice[];
  rest: number;
  disc: RefObject<SVGSVGElement | null>;
  pointer: RefObject<SVGSVGElement | null>;
}) => {
  const n = Math.max(1, wheel.length);
  const S = 360 / n;
  return (
    // Sized to the screen: the full width on a phone, capped by the height
    // left over so the whole panel fits Reddit's webview without scrolling.
    <div className="wheel-box relative mx-auto aspect-square">
      {/* The disc turns inside a round clip: its rotated square corners
          must never widen the page (a phone would scroll sideways). */}
      <div className="absolute inset-0 rounded-full overflow-hidden">
        <svg
          ref={disc}
          viewBox="0 0 200 200"
          className="w-full h-full will-change-transform"
          style={{ transform: `rotate(${rest}deg)` }}
          aria-hidden
        >
          <defs>
            <linearGradient id="rare-slice" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b57bff" />
              <stop offset="1" stopColor="#7af0ff" />
            </linearGradient>
            <linearGradient id="rare-slice-2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffc93d" />
              <stop offset="1" stopColor="#ff7fbf" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="99" fill="var(--color-tile-edge)" />
          {wheel.map((slice, i) => {
            const [x1, y1] = at(i * S - S / 2, 92);
            const [x2, y2] = at(i * S + S / 2, 92);
            const ink = sliceInk(slice);
            // Labels run along the radius, reading outwards to the rim.
            return (
              <g key={i}>
                <path
                  d={`M100 100L${x1} ${y1}A92 92 0 0 1 ${x2} ${y2}z`}
                  fill={sliceFill(slice, i)}
                  stroke="var(--color-tile-edge)"
                  strokeWidth="0.8"
                />
                <g transform={`rotate(${i * S - 90} 100 100)`}>
                  {slice.kind === 'rare' ? (
                    <>
                      {/* The character you'd win, upright to the rim, and its loan. */}
                      <SkinGlyph
                        skin={slice.skin}
                        x={168}
                        y={100}
                        size={22}
                        rotate={90}
                      />
                      <text
                        x="153"
                        y="100"
                        textAnchor="end"
                        dominantBaseline="central"
                        fontSize="8.5"
                        fontWeight="800"
                        fill={ink}
                      >
                        {slice.days === 1 ? '1 DAY' : '2 DAYS'}
                      </text>
                    </>
                  ) : (
                    <text
                      x="184"
                      y="100"
                      textAnchor="end"
                      dominantBaseline="central"
                      fontSize={slice.kind === 'empty' ? 8.5 : 14}
                      fontWeight="800"
                      fill={ink}
                      fontFamily={
                        slice.kind === 'empty'
                          ? undefined
                          : 'var(--font-display)'
                      }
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
            strokeWidth="2.5"
          />
          {/* Pegs between slices: they flick the pointer as they pass. */}
          {wheel.map((_, i) => {
            const [x, y] = at(i * S + S / 2, 93);
            return <circle key={i} cx={x} cy={y} r="2.4" fill="#fff3d6" />;
          })}
        </svg>
      </div>
      {/* The hub stays still while the wheel turns under it. */}
      <span className="absolute inset-0 m-auto w-[20%] h-[20%] rounded-full bg-background border-[3px] border-primary flex items-center justify-center shadow-[0_0_18px_rgba(0,0,0,0.6)]">
        <SkinIcon skin="lantern" className="w-3/5 h-3/5" />
      </span>
      {/* The pointer: a flapper hinged at its pin, pushed by each peg. */}
      <svg
        ref={pointer}
        viewBox="0 0 24 40"
        className="absolute left-1/2 top-[-5%] w-[9%] -ml-[4.5%] wheel-pointer"
        style={{ transformOrigin: '50% 17.5%' }}
        aria-hidden
      >
        <path
          d="M6 8.5C6 5 18 5 18 8.5L12.8 37.5a.8.8 0 0 1-1.6 0z"
          fill="var(--color-text)"
        />
        <circle cx="12" cy="7" r="5.2" fill="var(--color-primary)" />
        <circle cx="12" cy="7" r="2" fill="var(--color-background)" />
      </svg>
    </div>
  );
};

const Prize = ({ prize }: { prize: SpinPrize }) => {
  if (prize.kind === 'points')
    return (
      <p className="prize-pop text-center leading-tight">
        <b className="font-display text-4xl text-primary points-glow">
          +{prize.amount}
        </b>{' '}
        <span className="text-text-muted">points</span>
      </p>
    );
  if (prize.kind === 'empty')
    return (
      <p className="prize-pop text-center leading-tight">
        <b className="block font-display text-2xl">EMPTY</b>
        <span className="text-text-muted">The wheel spins again tomorrow.</span>
      </p>
    );
  return (
    <div className="prize-pop flex items-center gap-3">
      <span className="rare-glow w-16 h-16 shrink-0 rounded-full flex items-center justify-center">
        <SkinIcon skin={prize.skin} className="w-12 h-12" />
      </span>
      <span className="flex flex-col leading-tight">
        <b className="font-display text-xl">
          RARE: {rareName(prize.skin).toUpperCase()}
        </b>
        <span className="text-text-muted text-sm">
          Yours for {timeLeft(prize.until)}. Wearing it now.
        </span>
      </span>
    </div>
  );
};

/**
 * The daily spin: one free spin per day on a wheel that changes every day.
 * Points (all under 100), empty slices, and a 1-in-50 rare skin lent for a
 * day or two.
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
  const [rest, setRest] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [, tick] = useState(0);
  const disc = useRef<SVGSVGElement | null>(null);
  const pointer = useRef<SVGSVGElement | null>(null);
  const frame = useRef(0);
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
    // Already spun: rest the wheel on today's slice (or the top, if the
    // prize isn't on today's layout) and show the prize. A new day: reset.
    setRest(
      d.slice !== null && hasWheel(d) ? -d.slice * (360 / d.wheel.length) : 0
    );
    setRevealed(d.prize !== null);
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
      // Past midnight UTC: a new spin (and a new wheel) is waiting.
      const d = latest.current;
      if (d && !d.ready && !unshown.current && Date.now() >= d.nextAt)
        void refresh();
    }, 30_000);
    return () => {
      live = false;
      clearInterval(clock);
      cancelAnimationFrame(frame.current);
      // Closed mid-spin: the prize still counts, so tell the app now.
      if (unshown.current) report.current(unshown.current, true);
    };
  }, []);

  const reveal = (res: SpinResponse, angle: number) => {
    unshown.current = null;
    setRest(angle);
    setData(res);
    setSpinning(false);
    setRevealed(true);
    if (res.prize?.kind === 'empty') sfxEmpty();
    else sfxWin(res.prize?.kind === 'rare');
    report.current(res, true);
  };

  /**
   * Turn the wheel from `from` to `to` degrees, one frame at a time. The
   * pointer is a damped spring: a peg coming up to it pushes it aside, and
   * it snaps back (with a click) as the peg slips past.
   */
  const turn = (from: number, to: number, S: number, done: () => void) => {
    const contact = S * CONTACT;
    const t0 = performance.now();
    let last = t0;
    let lastTick = 0;
    let p = 0;
    let v = 0;
    let prevU = (((from + S / 2) % S) + S) % S;
    let finished = false;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / SPIN_MS);
      const a = from + (to - from) * spinCurve(t);
      if (disc.current) disc.current.style.transform = `rotate(${a}deg)`;
      // u: degrees since the last peg passed the pointer.
      const u = (((a + S / 2) % S) + S) % S;
      if (u < prevU && now - lastTick > 28) {
        sfxTick();
        lastTick = now;
      }
      prevU = u;
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      v += (-SPRING * p - DAMPING * v) * dt;
      p += v * dt;
      const gap = S - u;
      if (gap < contact) {
        const push = -MAX_FLICK * (1 - gap / contact);
        if (p > push) {
          p = push;
          v = 0;
        }
      }
      if (pointer.current) pointer.current.style.transform = `rotate(${p}deg)`;
      if (t >= 1 && !finished) {
        finished = true;
        done();
      }
      // After the wheel stops, let the pointer settle, then end the loop
      // (and never run longer than a second past the stop).
      const settling = Math.abs(p) > 0.05 || Math.abs(v) > 0.5;
      if (t < 1 || (settling && now - t0 < SPIN_MS + 1000))
        frame.current = requestAnimationFrame(step);
      else if (pointer.current) pointer.current.style.transform = '';
    };
    frame.current = requestAnimationFrame(step);
  };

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
    if (!hasWheel(res)) {
      // Paid, but nothing to turn: show the prize straight away.
      reveal(res, rest);
      return;
    }
    const S = 360 / res.wheel.length;
    const slice = res.slice ?? 0;
    // Land inside the slice, clear of the pegs' reach, after six full turns.
    const jitter = (Math.random() - 0.5) * 2 * S * LAND_JITTER;
    const target = (((-slice * S + jitter - rest) % 360) + 360) % 360;
    const to = rest + 6 * 360 + target;
    if (reduced) reveal(res, to);
    else turn(rest, to, S, () => reveal(res, to));
  };

  const wheel = hasWheel(data) ? data.wheel : [];
  // No wheel in the reply (a failed load, or a server older than this
  // page): say so, and never offer a spin onto a blank disc.
  const broken = failed || (data !== null && wheel.length === 0);

  return (
    <section className="flex flex-col items-center gap-3 w-full max-w-[460px] screen-in">
      <div className="w-full flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl">DAILY SPIN</h2>
        <GhostButton onClick={onClose} disabled={spinning}>
          ← Back
        </GhostButton>
      </div>
      <p className="text-text-muted text-sm -mt-2 self-start">
        One free spin a day. New wheel tomorrow.
      </p>
      {broken ? (
        <p className="text-text-muted text-center py-10">
          Couldn't load today's wheel. Reload to try again.
        </p>
      ) : (
        <Wheel wheel={wheel} rest={rest} disc={disc} pointer={pointer} />
      )}
      <div
        className="w-full min-h-20 flex flex-col items-center justify-center gap-1"
        aria-live="polite"
      >
        {revealed && data?.prize ? (
          <>
            <Prize prize={data.prize} />
            <p className="text-sm text-text-muted">
              Next spin in <b className="text-text">{timeLeft(data.nextAt)}</b>
            </p>
          </>
        ) : (
          data?.ready &&
          !broken && (
            <PrimaryButton onClick={() => void spin()} disabled={spinning}>
              {spinning ? 'Spinning…' : 'Spin'}
            </PrimaryButton>
          )
        )}
      </div>
      <p className="text-xs text-text-muted text-center">
        Up to 95 points. Characters: 1-day 1 in 50, 2-day 1 in 100.
      </p>
    </section>
  );
};
