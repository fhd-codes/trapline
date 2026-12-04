import type {
  CaughtBy,
  LeaderboardResponse,
  MapView,
  MoveResponse,
  MyTrap,
  Pos,
  RevealResponse,
  RevealTrap,
  RunStartResponse,
  RunView,
  TodayResponse,
  TrapResponse,
} from '../../shared/api.ts';
import type { Store } from './store.ts';
import { K, catchesField, drawsField } from '../core/keys.ts';
import { generateMap, houseTrapTiles } from '../core/mapgen.ts';
import { key, samePos, type GameMap } from '../core/grid.ts';
import { danger, moveError, trapPlacementError } from '../core/rules.ts';
import {
  HOUSE_OWNER,
  sampleTraps,
  type PoolTrap,
  type SampledTrap,
} from '../core/sampling.ts';
import {
  nextStreak,
  runScore,
  trapperScore,
  type Streak,
} from '../core/scoring.ts';
import { cleanTrapName } from '../core/names.ts';
import { hashString, mulberry32 } from '../core/prng.ts';
import { isoWeek } from '../core/dates.ts';

/** A failed request: the route turns it into an HTTP status + ApiError body. */
export class GameError extends Error {
  readonly status: 400 | 401 | 403 | 404 | 409;
  readonly code: string;
  constructor(
    status: 400 | 401 | 403 | 404 | 409,
    code: string,
    detail?: string
  ) {
    super(detail ?? code);
    this.status = status;
    this.code = code;
  }
}

/** Stored per trap. Immutable after creation; stats live in trapStats. */
type TrapRecord = {
  owner: string;
  x: number;
  y: number;
  name: string;
  createdAt: number;
};

/** Stored per run. `traps` stays on the server, never sent while the run is active. */
type RunRecord = {
  status: RunView['status'];
  traps: SampledTrap[];
  path: Pos[];
  dangers: number[];
  score: number;
  killedById?: string;
};

export const LEADERBOARD_SIZE = 20;

const mapView = (m: GameMap): MapView => ({
  w: m.w,
  h: m.h,
  start: [m.start[0], m.start[1]],
  exit: [m.exit[0], m.exit[1]],
  walls: m.walls.map((p) => [p[0], p[1]]),
});

