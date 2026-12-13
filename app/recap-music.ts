/* Music for the recap video, composed in the browser with the Web Audio API: no audio files, no licences.
   An OfflineAudioContext renders the whole track ahead of time (a second or two), laid out on the same beat grid
   as the video (app/recap-video.ts) so cuts land on the beat:
     build (filtered drums, riser) → hit (impact under the title) → drop (full beat with the photos)
     → stats (beat keeps going) → outro (drums out, pad and melody, fade).
   Three moods, each an original chord progression and groove. The owner can also pick a file of their own. */

export type Mood = "upbeat" | "chill" | "emotional";
export const MOODS: Mood[] = ["upbeat", "chill", "emotional"];

/** Beats per minute of each mood; the video cuts on this grid */
export const BPM: Record<Mood, number> = { upbeat: 122, chill: 88, emotional: 76 };

/** Where each part of the video starts, in beats */
export type Sections = { hit: number; drop: number; stats: number; outro: number; end: number };

const RATE = 44100;
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Song = {
  /** Chords as MIDI notes, one per bar (4 beats), looped */
  chords: number[][];
  /** Root note of each chord for the bass */
  bass: number[];
  swing: number;
  /** Arpeggio pattern over the chord tones (index into chord + 12 per octave), 8 eighth notes per bar */
  arp: number[];
  padCutoff: number;
  drums: "pop" | "lofi" | "soft";
  lead: "pluck" | "keys" | "piano";
};

const SONGS: Record<Mood, Song> = {
  // I – V – vi – IV in C, bright pluck arpeggios over four-on-the-floor
  upbeat: {
    chords: [
      [60, 64, 67, 72],
      [55, 59, 62, 67],
      [57, 60, 64, 69],
      [53, 57, 60, 65],
    ],
    bass: [36, 43, 45, 41],
    swing: 0,
    arp: [0, 2, 1, 3, 2, 4, 3, 5],
    padCutoff: 2400,
    drums: "pop",
    lead: "pluck",
  },
  // Fmaj7 – Em7 – Dm7 – Cmaj7, swung lo-fi groove with soft keys
  chill: {
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ],
    bass: [41, 40, 38, 36],
    swing: 0.18,
    arp: [0, 2, 3, 1, 4, 2, 3, 1],
    padCutoff: 900,
    drums: "lofi",
    lead: "keys",
  },
  // vi – IV – I – V, piano arpeggios and a slow heartbeat kick
  emotional: {
    chords: [
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [48, 55, 60, 64],
      [55, 59, 62, 67],
    ],
    bass: [45, 41, 36, 43],
    swing: 0,
    arp: [0, 1, 2, 3, 4, 3, 2, 1],
    padCutoff: 1400,
    drums: "soft",
    lead: "piano",
  },
};

function noiseBuffer(ac: BaseAudioContext, seconds: number) {
  const b = ac.createBuffer(1, Math.ceil(seconds * ac.sampleRate), ac.sampleRate);
  const d = b.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < d.length; i++) {
    seed = (seed * 16807) % 2147483647;
    d[i] = (seed / 2147483647) * 2 - 1;
  }
  return b;
}

