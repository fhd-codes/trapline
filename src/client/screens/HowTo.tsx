import { useEffect, useRef, type ReactNode } from 'react';
import { PrimaryButton } from '../components/ui';
import { dangerClass } from '../lib/rules';
import { SkinIcon } from '../components/SkinIcon';

/**
 * How to play. Picture-first and terse (DESIGN.md: no tutorial paragraphs,
 * six words or fewer per line). Every tile here reuses the board's own styles.
 */

type TileKind = 'hidden' | 'seen' | 'exit' | 'wall' | 'trap' | 'reach';

const Tile = ({
  kind,
  n,
  lantern,
  size = 'w-10',
}: {
  kind: TileKind;
  n?: number;
  lantern?: boolean;
  size?: string;
}) => {
  const base = `relative ${size} aspect-square rounded-sm flex items-center justify-center shrink-0 `;
  const look: Record<TileKind, string> = {
    hidden: 'bg-tile-hidden border border-tile-edge tile-raised',
    reach: 'bg-tile-hidden border border-tile-edge tile-raised tile-reachable',
    seen: 'bg-surface border border-tile-edge',
    exit: 'bg-tile-hidden border border-tile-edge tile-exit',
    wall: 'tile-wall',
    trap: 'bg-accent text-on-accent',
  };
  return (
    <span className={base + look[kind]} aria-hidden>
      {kind === 'seen' && n !== undefined && (
        <span
          className={`font-extrabold text-xl tabular-nums ${dangerClass(n)}`}
        >
          {n}
        </span>
      )}
      {kind === 'exit' && (
        <span className="text-[0.55rem] font-semibold tracking-[0.06em] text-primary">
          EXIT
        </span>
      )}
      {kind === 'trap' && <SkullIcon />}
      {lantern && (
        <span className="lantern lantern-skin">
          <SkinIcon skin="lantern" className="w-full h-full" />
        </span>
      )}
    </span>
  );
};

const SkullIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3/5 h-3/5" aria-hidden>
    <path
      fill="currentColor"
      d="M12 2a8 8 0 0 0-8 8c0 2.6 1.2 4.6 3 5.8V19a1 1 0 0 0 1 1h1v-2h2v2h2v-2h2v2h1a1 1 0 0 0 1-1v-3.2c1.8-1.2 3-3.2 3-5.8a8 8 0 0 0-8-8Zm-3 7.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Zm6 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Z"
    />
  </svg>
);

/** A 3×3 picture: `cells` lists 9 tiles, row by row. */
const Mini = ({
  cells,
}: {
  cells: { kind: TileKind; n?: number; lantern?: boolean }[];
}) => (
  <span className="grid grid-cols-3 gap-0.5 shrink-0" aria-hidden>
    {cells.map((c, i) => (
      <Tile key={i} {...c} size="w-6" />
    ))}
  </span>
);

const Row = ({ pic, children }: { pic: ReactNode; children: ReactNode }) => (
  <li className="flex items-center gap-4 min-h-12">
    <span className="flex items-center gap-1 w-[96px] justify-center shrink-0">
      {pic}
    </span>
    <span className="text-base">{children}</span>
  </li>
);

const Label = ({ children }: { children: ReactNode }) => (
  <h3 className="text-[0.75rem] tracking-[0.06em] uppercase text-text-muted pt-2">
    {children}
  </h3>
);

const H = { kind: 'hidden' as const };
const R = { kind: 'reach' as const };

export const HowTo = ({ onClose }: { onClose: () => void }) => {
  const title = useRef<HTMLHeadingElement>(null);
  // Open at the top with focus on the title, so keyboard and screen-reader users land here.
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, []);
  return (
    <section
      className="flex flex-col gap-3 w-full max-w-[420px] fade-in"
      aria-labelledby="howto-title"
    >
      <h2
        id="howto-title"
        ref={title}
        tabIndex={-1}
        className="font-display text-2xl text-center outline-none"
      >
        HOW TO PLAY
      </h2>

      <Label>The run</Label>
      <ul className="flex flex-col gap-1">
        <Row
          pic={
            <>
              <Tile kind="seen" n={0} lantern size="w-9" />
              <span className="text-text-muted">→</span>
              <Tile kind="exit" size="w-9" />
            </>
          }
        >
          Walk your lantern to <b>EXIT</b>.
        </Row>
        <Row
          pic={
            <Mini
              cells={[
                R,
                R,
                R,
                R,
                { kind: 'seen', n: 0, lantern: true },
                R,
                R,
                R,
                R,
              ]}
            />
          }
        >
          One tile a step. <b>Diagonals count.</b>
        </Row>
        <Row pic={<Tile kind="trap" />}>
          <span>
            <b className="text-accent">6 hidden traps</b>. Mostly players’.
          </span>
        </Row>
        <Row pic={<Tile kind="wall" />}>Walls block. Go around.</Row>
        <Row
          pic={
            <span className="flex items-center justify-center w-10 aspect-square rounded-sm bg-tile-hidden border border-tile-edge">
              <span className="flex items-center justify-center w-3/5 h-3/5 rounded-full border-2 border-accent text-accent font-extrabold leading-none">
                !
              </span>
            </span>
          }
        >
          <span>
            Tap <b>Mark trap</b>, then suspect tiles.
          </span>
        </Row>
      </ul>

      <Label>The numbers</Label>
      <p className="text-sm text-text-muted">
        Numbers count traps touching you.
      </p>
      <ul className="flex flex-col gap-1">
        <Row pic={<Tile kind="seen" n={0} />}>
          No traps touching. Safe nearby.
        </Row>
        <Row pic={<Tile kind="seen" n={1} />}>One trap touches this tile.</Row>
        <Row pic={<Tile kind="seen" n={2} />}>Two traps touch this tile.</Row>
        <Row pic={<Tile kind="seen" n={3} />}>
          Three or more. Tread carefully.
        </Row>
        <Row
          pic={
            <span className="font-extrabold text-xl text-accent tabular-nums">
              +20
            </span>
          }
        >
          Per right mark. Wrong: −10.
        </Row>
        <Row
          pic={
            <span className="font-extrabold text-xl text-accent tabular-nums">
              +50
            </span>
          }
        >
          All six marked right. Marks stay private.
        </Row>
        <Row
          pic={
            <Mini
              cells={[
                { kind: 'trap' },
                H,
                H,
                H,
                { kind: 'seen', n: 2, lantern: true },
                H,
                H,
                H,
                { kind: 'trap' },
              ]}
            />
          }
        >
          “Touch” = the 8 tiles around.
        </Row>
      </ul>

      <Label>After your run</Label>
      <ul className="flex flex-col gap-1">
        <Row pic={<Tile kind="trap" />}>Hide one trap for others.</Row>
        <Row
          pic={<span className="font-extrabold text-xl text-primary">+10</span>}
        >
          Per new tile. Escape: <b>+100</b> or more.
        </Row>
        <Row
          pic={
            <span className="font-extrabold text-xl text-accent tabular-nums">
              12
            </span>
          }
        >
          Catches climb the Trapper board.
        </Row>
        <Row pic={<span className="font-display text-base">1×</span>}>
          One run a day. New board daily.
        </Row>
        <Row pic={<SkinIcon skin="crown" className="w-9 h-9" />}>
          Points buy skins and trap sounds.
        </Row>
      </ul>

      <p className="text-sm text-text-muted text-center pt-1">
        Every board has a way out.
      </p>
      <PrimaryButton onClick={onClose}>Got it</PrimaryButton>
    </section>
  );
};
