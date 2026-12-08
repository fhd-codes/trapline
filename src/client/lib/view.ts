import type { TodayResponse } from '../../shared/api';

export type View =
  | 'loading'
  | 'error'
  | 'login'
  | 'tutorial'
  | 'run'
  | 'result'
  | 'place'
  | 'home'
  | 'reveal'
  | 'shop';

/** Which screen today's state calls for. */
export const viewFor = (t: TodayResponse): View => {
  if (!t.user) return 'login';
  const { run, trap, tutorialDone } = t.me;
  if (!run) return tutorialDone ? 'run' : 'tutorial';
  if (run.status === 'active') return 'run';
  return trap ? 'home' : 'result';
};
