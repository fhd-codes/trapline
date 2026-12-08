import type { TrapSoundId } from '../../shared/api';

/**
 * Every sound is synthesised with Web Audio: no audio files, nothing to
 * license, a few KB of code. Browsers only allow audio after a user gesture,
 * so the context is created lazily on the first tap. A setting in
 * localStorage mutes everything; the music loop follows the same switch.
 */

const KEY = 'trapline:sound';
type Listener = (on: boolean) => void;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambient: { stop: () => void } | null = null;
let enabled = readSetting();
const listeners = new Set<Listener>();

function readSetting(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

const audio = (): AudioContext | null => {
  if (ctx) return ctx;
  const AC =
    typeof window !== 'undefined'
      ? (window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext)
      : undefined;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    // Background tabs throttle timers to ~1s, which would chop the music:
    // go quiet while hidden and pick up again on return.
    const c = ctx;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void c.suspend();
      else if (enabled) void c.resume();
    });
  } catch {
    ctx = null;
  }
  return ctx;
};

export const soundOn = (): boolean => enabled;

export const onSoundChange = (fn: Listener): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const setSound = (on: boolean): void => {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: setting lasts for the session */
  }
  if (on) {
    unlock();
    startAmbient();
  } else stopAmbient();
  listeners.forEach((l) => l(on));
};

/** Call from a user gesture: resumes the context and starts the music. */
export const unlock = (): void => {
  if (!enabled) return;
  const c = audio();
  if (c && c.state === 'suspended') void c.resume();
  startAmbient();
};

// ---------- building blocks ----------

/** MIDI note number to Hz. */
const m = (n: number): number => 440 * 2 ** ((n - 69) / 12);

type Tone = {
  freq: number;
  to?: number;
  type?: OscillatorType;
  dur: number;
  gain?: number;
  at?: number;
  attack?: number;
  /** Fraction of dur held at full volume before the fade (sustained notes). */
  hold?: number;
  /** Vibrato: rate in Hz and depth in Hz. */
  vib?: number;
  vibDepth?: number;
  /** Lowpass cutoff, to soften saw/square voices. */
  lp?: number;
  out?: AudioNode | null;
  /** Absolute audio-clock start time; overrides `at` (music scheduling). */
  when?: number;
};

