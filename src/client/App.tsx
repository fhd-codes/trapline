import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { CaughtBy, RunView, TodayResponse } from '../shared/api';
import { TopBar, PrimaryButton } from './components/ui';
import { Run } from './screens/Run';
import { Result } from './screens/Result';
import { TrapPlace } from './screens/TrapPlace';
import { Home } from './screens/Home';
import { Reveal } from './screens/Reveal';
import { Tutorial } from './screens/Tutorial';
import { HowTo } from './screens/HowTo';
import { Shop } from './screens/Shop';
import { api, errorCopy } from './lib/api';
import { askLogin, inReddit, onLocalToast } from './lib/platform';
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

  const load = useCallback(async (next?: View) => {
    try {
      const t = await api.today();
      setToday(t);
      setHelp(false);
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
        onShop={() => setView('shop')}
        points={today.me.points}
      />
    );
  else if (today && view === 'shop')
    body = <Shop onBack={() => void load('home')} />;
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
        />
      )}
      {help && <HowTo onClose={closeHelp} />}
      <div className={help ? 'hidden' : 'contents'}>
        <div key={view} className="screen-in contents-flex">
          {body}
        </div>
      </div>
      {!inReddit() && <LocalToast />}
    </main>
  );
};
