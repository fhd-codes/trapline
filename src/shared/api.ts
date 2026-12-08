/** Wire types shared by client and server. Positions are [x, y]. */
import type {
  ItemId,
  ItemKind,
  RareSkinId,
  SkinId,
  SpinSlice,
  TrapSoundId,
} from './skins';
export type {
  ItemId,
  ItemKind,
  RareSkinId,
  SkinId,
  SpinSlice,
  TrapSoundId,
} from './skins';
export type Pos = [number, number];

export type MapView = {
  w: number;
  h: number;
  start: Pos;
  exit: Pos;
  walls: Pos[];
};

/** `ended`: the player left mid-run (Shop or Spin); the run scores what it has. */
export type RunStatus = 'active' | 'dead' | 'escaped' | 'ended';

/** What the client may see of a run. Never includes unrevealed trap tiles. */
export type RunView = {
  status: RunStatus;
  path: Pos[];
  /** Danger number for every visited tile, same order as `path`. */
  dangers: number[];
  score: number;
  /** Your own marks (suspected traps). Private: never shown to anyone else. */
  marks: Pos[];
  /** Only once the run is over: how your marks scored. Hidden while active. */
  markResult?: MarkResult;
  /** Only once dead: the trap that caught you. */
  killedBy?: CaughtBy;
};

export type MarkResult = { right: number; placed: number; points: number };

export type MarkResponse = { marks: Pos[] };

export type CaughtBy = {
  x: number;
  y: number;
  owner: string;
  name: string;
  catches: number;
  /** The trap owner's equipped trap sound: plays when this trap catches you. */
  sound: TrapSoundId;
};

export type MyTrap = {
  x: number;
  y: number;
  name: string;
  catches: number;
  draws: number;
  newSinceSeen: number;
};

export type TodayResponse = {
  day: string;
  map: MapView;
  user: string | null;
  /** Today, everyone: shown on the splash. */
  stats: { runs: number; traps: number };
  me: {
    played: boolean;
    run: RunView | null;
    trap: MyTrap | null;
    streak: number;
    tutorialDone: boolean;
    /** Equipped token skin. */
    skin: SkinId;
    /** Spendable points: every finished run's score. Spending never touches the leaderboards. */
    points: number;
    /** Today's daily spin hasn't been used yet. */
    spinReady: boolean;
  };
};

export type RunStartResponse = { run: RunView };
export type RunEndResponse = { run: RunView };

export type MoveResponse =
  | { status: 'alive'; danger: number; run: RunView }
  | { status: 'dead'; trap: CaughtBy; run: RunView }
  | { status: 'escaped'; score: number; run: RunView };

/** Share-catch message limit, enforced by the input and the server. */
export const SHARE_MESSAGE_MAX = 200;

export type TrapRequest = { x: number; y: number; name?: string };
export type TrapResponse = { trapId: string };

export type RevealTrap = {
  x: number;
  y: number;
  owner: string;
  name: string;
  catches: number;
  draws: number;
};
export type RevealResponse = {
  day: string;
  map: MapView;
  /** "x,y" → steps on that tile. */
  heat: Record<string, number>;
  traps: RevealTrap[];
  top3: RevealTrap[];
  top5: RevealTrap[];
  runs: number;
};

export type Board = 'runner' | 'trapper';
export type LeaderboardRow = {
  rank: number;
  user: string;
  score: number;
  skin: SkinId;
};
export type LeaderboardResponse = {
  board: Board;
  week: string;
  top: LeaderboardRow[];
  me: LeaderboardRow | null;
};

export type ShareRequest = { message?: string };
export type ShareResponse = {
  commentId: string;
  placement: 'reply' | 'top-level';
};

export type ShopItem = {
  id: ItemId;
  kind: ItemKind;
  name: string;
  price: number;
  owned: boolean;
  /** Spin-only skin: never for sale. */
  rare?: boolean;
  /** Rare skins: when your loan of it ends (ms). Only while it's active. */
  until?: number;
};
export type ShopResponse = {
  points: number;
  equipped: SkinId;
  equippedSound: TrapSoundId;
  items: ShopItem[];
};

export type SpinPrize =
  | { kind: 'points'; amount: number }
  | { kind: 'empty' }
  | { kind: 'rare'; skin: RareSkinId; until: number };

export type SpinResponse = {
  /** True if today's spin is still unused. */
  ready: boolean;
  /** Today's wheel, clockwise from the top. A new layout every UTC day. */
  wheel: SpinSlice[];
  /** Today's result once spun: the wheel slice and what it gave. */
  slice: number | null;
  prize: SpinPrize | null;
  /** When the next spin unlocks (ms, next UTC midnight). */
  nextAt: number;
  points: number;
};

export type ApiError = { error: string; detail?: string };

export type HealthResponse = { ok: true; postId: string | null };