const tone = ({
  freq,
  to,
  type = 'sine',
  dur,
  gain = 0.3,
  at = 0,
  attack = 0.005,
  hold = 0,
  vib,
  vibDepth = 0,
  lp,
  out,
  when,
}: Tone): void => {
  const c = audio();
  if (!c || !master || !enabled) return;
  const t = when ?? c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  if (vib) {
    const l = c.createOscillator();
    const d = c.createGain();
    l.frequency.value = vib;
    d.gain.value = vibDepth;
    l.connect(d).connect(o.frequency);
    l.start(t);
    l.stop(t + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  if (hold > 0) g.gain.setValueAtTime(gain, t + Math.max(attack, dur * hold));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let head: AudioNode = o;
  if (lp) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp;
    head = head.connect(f);
  }
  head.connect(g).connect(out ?? master);
  o.start(t);
  o.stop(t + dur + 0.05);
};

type Burst = {
  dur: number;
  gain?: number;
  at?: number;
  cutoff?: number;
  /** Where the filter ends; lowpass closes to 60 Hz by default. */
  to?: number;
  type?: BiquadFilterType;
  q?: number;
  attack?: number;
  out?: AudioNode | null;
  when?: number;
};

const burst = ({
  dur,
  gain = 0.3,
  at = 0,
  cutoff = 1200,
  to,
  type = 'lowpass',
  q,
  attack = 0,
  out,
  when,
}: Burst): void => {
  const c = audio();
  if (!c || !master || !enabled) return;
  const t = when ?? c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  if (q !== undefined) f.Q.value = q;
  f.frequency.setValueAtTime(cutoff, t);
  const end = to ?? (type === 'lowpass' ? 60 : cutoff);
  if (end !== cutoff)
    f.frequency.exponentialRampToValueAtTime(Math.max(1, end), t + dur);
  const g = c.createGain();
  if (attack > 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
  } else g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src
    .connect(f)
    .connect(g)
    .connect(out ?? master);
  src.start(t);
};

const noise = (dur: number, gain = 0.3, at = 0, cutoff = 1200): void =>
  burst({ dur, gain, at, cutoff });

// ---------- game sounds ----------

/** A soft footstep; a touch higher and tenser as the danger number climbs. */
export const sfxStep = (danger: number): void => {
  const base = [220, 262, 330, 392][Math.min(3, danger)]!;
  tone({ freq: base, to: base * 0.8, type: 'triangle', dur: 0.12, gain: 0.18 });
  noise(0.05, 0.05, 0, 900);
};

export const sfxMark = (): void => {
  tone({ freq: 880, type: 'square', dur: 0.06, gain: 0.07 });
  tone({ freq: 1320, type: 'square', dur: 0.08, gain: 0.06, at: 0.05 });
};

export const sfxUnmark = (): void => {
  tone({ freq: 660, to: 440, type: 'square', dur: 0.08, gain: 0.06 });
};

export const sfxEscape = (): void => {
  [523, 659, 784, 1047].forEach((f, i) =>
    tone({ freq: f, type: 'triangle', dur: 0.22, gain: 0.16, at: i * 0.09 })
  );
};

export const sfxTap = (): void => {
  tone({ freq: 600, type: 'sine', dur: 0.05, gain: 0.08 });
};

export const sfxCoin = (): void => {
  tone({ freq: 988, type: 'square', dur: 0.08, gain: 0.08 });
  tone({ freq: 1319, type: 'square', dur: 0.25, gain: 0.08, at: 0.08 });
};

/** One click of the spin wheel passing a peg. */
export const sfxTick = (): void => {
  tone({ freq: 1800, type: 'square', dur: 0.025, gain: 0.05 });
};

/** A spin win: a bright arpeggio; a rare skin gets a longer shimmer. */
export const sfxWin = (rare = false): void => {
  duckMusic(rare ? 1.6 : 0.8);
  [72, 76, 79, 84].forEach((n, i) =>
    tone({ freq: m(n), type: 'triangle', dur: 0.4, gain: 0.16, at: i * 0.08 })
  );
  if (rare)
    [88, 91, 96, 100, 103].forEach((n, i) =>
      tone({ freq: m(n), dur: 0.9, gain: 0.07, at: 0.35 + i * 0.09 })
    );
};

export const sfxEmpty = (): void => {
  tone({ freq: 330, to: 220, type: 'triangle', dur: 0.35, gain: 0.14 });
};

export const sfxArm = (): void => {
  tone({ freq: 140, to: 90, type: 'sawtooth', dur: 0.18, gain: 0.12 });
  tone({ freq: 1800, type: 'square', dur: 0.03, gain: 0.05, at: 0.12 });
};

// ---------- trap sounds: 2-3 seconds each, so the caught player hears whose ----------

type Kit = {
  t: (o: Tone) => void;
  n: (o: Burst) => void;
  /** Play MIDI notes one after another, `step` seconds apart. */
  mel: (notes: number[], step: number, o: Omit<Tone, 'freq'>) => void;
  /** Call fn(i, at) n times, `every` seconds apart. */
  rep: (n: number, every: number, fn: (i: number, at: number) => void) => void;
};

const chord = (k: Kit, notes: number[], o: Omit<Tone, 'freq'>) =>
  notes.forEach((n) => k.t({ ...o, freq: m(n) }));

const RECIPES: Record<TrapSoundId, (k: Kit) => void> = {
  snap: ({ t, n, rep }) => {
    n({ dur: 0.15, gain: 0.6, cutoff: 4000 });
    t({ freq: 180, to: 50, type: 'square', dur: 0.25, gain: 0.3 });
    t({ freq: 1240, dur: 2, gain: 0.04, at: 0.02 });
    t({ freq: 70, to: 40, dur: 1.6, gain: 0.35, at: 0.05 });
    rep(10, 0.09, (i, at) =>
      n({
        dur: 0.05,
        gain: 0.18 * (1 - i / 12),
        at: 0.2 + at,
        cutoff: 5000,
        type: 'highpass',
      })
    );
  },
  beep: ({ t, rep }) => {
    rep(5, 0.36, (_, at) => {
      t({ freq: 1000, type: 'square', dur: 0.13, gain: 0.11, at });
      t({ freq: 1000, type: 'square', dur: 0.13, gain: 0.11, at: at + 0.17 });
    });
    t({
      freq: 1000,
      type: 'square',
      dur: 0.5,
      gain: 0.11,
      at: 1.85,
      hold: 0.8,
    });
  },
  chime: ({ t, mel }) => {
    mel([96, 93, 91, 88, 86, 84, 81, 79, 84, 88], 0.18, {
      dur: 1.2,
      gain: 0.1,
    });
    t({ freq: m(91) * 2.76, dur: 1, gain: 0.02, at: 0.4 });
  },
  buzzer: ({ t }) => {
    [0, 1.15].forEach((at) => {
      t({
        freq: 110,
        type: 'sawtooth',
        dur: 0.95,
        gain: 0.2,
        hold: 0.9,
        at,
        lp: 2500,
      });
      t({
        freq: 116,
        type: 'square',
        dur: 0.95,
        gain: 0.1,
        hold: 0.9,
        at,
        lp: 2500,
      });
    });
  },
  boing: ({ t }) => {
    [0, 0.45, 0.85, 1.2, 1.5].forEach((at, i) => {
      const top = 520 * (1 - i * 0.14);
      t({ freq: 120, to: top, dur: 0.12, gain: 0.32, at });
      t({ freq: top, to: 100, dur: 0.35, gain: 0.28, at: at + 0.1 });
    });
    t({ freq: 200, dur: 0.6, gain: 0.15, at: 1.75, vib: 12, vibDepth: 30 });
  },
  whistle: ({ t, n }) => {
    [
      [0, 0.45],
      [0.6, 0.35],
      [1.1, 1.0],
    ].forEach(([at = 0, dur = 0]) => {
      t({
        freq: 2800,
        dur,
        gain: 0.12,
        hold: 0.8,
        at,
        vib: 30,
        vibDepth: 120,
      });
      n({ dur, gain: 0.05, at, cutoff: 2800, type: 'bandpass', q: 3 });
    });
  },
  siren: ({ t, rep }) =>
    rep(4, 0.6, (i, at) =>
      t({
        freq: i % 2 ? 1300 : 650,
        to: i % 2 ? 650 : 1300,
        type: 'triangle',
        dur: 0.6,
        gain: 0.16,
        hold: 0.9,
        at,
      })
    ),
  kazoo: ({ t, mel }) => {
    const o = {
      type: 'sawtooth' as const,
      gain: 0.1,
      hold: 0.8,
      vib: 6,
      vibDepth: 8,
      lp: 2200,
    };
    mel([67, 64, 67, 64, 69, 67], 0.3, { ...o, dur: 0.27 });
    t({ ...o, freq: m(64), dur: 0.7, at: 1.8 });
  },
  honk: ({ t }) => {
    [0, 0.4, 0.8].forEach((at) => {
      t({
        freq: 330,
        to: 300,
        type: 'sawtooth',
        dur: 0.3,
        gain: 0.18,
        at,
        lp: 2000,
      });
      t({
        freq: 415,
        to: 380,
        type: 'sawtooth',
        dur: 0.3,
        gain: 0.14,
        at,
        lp: 2000,
      });
    });
    t({
      freq: 330,
      to: 290,
      type: 'sawtooth',
      dur: 0.9,
      gain: 0.18,
      at: 1.25,
      hold: 0.7,
      vib: 7,
      vibDepth: 6,
      lp: 2000,
    });
  },
  squeak: ({ t, rep }) =>
    rep(5, 0.42, (_, at) => {
      t({ freq: 900, to: 1800, type: 'triangle', dur: 0.1, gain: 0.2, at });
      t({
        freq: 1800,
        to: 1100,
        type: 'triangle',
        dur: 0.18,
        gain: 0.18,
        at: at + 0.1,
      });
    }),
  doorbell: ({ t }) => {
    [0, 1.05].forEach((at) => {
      t({ freq: m(76), dur: 1.1, gain: 0.25, at });
      t({ freq: m(88), dur: 0.8, gain: 0.04, at });
      t({ freq: m(72), dur: 1.4, gain: 0.25, at: at + 0.55 });
      t({ freq: m(84), dur: 1, gain: 0.04, at: at + 0.55 });
    });
  },
  cuckoo: ({ t }) =>
    [0, 0.7, 1.4].forEach((at) => {
      t({ freq: m(84), type: 'triangle', dur: 0.28, gain: 0.2, hold: 0.6, at });
      t({
        freq: m(80),
        type: 'triangle',
        dur: 0.38,
        gain: 0.2,
        hold: 0.6,
        at: at + 0.3,
      });
    }),
  laser: ({ t, rep }) => {
    rep(6, 0.3, (_, at) =>
      t({ freq: 1800, to: 200, type: 'square', dur: 0.22, gain: 0.09, at })
    );
    t({
      freq: 2400,
      to: 80,
      type: 'sawtooth',
      dur: 0.7,
      gain: 0.12,
      at: 1.9,
      lp: 4000,
    });
  },
  boom: ({ t, n, rep }) => {
    n({ dur: 2.5, gain: 0.7, cutoff: 1200 });
    t({ freq: 90, to: 28, dur: 2.2, gain: 0.6 });
    rep(10, 0.15, (_, at) =>
      n({ dur: 0.04, gain: 0.08, at: 0.3 + at, cutoff: 3000, type: 'highpass' })
    );
  },
  bubbles: ({ t, rep }) => {
    rep(14, 0.15, (i, at) => {
      const f = 300 + ((i * 137) % 400);
      t({ freq: f, to: f * 2.5, dur: 0.1, gain: 0.16, at });
    });
    t({ freq: 500, to: 1600, dur: 0.15, gain: 0.25, at: 2.15 });
  },
  drip: ({ t }) =>
    [0, 0.75, 1.35].forEach((at, d) =>
      [0, 1, 2, 3].forEach((e) =>
        t({
          freq: 700 + d * 150,
          to: 1900 + d * 200,
          dur: 0.12,
          gain: 0.25 * 0.45 ** e,
          at: at + e * 0.22,
        })
      )
    ),
  creak: ({ t, n }) => {
    t({
      freq: 70,
      to: 110,
      type: 'sawtooth',
      dur: 1.3,
      gain: 0.16,
      hold: 0.9,
      vib: 18,
      vibDepth: 25,
      lp: 1400,
      attack: 0.1,
    });
    t({
      freq: 110,
      to: 65,
      type: 'sawtooth',
      dur: 0.9,
      gain: 0.16,
      hold: 0.9,
      vib: 22,
      vibDepth: 25,
      lp: 1400,
      at: 1.3,
    });
    n({ dur: 0.4, gain: 0.5, at: 2.2, cutoff: 500 });
    t({ freq: 80, to: 45, dur: 0.4, gain: 0.4, at: 2.2 });
  },
  thunder: ({ n }) => {
    n({ dur: 0.3, gain: 0.5, cutoff: 6000 });
    n({ dur: 2.6, gain: 0.7, at: 0.1, cutoff: 500, attack: 0.3 });
    n({ dur: 1.5, gain: 0.45, at: 1.0, cutoff: 280, attack: 0.2 });
  },
  slide: ({ t }) => {
    const o = { dur: 0.7, gain: 0.16, hold: 0.95, vib: 5, vibDepth: 10 };
    t({ ...o, freq: 400, to: 1600 });
    t({ ...o, freq: 1600, to: 350, at: 0.7, dur: 0.8 });
    t({ ...o, freq: 350, to: 1800, at: 1.5 });
  },
  frog: ({ t, rep }) =>
    rep(5, 0.55, (_, at) =>
      [0, 0.15].forEach((d) =>
        t({
          freq: 180,
          to: 140,
          type: 'sawtooth',
          dur: 0.12,
          gain: 0.25,
          at: at + d,
          lp: 900,
          vib: 40,
          vibDepth: 30,
        })
      )
    ),
  owl: ({ t }) => {
    const o = {
      type: 'triangle' as const,
      gain: 0.22,
      hold: 0.7,
      attack: 0.04,
    };
    t({ ...o, freq: 420, to: 380, dur: 0.35 });
    t({ ...o, freq: 400, to: 370, dur: 0.2, at: 0.55 });
    t({ ...o, freq: 400, to: 370, dur: 0.2, at: 0.8 });
    t({ ...o, freq: 420, to: 360, dur: 1.0, at: 1.15, vib: 5, vibDepth: 6 });
  },
  meow: ({ t }) => {
    const o = {
      type: 'sawtooth' as const,
      gain: 0.14,
      lp: 2000,
      vib: 6,
      vibDepth: 10,
      hold: 0.6,
    };
    t({ ...o, freq: 500, to: 820, dur: 0.35 });
    t({ ...o, freq: 820, to: 450, dur: 0.6, at: 0.35 });
    t({ ...o, freq: 550, to: 900, dur: 0.25, at: 1.2 });
    t({ ...o, freq: 900, to: 480, dur: 0.75, at: 1.45 });
  },
  gong: ({ t, n }) => {
    n({ dur: 0.1, gain: 0.3, cutoff: 3000 });
    [1, 1.01, 2.76, 5.4, 8.9].forEach((mul, i) =>
      t({
        freq: 110 * mul,
        dur: 3 - i * 0.45,
        gain: 0.22 / (i + 1),
        attack: 0.01,
      })
    );
  },
  woof: ({ t, n }) => {
    [0, 0.35, 1.1, 1.45].forEach((at) => {
      t({
        freq: 220,
        to: 130,
        type: 'sawtooth',
        dur: 0.2,
        gain: 0.3,
        at,
        lp: 1200,
      });
      n({ dur: 0.15, gain: 0.22, at, cutoff: 1800 });
    });
    t({
      freq: 90,
      type: 'sawtooth',
      dur: 0.6,
      gain: 0.2,
      at: 1.85,
      lp: 500,
      vib: 30,
      vibDepth: 10,
      hold: 0.6,
    });
  },
  quack: ({ t, rep }) =>
    rep(5, 0.5, (_, at) => {
      t({
        freq: 650,
        to: 520,
        type: 'sawtooth',
        dur: 0.28,
        gain: 0.12,
        at,
        lp: 1600,
      });
      t({
        freq: 330,
        to: 300,
        type: 'square',
        dur: 0.28,
        gain: 0.1,
        at,
        lp: 1500,
      });
    }),
  crickets: ({ t, rep }) =>
    rep(4, 0.55, (c, at) =>
      [0, 0.28].forEach((off, k) =>
        rep(4, 0.045, (_, a) =>
          t({
            freq: k ? 4800 : 4400,
            dur: 0.035,
            gain: 0.07,
            at: at + off + a + c * 0.01,
          })
        )
      )
    ),
  howl: ({ t }) => {
    const o = {
      type: 'triangle' as const,
      gain: 0.2,
      hold: 0.9,
      vib: 5,
      vibDepth: 8,
      attack: 0.15,
    };
    t({ ...o, freq: 300, to: 700, dur: 0.8 });
    t({ ...o, freq: 700, to: 650, dur: 1.0, at: 0.8, attack: 0.01 });
    t({ ...o, freq: 650, to: 250, dur: 0.9, at: 1.8, attack: 0.01, hold: 0.3 });
  },
  wahwah: ({ t, mel }) => {
    const o = {
      type: 'sawtooth' as const,
      gain: 0.16,
      lp: 1400,
      hold: 0.7,
      attack: 0.04,
    };
    mel([65, 64, 63], 0.45, { ...o, dur: 0.42 });
    t({ ...o, freq: m(62), dur: 1.3, at: 1.35, vib: 6, vibDepth: 10 });
  },
  fanfare: ({ t }) => {
    const o = { type: 'sawtooth' as const, gain: 0.13, lp: 2500, hold: 0.7 };
    [
      [67, 0, 0.13],
      [67, 0.15, 0.13],
      [67, 0.3, 0.13],
      [72, 0.45, 0.5],
      [67, 1.0, 0.18],
      [72, 1.2, 1.0],
    ].forEach(([n = 0, at = 0, dur = 0]) => {
      t({ ...o, freq: m(n), at, dur });
      t({ ...o, type: 'triangle', freq: m(n - 12), at, dur, gain: 0.1 });
    });
  },
  tada: (k) => {
    k.t({ freq: m(72), type: 'sawtooth', dur: 0.12, gain: 0.1, lp: 3000 });
    chord(k, [72, 76, 79, 84], {
      type: 'sawtooth',
      dur: 2.0,
      gain: 0.06,
      hold: 0.5,
      at: 0.15,
      lp: 3000,
    });
    k.n({ dur: 1.5, gain: 0.12, at: 0.15, cutoff: 5000, type: 'highpass' });
  },
  harp: (k) => {
    k.mel([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91], 0.07, {
      type: 'triangle',
      dur: 1.4,
      gain: 0.1,
    });
    chord(k, [72, 76, 79], { type: 'triangle', dur: 1.5, gain: 0.1, at: 1.1 });
  },
  musicbox: ({ t, mel }) => {
    mel([84, 88, 91, 88, 84, 91, 96, 91, 88, 84], 0.22, {
      dur: 0.9,
      gain: 0.14,
    });
    t({ freq: m(96) * 2, dur: 0.6, gain: 0.02, at: 1.32 });
  },
  organ: (k) => {
    const o = {
      type: 'triangle' as const,
      gain: 0.13,
      hold: 0.8,
      attack: 0.02,
    };
    k.mel([81, 79, 81], 0.12, { ...o, dur: 0.11 });
    k.mel([79, 77, 76, 74, 73], 0.12, { ...o, dur: 0.11, at: 0.75 });
    chord(k, [50, 57, 62, 65, 69], {
      ...o,
      dur: 1.6,
      gain: 0.06,
      at: 1.4,
      attack: 0.05,
    });
    chord(k, [62, 74], { dur: 1.6, gain: 0.04, at: 1.4, hold: 0.8 });
  },
  theremin: ({ t }) => {
    const o = { gain: 0.16, vib: 6, vibDepth: 15, hold: 0.95, attack: 0.1 };
    t({ ...o, freq: 500, to: 900, dur: 1.0 });
    t({ ...o, freq: 900, to: 600, dur: 0.8, at: 1.0, attack: 0.01 });
    t({
      ...o,
      freq: 600,
      to: 1000,
      dur: 0.8,
      at: 1.8,
      attack: 0.01,
      hold: 0.6,
    });
  },
  alarm: ({ t, rep }) =>
    [0, 1.2].forEach((start) =>
      rep(13, 0.075, (i, at) =>
        t({
          freq: i % 2 ? 2100 : 2350,
          type: 'square',
          dur: 0.06,
          gain: 0.06,
          at: start + at,
        })
      )
    ),
  ringring: ({ t, rep }) =>
    [0, 1.2].forEach((start) =>
      rep(20, 0.045, (i, at) =>
        t({
          freq: i % 2 ? 440 : 480,
          type: 'triangle',
          dur: 0.05,
          gain: 0.16,
          at: start + at,
        })
      )
    ),
  robot: ({ t, rep }) => {
    const f = [600, 900, 450, 1200, 750, 300, 1000, 520, 880, 400, 1300, 650];
    rep(f.length, 0.17, (i, at) =>
      t({ freq: f[i]!, type: 'square', dur: 0.13, gain: 0.07, at })
    );
    t({ freq: 800, to: 150, type: 'square', dur: 0.4, gain: 0.08, at: 2.05 });
  },
  powerdown: ({ t }) => {
    t({
      freq: 900,
      to: 40,
      type: 'sawtooth',
      dur: 2.2,
      gain: 0.15,
      lp: 2000,
      hold: 0.3,
    });
    t({
      freq: 450,
      to: 20,
      type: 'square',
      dur: 2.2,
      gain: 0.05,
      hold: 0.3,
      vib: 8,
      vibDepth: 20,
    });
  },
  powerup: ({ t, mel }) => {
    mel([60, 64, 67, 72, 64, 67, 72, 76, 67, 72, 76, 79, 72, 76, 79, 84], 0.1, {
      type: 'square',
      dur: 0.1,
      gain: 0.07,
    });
    t({
      freq: m(84),
      type: 'square',
      dur: 0.8,
      gain: 0.07,
      at: 1.6,
      hold: 0.6,
      vib: 8,
      vibDepth: 15,
    });
  },
  coins: ({ t, rep }) =>
    rep(12, 0.17, (i, at) => {
      const up = 2 ** ((i % 3) / 12);
      t({ freq: 988 * up, type: 'square', dur: 0.08, gain: 0.07, at });
      t({
        freq: 1319 * up,
        type: 'square',
        dur: 0.2,
        gain: 0.07,
        at: at + 0.07,
      });
    }),
  treasure: (k) => {
    k.rep(16, 0.06, (i, at) =>
      k.t({ freq: 1500 + (i % 4) * 300, dur: 0.12, gain: 0.08, at })
    );
    chord(k, [72, 76, 79, 84], {
      type: 'square',
      dur: 1.2,
      gain: 0.04,
      at: 1.0,
      hold: 0.5,
    });
    k.rep(6, 0.12, (i, at) =>
      k.t({ freq: 2637 - i * 100, dur: 0.15, gain: 0.05, at: 1.3 + at })
    );
  },
  heartbeat: ({ t }) =>
    [0, 0.8, 1.45, 2.0].forEach((at) => {
      t({ freq: 60, to: 40, dur: 0.18, gain: 0.7, at });
      t({ freq: 55, to: 38, dur: 0.22, gain: 0.5, at: at + 0.2 });
    }),
  ticktock: ({ t, n, rep }) => {
    rep(8, 0.3, (i, at) => {
      t({
        freq: i % 2 ? 800 : 1050,
        type: 'triangle',
        dur: 0.05,
        gain: 0.25,
        at,
      });
      n({ dur: 0.02, gain: 0.1, at, cutoff: 4000, type: 'highpass' });
    });
    t({ freq: m(88), dur: 0.8, gain: 0.2, at: 2.2 });
  },
  chains: ({ t, n, rep }) => {
    rep(18, 0.11, (i, at) => {
      const a = at + (i % 3) * 0.02;
      n({
        dur: 0.04 + (i % 2) * 0.03,
        gain: 0.2,
        at: a,
        cutoff: 5000,
        type: 'highpass',
      });
      t({ freq: i % 2 ? 2600 : 3100, dur: 0.08, gain: 0.03, at: a });
    });
    t({ freq: 1800, dur: 0.5, gain: 0.08, at: 2.05 });
    n({ dur: 0.15, gain: 0.35, at: 2.05, cutoff: 3000 });
  },
  cackle: ({ t, rep }) => {
    rep(9, 0.2, (i, at) => {
      const f = 900 - i * 30;
      t({
        freq: f,
        to: f * 0.8,
        type: 'sawtooth',
        dur: 0.14,
        gain: 0.11,
        at,
        lp: 2500,
        vib: 25,
        vibDepth: 40,
      });
    });
    t({
      freq: 800,
      to: 400,
      type: 'sawtooth',
      dur: 0.6,
      gain: 0.11,
      at: 1.85,
      lp: 2500,
      vib: 25,
      vibDepth: 40,
    });
  },
  bats: ({ t, n, rep }) => {
    rep(14, 0.15, (i, at) =>
      t({
        freq: 5000,
        to: 7000,
        dur: 0.05,
        gain: 0.05,
        at: at + (i % 2) * 0.04,
      })
    );
    rep(20, 0.1, (_, at) =>
      n({ dur: 0.05, gain: 0.08, at, cutoff: 800, type: 'bandpass', q: 1 })
    );
  },
  spooky: ({ t }) => {
    const o = { vib: 5, vibDepth: 15, hold: 0.9 };
    t({ ...o, freq: 300, to: 600, dur: 1.0, gain: 0.18, attack: 0.3 });
    t({ ...o, freq: 600, to: 250, dur: 1.6, gain: 0.18, at: 1.0, hold: 0.5 });
    t({ ...o, freq: 450, to: 900, dur: 1.0, gain: 0.05, attack: 0.3 });
    t({ ...o, freq: 900, to: 375, dur: 1.6, gain: 0.05, at: 1.0, hold: 0.5 });
  },
  drumroll: ({ t, n, rep }) => {
    rep(28, 0.055, (i, at) =>
      n({
        dur: 0.05,
        gain: 0.08 + i * 0.006,
        at,
        cutoff: 2000,
        type: 'highpass',
      })
    );
    n({ dur: 1.2, gain: 0.35, at: 1.6, cutoff: 3000, type: 'highpass' });
    t({ freq: 120, to: 40, dur: 0.4, gain: 0.6, at: 1.6 });
  },
  airhorn: (k) =>
    [
      [0, 0.3],
      [0.4, 0.3],
      [0.8, 1.4],
    ].forEach(([at = 0, dur = 0]) =>
      [466, 470, 932].forEach((f) =>
        k.t({
          freq: f,
          type: 'sawtooth',
          dur,
          gain: 0.08,
          hold: 0.9,
          at,
          lp: 3000,
        })
      )
    ),
  scratch: ({ t, n, rep }) => {
    rep(6, 0.22, (i, at) => {
      const up = i % 2 === 0;
      t({
        freq: up ? 300 : 900,
        to: up ? 900 : 300,
        type: 'sawtooth',
        dur: 0.16,
        gain: 0.1,
        at,
        lp: 2500,
      });
      n({
        dur: 0.16,
        gain: 0.25,
        at,
        cutoff: up ? 1200 : 3000,
        to: up ? 3000 : 1200,
        type: 'bandpass',
        q: 2,
      });
    });
    t({
      freq: 300,
      to: 40,
      type: 'sawtooth',
      dur: 0.9,
      gain: 0.14,
      at: 1.4,
      lp: 1500,
    });
  },
  sproing: ({ t }) => {
    t({ freq: 300, to: 600, type: 'triangle', dur: 0.1, gain: 0.2 });
    t({ freq: 220, dur: 1.4, gain: 0.25, at: 0.08, vib: 18, vibDepth: 120 });
    t({ freq: 300, to: 600, type: 'triangle', dur: 0.1, gain: 0.15, at: 1.4 });
    t({ freq: 260, dur: 0.8, gain: 0.18, at: 1.48, vib: 22, vibDepth: 90 });
  },
  warp: ({ t, n }) => {
    t({
      freq: 80,
      to: 2000,
      type: 'sawtooth',
      dur: 1.4,
      gain: 0.1,
      lp: 3000,
      vib: 8,
      vibDepth: 30,
      hold: 0.8,
    });
    t({ freq: 160, to: 4000, dur: 1.4, gain: 0.06, hold: 0.8 });
    n({
      dur: 1.2,
      gain: 0.25,
      at: 0.8,
      cutoff: 300,
      to: 5000,
      type: 'bandpass',
      q: 1.5,
    });
    t({ freq: 1200, to: 300, dur: 0.25, gain: 0.25, at: 2.05 });
  },
  sonar: ({ t }) =>
    [0, 1.2].forEach((at) =>
      [0, 1, 2].forEach((e) =>
        t({ freq: 1200, dur: 1.1, gain: 0.25 * 0.5 ** e, at: at + e * 0.45 })
      )
    ),
  zap: ({ t, n, rep }) => {
    t({
      freq: 60,
      type: 'sawtooth',
      dur: 1.6,
      gain: 0.12,
      hold: 0.8,
      vib: 50,
      vibDepth: 30,
      lp: 1500,
    });
    rep(16, 0.07, (i, at) =>
      n({
        dur: 0.04,
        gain: 0.2,
        at: at + (i % 3) * 0.02,
        cutoff: 3000,
        type: 'highpass',
      })
    );
    t({
      freq: 2000,
      to: 60,
      type: 'sawtooth',
      dur: 0.5,
      gain: 0.14,
      at: 1.7,
      lp: 4000,
    });
    n({ dur: 0.4, gain: 0.3, at: 1.7, cutoff: 6000 });
  },
  roar: ({ t, n }) => {
    t({
      freq: 90,
      to: 70,
      type: 'sawtooth',
      dur: 2.1,
      gain: 0.3,
      attack: 0.2,
      hold: 0.6,
      vib: 25,
      vibDepth: 20,
      lp: 800,
    });
    t({
      freq: 140,
      to: 100,
      type: 'sawtooth',
      dur: 2.1,
      gain: 0.2,
      attack: 0.2,
      hold: 0.6,
      vib: 30,
      vibDepth: 25,
      lp: 900,
    });
    n({ dur: 2.2, gain: 0.35, cutoff: 1500, attack: 0.2 });
  },
  choir: (k) =>
    [60, 64, 67, 72].forEach((note) =>
      [-4, 0, 4].forEach((cents) =>
        k.t({
          freq: m(note) * 2 ** (cents / 1200),
          type: 'sawtooth',
          dur: 2.8,
          gain: 0.03,
          attack: 0.4,
          hold: 0.75,
          lp: 1200,
          vib: 5,
          vibDepth: 3,
        })
      )
    ),
  victory: (k) => {
    const o = { type: 'sawtooth' as const, gain: 0.05, lp: 3000 };
    chord(k, [48, 55, 60, 64, 67, 72], { ...o, dur: 0.5 });
    chord(k, [48, 55, 60, 64, 67, 72], { ...o, dur: 0.3, at: 0.6 });
    chord(k, [53, 60, 65, 69, 72, 77], { ...o, dur: 1.8, at: 0.9, hold: 0.6 });
    [0, 0.6, 0.9].forEach((at) =>
      k.t({ freq: 70, to: 50, dur: 0.6, gain: 0.5, at })
    );
  },
  quake: ({ t, n, rep }) => {
    n({ dur: 3.0, gain: 0.9, cutoff: 220, to: 120, attack: 0.5 });
    t({
      freq: 40,
      dur: 3.0,
      gain: 0.5,
      attack: 0.4,
      hold: 0.5,
      vib: 6,
      vibDepth: 6,
    });
    rep(8, 0.3, (_, at) =>
      n({ dur: 0.2, gain: 0.2, at: 0.4 + at, cutoff: 900 })
    );
  },
  meteor: ({ t, n }) => {
    t({ freq: 2500, to: 300, dur: 1.4, gain: 0.12, attack: 0.2, hold: 0.7 });
    n({ dur: 1.5, gain: 0.8, at: 1.4, cutoff: 1500 });
    t({ freq: 80, to: 25, dur: 1.4, gain: 0.6, at: 1.4 });
  },
  royal: (k) => {
    const o = { type: 'sawtooth' as const, gain: 0.12, lp: 2500, hold: 0.7 };
    [
      [60, 0, 0.12],
      [60, 0.15, 0.12],
      [60, 0.3, 0.12],
      [67, 0.45, 0.5],
      [64, 1.0, 0.2],
      [67, 1.25, 0.2],
    ].forEach(([n = 0, at = 0, dur = 0]) => k.t({ ...o, freq: m(n), at, dur }));
    chord(k, [60, 64, 67, 72], { ...o, gain: 0.06, at: 1.5, dur: 1.4 });
    [1, 2.76, 5.4].forEach((mul, i) =>
      k.t({
        freq: 110 * mul,
        dur: 1.5 - i * 0.3,
        gain: 0.2 / (i + 1),
        at: 1.5,
        attack: 0.01,
      })
    );
  },
};

let trapBus: GainNode | null = null;

/**
 * The sound a trap makes when it catches you: chosen by the trap's owner.
 * Each one gets its own bus, and a new one fades the last out, so rapid
 * previews in the shop never pile up.
 */
export const playTrapSound = (id: TrapSoundId): void => {
  const c = audio();
  if (!c || !master || !enabled) return;
  if (trapBus) {
    const old = trapBus;
    const now = c.currentTime;
    old.gain.cancelScheduledValues(now);
    old.gain.setValueAtTime(old.gain.value, now);
    old.gain.linearRampToValueAtTime(0, now + 0.08);
    setTimeout(() => old.disconnect(), 200);
  }
  const bus = c.createGain();
  bus.connect(master);
  trapBus = bus;
  duckMusic(3.2);
  const kit: Kit = {
    t: (o) => tone({ ...o, out: bus }),
    n: (o) => burst({ ...o, out: bus }),
    mel: (notes, step, o) =>
      notes.forEach((n, i) =>
        tone({ ...o, freq: m(n), at: (o.at ?? 0) + i * step, out: bus })
      ),
    rep: (n, every, fn) => {
      for (let i = 0; i < n; i++) fn(i, i * every);
    },
  };
  (RECIPES[id] ?? RECIPES.snap)(kit);
};

// ---------- music: a light, thrilling loop ----------

/**
 * A quiet suspense loop at 104 BPM in A minor: a syncopated bass pulse over
 * a soft heartbeat kick, light arpeggio plucks, ticking hats and a low pad.
 * Am - F - Dm - E, four bars, round and round. Notes are scheduled a little
 * ahead on the audio clock, so timing stays tight even if the page stutters.
 */
const BPM = 104;
const STEP = 60 / BPM / 4; // one 16th note, in seconds
const MUSIC_LEVEL = 0.6;
const BARS = [
  { root: 45, tones: [69, 72, 76] }, // Am
  { root: 41, tones: [65, 69, 72] }, // F
  { root: 38, tones: [62, 65, 69] }, // Dm
  { root: 40, tones: [68, 71, 76] }, // E (G#: the tense one)
];
const BASS_STEPS = new Set([0, 3, 6, 8, 11, 14]);
const ARP = [0, -1, 1, 2, -1, 1, 0, 2, 1, -1, 2, 1, 0, 2, -1, 1];
let music: GainNode | null = null;

const scheduleStep = (bus: GainNode, step: number, when: number): void => {
  const bar = BARS[Math.floor(step / 16) % BARS.length]!;
  const s = step % 16;
  const out = bus;
  // Heartbeat kick on the beat pairs: lub (1) and dub (3).
  if (s === 0 || s === 8)
    tone({ freq: 70, to: 42, dur: 0.22, gain: 0.16, when, out });
  if (BASS_STEPS.has(s))
    tone({
      freq: m(bar.root),
      type: 'triangle',
      dur: STEP * 1.6,
      gain: 0.09,
      when,
      lp: 700,
      out,
    });
  const n = ARP[s]!;
  if (n >= 0)
    tone({
      freq: m(bar.tones[n]!),
      type: 'triangle',
      dur: STEP * 2.2,
      gain: s % 4 === 0 ? 0.045 : 0.03,
      when,
      lp: 2600,
      out,
    });
  if (s % 4 === 2)
    burst({ dur: 0.04, gain: 0.03, when, cutoff: 7000, type: 'highpass', out });
  // A low pad under each bar, swelling in.
  if (s === 0)
    [bar.root + 12, bar.root + 19].forEach((note) =>
      tone({
        freq: m(note),
        dur: STEP * 16,
        gain: 0.025,
        attack: 0.8,
        hold: 0.75,
        when,
        out,
      })
    );
  // Every fourth bar ends with a rising tick-tock: tension before the loop.
  if (step % 64 >= 60)
    tone({
      freq: m(81 + (step % 4) * 2),
      type: 'square',
      dur: 0.05,
      gain: 0.015,
      when,
      out,
    });
};

function startAmbient(): void {
  const c = audio();
  if (!c || !master || !enabled || ambient) return;
  const bus = c.createGain();
  bus.gain.value = 0;
  bus.gain.linearRampToValueAtTime(MUSIC_LEVEL, c.currentTime + 2.5);
  bus.connect(master);
  music = bus;
  let step = 0;
  let next = c.currentTime + 0.1;
  const timer = setInterval(() => {
    // Keep 0.2s of notes queued; catch up quietly after a stall.
    if (next < c.currentTime) next = c.currentTime + 0.05;
    while (next < c.currentTime + 0.2) {
      scheduleStep(bus, step, next);
      next += STEP;
      step++;
    }
  }, 50);
  ambient = {
    stop: () => {
      clearInterval(timer);
      const t = c.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(() => bus.disconnect(), 600);
      music = null;
    },
  };
}

let duckUntil = 0;

/**
 * Pull the music down while a trap sound or prize plays, then bring it back.
 * Overlapping ducks only ever extend the quiet, never cut it short.
 */
const duckMusic = (seconds: number): void => {
  const c = audio();
  if (!c || !music) return;
  const t = c.currentTime;
  const until = Math.max(duckUntil, t + seconds);
  duckUntil = until;
  const low = MUSIC_LEVEL * 0.25;
  music.gain.cancelScheduledValues(t);
  music.gain.setValueAtTime(music.gain.value, t);
  music.gain.linearRampToValueAtTime(low, t + 0.08);
  music.gain.setValueAtTime(low, until);
  music.gain.linearRampToValueAtTime(MUSIC_LEVEL, until + 0.8);
};

function stopAmbient(): void {
  ambient?.stop();
  ambient = null;
}
