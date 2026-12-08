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
  MarkResponse,
  ShopResponse,
  SkinId,
  SpinPrize,
  SpinResponse,
  SpinSlice,
} from '../../shared/api.ts';
import { SHARE_MESSAGE_MAX } from '../../shared/api.ts';
import {
  DAY_MS,
  DEFAULT_SKIN,
  DEFAULT_TRAP_SOUND,
  isItemId,
  isRareSkinId,
  pickSlice,
  RARE_SKINS,
  isSkinId,
  isTrapSoundId,
  itemKind,
  itemPrice,
  SKINS,
  TRAP_SOUNDS,
  type TrapSoundId,
} from '../../shared/skins.ts';
import type { Store } from './store.ts';
import {
  decode,
  decodeOne,
  isObj,
  isRunRecord,
  isSpinRecord,
  isStreak,
  isTrapRecord,
  type RunRecord,
  type TrapRecord,
} from './records.ts';
import { K, catchesField, drawsField } from '../core/keys.ts';
import { generateMap, houseTrapTiles } from '../core/mapgen.ts';
import { key, samePos, type GameMap } from '../core/grid.ts';
import {
  danger,
  MARKS_MAX,
  markError,
  moveError,
  trapPlacementError,
} from '../core/rules.ts';
import {
  HOUSE_OWNER,
  HOUSE_PREFIX,
  sampleTraps,
  type PoolTrap,
} from '../core/sampling.ts';
import {
  markScore,
  nextStreak,
  runScore,
  trapperScore,
} from '../core/scoring.ts';
import { cleanTrapName } from '../core/names.ts';
import { hashString, mulberry32 } from '../core/prng.ts';
import { isoWeek } from '../core/dates.ts';
import { dailyWheel } from '../core/wheel.ts';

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

/** House traps have no stored record: their id (`house:x,y`) is the record. */
const houseRecord = (trapId: string): TrapRecord => {
  const [x = -1, y = -1] = trapId
    .slice(HOUSE_PREFIX.length)
    .split(',')
    .map(Number);
  return { owner: HOUSE_OWNER, x, y, name: '', createdAt: 0 };
};

export const LEADERBOARD_SIZE = 20;
/** A claim with no stored run older than this is a crashed start, not one in flight. */
export const STALE_CLAIM_MS = 30_000;

const mapView = (m: GameMap): MapView => ({
  w: m.w,
  h: m.h,
  start: [m.start[0], m.start[1]],
  exit: [m.exit[0], m.exit[1]],
  walls: m.walls.map((p) => [p[0], p[1]]),
});

/**
 * Where a stored spin sits on today's wheel. A record made under an older
 * wheel layout (its index no longer shows that prize) is matched by prize
 * instead; null if today's wheel has no such slice.
 */
export const sliceFor = (
  wheel: readonly SpinSlice[],
  rec: { slice: number; prize: SpinPrize }
): number | null => {
  const p = rec.prize;
  const same = (s: SpinSlice | undefined) =>
    !!s &&
    (s.kind === 'empty'
      ? p.kind === 'empty'
      : s.kind === 'points'
        ? p.kind === 'points' && s.amount === p.amount
        : p.kind === 'rare' && s.skin === p.skin);
  if (same(wheel[rec.slice])) return rec.slice;
  const i = wheel.findIndex(same);
  return i < 0 ? null : i;
};

