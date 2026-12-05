import { useEffect, useState } from 'react';

export const useReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(
    () =>
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
};

/** Counts from 0 to `to` in 600ms (DESIGN.md), instantly with reduced motion. */
export const useCountUp = (to: number): number => {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  const animate = !reduced && to > 0;
  useEffect(() => {
    if (!animate) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const f = Math.min(1, (t - t0) / 600);
      setN(Math.round(to * (1 - Math.pow(1 - f, 3))));
      if (f < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, animate]);
  return animate ? n : to;
};

/** "5h 12m" until the next UTC midnight. */
export const useNextBoard = (): string => {
  const calc = () => {
    const now = new Date();
    const next = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1
    );
    const mins = Math.max(0, Math.ceil((next - now.getTime()) / 60000));
    const h = Math.floor(mins / 60);
    return h > 0 ? `${h}h ${mins % 60}m` : `${mins}m`;
  };
  const [s, setS] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setS(calc()), 30_000);
    return () => clearInterval(id);
  }, []);
  return s;
};

/** Types `text` on, one char per 35ms; instant with reduced motion. */
export const useTypeOn = (text: string, startAfterMs = 0): string => {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduced) return;
    let i = 0;
    let id: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      setN(0);
      id = setInterval(() => {
        i++;
        setN(i);
        if (i >= text.length && id) clearInterval(id);
      }, 35);
    }, startAfterMs);
    return () => {
      clearTimeout(start);
      if (id) clearInterval(id);
    };
  }, [text, startAfterMs, reduced]);
  return reduced ? text : text.slice(0, n);
};
