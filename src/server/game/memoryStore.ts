import type { Store } from './store.ts';

/** In-memory Store for tests. Mirrors Redis semantics for the methods we use. */
export class MemoryStore implements Store {
  strings = new Map<string, string>();
  hashes = new Map<string, Map<string, string>>();
  zsets = new Map<string, Map<string, number>>();

  private h(key: string): Map<string, string> {
    let m = this.hashes.get(key);
    if (!m) this.hashes.set(key, (m = new Map()));
    return m;
  }
  private z(key: string): Map<string, number> {
    let m = this.zsets.get(key);
    if (!m) this.zsets.set(key, (m = new Map()));
    return m;
  }
  private sorted(key: string): { member: string; score: number }[] {
    return [...this.z(key)]
      .map(([member, score]) => ({ member, score }))
      .sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
  }

  async get(key: string) {
    return this.strings.get(key);
  }
  async set(key: string, value: string) {
    this.strings.set(key, value);
    return 'OK';
  }
  async del(...keys: string[]) {
    for (const k of keys) {
      this.strings.delete(k);
      this.hashes.delete(k);
      this.zsets.delete(k);
    }
  }
  async incrBy(key: string, value: number) {
    const n = Number(this.strings.get(key) ?? 0) + value;
    this.strings.set(key, String(n));
    return n;
  }
  async hGet(key: string, field: string) {
    return this.hashes.get(key)?.get(field);
  }
  async hSet(key: string, fv: Record<string, string>) {
    const m = this.h(key);
    let added = 0;
    for (const [f, v] of Object.entries(fv)) {
      if (!m.has(f)) added++;
      m.set(f, v);
    }
    return added;
  }
  async hSetNX(key: string, field: string, value: string) {
    const m = this.h(key);
    if (m.has(field)) return 0;
    m.set(field, value);
    return 1;
  }
  async hGetAll(key: string) {
    return Object.fromEntries(this.hashes.get(key) ?? []);
  }
  async hIncrBy(key: string, field: string, value: number) {
    const m = this.h(key);
    const n = Number(m.get(field) ?? 0) + value;
    m.set(field, String(n));
    return n;
  }
  async hLen(key: string) {
    return this.hashes.get(key)?.size ?? 0;
  }
  async zIncrBy(key: string, member: string, value: number) {
    const m = this.z(key);
    const n = (m.get(member) ?? 0) + value;
    m.set(member, n);
    return n;
  }
  async zScore(key: string, member: string) {
    return this.zsets.get(key)?.get(member);
  }
  async zRank(key: string, member: string) {
    const i = this.sorted(key).findIndex((e) => e.member === member);
    return i < 0 ? undefined : i;
  }
  async zCard(key: string) {
    return this.zsets.get(key)?.size ?? 0;
  }
  async zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: { by: 'score' | 'lex' | 'rank'; reverse?: boolean }
  ) {
    let all = this.sorted(key);
    if (options?.reverse) all = all.reverse();
    const s = Number(start);
    const e = Number(stop);
    return all.slice(s, e < 0 ? all.length + e + 1 : e + 1);
  }
}