/** Trap names are user text: escape Reddit markdown before putting them in a comment. */
export const escapeMd = (s: string): string =>
  s.replace(/([\\`*_{}[\]()#+\-.!|>~^])/g, '\\$1');

export class GameService {
  private readonly store: Store;
  private readonly now: () => Date;
  private readonly newSeed: () => string;
  private readonly rand: () => number;

  constructor(
    store: Store,
    now: () => Date = () => new Date(),
    newSeed: () => string = () => crypto.randomUUID(),
    rand: () => number = Math.random
  ) {
    this.store = store;
    this.now = now;
    this.newSeed = newSeed;
    this.rand = rand;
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
    if (trapId.startsWith(HOUSE_PREFIX)) return houseRecord(trapId);
    return decode(await this.store.hGet(K.traps(day), trapId), isTrapRecord);
  }

  private async caughtBy(
    day: string,
    trapId: string
  ): Promise<CaughtBy | null> {
    const rec = await this.trapRecord(day, trapId);
    if (!rec) return null;
    const { catches } = await this.stats(day, trapId);
    const sound = trapId.startsWith(HOUSE_PREFIX)
      ? DEFAULT_TRAP_SOUND
      : await this.soundOf(rec.owner);
    return {
      x: rec.x,
      y: rec.y,
      owner: rec.owner,
      name: rec.name,
      catches,
      sound,
    };
  }

  private async runView(day: string, run: RunRecord): Promise<RunView> {
    const view: RunView = {
      status: run.status,
      path: run.path,
      dangers: run.dangers,
      score: run.score,
      marks: run.marks ?? [],
    };
    // Mark results only after the run: during it they would leak trap tiles.
    // An ended run (left early) isn't paid for marks, so it shows none.
    if (run.status === 'dead' || run.status === 'escaped')
      view.markResult = markScore(run.marks ?? [], run.traps);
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
          skin: DEFAULT_SKIN,
          points: 0,
          spinReady: false,
        },
      };
    }
    const [runRaw, streakRaw, tut] = await Promise.all([
      this.store.get(K.run(day, user)),
      this.store.get(K.streak(user)),
      this.store.get(K.tutorial(user)),
    ]);
    const run = decode(runRaw, isRunRecord);
    const streak = decode(streakRaw, isStreak);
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
        skin: await this.skinOf(user),
        points: await this.points(user),
        spinReady: !(await this.store.hGet(K.spin(day), user)),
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
      const t = decodeOne(raw, isTrapRecord);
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

  /**
   * The day's secret seed for house traps. Random and kept server-side, so
   * nobody can compute today's house traps from the (public) code and map.
   */
  private async houseSeed(day: string): Promise<string> {
    await this.store.hSetNX(K.houseSeed(), day, this.newSeed());
    return (await this.store.hGet(K.houseSeed(), day)) ?? this.newSeed();
  }

  async startRun(userIn: string | null): Promise<RunStartResponse> {
    const user = this.requireUser(userIn);
    const day = this.day();
    const nowMs = this.now().getTime();
    // Atomic claim: a second start (or a double tap) gets 409.
    if ((await this.store.hSetNX(K.runClaim(day), user, String(nowMs))) === 0) {
      if (await this.store.get(K.run(day, user)))
        throw new GameError(409, 'already_played');
      // Claimed but no run stored: either a start is still in flight (double
      // tap) or one crashed half-way. Only a stale claim may be retried, and
      // only once per claim (a second atomic hSetNX), so two racing retries
      // can't both sample a run.
      const claimedAt = Number(
        (await this.store.hGet(K.runClaim(day), user)) ?? 0
      );
      if (
        nowMs - claimedAt < STALE_CLAIM_MS ||
        (await this.store.hSetNX(
          K.runClaim(day),
          `${user}:retry:${claimedAt}`,
          String(nowMs)
        )) === 0
      )
        throw new GameError(409, 'already_played');
    }
    const m = generateMap(day);
    const rng = mulberry32(hashString(`run:${day}:${user}`));
    const traps = sampleTraps(
      m,
      await this.pool(day),
      houseTrapTiles(m, await this.houseSeed(day)),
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
    const draws = traps.map((t) => this.bumpTrap(day, t.id, 'draw'));
    const prevStreak = decode(await this.store.get(K.streak(user)), isStreak);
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
    if (!trapId.startsWith(HOUSE_PREFIX)) {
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
    const run = decode(await this.store.get(K.run(day, user)), isRunRecord);
    if (!run) throw new GameError(404, 'no_run');
    if (run.status !== 'active') throw new GameError(409, 'run_over');

    const m = generateMap(day);
    const from = run.path[run.path.length - 1]!;
    const err = moveError(m, from, target);
    if (err) throw new GameError(400, err);
    // You can't walk onto a tile you marked as a trap: unmark it first.
    if ((run.marks ?? []).some((p) => samePos(p, target)))
      throw new GameError(400, 'marked');

    const trapSet = new Set(run.traps.map((t) => key([t.x, t.y])));
    const hit = run.traps.find((t) => t.x === target[0] && t.y === target[1]);
    // A finishing step must win the settle, or a racing end-run already did.
    if (
      (hit || samePos(target, m.exit)) &&
      !(await this.settle(day, user, hit ? 'dead' : 'escaped'))
    )
      throw new GameError(409, 'run_over');
    run.path.push(target);
    run.dangers.push(danger(m, target, trapSet));
    await this.store.hIncrBy(K.heat(day), key(target), 1);

    if (hit) {
      run.status = 'dead';
      run.killedById = hit.id;
      run.score =
        runScore(run.path, false) +
        markScore(run.marks ?? [], run.traps).points;
      await this.store.set(K.run(day, user), JSON.stringify(run));
      await Promise.all([
        this.bumpTrap(day, hit.id, 'catch'),
        this.store.zIncrBy(K.lbRunner(isoWeek(day)), user, run.score),
        this.store.hIncrBy(K.wallet(), user, run.score),
      ]);
      const view = await this.runView(day, run);
      return { status: 'dead', trap: view.killedBy!, run: view };
    }
    if (samePos(target, m.exit)) {
      run.status = 'escaped';
      run.score =
        runScore(run.path, true) + markScore(run.marks ?? [], run.traps).points;
      await this.store.set(K.run(day, user), JSON.stringify(run));
      await Promise.all([
        this.store.zIncrBy(K.lbRunner(isoWeek(day)), user, run.score),
        this.store.hIncrBy(K.wallet(), user, run.score),
      ]);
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

  /**
   * Toggle a mark on a tile you suspect hides a trap. Marks are private and
   * only scored when the run ends; the response never says if a mark is right.
   */
  async mark(userIn: string | null, at: unknown): Promise<MarkResponse> {
    const user = this.requireUser(userIn);
    if (
      !Array.isArray(at) ||
      at.length !== 2 ||
      typeof at[0] !== 'number' ||
      typeof at[1] !== 'number'
    ) {
      throw new GameError(400, 'bad_request', 'at must be [x, y]');
    }
    const tile: Pos = [at[0], at[1]];
    const day = this.day();
    const run = decode(await this.store.get(K.run(day, user)), isRunRecord);
    if (!run) throw new GameError(404, 'no_run');
    if (run.status !== 'active') throw new GameError(409, 'run_over');
    const marks = run.marks ?? [];
    const i = marks.findIndex((p) => samePos(p, tile));
    if (i >= 0) marks.splice(i, 1);
    else {
      const err = markError(generateMap(day), tile, run.path);
      if (err) throw new GameError(400, err);
      if (marks.length >= MARKS_MAX) throw new GameError(400, 'marks_full');
      marks.push(tile);
    }
    run.marks = marks;
    await this.store.set(K.run(day, user), JSON.stringify(run));
    return { marks };
  }

  // ---------- trap ----------

  async placeTrap(userIn: string | null, body: unknown): Promise<TrapResponse> {
    const user = this.requireUser(userIn);
    const b = isObj(body) ? body : {};
    if (typeof b.x !== 'number' || typeof b.y !== 'number') {
      throw new GameError(400, 'bad_request', 'x and y must be numbers');
    }
    if (b.name !== undefined && typeof b.name !== 'string') {
      throw new GameError(400, 'bad_request', 'name must be a string');
    }
    const day = this.day();
    const run = decode(await this.store.get(K.run(day, user)), isRunRecord);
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
    const withStats = (id: string, t: TrapRecord): RevealTrap => ({
      x: t.x,
      y: t.y,
      owner: t.owner,
      name: t.name,
      catches: Number(stats[catchesField(id)] ?? 0),
      draws: Number(stats[drawsField(id)] ?? 0),
    });
    const playerTraps = Object.entries(traps).map(([id, raw]) =>
      withStats(id, decodeOne(raw, isTrapRecord))
    );
    // House traps have no record, only stats (`house:x,y:d` / `:c`).
    const houseIds = new Set(
      Object.keys(stats)
        .filter((f) => f.startsWith(HOUSE_PREFIX))
        .map((f) => f.slice(0, f.lastIndexOf(':')))
    );
    const houseTraps = [...houseIds].map((id) =>
      withStats(id, houseRecord(id))
    );
    const list = [...playerTraps, ...houseTraps];
    // Top 5 is a shout-out to players, so the Dungeon stays out of it.
    const top5 = [...playerTraps]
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
    const top = await Promise.all(
      rows.map(async (r, i) => ({
        rank: i + 1,
        user: r.member,
        score: r.score,
        skin: await this.skinOf(r.member),
      }))
    );
    let me: LeaderboardResponse['me'] = null;
    if (user) {
      const [score, rank, card] = await Promise.all([
        this.store.zScore(k, user),
        this.store.zRank(k, user),
        this.store.zCard(k),
      ]);
      if (score !== undefined && rank !== undefined)
        me = { rank: card - rank, user, score, skin: await this.skinOf(user) };
    }
    return { board, week, top, me };
  }

  // ---------- shop ----------

  private async points(user: string | null): Promise<number> {
    if (!user) return 0;
    return Number((await this.store.hGet(K.wallet(), user)) ?? 0);
  }

  private async skinOf(user: string | null): Promise<SkinId> {
    if (!user) return DEFAULT_SKIN;
    const s = await this.store.hGet(K.equipped(), user);
    if (!isSkinId(s)) return DEFAULT_SKIN;
    // A rare skin is a loan: once it ends, you're back in the lantern.
    if (isRareSkinId(s) && (await this.loanEnd(user, s)) <= this.nowMs())
      return DEFAULT_SKIN;
    return s;
  }

  private nowMs(): number {
    return this.now().getTime();
  }

  /** When the user's loan of a rare skin ends (ms); 0 if they never had it. */
  private async loanEnd(user: string, id: string): Promise<number> {
    return Number((await this.store.hGet(K.rentals(user), id)) ?? 0);
  }

  private async soundOf(user: string): Promise<TrapSoundId> {
    const s = await this.store.hGet(K.trapSound(), user);
    return isTrapSoundId(s) ? s : DEFAULT_TRAP_SOUND;
  }

  async shop(userIn: string | null): Promise<ShopResponse> {
    const user = this.requireUser(userIn);
    const [owned, points, equipped, equippedSound, loans] = await Promise.all([
      this.store.hGetAll(K.owned(user)),
      this.points(user),
      this.skinOf(user),
      this.soundOf(user),
      this.store.hGetAll(K.rentals(user)),
    ]);
    const now = this.nowMs();
    const rare = RARE_SKINS.map((s) => {
      const until = Number(loans[s.id] ?? 0);
      const active = until > now;
      return {
        id: s.id,
        kind: 'skin' as const,
        name: s.name,
        price: 0,
        owned: active,
        rare: true,
        ...(active ? { until } : {}),
      };
    });
    const item =
      (kind: 'skin' | 'sound') =>
      (s: { id: SkinId | TrapSoundId; name: string; price: number }) => ({
        id: s.id,
        kind,
        name: s.name,
        price: s.price,
        owned: s.price === 0 || s.id in owned,
      });
    return {
      points,
      equipped,
      equippedSound,
      items: [
        ...SKINS.map(item('skin')),
        ...rare,
        ...TRAP_SOUNDS.map(item('sound')),
      ],
    };
  }

  private async wear(user: string, id: SkinId | TrapSoundId): Promise<void> {
    if (itemKind(id) === 'skin')
      await this.store.hSet(K.equipped(), { [user]: id });
    else await this.store.hSet(K.trapSound(), { [user]: id });
  }

  /**
   * Claim the right to finish (and pay) today's run. Exactly one request
   * wins: a trap, the exit, or leaving early; any other racing one loses.
   */
  private async settle(
    day: string,
    user: string,
    how: 'dead' | 'escaped' | 'ended'
  ): Promise<boolean> {
    return (await this.store.hSetNX(K.settled(day), user, how)) === 1;
  }

  /**
   * End a live run early: the player left it (to open the Shop or the daily
   * spin). It banks the tiles walked only: no escape bonus and no mark
   * points, so walking out never beats being caught, and no trap gets
   * credit. One run a day still holds: it's over.
   */
  async endRun(userIn: string | null): Promise<RunView> {
    const user = this.requireUser(userIn);
    const day = this.day();
    const run = decode(await this.store.get(K.run(day, user)), isRunRecord);
    if (!run) throw new GameError(404, 'no_run');
    if (run.status !== 'active') throw new GameError(409, 'run_over');
    if (!(await this.settle(day, user, 'ended')))
      throw new GameError(409, 'run_over');
    run.status = 'ended';
    run.score = runScore(run.path, false);
    await this.store.set(K.run(day, user), JSON.stringify(run));
    await Promise.all([
      this.store.zIncrBy(K.lbRunner(isoWeek(day)), user, run.score),
      this.store.hIncrBy(K.wallet(), user, run.score),
    ]);
    return this.runView(day, run);
  }

  /**
   * Buy a skin with points. Points come off first (an atomic decrement), so
   * two quick taps can never spend the same points twice; any failure after
   * that refunds them.
   */
  async buySkin(userIn: string | null, id: unknown): Promise<ShopResponse> {
    const user = this.requireUser(userIn);
    if (!isItemId(id)) throw new GameError(400, 'bad_item');
    if (isRareSkinId(id)) throw new GameError(400, 'spin_only');
    const price = itemPrice(id);
    if (price === 0 || (await this.store.hGet(K.owned(user), id)))
      throw new GameError(409, 'owned');
    const left = await this.store.hIncrBy(K.wallet(), user, -price);
    if (left < 0) {
      await this.store.hIncrBy(K.wallet(), user, price);
      throw new GameError(400, 'not_enough_points');
    }
    const now = String(this.now().getTime());
    if ((await this.store.hSetNX(K.owned(user), id, now)) === 0) {
      await this.store.hIncrBy(K.wallet(), user, price);
      throw new GameError(409, 'owned');
    }
    // Use it straight away.
    await this.wear(user, id);
    return this.shop(user);
  }

  async equipSkin(userIn: string | null, id: unknown): Promise<ShopResponse> {
    const user = this.requireUser(userIn);
    if (!isItemId(id)) throw new GameError(400, 'bad_item');
    if (isRareSkinId(id)) {
      if ((await this.loanEnd(user, id)) <= this.nowMs())
        throw new GameError(409, 'not_owned');
    } else if (itemPrice(id) > 0 && !(await this.store.hGet(K.owned(user), id)))
      throw new GameError(409, 'not_owned');
    await this.wear(user, id);
    return this.shop(user);
  }

  // ---------- daily spin ----------

  async spinStatus(userIn: string | null): Promise<SpinResponse> {
    return this.spinStatusFor(this.requireUser(userIn), this.day());
  }

  /**
   * One day's spin state. Takes the day explicitly so a spin made a moment
   * before midnight answers for the day it was made on.
   */
  private async spinStatusFor(
    user: string,
    day: string
  ): Promise<SpinResponse> {
    const raw = await this.store.hGet(K.spin(day), user);
    const rec = decode(raw, isSpinRecord);
    const wheel = dailyWheel(day).map((w) => w.slice);
    return {
      ready: !raw,
      wheel,
      slice: rec ? sliceFor(wheel, rec) : null,
      prize: rec?.prize ?? null,
      nextAt: Date.parse(`${day}T00:00:00Z`) + DAY_MS,
      points: await this.points(user),
    };
  }

  /**
   * One spin per user per UTC day. The result is decided here, claimed with
   * hSetNX (so a double tap can't spin twice), then paid out. A rare skin is
   * lent for one or two days and worn straight away.
   */
  async spin(userIn: string | null): Promise<SpinResponse> {
    const user = this.requireUser(userIn);
    const day = this.day();
    const wheel = dailyWheel(day);
    const slice = pickSlice(
      wheel.map((w) => w.weight),
      this.rand()
    );
    const s = wheel[slice]!.slice;
    let prize: SpinPrize;
    if (s.kind === 'rare') {
      // The slice names the character and the loan: what you see is what you win.
      const from = Math.max(this.nowMs(), await this.loanEnd(user, s.skin));
      prize = { kind: 'rare', skin: s.skin, until: from + s.days * DAY_MS };
    } else prize = s;
    const rec = JSON.stringify({ slice, prize });
    if ((await this.store.hSetNX(K.spin(day), user, rec)) === 0)
      throw new GameError(409, 'already_spun');
    if (prize.kind === 'points')
      await this.store.hIncrBy(K.wallet(), user, prize.amount);
    if (prize.kind === 'rare') {
      await this.store.hSet(K.rentals(user), {
        [prize.skin]: String(prize.until),
      });
      await this.store.hSet(K.equipped(), { [user]: prize.skin });
    }
    return this.spinStatusFor(user, day);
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
    const msg = (message ?? '').trim().slice(0, SHARE_MESSAGE_MAX);
    const line = trap.name
      ? `My trap "${escapeMd(trap.name)}" caught ${trap.catches} today.`
      : `My trap caught ${trap.catches} today.`;
    return msg
      ? { text: `${msg}\n\n${line}`, topLevel: true }
      : { text: line, topLevel: false };
  }
}
