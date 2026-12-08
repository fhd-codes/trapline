import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { CaughtBy, RunView, TodayResponse } from '../shared/api';
import {
  ActionBar,
  ConfirmLeave,
  TopBar,
  PrimaryButton,
} from './components/ui';
import { Run } from './screens/Run';
import { Result } from './screens/Result';
import { TrapPlace } from './screens/TrapPlace';
import { Home } from './screens/Home';
import { Reveal } from './screens/Reveal';
import { Tutorial } from './screens/Tutorial';
import { HowTo } from './screens/HowTo';
import { Shop } from './screens/Shop';
import { Spin } from './screens/Spin';
import { api, ApiFailure, errorCopy } from './lib/api';
import { askLogin, inReddit, onLocalToast, toast } from './lib/platform';
import { boardNumber, yesterday } from './lib/rules';
import { viewFor, type View } from './lib/view';
import { unlock } from './lib/sound';

const LocalToast = () => {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    onLocalToast((t) => {
      setText(t);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setText(null), 2200);
    });
    return () => onLocalToast(null);
  }, []);
  if (!text) return null;
  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-md bg-text text-background px-4 py-2 font-semibold rise z-50"
    >
      {text}
    </div>
  );
};

export const App = () => {
  const [today, setToday] = useState<TodayResponse | null>(null);
  const [view, setView] = useState<View>('loading');
  const [err, setErr] = useState('');
  const [caught, setCaught] = useState<CaughtBy | null>(null);
  const [finished, setFinished] = useState<RunView | null>(null);
  // How to play sits over the current screen, which stays mounted (a live run keeps its moves).
  const [help, setHelp] = useState(false);
  const helpOpener = useRef<HTMLElement | null>(null);
  const openHelp = () => {
    helpOpener.current = document.activeElement as HTMLElement | null;
    setHelp(true);
  };
  const closeHelp = () => {
    setHelp(false);
    requestAnimationFrame(() => helpOpener.current?.focus());
  };
  // Shop and daily spin open the same way: over the screen, which stays mounted.
  const [panel, setPanel] = useState<'shop' | 'spin' | null>(null);
  // Bumped to re-mount the screen (and its leaderboard) after a panel closes.
  const [epoch, setEpoch] = useState(0);
  const openPanel = (p: 'shop' | 'spin') => {
    setHelp(false);
    setPanel(p);
  };
  // During a live run, Spin and Shop end the run first (after a confirm).
  const [leaving, setLeaving] = useState<'shop' | 'spin' | null>(null);
  const [ending, setEnding] = useState(false);
  // Set by the Run screen: the run has started and isn't caught or out yet.
  const [runLive, setRunLive] = useState(false);
  const quickOpen = (p: 'shop' | 'spin') => {
    if (view !== 'run') openPanel(p);
    else if (runLive) setLeaving(p);
    // Starting or finishing: the icons are disabled; ignore a stray tap.
  };
  const leaveRun = async () => {
    const target = leaving;
    if (!target) return;
    setEnding(true);
    try {
      const { run: ended } = await api.endRun();
      setFinished(ended);
      setCaught(null);
      setView('result');
      void api
        .today()
        .then(setToday)
        .catch(() => undefined);
    } catch (err) {
      if (!(
        err instanceof ApiFailure &&
        (err.status === 404 || err.status === 409)
      )) {
        toast(errorCopy(err));
        setEnding(false);
        return;
      }
      // Already over (another tab, or a step that just finished it): show
      // the real state instead of a board that only looks live.
      await load();
    }
    setEnding(false);
    setLeaving(null);
    openPanel(target);
  };

  const closePanel = () => {
    setPanel(null);
    // Points, skin and spin state may have changed: refresh quietly.
    void api
      .today()
      .then((t) => {
        setToday(t);
        // Only Home re-mounts (its leaderboard shows skins); every other
        // screen keeps its state: a live run, a half-placed trap, practice.
        if (view === 'home') setEpoch((e) => e + 1);
      })
      .catch(() => undefined);
  };

  const load = useCallback(async (next?: View) => {
    try {
      const t = await api.today();
      setToday(t);
      setHelp(false);
      setPanel(null);
      setView(next ?? viewFor(t));
    } catch (e) {
      setErr(errorCopy(e));
      setView('error');
    }
  }, []);

  // Same as load(), inlined: the hooks lint forbids a setState-calling
  // callback inside an effect.
  useEffect(() => {
    api
      .today()
      .then((t) => {
        setToday(t);
        setView(viewFor(t));
      })
      .catch((e: unknown) => {
        setErr(errorCopy(e));
        setView('error');
      });
  }, []);

  // A spin used up today comes back at midnight UTC: check once a minute
  // after the day turns, so the Spin button starts nudging without a reload.
  const spunDay = today && !today.me.spinReady ? today.day : null;
  useEffect(() => {
    if (!spunDay) return;
    const nextAt = Date.parse(`${spunDay}T00:00:00Z`) + 86_400_000;
    const timer = setInterval(() => {
      if (Date.now() < nextAt) return;
      void api
        .spinStatus()
        .then((r) => {
          if (r.ready)
            setToday((t) =>
              t ? { ...t, me: { ...t.me, spinReady: true } } : t
            );
        })
        .catch(() => undefined);
    }, 60_000);
    return () => clearInterval(timer);
  }, [spunDay]);

  const run = finished ?? today?.me.run ?? null;
  const caughtBy = caught ?? today?.me.run?.killedBy ?? null;

  let body: ReactNode = null;
  if (view === 'loading')
    body = <p className="text-text-muted pt-24">Lighting lantern…</p>;
  else if (view === 'error')
    body = (
      <div className="flex flex-col items-center gap-4 pt-24">
        <p>{err}</p>
        <PrimaryButton onClick={() => void load()}>Retry</PrimaryButton>
      </div>
    );
  else if (today && view === 'login')
    body = (
      <div className="flex flex-col items-center gap-4 pt-24 text-center">
        <h1 className="font-display text-4xl">TRAPLINE</h1>
        <p className="text-text-muted">Log in to run today's board.</p>
        <PrimaryButton onClick={askLogin}>Log in</PrimaryButton>
        <button
          className="text-sm text-text-muted underline cursor-pointer min-h-11"
          onClick={openHelp}
        >
          How to play
        </button>
      </div>
    );
  else if (today && view === 'tutorial')
    body = (
      <Tutorial
        skin={today.me.skin}
        onHelp={openHelp}
        onDone={() => {
          void api.tutorialDone().catch(() => undefined);
          setView('run');
        }}
      />
    );
  else if (today && view === 'run')
    body = (
      <Run
        map={today.map}
        skin={today.me.skin}
        run={today.me.run}
        onStarted={(r) =>
          setToday({
            ...today,
            me: { ...today.me, run: r, streak: Math.max(1, today.me.streak) },
          })
        }
        onLive={setRunLive}
        onAlreadyPlayed={() => void load('home')}
        onEnd={(r, c) => {
          setFinished(r);
          setCaught(c);
          // Refresh streak etc. in the background; the card shows right away.
          void api
            .today()
            .then(setToday)
            .catch(() => undefined);
          // A run that ends behind the help screen must not stay hidden.
          setHelp(false);
          setPanel(null);
          // Nor under an "End this run?" sheet: it ended on its own.
          setLeaving(null);
          setView('result');
        }}
      />
    );
  else if (today && view === 'result' && run)
    body = (
      <Result
        run={run}
        caught={caughtBy}
        streak={today.me.streak}
        hasTrap={Boolean(today.me.trap)}
        onNext={() => setView(today.me.trap ? 'home' : 'place')}
      />
    );
  else if (today && view === 'place')
    body = <TrapPlace map={today.map} onArmed={() => void load('home')} />;
  else if (today && view === 'home')
    body = (
      <Home
        user={today.user}
        trap={today.me.trap}
        run={run}
        onSetTrap={() => setView('place')}
        onReveal={() => setView('reveal')}
      />
    );
  else if (today && view === 'reveal')
    body = <Reveal day={yesterday(today.day)} onBack={() => setView('home')} />;

  return (
    <main
      className="min-h-screen flex flex-col items-center gap-3 px-2 pb-6 pt-1"
      onPointerDown={unlock}
    >
      {today && view !== 'login' && (
        <TopBar
          board={boardNumber(today.day)}
          streak={today.me.streak}
          trapCatches={today.me.trap ? today.me.trap.catches : null}
          onHelp={openHelp}
          quick={
            today.user && (view === 'tutorial' || view === 'run')
              ? {
                  spinReady: today.me.spinReady && panel !== 'spin',
                  disabled: view === 'run' && !runLive,
                  onSpin: () => quickOpen('spin'),
                  onShop: () => quickOpen('shop'),
                }
              : null
          }
        />
      )}
      {leaving && (
        <ConfirmLeave
          target={leaving}
          busy={ending}
          onConfirm={() => void leaveRun()}
          onCancel={() => setLeaving(null)}
        />
      )}
      {/* The full Spin/Shop row: home and every screen but play. While you
          play (practice, a run) they shrink to icons in the top bar. */}
      {today?.user &&
        view !== 'login' &&
        view !== 'tutorial' &&
        view !== 'run' &&
        !help && (
          <ActionBar
            points={today.me.points}
            spinReady={today.me.spinReady && panel !== 'spin'}
            onSpin={() => openPanel('spin')}
            onShop={() => openPanel('shop')}
          />
        )}
      {help && <HowTo onClose={closeHelp} />}
      {!help && panel === 'shop' && <Shop onBack={closePanel} />}
      {!help && panel === 'spin' && (
        <Spin
          onClose={closePanel}
          onStatus={(r, fresh) =>
            setToday((t) =>
              t
                ? {
                    ...t,
                    me: {
                      ...t.me,
                      spinReady: r.ready,
                      points: r.points,
                      skin:
                        fresh && r.prize?.kind === 'rare'
                          ? r.prize.skin
                          : t.me.skin,
                    },
                  }
                : t
            )
          }
        />
      )}
      <div className={help || panel ? 'hidden' : 'contents'}>
        <div key={`${view}:${epoch}`} className="screen-in contents-flex">
          {body}
        </div>
      </div>
      {!inReddit() && <LocalToast />}
    </main>
  );
};
