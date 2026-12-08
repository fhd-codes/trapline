import { Hono, type Context } from 'hono';
import type {
  ApiError,
  HealthResponse,
  LeaderboardResponse,
  MoveResponse,
  RevealResponse,
  RunStartResponse,
  ShareResponse,
  TodayResponse,
  TrapResponse,
  MarkResponse,
  ShopResponse,
  SpinResponse,
  RunEndResponse,
} from '../../shared/api.ts';
import { GameError, GameService } from './service.ts';
import type { Store } from './store.ts';
import { K } from '../core/keys.ts';
import { isObj } from './records.ts';

/** Everything the API needs from the platform. Real Devvit in prod, fakes in tests. */
export type ApiDeps = {
  store: Store;
  currentUser: () => Promise<string | null>;
  postId: () => string | null;
  /** Post a comment as the logged-in user (runAs: 'USER'). Returns the comment id. */
  commentAsUser: (parentId: string, text: string) => Promise<string>;
  now?: () => Date;
  /** Randomness for the daily spin. Fixed in tests. */
  rand?: () => number;
};

const readJson = async (c: Context): Promise<unknown> => {
  try {
    return await c.req.json();
  } catch {
    return {};
  }
};

export const createApi = (deps: ApiDeps): Hono => {
  const api = new Hono();
  const game = new GameService(deps.store, deps.now, undefined, deps.rand);

  api.onError((err, c) => {
    if (err instanceof GameError) {
      return c.json<ApiError>(
        { error: err.code, detail: err.message },
        err.status
      );
    }
    console.error('[api] unhandled', err);
    return c.json<ApiError>({ error: 'internal' }, 500);
  });

  api.get('/health', (c) =>
    c.json<HealthResponse>({ ok: true, postId: deps.postId() })
  );

  api.get('/today', async (c) =>
    c.json<TodayResponse>(await game.today(await deps.currentUser()))
  );

  api.post('/run/start', async (c) =>
    c.json<RunStartResponse>(await game.startRun(await deps.currentUser()))
  );

  api.post('/run/move', async (c) => {
    const body = await readJson(c);
    return c.json<MoveResponse>(
      await game.move(await deps.currentUser(), isObj(body) ? body.to : null)
    );
  });

  api.post('/run/end', async (c) =>
    c.json<RunEndResponse>({
      run: await game.endRun(await deps.currentUser()),
    })
  );

  api.post('/run/mark', async (c) => {
    const body = await readJson(c);
    return c.json<MarkResponse>(
      await game.mark(await deps.currentUser(), isObj(body) ? body.at : null)
    );
  });

  api.get('/shop', async (c) =>
    c.json<ShopResponse>(await game.shop(await deps.currentUser()))
  );

  api.post('/shop/buy', async (c) => {
    const body = await readJson(c);
    return c.json<ShopResponse>(
      await game.buySkin(await deps.currentUser(), isObj(body) ? body.id : null)
    );
  });

  api.post('/shop/equip', async (c) => {
    const body = await readJson(c);
    return c.json<ShopResponse>(
      await game.equipSkin(
        await deps.currentUser(),
        isObj(body) ? body.id : null
      )
    );
  });

  api.get('/spin', async (c) =>
    c.json<SpinResponse>(await game.spinStatus(await deps.currentUser()))
  );

  api.post('/spin', async (c) =>
    c.json<SpinResponse>(await game.spin(await deps.currentUser()))
  );

  api.post('/trap', async (c) =>
    c.json<TrapResponse>(
      await game.placeTrap(await deps.currentUser(), await readJson(c))
    )
  );

  api.post('/tutorial/done', async (c) => {
    await game.tutorialDone(await deps.currentUser());
    return c.json({ ok: true });
  });

  api.get('/reveal/:day', async (c) =>
    c.json<RevealResponse>(await game.reveal(c.req.param('day')))
  );

  api.get('/leaderboard', async (c) =>
    c.json<LeaderboardResponse>(
      await game.leaderboard(c.req.query('board'), await deps.currentUser())
    )
  );

  /**
   * Share-catch (Reddit score-comment policy): only on an explicit tap, always
   * as the user, never from the app account. Score-only → reply to the pinned
   * prompt; with a message → top level.
   */
  api.post('/share-catch', async (c) => {
    const body = await readJson(c);
    const { text, topLevel } = await game.shareText(
      await deps.currentUser(),
      isObj(body) ? body.message : undefined
    );
    // The run is always today's, so the comment goes on today's post (where
    // the pinned prompt also lives), even when an older post was opened.
    const postId = (await deps.store.get(K.post(game.day()))) ?? deps.postId();
    if (!postId) throw new GameError(400, 'no_post');
    let parent = postId;
    if (!topLevel) {
      const pin = await deps.store.get(K.pin(game.day()));
      if (!pin)
        throw new GameError(
          409,
          'no_pinned_prompt',
          'Add a message to post it top level.'
        );
      parent = pin;
    }
    try {
      const commentId = await deps.commentAsUser(parent, text);
      return c.json<ShareResponse>({
        commentId,
        placement: topLevel ? 'top-level' : 'reply',
      });
    } catch (err) {
      // No app-account fallback: that gets apps rejected. Surface the failure.
      console.error('[share-catch] user comment failed', err);
      return c.json<ApiError>({ error: 'comment_failed' }, 502);
    }
  });

  return api;
};
