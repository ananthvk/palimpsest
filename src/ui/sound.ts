// Quiet music made on the spot. Each world has its own scale, taken from its seed. War makes it restless and
// great events ring a bell. Nothing here is recorded.
import { E } from './engine';
let ctx: AudioContext | null = null, out: GainNode, wet: GainNode, timer = 0, chord = 0, beat = 0, seen = 0; let pad: { o: OscillatorNode; g: GainNode }[] = [];
const SCALES = [[0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 6, 7, 9, 11], [0, 1, 3, 5, 7, 8, 10], [0, 2, 3, 7, 8], [0, 2, 5, 7, 10], [0, 2, 4, 7, 9]];
const seed = () => E.save?.cfg.seed ?? 1, scale = () => SCALES[seed() % SCALES.length], base = () => 98 * 2 ** ((seed() % 7) / 12);
const hz = (d: number) => { const s = scale(), o = Math.floor(d / s.length); return base() * 2 ** (o + s[((d % s.length) + s.length) % s.length] / 12); };
function pluck(f: number, v: number, len = 2.4, type: OscillatorType = 'triangle') { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len + 0.1); }
function drum(v: number) { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + 0.6); }
function tick() {
  if (!ctx) return; const s = E.f?.stats, war = s ? Math.min(1, s.wars / Math.max(6, s.states * 0.5)) : 0; beat++;
  if (beat % 16 === 1) { chord = [0, 3, 4, 2, 5, 0, 1, 4][Math.floor(beat / 16) % 8]; const t = ctx.currentTime; pad.forEach((p, i) => p.o.frequency.setTargetAtTime(hz(chord + [0, 2, 4][i % 3] + (i > 2 ? scale().length : 0)) * (i % 2 ? 1.003 : 0.998), t, 1.4)); }
  if (Math.random() < 0.34) pluck(hz(chord + [0, 2, 4, 7, 9, 11][Math.floor(Math.random() * 6)] + scale().length), 0.05 + Math.random() * 0.04, 1.6 + Math.random() * 2);
  if (E.speed && war > 0.25 && (beat % 8 === 1 || (war > 0.55 && beat % 8 === 5) || (war > 0.8 && beat % 8 === 4))) drum(0.13 * war);
  const ev = E.evs; if (seen > ev.length) seen = ev.length; let god = false, big = false, plea = false, deal = false, end = false; for (let i = Math.max(seen, ev.length - 40); i < ev.length; i++) { const s = ev[i].s; if (ev[i].k === 'war' && s.includes('empty their silos')) end = true; else if (s.startsWith('A prayer reaches')) plea = true; else if (ev[i].k === 'god' && / speaks to .*: /.test(s)) deal = true; else if (ev[i].k === 'god') god = true; else if (ev[i].i >= 3) big = true; } seen = ev.length;
  const oct = scale().length; if (plea) [0, 2, 4].forEach((d, i) => setTimeout(() => pluck(hz(d + oct * 2), 0.09, 2.6, 'sine'), i * 170)); // a question, rising
  if (deal) { pluck(hz(oct), 0.1, 3.2); setTimeout(() => pluck(hz(4 + oct), 0.08, 3.2), 260); } if (end) for (let i = 0; i < 7; i++) setTimeout(() => drum(0.5 - i * 0.05), i * 210);
  if (E.speed <= 10 || god) { if (god) { const f = hz(scale().length * 3); pluck(f, 0.07, 4, 'sine'); pluck(f * 2.76, 0.025, 3, 'sine'); } else if (big) { pluck(hz(chord + scale().length * 2), 0.07, 3.5, 'sine'); pluck(hz(chord + 4 + scale().length * 2), 0.05, 3.5, 'sine'); } }
}
export const sound = {
  on: false,
  toggle() { if (this.on) this.stop(); else this.start(); try { localStorage.setItem('elsewhen-sound', this.on ? '1' : ''); } catch { /* private window */ } E.bump(); },
  start() {
    if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); const n = ctx.sampleRate * 3, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (const c of [0, 1]) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6; } const rv = ctx.createConvolver(); rv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(rv); rv.connect(out);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(out); lp.connect(wet); for (let i = 0; i < 5; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = hz([0, 2, 4][i % 3]); g.gain.value = 0.022; o.connect(g); g.connect(lp); o.start(); pad.push({ o, g }); } }
    void ctx.resume(); out.gain.setTargetAtTime(1.6, ctx.currentTime, 0.8); clearInterval(timer); seen = E.evs.length; timer = window.setInterval(tick, 330); this.on = true;
  },
  stop() { if (ctx) { out.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => { if (!this.on) void ctx?.suspend(); }, 900); } clearInterval(timer); this.on = false; },
};
document.addEventListener('visibilitychange', () => { if (!ctx || !sound.on) return; if (document.hidden) void ctx.suspend(); else void ctx.resume(); });
