// Quiet music made on the spot. Each world has its own scale and chords, taken from its seed, and moves to new chords
// with each age. The largest realm has a short tune of its own, so a new power can be heard arriving. War makes it
// restless and great events ring a bell. Nothing here is recorded.
import { SIGN } from '../sim/words/signs';
import { hash } from '../sim/rng';
import { E } from './engine';
import { onSettings, recall } from './settings';
let ctx: AudioContext | null = null;
let out: GainNode;
let wet: GainNode;
let timer = 0;
let chord = 0;
let beat = 0;
let seen = 0;
const pad: { o: OscillatorNode; g: GainNode }[] = [];
const SCALES = [
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 6, 7, 9, 11],
  [0, 1, 3, 5, 7, 8, 10],
  [0, 2, 3, 7, 8],
  [0, 2, 5, 7, 10],
  [0, 2, 4, 7, 9],
];
const seed = () => E.save?.cfg.seed ?? 1;
const scale = () => SCALES[seed() % SCALES.length];
const base = () => 98 * 2 ** ((seed() % 7) / 12);
const hz = (d: number) => {
  const s = scale();
  const o = Math.floor(d / s.length);
  return base() * 2 ** (o + s[((d % s.length) + s.length) % s.length] / 12);
};
function pluck(f: number, v: number, len = 2.4, type: OscillatorType = 'triangle', late = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + late;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(out);
  g.connect(wet);
  o.start(t);
  o.stop(t + len + 0.1);
}
function drum(v: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(g);
  g.connect(out);
  g.connect(wet);
  o.start(t);
  o.stop(t + 0.6);
}
/** Six chords for this world and age. The first is always home. */
const chords = () => {
  let h = seed();
  for (const c of E.f?.era ?? '') h = hash(h, c.charCodeAt(0));
  return [0, 1, 2, 3, 4, 5].map(i =>
    i % 3 === 0 ? [0, 0, 3][hash(h, i) % (i ? 3 : 1)] : [2, 3, 4, 5, 1][hash(h, i) % 5],
  );
};
/** The tune of a realm: five to seven notes that wander off and come back. */
function theme(id: number) {
  const n = 5 + (hash(id, 1) % 3);
  const o = scale().length * 2;
  let d = [0, 2, 4][hash(id, 2) % 3];
  let at = 0;
  for (let i = 0; i < n; i++) {
    pluck(hz(chord + d + o), 0.055, 2.2, 'sine', at);
    at += 0.33 * [1, 1, 2, 0.5, 1.5][hash(id, 20 + i) % 5];
    d = i === n - 2 ? 0 : Math.max(-3, Math.min(7, d + [-2, -1, 1, 2, 1, -1, 3][hash(id, 40 + i) % 7]));
  }
}
function tick() {
  if (!ctx) return;
  const s = E.f?.stats;
  const war = s ? Math.min(1, s.wars / Math.max(6, s.states * 0.5)) : 0;
  beat++;
  if (beat % 16 === 1) {
    chord = chords()[Math.floor(beat / 16) % 6];
    const t = ctx.currentTime;
    pad.forEach((p, i) =>
      p.o.frequency.setTargetAtTime(
        hz(chord + [0, 2, 4][i % 3] + (i > 2 ? scale().length : 0)) * (i % 2 ? 1.003 : 0.998),
        t,
        1.4,
      ),
    );
  }
  if (beat % 80 === 49 && E.f) {
    const p = E.f.pols.reduce(
      (a, q) => (!q.died && (!a || q.cells > a.cells) ? q : a),
      null as (typeof E.f.pols)[0] | null,
    );
    if (p) theme(p.id);
  }
  if (beat % 80 < 48 && Math.random() < 0.34) {
    pluck(
      hz(chord + [0, 2, 4, 7, 9, 11][Math.floor(Math.random() * 6)] + scale().length),
      0.05 + Math.random() * 0.04,
      1.6 + Math.random() * 2,
    );
  }
  if (
    E.speed &&
    war > 0.25 &&
    (beat % 8 === 1 || (war > 0.55 && beat % 8 === 5) || (war > 0.8 && beat % 8 === 4))
  ) {
    drum(0.13 * war);
  }
  const ev = E.evs;
  if (seen > ev.length) seen = ev.length;
  let god = false;
  let big = false;
  let plea = false;
  let deal = false;
  let end = false;
  for (let i = Math.max(seen, ev.length - 40); i < ev.length; i++) {
    const s = ev[i].s;
    if (ev[i].k === 'war' && s.includes(SIGN.silos)) end = true;
    else if (s.startsWith(SIGN.prayer)) plea = true;
    else if (ev[i].k === 'god' && / speaks to .*: /.test(s)) deal = true;
    else if (ev[i].k === 'god') god = true;
    else if (ev[i].i >= 3) big = true;
  }
  seen = ev.length;
  const oct = scale().length;
  if (plea) [0, 2, 4].forEach((d, i) => setTimeout(() => pluck(hz(d + oct * 2), 0.09, 2.6, 'sine'), i * 170)); // a question, rising
  if (deal) {
    pluck(hz(oct), 0.1, 3.2);
    setTimeout(() => pluck(hz(4 + oct), 0.08, 3.2), 260);
  }
  if (end) for (let i = 0; i < 7; i++) setTimeout(() => drum(0.5 - i * 0.05), i * 210);
  if (E.speed <= 10 || god) {
    if (god) {
      const f = hz(scale().length * 3);
      pluck(f, 0.07, 4, 'sine');
      pluck(f * 2.76, 0.025, 3, 'sine');
    } else if (big) {
      pluck(hz(chord + scale().length * 2), 0.07, 3.5, 'sine');
      pluck(hz(chord + 4 + scale().length * 2), 0.05, 3.5, 'sine');
    }
  }
}
/** How loud everything is. The player's volume runs from 0 to 1. */
const loud = () => 1.6 * recall('volume', 1) ** 2;
let volume = recall('volume', 1);
onSettings(() => {
  if (volume === recall('volume', 1)) return;
  volume = recall('volume', 1);
  if (ctx && sound.on) out.gain.setTargetAtTime(loud(), ctx.currentTime, 0.1);
});
export const sound = {
  on: false,
  toggle() {
    if (this.on) this.stop();
    else this.start();
    try {
      localStorage.setItem('elsewhen-sound', this.on ? '1' : '');
    } catch {
      /* private window */
    }
    E.bump();
  },
  start() {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0;
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -9;
      lim.ratio.value = 12;
      lim.attack.value = 0.003;
      lim.release.value = 0.2;
      out.connect(lim);
      lim.connect(ctx.destination);
      const n = ctx.sampleRate * 3;
      const ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (const c of [0, 1]) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6;
      }
      const rv = ctx.createConvolver();
      rv.buffer = ir;
      wet = ctx.createGain();
      wet.gain.value = 0.5;
      wet.connect(rv);
      rv.connect(out);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 520;
      lp.connect(out);
      lp.connect(wet);
      for (let i = 0; i < 5; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = i % 2 ? 'triangle' : 'sawtooth';
        o.frequency.value = hz([0, 2, 4][i % 3]);
        g.gain.value = 0.022;
        o.connect(g);
        g.connect(lp);
        o.start();
        pad.push({ o, g });
      }
    }
    void ctx.resume();
    out.gain.setTargetAtTime(loud(), ctx.currentTime, 0.8);
    clearInterval(timer);
    seen = E.evs.length;
    timer = window.setInterval(tick, 330);
    this.on = true;
  },
  stop() {
    if (ctx) {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(() => {
        if (!this.on) void ctx?.suspend();
      }, 900);
    }
    clearInterval(timer);
    this.on = false;
  },
};
document.addEventListener('visibilitychange', () => {
  if (!ctx || !sound.on) return;
  if (document.hidden) void ctx.suspend();
  else void ctx.resume();
});
// Browsers allow no music before the first press. Someone who left it on last time gets it back then.
try {
  if (localStorage.getItem('elsewhen-sound')) {
    addEventListener(
      'click',
      () => {
        if (sound.on) return;
        sound.start();
        E.bump();
      },
      { once: true },
    );
  }
} catch {
  /* private window */
}
