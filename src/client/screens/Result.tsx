import type { CaughtBy, RunView } from '../../shared/api';
import { OwnerChip, PrimaryButton, Stat } from '../components/ui';
import { useTypeOn } from '../lib/hooks';
import { SoundIcon } from '../components/SkinIcon';
import { TRAP_SOUNDS, type TrapSoundId } from '../../shared/skins';

const soundName = (id: TrapSoundId): string =>
  TRAP_SOUNDS.find((s) => s.id === id)?.name ?? id;
import { dangerClass, ownerLabel, TRAPS_PER_RUN } from '../lib/rules';

type Props = {
  run: RunView;
  caught: CaughtBy | null;
  streak: number;
  hasTrap: boolean;
  onNext: () => void;
};

/** The single end-of-run card. "A real person got me" is the hero. */
export const Result = ({ run, caught, streak, hasTrap, onNext }: Props) => {
  const dead = run.status === 'dead';
  const left = run.status === 'ended';
  const owner = caught ? ownerLabel(caught.owner) : '';
  const typed = useTypeOn(owner, 300);
  const steps = Math.max(0, run.path.length - 1);
  const lastSafe = dead ? run.dangers[run.dangers.length - 2] : undefined;

  return (
    <section
      className="rise w-full max-w-[420px] rounded-lg bg-surface p-6 flex flex-col items-center gap-4 text-center"
      style={{ boxShadow: '0 12px 32px rgba(0,0,0,.5)' }}
      aria-live="polite"
    >
      <h2
        className={`font-display text-4xl ${dead ? 'text-accent' : left ? 'text-text' : 'text-primary'}`}
      >
        {dead ? 'CAUGHT' : left ? 'RUN ENDED' : 'ESCAPED'}
      </h2>
      {dead && caught ? (
        <>
          <p className="text-text-muted text-sm">by</p>
          <OwnerChip owner={typed || ' '} />
          {caught.name && (
            <p className="text-lg font-semibold">“{caught.name}”</p>
          )}
          {caught.sound !== 'snap' && (
            <p className="text-sm text-text-muted flex items-center gap-1">
              <SoundIcon sound={caught.sound} className="w-4 h-4" />
              Their trap went{' '}
              <b className="text-text">{soundName(caught.sound)}</b>
            </p>
          )}
          <p className="text-sm text-text-muted">
            <b className="text-accent text-base">{caught.catches}</b> caught
            today
          </p>
          {lastSafe !== undefined && (
            <p className="text-sm">
              Last tile showed{' '}
              <b className={dangerClass(lastSafe)}>{lastSafe}</b>. You had a
              choice.
            </p>
          )}
        </>
      ) : left ? (
        <p className="text-lg">You walked out. Points banked.</p>
      ) : (
        <p className="text-lg">Six traps. None got you.</p>
      )}
      {run.markResult && run.markResult.placed > 0 && (
        <p className="text-sm">
          Marked <b className="text-accent">{run.markResult.right}</b> of{' '}
          {TRAPS_PER_RUN} traps right
          {run.markResult.right === TRAPS_PER_RUN ? ', all of them' : ''}:{' '}
          <b className="text-primary">+{run.markResult.points}</b>
        </p>
      )}
      <div className="flex justify-center gap-6 py-2">
        <Stat label="Score" value={run.score} />
        <Stat label="Steps" value={steps} />
        <Stat label="Streak" value={streak} />
      </div>
      <PrimaryButton onClick={onNext}>
        {hasTrap ? 'See your trap →' : 'Set yours →'}
      </PrimaryButton>
    </section>
  );
};
