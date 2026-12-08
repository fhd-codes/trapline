import type { TrapSoundId } from '../../shared/api';

/**
 * Every sound is synthesised with Web Audio: no audio files, nothing to
 * license, a few KB of code. Browsers only allow audio after a user gesture,
 * so the context is created lazily on the first tap. A setting in
 * localStorage mutes everything; the ambient bed follows the same switch.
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

/** Call from a user gesture: resumes the context and starts the ambient bed. */
export const unlock = (): void => {
  if (!enabled) return;
  const c = audio();
  if (c && c.state === 'suspended') void c.resume();
  startAmbient();
};

// ---------- building blocks ----------

type Tone = {
  freq: number;
  to?: number;
  type?: OscillatorType;
  dur: number;
  gain?: number;
  at?: number;
  attack?: number;
};

const tone = ({
  freq,
  to,
  type = 'sine',
  dur,
  gain = 0.3,
  at = 0,
  attack = 0.005,
}: Tone): void => {
  const c = audio();
  if (!c || !master || !enabled) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
};

const noise = (dur: number, gain = 0.3, at = 0, cutoff = 1200): void => {
  const c = audio();
  if (!c || !master || !enabled) return;
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(60, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
};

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

export const sfxArm = (): void => {
  tone({ freq: 140, to: 90, type: 'sawtooth', dur: 0.18, gain: 0.12 });
  tone({ freq: 1800, type: 'square', dur: 0.03, gain: 0.05, at: 0.12 });
};

/** The sound a trap makes when it catches you: chosen by the trap's owner. */
export const playTrapSound = (id: TrapSoundId): void => {
  switch (id) {
    case 'snap':
      noise(0.12, 0.5, 0, 3000);
      tone({ freq: 180, to: 60, type: 'square', dur: 0.15, gain: 0.25 });
      break;
    case 'beep':
      [0, 0.16, 0.32].forEach((at) =>
        tone({ freq: 1000, type: 'square', dur: 0.12, gain: 0.12, at })
      );
      break;
    case 'boing':
      tone({ freq: 140, to: 520, type: 'sine', dur: 0.12, gain: 0.35 });
      tone({ freq: 520, to: 110, type: 'sine', dur: 0.45, gain: 0.3, at: 0.1 });
      break;
    case 'honk':
      tone({ freq: 330, to: 300, type: 'sawtooth', dur: 0.22, gain: 0.2 });
      tone({
        freq: 415,
        to: 380,
        type: 'sawtooth',
        dur: 0.28,
        gain: 0.18,
        at: 0.24,
      });
      break;
    case 'squeak':
      tone({ freq: 900, to: 1800, type: 'triangle', dur: 0.09, gain: 0.2 });
      tone({
        freq: 1800,
        to: 1100,
        type: 'triangle',
        dur: 0.14,
        gain: 0.18,
        at: 0.09,
      });
      break;
    case 'boom':
      noise(0.9, 0.7, 0, 900);
      tone({ freq: 90, to: 30, type: 'sine', dur: 0.8, gain: 0.6 });
      break;
    case 'gong':
      [1, 2.76, 5.4].forEach((m, i) =>
        tone({
          freq: 110 * m,
          type: 'sine',
          dur: 1.8 - i * 0.4,
          gain: 0.25 / (i + 1),
          attack: 0.01,
        })
      );
      break;
  }
};

// ---------- ambient bed: a low dungeon drone with the odd water drip ----------

function startAmbient(): void {
  const c = audio();
  if (!c || !master || !enabled || ambient) return;
  const bed = c.createGain();
  bed.gain.value = 0;
  bed.gain.linearRampToValueAtTime(0.045, c.currentTime + 3);
  bed.connect(master);
  const oscs = [55, 82.4, 110.2].map((f, i) => {
    const o = c.createOscillator();
    o.type = i === 1 ? 'triangle' : 'sine';
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.value = i === 0 ? 0.6 : 0.25;
    // Slow swell so the drone breathes.
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.07 + i * 0.03;
    const depth = c.createGain();
    depth.gain.value = 0.15;
    lfo.connect(depth).connect(g.gain);
    o.connect(g).connect(bed);
    o.start();
    lfo.start();
    return [o, lfo];
  });
  const drip = setInterval(() => {
    if (Math.random() < 0.5)
      tone({
        freq: 1400 + Math.random() * 600,
        to: 700,
        type: 'sine',
        dur: 0.18,
        gain: 0.03,
      });
  }, 4000);
  ambient = {
    stop: () => {
      clearInterval(drip);
      const t = c.currentTime;
      bed.gain.cancelScheduledValues(t);
      bed.gain.setValueAtTime(bed.gain.value, t);
      bed.gain.linearRampToValueAtTime(0, t + 0.4);
      oscs.flat().forEach((o) => o.stop(t + 0.5));
    },
  };
}

function stopAmbient(): void {
  ambient?.stop();
  ambient = null;
}
