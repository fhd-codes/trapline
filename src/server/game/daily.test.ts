import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from './memoryStore.ts';
import { runDaily, postTitle, promptText, type DailyDeps } from './daily.ts';
import { K, catchesField, drawsField } from '../core/keys.ts';

const fakes = (now: Date) => {
  const store = new MemoryStore();
  const posts: string[] = [];
  const comments: { postId: string; text: string }[] = [];
  const pinned: string[] = [];
  const deps: DailyDeps = {
    store,
    createPost: async (title) => {
      posts.push(title);
      return `t3_p${posts.length}`;
    },
    commentAsApp: async (postId, text) => {
      comments.push({ postId, text });
      return `t1_c${comments.length}`;
    },
    pin: async (id) => {
      pinned.push(id);
    },
    now: () => now,
  };
  return { store, posts, comments, pinned, deps };
};

test('acceptance #7: the daily job creates exactly one post, even when triggered twice', async () => {
  const f = fakes(new Date('2026-12-05T00:00:03Z'));
  const a = await runDaily(f.deps);
  const b = await runDaily(f.deps);
  assert.equal(f.posts.length, 1);
  assert.equal(a.created, true);
  assert.equal(b.created, false);
  assert.equal(b.postId, a.postId);
  assert.equal(f.comments.length, 1, 'one pinned prompt');
  assert.deepEqual(f.pinned, ['t1_c1']);
  assert.equal(await f.store.get(K.pin('2026-12-05')), 't1_c1');
  assert.equal(
    f.posts[0],
    'TRAPLINE · Dec 5: Where will Reddit step? Trap it.'
  );
});

test('concurrent triggers: the lock stops a second post', async () => {
  const f = fakes(new Date('2026-12-05T00:00:03Z'));
  const [a, b] = await Promise.all([runDaily(f.deps), runDaily(f.deps)]);
  assert.equal(f.posts.length, 1);
  assert.ok(a.created !== b.created);
});

test('a new day makes a new post', async () => {
  const f = fakes(new Date('2026-12-05T00:00:03Z'));
  await runDaily(f.deps);
  await runDaily({ ...f.deps, now: () => new Date('2026-12-06T00:00:02Z') });
  assert.equal(f.posts.length, 2);
});

test("the prompt lists yesterday's deadliest traps", async () => {
  const f = fakes(new Date('2026-12-06T00:00:03Z'));
  const y = '2026-12-05';
  await f.store.hSet(K.traps(y), {
    't:alice': JSON.stringify({
      owner: 'alice',
      x: 3,
      y: 3,
      name: 'Pit of *Regret*',
      createdAt: 0,
    }),
    't:bob': JSON.stringify({
      owner: 'bob',
      x: 4,
      y: 4,
      name: '',
      createdAt: 0,
    }),
    't:cat': JSON.stringify({
      owner: 'cat',
      x: 5,
      y: 5,
      name: 'nope',
      createdAt: 0,
    }),
  });
  await f.store.hSet(K.trapStats(y), {
    [catchesField('t:alice')]: '12',
    [drawsField('t:alice')]: '20',
    [catchesField('t:bob')]: '3',
    [drawsField('t:bob')]: '9',
  });
  await runDaily(f.deps);
  const text = f.comments[0]!.text;
  assert.match(text, /1\. u\/alice: "Pit of \\\*Regret\\\*", 12 caught/);
  assert.match(text, /2\. u\/bob: an unnamed trap, 3 caught/);
  assert.ok(!text.includes('u/cat'), 'traps with 0 catches are left out');
});

test('copy helpers', () => {
  assert.equal(
    postTitle('2026-01-09'),
    'TRAPLINE · Jan 9: Where will Reddit step? Trap it.'
  );
  assert.ok(!promptText('2026-12-05', []).includes('deadliest'));
});

test('a failed post creation releases the lock so a retry can post', async () => {
  const f = fakes(new Date('2026-12-05T00:00:03Z'));
  const failing: DailyDeps = {
    ...f.deps,
    createPost: async () => {
      throw new Error('reddit down');
    },
  };
  await assert.rejects(runDaily(failing));
  const retry = await runDaily(f.deps);
  assert.equal(retry.created, true);
  assert.equal(f.posts.length, 1);
});
