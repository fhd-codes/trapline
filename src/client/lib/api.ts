import type {
  ApiError,
  Board,
  LeaderboardResponse,
  MoveResponse,
  Pos,
  RevealResponse,
  RunStartResponse,
  ShareResponse,
  TodayResponse,
  TrapResponse,
  MarkResponse,
  ShopResponse,
  SpinResponse,
  RunEndResponse,
  ItemId,
} from '../../shared/api';

export class ApiFailure extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const errorCode = (body: unknown): ApiError['error'] =>
  typeof body === 'object' &&
  body !== null &&
  'error' in body &&
  typeof body.error === 'string'
    ? body.error
    : 'network';

const call = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiFailure(res.status, errorCode(body));
  }
  // The one trusted boundary: response shapes are the shared contract in
  // src/shared/api.ts, produced by our own server (no runtime decoder).
  return body as T;
};

const post = <T>(path: string, body: unknown = {}) =>
  call<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  today: () => call<TodayResponse>('/api/today'),
  startRun: () => post<RunStartResponse>('/api/run/start'),
  move: (to: Pos) => post<MoveResponse>('/api/run/move', { to }),
  mark: (at: Pos) => post<MarkResponse>('/api/run/mark', { at }),
  endRun: () => post<RunEndResponse>('/api/run/end'),
  placeTrap: (x: number, y: number, name: string) =>
    post<TrapResponse>('/api/trap', { x, y, name }),
  tutorialDone: () => post<{ ok: true }>('/api/tutorial/done'),
  shop: () => call<ShopResponse>('/api/shop'),
  buy: (id: ItemId) => post<ShopResponse>('/api/shop/buy', { id }),
  equip: (id: ItemId) => post<ShopResponse>('/api/shop/equip', { id }),
  spinStatus: () => call<SpinResponse>('/api/spin'),
  spin: () => post<SpinResponse>('/api/spin'),
  reveal: (day: string) => call<RevealResponse>(`/api/reveal/${day}`),
  leaderboard: (board: Board) =>
    call<LeaderboardResponse>(`/api/leaderboard?board=${board}`),
  shareCatch: (message: string) =>
    post<ShareResponse>('/api/share-catch', message ? { message } : {}),
};

/** Short, fair, human copy for every error code the server can send. */
export const errorCopy = (err: unknown): string => {
  const code = err instanceof ApiFailure ? err.code : 'network';
  const map: Record<string, string> = {
    login_required: 'Log in to play.',
    already_played: 'Already ran today.',
    run_first: 'Run the board first.',
    trap_exists: 'Your trap is already set.',
    near_start: 'Too close to the start.',
    start: "That's the start tile.",
    exit: "That's the exit.",
    wall: "That's a wall.",
    not_adjacent: 'One step at a time.',
    marked: 'You marked that. Unmark first.',
    marks_full: 'Six marks max. Unmark one.',
    visited: 'Already stepped there.',
    not_enough_points: 'Not enough points yet.',
    owned: 'You already own that.',
    not_owned: 'Buy it first.',
    spin_only: 'Only the daily spin gives that one.',
    already_spun: 'Already spun today. Back tomorrow.',
    bad_item: 'That item is gone.',
    name_blocked: 'Pick a kinder name.',
    name_too_long: 'Name: 24 characters max.',
    no_pinned_prompt: 'Add a message to post.',
    comment_failed: "Couldn't post. Try again.",
    not_revealed_yet: 'Reveal opens tomorrow.',
    network: 'Connection hiccup. Try again.',
  };
  return map[code] ?? 'Something broke. Try again.';
};
