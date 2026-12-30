/* 音はすべてその場で合成（素材ファイルなし） */
let ac: AudioContext | null = null, master: GainNode, music: GainNode, timer = 0, on = true;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
function tone(m: number, at: number, len: number, vol: number, type: OscillatorType = "triangle", out: AudioNode = master, slide = 0) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), at); if (slide) o.frequency.exponentialRampToValueAtTime(hz(m + slide), at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02);
}
function noise(at: number, len: number, vol: number, f: number, out: AudioNode = master) {
  if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = "bandpass"; q.frequency.value = f; g.gain.value = vol; s.connect(q).connect(g).connect(out); s.start(at);
}
export function unlock() {
  if (ac) { void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); master.gain.value = on ? 0.8 : 0; const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.32; music.connect(master); loop();
}
export function toggle() { on = !on; if (ac) master.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.03); return on; }
document.addEventListener("visibilitychange", () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });
/* The air of the forest: wind that comes and goes, slow chords far away, now and then one bright note or a bird. All made here, no recordings. */
function loop() {
  const a = ac!, b = a.createBuffer(1, a.sampleRate * 4, a.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = q * 6 * Math.min(1, i / 4000, (d.length - i) / 4000); }
  const w = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), k = a.createGain(); w.buffer = b; w.loop = true; f.type = "bandpass"; f.frequency.value = 420; f.Q.value = 0.5; g.gain.value = 0.16; l.frequency.value = 0.07; k.gain.value = 0.09; l.connect(k).connect(g.gain); w.connect(f).connect(g).connect(music); w.start(); l.start();
  const pad = (m: number, at: number, len: number, vol: number) => { const o = a.createOscillator(), e = a.createGain(); o.type = "sine"; o.frequency.value = hz(m); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(vol, at + len * 0.4); e.gain.linearRampToValueAtTime(0, at + len); o.connect(e).connect(music); o.start(at); o.stop(at + len); }, ch = [[45, 57, 64, 71], [41, 60, 64, 69], [48, 55, 64, 74], [43, 59, 62, 69]], mel = [76, 0, 83, 0, 0, 81, 0, 79, 0, 0, 74, 0, 76, 0, 0, 0]; let bar = 0, next = a.currentTime + 0.2;
  const run = () => { if (!ac) return; if (next < ac.currentTime) next = ac.currentTime + 0.1; while (next < ac.currentTime + 1.2) { ch[bar % 4].forEach((m, i) => pad(m, next, 9.5, i ? 0.10 : 0.22)); for (let i = 0; i < 4; i++) { const m = mel[(bar * 4 + i) % 16]; if (m) { tone(m, next + i * 1.75, 2.6, 0.10, "sine", music); tone(m + 12, next + i * 1.75, 1.2, 0.025, "sine", music); } } if (bar % 3 === 1) for (let i = 0; i < 3; i++) tone(100 + ((bar * 5 + i * 3) % 7), next + 3.2 + i * 0.16, 0.11, 0.035, "sine", music, 4); next += 7; bar++; } timer = window.setTimeout(run, 400); };
  clearTimeout(timer); run();
}
const now = () => (ac ? ac.currentTime : 0);
export const sfx = {
  tick: () => tone(88, now(), 0.12, 0.07, "sine"),
  tap: () => tone(84, now(), 0.09, 0.2), hop: (i: number) => { tone(67 + [0, 2, 4, 7, 9, 12][i % 6], now(), 0.14, 0.26, "sine", master, 5); noise(now(), 0.05, 0.12, 1800); },
  roll: () => { for (let i = 0; i < 5; i++) noise(now() + i * 0.055, 0.05, 0.4, 1400 + i * 260); }, dice: () => { noise(now(), 0.09, 0.7, 900); [72, 79, 84].forEach((m, i) => tone(m, now() + 0.05 + i * 0.05, 0.25, 0.22)); },
  plus: () => [76, 83, 88].forEach((m, i) => tone(m, now() + i * 0.07, 0.22, 0.2, "square")), minus: () => [64, 60, 55].forEach((m, i) => tone(m, now() + i * 0.11, 0.24, 0.24)),
  photo: () => { noise(now(), 0.05, 0.8, 3200); noise(now() + 0.09, 0.07, 0.6, 2200); }, goal: () => [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => { tone(m, now() + i * 0.1, 0.35, 0.24, "triangle"); tone(m - 12, now() + i * 0.1, 0.3, 0.12, "square"); }),
  card: () => [79, 74, 81].forEach((m, i) => tone(m, now() + i * 0.08, 0.2, 0.2)), jet: () => { noise(now(), 1.3, 0.5, 700); tone(50, now(), 1.2, 0.2, "sawtooth", master, 14); },
  horn: () => { tone(43, now(), 0.7, 0.3, "sawtooth"); tone(47, now(), 0.7, 0.2, "sawtooth"); }, whistle: () => [0, 0.3].forEach((d) => { tone(81, now() + d, 0.22, 0.14, "square"); tone(85, now() + d, 0.22, 0.1, "square"); }),
  win: () => [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => { tone(m, now() + i * 0.09, 0.9, 0.2); }),
};
/** One note, for the mini-games */
export const beep = (midi: number) => tone(midi, now(), 0.3, 0.3);
export const soundOn = () => on;

/** The sound in the middle of a change of scene. Soft on purpose, it is heard often. */
export type Chime = "soft" | "bell" | "turn" | "good" | "gold" | "low" | "signal";
export function chime(k: Chime) {
  const n = now(), play = (ms: number[], gap: number, len: number, vol: number) => ms.forEach((m, i) => { tone(m, n + i * gap, len, vol, "sine"); tone(m + 12, n + i * gap, len * 0.5, vol * 0.25, "sine"); });
  if (k === "signal") { signal(4, 0.3); play([69, 76, 81, 88], 0.28, 2.2, 0.15); } else if (k === "gold") play([72, 76, 79, 84], 0.13, 1.4, 0.15); else if (k === "bell") play([64, 71], 0.22, 1.9, 0.18); else if (k === "turn") play([72, 79], 0.16, 1.3, 0.17); else if (k === "good") play([74, 78], 0.14, 1.1, 0.14); else if (k === "low") play([62, 57], 0.2, 1.3, 0.16); else play([69], 0, 1.2, 0.11);
}
/** The detector: 320, 420, 560 and 720 Hz, higher when the signal is closer */
export function signal(near: number, vol = 0.12) { const f = [0, 320, 420, 560, 720][near]; if (f) { const m = 69 + 12 * Math.log2(f / 440); tone(m, now(), 0.5, vol, "sine"); tone(m + 12, now(), 0.3, vol * 0.3, "sine"); } }
