/** "1d 4h", "5h 12m", "3m": time left until `ms`. */
export const timeLeft = (ms: number, now = Date.now()): string => {
  const m = Math.max(0, Math.ceil((ms - now) / 60_000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  if (d) return h ? `${d}d ${h}h` : `${d}d`;
  if (h) return `${h}h ${m % 60}m`;
  return `${m}m`;
};
