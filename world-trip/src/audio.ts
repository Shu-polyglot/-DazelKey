/* 音はすべてその場で合成（素材ファイルなし） */
let ac: AudioContext | null = null, master: GainNode, music: GainNode | undefined, timer = 0, on = (() => { try { return localStorage.getItem("hotspothunt.sound") !== "off"; } catch { return true; } })(), ear: AnalyserNode;
/** What was really started, with the time of the audio clock: for checks with ?debug */
export const audioLog: { at: number; kind: "music" | "sting" | "sfx"; name: string }[] = [];
const note = (kind: "music" | "sting" | "sfx", name: string) => { if (ac && ac.state === "running") { audioLog.push({ at: ac.currentTime, kind, name }); if (audioLog.length > 4000) audioLog.shift(); } };
/** The loudness at the speakers now, 0 to 1 */
export const level = () => { if (!ac) return 0; const d = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(d); return d.reduce((a, x) => Math.max(a, Math.abs(x)), 0); };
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
  master = ac.createGain(); master.gain.value = on ? 0.8 : 0; const c = ac.createDynamicsCompressor(); ear = ac.createAnalyser(); ear.fftSize = 2048; master.connect(c).connect(ear).connect(ac.destination); if (want) begin(want);
}
/* browsers allow sound only after the first touch */
for (const e of ["pointerdown", "keydown"]) document.addEventListener(e, () => unlock(), { capture: true });
export function toggle() { on = !on; try { localStorage.setItem("hotspothunt.sound", on ? "on" : "off"); } catch { /* stays for this visit */ } if (ac) master.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.03); return on; }
document.addEventListener("visibilitychange", () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });
/* Four pieces, written for this game: chords, a bass and a tune in steps of an eighth. 0 = rest. They loop without a gap, because the next bar is always planned ahead. */
export type Slot = "title" | "board" | "tense" | "results";
interface Song { bpm: number; steps: number; vol: number; ch: number[][]; mel: number[]; play: (c: number[], i: number, t: number, e: number, m: number, bar: number, o: GainNode) => void }
const lead = (m: number, t: number, len: number, v: number, o: GainNode) => { tone(m, t, len, v, "sine", o); tone(m + 12, t, len * 0.4, v * 0.25, "sine", o); };
const SONG: Record<Slot, Song> = {
  // a slow waltz with a music box: before the trip
  title: { bpm: 92, steps: 6, vol: 0.3, ch: [[48, 64, 67], [52, 64, 71], [53, 65, 69], [55, 65, 71], [45, 64, 69], [50, 65, 69], [55, 62, 71], [48, 64, 67]], mel: [79, 0, 0, 0, 76, 0, 83, 0, 0, 0, 79, 0, 81, 0, 0, 77, 0, 81, 79, 0, 0, 0, 0, 0, 76, 0, 0, 0, 81, 0, 77, 0, 0, 0, 74, 0, 74, 0, 76, 0, 77, 0, 72, 0, 0, 0, 0, 0], play: (c, i, t, e, m, _b, o) => { if (i === 0) tone(c[0], t, e * 5, 0.3, "sine", o); if (i === 2 || i === 4) { tone(c[1], t, e * 1.6, 0.09, "triangle", o); tone(c[2], t, e * 1.6, 0.09, "triangle", o); } if (m) lead(m, t, e * 3, 0.2, o); } },
  // a light marimba walk: on the way
  board: { bpm: 116, steps: 8, vol: 0.28, ch: [[48, 64, 67], [45, 60, 64], [41, 60, 65], [43, 59, 62]], mel: [76, 0, 79, 76, 0, 74, 72, 0, 72, 0, 76, 74, 0, 72, 69, 0, 69, 0, 72, 77, 0, 76, 74, 0, 74, 0, 71, 74, 0, 79, 77, 0], play: (c, i, t0, e, m, bar, o) => { const t = t0 + (i % 2 ? e * 0.16 : 0); if (i % 4 === 0) tone(c[0], t, 0.4, 0.34, "sine", o); if (i % 2) { tone(c[1], t, 0.16, 0.1, "triangle", o); tone(c[2], t, 0.16, 0.1, "triangle", o); noise(t, 0.04, 0.12, 7000, o); } if (m && bar % 8 < 6) lead(m, t, 0.3, 0.2, o); } },
  // the same walk in a hurry, in minor, with a drum: the last three rounds and overtime
  tense: { bpm: 138, steps: 8, vol: 0.3, ch: [[45, 60, 64], [41, 60, 65], [43, 59, 62], [40, 59, 68]], mel: [76, 0, 76, 81, 0, 79, 76, 0, 77, 0, 77, 81, 0, 79, 77, 0, 74, 0, 79, 83, 0, 81, 79, 0, 80, 0, 83, 80, 76, 0, 80, 0], play: (c, i, t, _e, m, bar, o) => { tone(c[0] + (i % 2 ? 12 : 0), t, 0.14, 0.24, "triangle", o); if (i % 4 === 0) noise(t, 0.09, 0.5, 160, o); if (i % 4 === 2) noise(t, 0.07, 0.3, 1900, o); noise(t, 0.03, 0.08, 8000, o); if (i % 4 === 2) { tone(c[1], t, 0.15, 0.1, "square", o); tone(c[2], t, 0.15, 0.08, "square", o); } if (m && bar % 8 < 7) lead(m, t, 0.22, 0.19, o); } },
  // a parade: the results
  results: { bpm: 104, steps: 8, vol: 0.32, ch: [[48, 64, 67], [53, 65, 69], [43, 62, 71], [48, 64, 72]], mel: [72, 0, 76, 0, 79, 0, 84, 0, 81, 0, 0, 79, 77, 0, 81, 0, 79, 0, 0, 77, 74, 0, 79, 83, 84, 0, 0, 0, 79, 0, 0, 0], play: (c, i, t, e, m, _b, o) => { if (i % 4 === 0) tone(c[0], t, e * 2.4, 0.32, "triangle", o); if (i % 4 === 2) { tone(c[1], t, e * 1.2, 0.12, "triangle", o); tone(c[2], t, e * 1.2, 0.12, "triangle", o); noise(t, 0.06, 0.2, 2400, o); } if (m) { lead(m, t, e * 2, 0.2, o); tone(m - 12, t, e * 1.6, 0.06, "square", o); } } },
};
let want: Slot | null = null, playing: Slot | null = null;
/** Changes the music: the old piece fades out while the new one begins */
export function setMusic(s: Slot) { if (want === s) return; want = s; if (ac) begin(s); }
function begin(s: Slot) {
  if (!ac || playing === s) return; playing = s; clearTimeout(timer); const old = music, S = SONG[s], e = 30 / S.bpm, o = ac.createGain(), t0 = ac.currentTime; if (old) { old.gain.setTargetAtTime(0, t0, 0.35); setTimeout(() => old.disconnect(), 2600); } music = o; o.gain.setValueAtTime(0, t0); o.gain.linearRampToValueAtTime(S.vol, t0 + 0.8); o.connect(master); note("music", s);
  let n = 0, next = t0 + 0.12; const run = () => { if (!ac || music !== o) return; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.7) { const bar = Math.floor(n / S.steps); S.play(S.ch[bar % S.ch.length], n % S.steps, next, e, S.mel[n % S.mel.length], bar, o); next += e; n++; } timer = window.setTimeout(run, 180); }; run();
}
/** A short fanfare over the music, which steps back meanwhile */
export function sting(k: "hotspot" | "result") { if (!ac) return; note("sting", k); const n = now(); music?.gain.setTargetAtTime(SONG[playing ?? "board"].vol * 0.25, n, 0.05); music?.gain.setTargetAtTime(SONG[playing ?? "board"].vol, n + 2, 0.4); (k === "hotspot" ? [[67, 0], [72, 0.14], [76, 0.28], [79, 0.42], [84, 0.7], [79, 0.7], [76, 0.7]] : [[72, 0], [72, 0.16], [72, 0.3], [77, 0.46], [81, 0.62], [84, 0.9], [77, 0.9]]).forEach(([m, d]) => { tone(m, n + d, d > 0.6 ? 1.5 : 0.32, 0.2, "triangle"); tone(m + 12, n + d, d > 0.6 ? 1 : 0.2, 0.06, "square"); }); }
const now = () => (ac ? ac.currentTime : 0);
const all = {
  tick: () => tone(88, now(), 0.12, 0.07, "sine"),
  tap: () => tone(84, now(), 0.09, 0.2), hop: (i: number) => { tone(67 + [0, 2, 4, 7, 9, 12][i % 6], now(), 0.14, 0.26, "sine", master, 5); noise(now(), 0.05, 0.12, 1800); },
  roll: () => { for (let i = 0; i < 5; i++) noise(now() + i * 0.055, 0.05, 0.4, 1400 + i * 260); }, dice: () => { noise(now(), 0.09, 0.7, 900); [72, 79, 84].forEach((m, i) => tone(m, now() + 0.05 + i * 0.05, 0.25, 0.22)); },
  plus: () => [76, 83, 88].forEach((m, i) => tone(m, now() + i * 0.07, 0.22, 0.2, "square")), minus: () => [64, 60, 55].forEach((m, i) => tone(m, now() + i * 0.11, 0.24, 0.24)),
  photo: () => { noise(now(), 0.05, 0.8, 3200); noise(now() + 0.09, 0.07, 0.6, 2200); }, goal: () => [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => { tone(m, now() + i * 0.1, 0.35, 0.24, "triangle"); tone(m - 12, now() + i * 0.1, 0.3, 0.12, "square"); }),
  lift: () => { noise(now(), 0.07, 0.3, 2600); tone(74, now(), 0.1, 0.12, "sine", master, 5); }, card: () => [79, 74, 81].forEach((m, i) => tone(m, now() + i * 0.08, 0.2, 0.2)), jet: () => { noise(now(), 1.3, 0.5, 700); tone(50, now(), 1.2, 0.2, "sawtooth", master, 14); },
  horn: () => { tone(43, now(), 0.7, 0.3, "sawtooth"); tone(47, now(), 0.7, 0.2, "sawtooth"); }, whistle: () => [0, 0.3].forEach((d) => { tone(81, now() + d, 0.22, 0.14, "square"); tone(85, now() + d, 0.22, 0.1, "square"); }),
  flip: () => { noise(now(), 0.12, 0.35, 1500); noise(now() + 0.16, 0.05, 0.5, 3000); tone(79, now() + 0.18, 0.2, 0.18, "sine"); }, deal: () => { for (let i = 0; i < 5; i++) noise(now() + i * 0.08, 0.05, 0.28, 2100 + i * 120); },
  count: () => tone(72, now(), 0.22, 0.3), go: () => { tone(84, now(), 0.5, 0.3); tone(79, now(), 0.5, 0.2, "square"); }, intro: () => [67, 71, 74, 79].forEach((m, i) => tone(m, now() + i * 0.09, 0.3, 0.2)), good: () => [76, 79, 84].forEach((m, i) => tone(m, now() + i * 0.1, 0.4, 0.22)), lose: () => [67, 63, 58].forEach((m, i) => tone(m, now() + i * 0.16, 0.36, 0.2)),
  win: () => [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => { tone(m, now() + i * 0.09, 0.9, 0.2); }),
};
export const sfx = Object.fromEntries(Object.entries(all).map(([k, f]) => [k, (...a: number[]) => { note("sfx", k); (f as (...x: number[]) => void)(...a); }])) as unknown as typeof all;
/** One note, for the mini-games */
export const beep = (midi: number) => tone(midi, now(), 0.3, 0.3);
export const soundOn = () => on;
/** The sound in the middle of a change of scene. Soft on purpose, it is heard often. */
export type Chime = "soft" | "bell" | "turn" | "good" | "gold" | "low";
export function chime(k: Chime) {
  const n = now(), play = (ms: number[], gap: number, len: number, vol: number) => ms.forEach((m, i) => { tone(m, n + i * gap, len, vol, "sine"); tone(m + 12, n + i * gap, len * 0.5, vol * 0.25, "sine"); });
  if (k === "gold") play([72, 76, 79, 84], 0.13, 1.4, 0.15); else if (k === "bell") play([64, 71], 0.22, 1.9, 0.18); else if (k === "turn") play([72, 79], 0.16, 1.3, 0.17); else if (k === "good") play([74, 78], 0.14, 1.1, 0.14); else if (k === "low") play([62, 57], 0.2, 1.3, 0.16); else play([69], 0, 1.2, 0.11);
}
