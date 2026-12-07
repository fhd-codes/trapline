/** UTC day key, YYYY-MM-DD. */
export const dayKey = (d: Date = new Date()): string =>
  d.toISOString().slice(0, 10);

export const addDays = (day: string, n: number): string =>
  dayKey(new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000));

/** ISO-8601 week key, e.g. 2026-W49. */
export const isoWeek = (day: string): string => {
  const d = new Date(`${day}T00:00:00Z`);
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};