/** Trap names are user text: escape Reddit markdown before putting them in a comment. */
export const escapeMd = (s: string): string =>
  s.replace(/([\\`*_{}[\]()#+\-.!|>~^])/g, '\\$1');

const parse = <T>(raw: string | undefined): T | null =>
  raw ? (JSON.parse(raw) as T) : null;

export class GameService {
  private readonly store: Store;
  private readonly now: () => Date;

  constructor(store: Store, now: () => Date = () => new Date()) {
    this.store = store;
    this.now = now;
  }

  day(): string {
    return this.now().toISOString().slice(0, 10);
  }

  private requireUser(user: string | null): string {
    if (!user) throw new GameError(401, 'login_required');
    return user;
  }

  // ---------- reads ----------

  private async stats(
    day: string,
    trapId: string
  ): Promise<{ catches: number; draws: number }> {
    const [c, d] = await Promise.all([
      this.store.hGet(K.trapStats(day), catchesField(trapId)),
      this.store.hGet(K.trapStats(day), drawsField(trapId)),
    ]);
    return { catches: Number(c ?? 0), draws: Number(d ?? 0) };
  }

  private async trapRecord(
    day: string,
    trapId: string
  ): Promise<TrapRecord | null> {
    if (trapId.startsWith('house:')) {
      const [x, y] = trapId.slice(6).split(',').map(Number);
      return { owner: HOUSE_OWNER, x: x!, y: y!, name: '', createdAt: 0 };
    }
    return parse<TrapRecord>(await this.store.hGet(K.traps(day), trapId));
  }

  private async caughtBy(
    day: string,
    trapId: string
  ): Promise<CaughtBy | null> {
    const rec = await this.trapRecord(day, trapId);
    if (!rec) return null;
    const { catches } = await this.stats(day, trapId);
    return { x: rec.x, y: rec.y, owner: rec.owner, name: rec.name, catches };
  }

  private async runView(day: string, run: RunRecord): Promise<RunView> {
    const view: RunView = {
      status: run.status,
      path: run.path,
      dangers: run.dangers,
      score: run.score,
    };
    if (run.status === 'dead' && run.killedById) {
      const by = await this.caughtBy(day, run.killedById);
      if (by) view.killedBy = by;
    }
    return view;
  }

  private async myTrap(
    day: string,
    user: string,
    markSeen: boolean
  ): Promise<MyTrap | null> {
    const trapId = await this.store.hGet(K.trapByUser(day), user);
    if (!trapId) return null;
    const rec = await this.trapRecord(day, trapId);
    if (!rec) return null;
    const { catches, draws } = await this.stats(day, trapId);
    const seen = Number((await this.store.get(K.seen(day, user))) ?? 0);
    if (markSeen && catches !== seen)
      await this.store.set(K.seen(day, user), String(catches));
    return {
      x: rec.x,
      y: rec.y,
      name: rec.name,
      catches,
      draws,
      newSinceSeen: Math.max(0, catches - seen),
    };
  }

  async today(user: string | null): Promise<TodayResponse> {
    const day = this.day();
    const map = mapView(generateMap(day));
    const [runsRaw, trapCount] = await Promise.all([
      this.store.get(K.runs(day)),
      this.store.hLen(K.traps(day)),
    ]);
    const stats = { runs: Number(runsRaw ?? 0), traps: trapCount };
    if (!user) {
      return {
        day,
        map,
        user: null,
        stats,
        me: {
          played: false,
          run: null,
          trap: null,
          streak: 0,
          tutorialDone: false,
        },
      };
    }
    const [runRaw, streakRaw, tut] = await Promise.all([
      this.store.get(K.run(day, user)),
      this.store.get(K.streak(user)),
      this.store.get(K.tutorial(user)),
    ]);
    const run = parse<RunRecord>(runRaw);
    const streak = parse<Streak>(streakRaw);
    return {
      day,
      map,
      user,
      stats,
      me: {
        played: run !== null,
        run: run ? await this.runView(day, run) : null,
        trap: await this.myTrap(day, user, true),
        streak: streak ? streak.count : 0,
        tutorialDone: tut === '1',
      },
    };
  }

  // ---------- run ----------

  private async pool(day: string): Promise<PoolTrap[]> {
    const [traps, stats] = await Promise.all([
      this.store.hGetAll(K.traps(day)),
      this.store.hGetAll(K.trapStats(day)),
    ]);
    return Object.entries(traps).map(([id, raw]) => {
      const t = JSON.parse(raw) as TrapRecord;
      return {
        id,
        owner: t.owner,
        x: t.x,
        y: t.y,
        catches: Number(stats[catchesField(id)] ?? 0),
        draws: Number(stats[drawsField(id)] ?? 0),
      };
    });
  }

  async startRun(userIn: string | null): Promise<RunStartResponse> {
    const user = this.requireUser(userIn);
    const day = this.day();
    // Atomic claim: a second start (or a double tap) gets 409.
    if ((await this.store.hSetNX(K.runClaim(day), user, '1')) === 0) {
      // Claimed but no run stored = an earlier start crashed half-way: let them retry.
      if (await this.store.get(K.run(day, user)))
        throw new GameError(409, 'already_played');
    }
    const m = generateMap(day);
    const rng = mulberry32(hashString(`run:${day}:${user}`));
    const traps = sampleTraps(
      m,
      await this.pool(day),
      houseTrapTiles(m, day),
      user,
      rng
    );
    const trapSet = new Set(traps.map((t) => key([t.x, t.y])));
    const start: Pos = [m.start[0], m.start[1]];
    const run: RunRecord = {
      status: 'active',
      traps,
      path: [start],
      dangers: [danger(m, m.start, trapSet)],
      score: 0,
    };
    await this.store.set(K.run(day, user), JSON.stringify(run));

    // Side effects after the run exists.
    const draws = traps.map((t) =>
      t.house
        ? Promise.resolve()
        : this.bumpTrap(day, t.id, 'draw').then(() => undefined)
    );
    const prevStreak = parse<Streak>(await this.store.get(K.streak(user)));
    await Promise.all([
      ...draws,
      this.store.set(
        K.streak(user),
        JSON.stringify(nextStreak(prevStreak, day))
      ),
      this.store.hIncrBy(K.heat(day), key(m.start), 1),
      this.store.incrBy(K.runs(day), 1),
    ]);
    return { run: await this.runView(day, run) };
  }

  /** Increment a trap's catches or draws and keep the owner's weekly trapper score in step. */
  private async bumpTrap(
    day: string,
    trapId: string,
    what: 'catch' | 'draw'
  ): Promise<number> {
    const before = await this.stats(day, trapId);
    const field = what === 'catch' ? catchesField(trapId) : drawsField(trapId);
    const value = await this.store.hIncrBy(K.trapStats(day), field, 1);
    if (!trapId.startsWith('house:')) {
      const rec = await this.trapRecord(day, trapId);
      if (rec) {
        const after =
          what === 'catch'
            ? { ...before, catches: value }
            : { ...before, draws: value };
        const delta =
          trapperScore(after.catches, after.draws) -
          trapperScore(before.catches, before.draws);
        if (delta !== 0)
          await this.store.zIncrBy(K.lbTrapper(isoWeek(day)), rec.owner, delta);
      }
    }
    return value;
  }

  async move(userIn: string | null, to: unknown): Promise<MoveResponse> {
    const user = this.requireUser(userIn);
    if (
      !Array.isArray(to) ||
      to.length !== 2 ||
      typeof to[0] !== 'number' ||
      typeof to[1] !== 'number'
    ) {
      throw new GameError(400, 'bad_request', 'to must be [x, y]');
    }
    const target: Pos = [to[0], to[1]];
    const day = this.day();
    const run = parse<RunRecord>(await this.store.get(K.run(day, user)));
    if (!run) throw new GameError(404, 'no_run');
    if (run.status !== 'active') throw new GameError(409, 'run_over');

    const m = generateMap(day);
    const from = run.path[run.path.length - 1]!;
    const err = moveError(m, from, target);
    if (err) throw new GameError(400, err);

    const trapSet = new Set(run.traps.map((t) => key([t.x, t.y])));
    run.path.push(target);
    run.dangers.push(danger(m, target, trapSet));
    await this.store.hIncrBy(K.heat(day), key(target), 1);

    const hit = run.traps.find((t) => t.x === target[0] && t.y === target[1]);
    if (hit) {
      run.status = 'dead';
      run.killedById = hit.id;
      run.score = runScore(run.path, false);
      await this.store.set(K.run(day, user), JSON.stringify(run));
      await Promise.all([
        this.bumpTrap(day, hit.id, 'catch'),
        this.store.zIncrBy(K.lbRunner(isoWeek(day)), user, run.score),
      ]);
      const view = await this.runView(day, run);
      return { status: 'dead', trap: view.killedBy!, run: view };
    }
    if (samePos(target, m.exit)) {
      run.status = 'escaped';
      run.score = runScore(run.path, true);
      await this.store.set(K.run(day, user), JSON.stringify(run));
      await this.store.zIncrBy(K.lbRunner(isoWeek(day)), user, run.score);
      return {
        status: 'escaped',
        score: run.score,
        run: await this.runView(day, run),
      };
    }
    run.score = runScore(run.path, false);
    await this.store.set(K.run(day, user), JSON.stringify(run));
    return {
      status: 'alive',
      danger: run.dangers[run.dangers.length - 1]!,
      run: await this.runView(day, run),
    };
  }

  // ---------- trap ----------

  async placeTrap(userIn: string | null, body: unknown): Promise<TrapResponse> {
    const user = this.requireUser(userIn);
    const b = (body ?? {}) as { x?: unknown; y?: unknown; name?: unknown };
    if (typeof b.x !== 'number' || typeof b.y !== 'number') {
      throw new GameError(400, 'bad_request', 'x and y must be numbers');
    }
    if (b.name !== undefined && typeof b.name !== 'string') {
      throw new GameError(400, 'bad_request', 'name must be a string');
    }
    const day = this.day();
    const run = parse<RunRecord>(await this.store.get(K.run(day, user)));
    if (!run || run.status === 'active') throw new GameError(409, 'run_first');

    const m = generateMap(day);
    const placeErr = trapPlacementError(m, [b.x, b.y]);
    if (placeErr) throw new GameError(400, placeErr);
    const name = cleanTrapName(b.name ?? '');
    if (!name.ok) throw new GameError(400, `name_${name.reason}`);

    const trapId = `t:${user}`;
    if ((await this.store.hSetNX(K.trapByUser(day), user, trapId)) === 0) {
      throw new GameError(409, 'trap_exists');
    }
    const rec: TrapRecord = {
      owner: user,
      x: b.x,
      y: b.y,
      name: name.name,
      createdAt: this.now().getTime(),
    };
    await this.store.hSet(K.traps(day), { [trapId]: JSON.stringify(rec) });
    return { trapId };
  }

  async tutorialDone(userIn: string | null): Promise<void> {
    const user = this.requireUser(userIn);
    await this.store.set(K.tutorial(user), '1');
  }

  // ---------- reveal + leaderboards ----------

  async reveal(day: string): Promise<RevealResponse> {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      Number.isNaN(Date.parse(`${day}T00:00:00Z`))
    ) {
      throw new GameError(400, 'bad_day');
    }
    // Only finished days: today's traps stay hidden.
    if (day >= this.day()) throw new GameError(403, 'not_revealed_yet');
    const [traps, stats, heatRaw, runs] = await Promise.all([
      this.store.hGetAll(K.traps(day)),
      this.store.hGetAll(K.trapStats(day)),
      this.store.hGetAll(K.heat(day)),
      this.store.get(K.runs(day)),
    ]);
    const list: RevealTrap[] = Object.entries(traps).map(([id, raw]) => {
      const t = JSON.parse(raw) as TrapRecord;
      return {
        x: t.x,
        y: t.y,
        owner: t.owner,
        name: t.name,
        catches: Number(stats[catchesField(id)] ?? 0),
        draws: Number(stats[drawsField(id)] ?? 0),
      };
    });
    const top5 = [...list]
      .filter((t) => t.catches > 0)
      .sort((a, b) => b.catches - a.catches || a.draws - b.draws)
      .slice(0, 5);
    const heat = Object.fromEntries(
      Object.entries(heatRaw).map(([k, v]) => [k, Number(v)])
    );
    return {
      day,
      map: mapView(generateMap(day)),
      heat,
      traps: list,
      top3: top5.slice(0, 3),
      top5,
      runs: Number(runs ?? 0),
    };
  }

  async leaderboard(
    board: unknown,
    user: string | null
  ): Promise<LeaderboardResponse> {
    if (board !== 'runner' && board !== 'trapper')
      throw new GameError(400, 'bad_board');
    const week = isoWeek(this.day());
    const k = board === 'runner' ? K.lbRunner(week) : K.lbTrapper(week);
    const rows = await this.store.zRange(k, 0, LEADERBOARD_SIZE - 1, {
      by: 'rank',
      reverse: true,
    });
    const top = rows.map((r, i) => ({
      rank: i + 1,
      user: r.member,
      score: r.score,
    }));
    let me: LeaderboardResponse['me'] = null;
    if (user) {
      const [score, rank, card] = await Promise.all([
        this.store.zScore(k, user),
        this.store.zRank(k, user),
        this.store.zCard(k),
      ]);
      if (score !== undefined && rank !== undefined)
        me = { rank: card - rank, user, score };
    }
    return { board, week, top, me };
  }

  // ---------- share-catch ----------

  /** Text for a share-catch comment, or 400 if there's nothing to share. */
  async shareText(
    userIn: string | null,
    message: unknown
  ): Promise<{ text: string; topLevel: boolean }> {
    const user = this.requireUser(userIn);
    if (message !== undefined && typeof message !== 'string')
      throw new GameError(400, 'bad_request');
    const trap = await this.myTrap(this.day(), user, false);
    if (!trap) throw new GameError(400, 'no_trap');
    const msg = (message ?? '').trim().slice(0, 500);
    const line = trap.name
      ? `My trap "${escapeMd(trap.name)}" caught ${trap.catches} today.`
      : `My trap caught ${trap.catches} today.`;
    return msg
      ? { text: `${msg}\n\n${line}`, topLevel: true }
      : { text: line, topLevel: false };
  }
}
