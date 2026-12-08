import { useState } from 'react';
import type { MapView, Pos } from '../../shared/api';
import { Grid } from '../components/Grid';
import { PrimaryButton } from '../components/ui';
import { sfxArm } from '../lib/sound';
import { api, errorCopy } from '../lib/api';
import { toast } from '../lib/platform';
import { isLegalTrapTile } from '../lib/rules';

export const TrapPlace = ({
  map,
  onArmed,
}: {
  map: MapView;
  onArmed: () => void;
}) => {
  const [sel, setSel] = useState<Pos | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const arm = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      await api.placeTrap(sel[0], sel[1], name);
      sfxArm();
      toast('Trap armed.');
      onArmed();
    } catch (err) {
      toast(errorCopy(err));
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col items-center gap-4 w-full fade-in">
      <div className="text-center">
        <h2 className="font-display text-2xl text-accent">SET YOUR TRAP</h2>
        <p className="text-text-muted">Where will Reddit step?</p>
        <p className="text-sm text-text-muted">Runners step diagonally too.</p>
      </div>
      <Grid
        map={map}
        mode="place"
        selected={sel}
        isLegal={(p) => isLegalTrapTile(map, p)}
        onTap={setSel}
        label="Pick a tile for your trap"
      />
      <label className="w-full max-w-[420px] flex flex-col gap-1">
        <span className="text-[0.75rem] tracking-[0.06em] uppercase text-text-muted">
          Name it (optional)
        </span>
        <input
          value={name}
          maxLength={24}
          onChange={(e) => setName(e.target.value)}
          placeholder="Pit of Regret"
          className="min-h-11 rounded-md bg-surface border border-tile-edge px-3 text-text placeholder:text-text-muted focus:outline-2 focus:outline-primary"
        />
      </label>
      <PrimaryButton onClick={() => void arm()} disabled={!sel || busy}>
        {sel ? 'Arm trap' : 'Tap a tile'}
      </PrimaryButton>
    </section>
  );
};
