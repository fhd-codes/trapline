export type Pos = readonly [number, number];

export type GameMap = {
  w: number;
  h: number;
  start: Pos;
  exit: Pos;
  walls: Pos[];
  /** 'gen' = procedural, 'safety' = hand-made fallback. */
  source: 'gen' | 'safety';
};

export const key = (p: Pos): string => `${p[0]},${p[1]}`;
export const samePos = (a: Pos, b: Pos): boolean =>
  a[0] === b[0] && a[1] === b[1];
export const chebyshev = (a: Pos, b: Pos): number =>
  Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export const inBounds = (m: GameMap, p: Pos): boolean =>
  p[0] >= 0 && p[1] >= 0 && p[0] < m.w && p[1] < m.h;

export const neighbours8 = (m: GameMap, p: Pos): Pos[] => {
  const out: Pos[] = [];
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      if (dx === 0 && dy === 0) continue;
      const n: Pos = [p[0] + dx, p[1] + dy];
      if (inBounds(m, n)) out.push(n);
    }
  return out;
};

export const wallSet = (m: GameMap): Set<string> => new Set(m.walls.map(key));

/**
 * BFS shortest path (8-neighbour) from start to exit avoiding walls and `blocked`.
 * Returns the path including both ends, or null when unreachable.
 */
export const shortestPath = (
  m: GameMap,
  blocked: ReadonlySet<string> = new Set()
): Pos[] | null => {
  const walls = wallSet(m);
  const startK = key(m.start);
  const exitK = key(m.exit);
  const prev = new Map<string, Pos | null>([[startK, null]]);
  const queue: Pos[] = [m.start];
  while (queue.length) {
    const cur = queue.shift()!;
    if (key(cur) === exitK) {
      const path: Pos[] = [];
      let p: Pos | null = cur;
      while (p) {
        path.unshift(p);
        p = prev.get(key(p)) ?? null;
      }
      return path;
    }
    for (const n of neighbours8(m, cur)) {
      const k = key(n);
      if (prev.has(k) || walls.has(k) || blocked.has(k)) continue;
      prev.set(k, cur);
      queue.push(n);
    }
  }
  return null;
};

export const pathExists = (
  m: GameMap,
  blocked: ReadonlySet<string> = new Set()
): boolean => shortestPath(m, blocked) !== null;