/** Renders the track for a video of `sections.end` beats. Returns null if the browser can't. */
export async function renderMusic(mood: Mood, sections: Sections): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === "undefined") return null;
  const bpm = BPM[mood];
  const beat = 60 / bpm;
  const song = SONGS[mood];
  const seconds = sections.end * beat + 1.5;
  const ac = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const noise = noiseBuffer(ac, 2);

  // Mix: drums and music buses into a compressor; the music bus ducks on each kick ("pumping")
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  comp.attack.value = 0.005;
  comp.release.value = 0.2;
  const master = ac.createGain();
  master.gain.value = 0.7;
  comp.connect(master).connect(ac.destination);

  const drumBus = ac.createGain();
  // Low-pass on the drums: closed during the build, opens on the drop
  const drumFilter = ac.createBiquadFilter();
  drumFilter.type = "lowpass";
  drumFilter.frequency.value = 18000;
  drumBus.connect(drumFilter).connect(comp);

  const musicBus = ac.createGain();
  const duck = ac.createGain();
  musicBus.connect(duck).connect(comp);

  // Echo for the lead
  const delay = ac.createDelay(1);
  delay.delayTime.value = beat * 0.75;
  const fb = ac.createGain();
  fb.gain.value = mood === "upbeat" ? 0.28 : 0.35;
  const wet = ac.createGain();
  wet.gain.value = 0.3;
  delay.connect(fb).connect(delay);
  delay.connect(wet).connect(musicBus);

  const T = (b: number) => b * beat;
  const swing = (step16: number) => (step16 % 2 === 1 ? song.swing * (beat / 2) : 0);

  /* ---------- instruments ---------- */
  const kick = (t: number, v = 1) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(song.drums === "soft" ? 110 : 150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95 * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + 0.4);
    // duck the music under the kick
    duck.gain.setValueAtTime(1, t);
    duck.gain.linearRampToValueAtTime(song.drums === "pop" ? 0.45 : 0.7, t + 0.01);
    duck.gain.linearRampToValueAtTime(1, t + beat * 0.6);
  };
  const noiseHit = (t: number, type: BiquadFilterType, freq: number, dur: number, v: number, q = 0.8) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(drumBus);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  };
  const snare = (t: number) => {
    if (song.drums === "lofi") {
      noiseHit(t, "bandpass", 1800, 0.16, 0.35, 1.2);
      return;
    }
    noiseHit(t, "highpass", 1400, 0.2, 0.5);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(190, t);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + 0.15);
  };
  const hat = (t: number, open = false, v = 0.16) => noiseHit(t, "highpass", 7500, open ? 0.22 : 0.045, v);

  const bass = (t: number, m: number, dur: number, v = 0.32) => {
    const o = ac.createOscillator();
    o.type = song.drums === "pop" ? "sawtooth" : "triangle";
    o.frequency.value = mtof(m);
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = song.drums === "pop" ? 420 : 300;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.02);
    g.gain.setValueAtTime(v, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(musicBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  const pad = (t: number, notes: number[], dur: number, v: number, cutoff: number) => {
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(0.6, dur / 3));
    g.gain.setValueAtTime(v, t + dur - 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
    f.connect(g).connect(musicBus);
    for (const m of notes)
      for (const d of [-7, 7]) {
        const o = ac.createOscillator();
        o.type = song.lead === "piano" ? "triangle" : "sawtooth";
        o.frequency.value = mtof(m);
        o.detune.value = d;
        o.connect(f);
        o.start(t);
        o.stop(t + dur + 0.25);
      }
  };

  const lead = (t: number, m: number, v: number) => {
    const g = ac.createGain();
    const len = song.lead === "piano" ? 1.6 : song.lead === "keys" ? 0.7 : 0.28;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(song.lead === "pluck" ? 5200 : 2600, t);
    f.frequency.exponentialRampToValueAtTime(song.lead === "pluck" ? 900 : 1200, t + len);
    g.connect(f);
    f.connect(musicBus);
    f.connect(delay);
    const parts: [OscillatorType, number, number][] =
      song.lead === "pluck" ? [["square", 0, 0.5], ["triangle", 12, 0.5]] : song.lead === "keys" ? [["triangle", 0, 0.8], ["sine", 12, 0.3]] : [["triangle", 0, 0.7], ["sine", 12, 0.35], ["sine", 24, 0.12]];
    for (const [type, oct, amt] of parts) {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = mtof(m + oct);
      const a = ac.createGain();
      a.gain.value = amt;
      o.connect(a).connect(g);
      o.start(t);
      o.stop(t + len + 0.05);
    }
  };

  const riser = (from: number, to: number) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 2;
    f.frequency.setValueAtTime(400, from);
    f.frequency.exponentialRampToValueAtTime(9000, to);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, from);
    g.gain.exponentialRampToValueAtTime(0.22, to);
    g.gain.linearRampToValueAtTime(0.0001, to + 0.05);
    s.connect(f).connect(g).connect(comp);
    s.start(from);
    s.stop(to + 0.1);
  };

  const impact = (t: number) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.9);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g).connect(comp);
    o.start(t);
    o.stop(t + 1.5);
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 3000;
    const n = ac.createGain();
    n.gain.setValueAtTime(0.3, t);
    n.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    s.connect(f).connect(n).connect(comp);
    s.start(t);
    s.stop(t + 1.7);
  };

  const crackle = (from: number, to: number) => {
    for (let t = from; t < to; t += 0.05 + Math.random() * 0.25) noiseHit(t, "highpass", 3000, 0.01, 0.04 + Math.random() * 0.05);
  };

  /* ---------- arrangement ---------- */
  const { hit, drop, stats, outro, end } = sections;
  const chordAt = (b: number) => Math.floor(b / 4) % song.chords.length;

  // Pads and bass for the whole track, one chord per bar
  for (let bar = 0; bar * 4 < end; bar++) {
    const b = bar * 4;
    const c = bar % song.chords.length;
    const inBuild = b < hit;
    const dur = T(Math.min(4, end - b));
    pad(T(b), song.chords[c], dur, inBuild ? 0.035 : b >= outro ? 0.05 : 0.04, song.padCutoff * (inBuild ? 0.5 : 1));
    if (b >= drop && b < outro)
      for (let k = 0; k < 4; k++) {
        const len = song.drums === "pop" ? 0.5 : 1;
        for (let h = 0; h < 1 / len; h++) bass(T(b + k + h * len) + swing(h), song.bass[c], T(len) * 0.92, song.drums === "pop" ? 0.26 : 0.3);
      }
  }

  // Lead arpeggio in 8ths (from the hit on; in the outro too)
  for (let e = hit * 2; e < end * 2; e++) {
    const b = e / 2;
    if (b >= stats && b < outro && e % 2 === 1) continue; // thinner under the numbers
    const chord = song.chords[chordAt(b)];
    const idx = song.arp[e % 8];
    const m = chord[idx % chord.length] + 12 * Math.floor(idx / chord.length) + 12;
    const v = b >= outro ? 0.07 : song.lead === "pluck" ? 0.075 : 0.09;
    lead(T(b) + swing(e), m, v);
  }

  // Drums
  if (song.drums !== "soft") {
    // build: muffled kick on every beat, filter opens towards the hit
    drumFilter.frequency.setValueAtTime(600, 0);
    drumFilter.frequency.exponentialRampToValueAtTime(6000, T(hit));
    drumFilter.frequency.setValueAtTime(18000, T(drop));
    for (let b = 0; b < hit; b++) kick(T(b), 0.6);
    // the last beat before the hit: snare roll
    for (let k = 0; k < 8; k++) snare(T(hit - 1 + k / 8));
  } else {
    for (let b = 0; b < hit; b += 2) kick(T(b), 0.45);
  }
  riser(T(Math.max(0, hit - 4)), T(hit));
  impact(T(hit));
  riser(T(Math.max(hit, drop - 2)), T(drop));
  impact(T(drop));

  for (let s16 = drop * 4; s16 < outro * 4; s16++) {
    const b = s16 / 4;
    const t = T(b) + swing(s16);
    const inBar = s16 % 16;
    if (song.drums === "pop") {
      if (inBar % 4 === 0) kick(t);
      if (inBar === 4 || inBar === 12) snare(t);
      if (inBar % 2 === 0) hat(t, inBar % 4 === 2, 0.12);
      if (b >= stats && inBar % 2 === 1) hat(t, false, 0.06);
    } else if (song.drums === "lofi") {
      if (inBar === 0 || inBar === 7 || inBar === 10) kick(t, 0.8);
      if (inBar === 4 || inBar === 12) snare(t);
      if (inBar % 2 === 0) hat(t, false, 0.08);
    } else {
      if (inBar === 0 || inBar === 3) kick(t, 0.55);
      if (inBar === 8) kick(t, 0.4);
      if (inBar === 4 || inBar === 12) hat(t, true, 0.05);
    }
    // a little fill at the end of every 4th bar
    if (song.drums !== "soft" && s16 % 64 >= 60) hat(t + T(0.125), false, 0.1);
  }
  if (song.drums === "lofi") crackle(0, T(end));
  impact(T(outro));

  // Fade out over the last two beats
  master.gain.setValueAtTime(0.7, T(end - 2));
  master.gain.linearRampToValueAtTime(0.0001, T(end) + 0.8);

  return ac.startRendering();
}

/** A file the owner picked, decoded; null if the browser can't read it */
export async function decodeOwnMusic(file: File): Promise<AudioBuffer | null> {
  try {
    const ac = new OfflineAudioContext(2, RATE, RATE);
    return await ac.decodeAudioData(await file.arrayBuffer());
  } catch {
    return null;
  }
}
