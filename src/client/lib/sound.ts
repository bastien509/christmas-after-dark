// Synthesised sounds (no files): footsteps in snow, a clue chime, a page turn, sleigh bells.
// Off until the player turns them on; silenced when the page is hidden.
import { store } from './platform';

let ctx: AudioContext | null = null;
let on = store.get('sound') === '1';
const audio = (): AudioContext | null => {
  if (!on) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ctx) void ctx.suspend();
});
function tone(f: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.08) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.value = f;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(start: number, dur: number, freq: number, vol = 0.15) {
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf;
  f.type = 'lowpass';
  f.frequency.value = freq;
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(a.currentTime + start);
}
export const sound = {
  get enabled() {
    return on;
  },
  toggle() {
    on = !on;
    store.set('sound', on ? '1' : '0');
    if (on) this.bells();
    return on;
  },
  steps() {
    noise(0, 0.12, 900);
    noise(0.22, 0.12, 800);
  },
  clue() {
    tone(988, 0, 0.25, 'triangle');
    tone(1319, 0.08, 0.35, 'triangle');
  },
  page() {
    noise(0, 0.18, 3000, 0.08);
  },
  bells() {
    [1568, 2093, 1760, 2349].forEach((f, i) => tone(f, i * 0.07, 0.35, 'triangle', 0.05));
  },
  wrong() {
    tone(220, 0, 0.3, 'sawtooth', 0.04);
    tone(185, 0.15, 0.4, 'sawtooth', 0.04);
  },
  solve() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.6, 'triangle', 0.07));
    this.bells();
  },
};
