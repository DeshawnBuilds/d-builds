import type { Line } from "../types";
import type { SaveSystem } from "./SaveSystem";
import { E2E } from "../config";

type Mood = { root: number; chords: number[][]; scale: number[]; beat: number; piano: number; cello: boolean; pad: boolean; high?: boolean };

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Generative scores per mood: soft piano, a quiet cello line and a pad. All original, all procedural. */
const MOODS: Record<string, Mood> = {
  attic: { root: 50, chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], scale: [0, 2, 4, 7, 9], beat: 0.95, piano: 0.55, cello: true, pad: false },
  bedroom: { root: 53, chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], scale: [0, 2, 4, 7, 9], beat: 1.15, piano: 0.42, cello: false, pad: true },
  threshold: { root: 57, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], scale: [0, 3, 5, 7, 10], beat: 0.8, piano: 0.6, cello: true, pad: true, high: true },
  library: { root: 48, chords: [[0, 7, 16], [2, 9, 18], [4, 11, 19], [7, 14, 23]], scale: [0, 2, 4, 6, 7, 9, 11], beat: 1.05, piano: 0.5, cello: true, pad: true, high: true },
  dream: { root: 52, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], scale: [0, 3, 5, 7, 10], beat: 1.2, piano: 0.4, cello: true, pad: true },
};

const COUNT_SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88];

/**
 * Independent audio system on the Web Audio API.
 * Three separate volumes (music, narration, effects). Everything is synthesised
 * in the browser for V0.1; recorded music and ElevenLabs narration can replace it
 * through the manifest and dialogue.json without touching scenes.
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private musicBus!: GainNode; private sfxBus!: GainNode; private narrBus!: GainNode;
  private reverb!: ConvolverNode; private noise!: AudioBuffer;
  private mood: string | null = null; private wantMood: string | null = null;
  private moodGain: GainNode | null = null;
  private timer: number | undefined; private nextBar = 0; private bar = 0;
  private ambience: { kind: string; stop: () => void } | null = null; private wantAmbience: string | null = null;
  private voice: SpeechSynthesisVoice | null = null;
  private narrAudio: HTMLAudioElement | null = null;
  private speakToken = 0;
  unlocked = false;

  constructor(private save: SaveSystem) {}

  private get set() { return this.save.data.settings; }

  /** Browsers only allow sound after a tap or key press; call this from the first one. */
  unlock(): void {
    if (this.unlocked) { void this.ctx?.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    try {
      const ctx: AudioContext = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.connect(ctx.destination);
      this.musicBus = ctx.createGain(); this.sfxBus = ctx.createGain(); this.narrBus = ctx.createGain();
      this.reverb = ctx.createConvolver(); this.reverb.buffer = this.impulse(2.6);
      const wet = ctx.createGain(); wet.gain.value = 0.5;
      this.reverb.connect(wet); wet.connect(this.master);
      for (const bus of [this.musicBus, this.sfxBus, this.narrBus]) bus.connect(this.master);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.unlocked = true;
      this.applySettings();
      void ctx.resume();
      if (this.wantMood) this.setMusic(this.wantMood);
      if (this.wantAmbience) this.setAmbience(this.wantAmbience);
      document.addEventListener("visibilitychange", () => { if (document.hidden) void ctx.suspend(); else void ctx.resume(); });
    } catch { this.ctx = null; }
  }

  applySettings(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.set.music * 0.5, t, 0.1);
    this.sfxBus.gain.setTargetAtTime(this.set.effects * 0.8, t, 0.1);
    this.narrBus.gain.setTargetAtTime(this.set.narration, t, 0.1);
    if (this.narrAudio) this.narrAudio.volume = this.set.narration;
  }

  private impulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!, len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  // ---------------------------------------------------------------- voices
  private env(dest: AudioNode, t: number, peak: number, attack: number, decay: number, wet = 0.3): GainNode {
    const ctx = this.ctx!, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(dest);
    if (wet > 0) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.reverb); }
    return g;
  }

  private piano(dest: AudioNode, freq: number, t: number, vel = 0.2, decay = 2.6): void {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(5200, freq * 6), t); lp.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 1.5), t + decay);
    const g = this.env(dest, t, vel, 0.008, decay, 0.45);
    lp.connect(g);
    for (const [mult, type, lvl] of [[1, "triangle", 1], [1.003, "sine", 0.5], [2, "sine", 0.22], [3.01, "sine", 0.06]] as const) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; o.frequency.value = freq * mult; og.gain.value = lvl;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + decay + 0.2);
    }
  }

  private cello(dest: AudioNode, freq: number, t: number, dur: number, vel = 0.09): void {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 620; lp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.7);
    g.gain.setValueAtTime(vel, t + dur - 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
    lp.connect(g); g.connect(dest);
    const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(this.reverb);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6; lg.gain.value = freq * 0.004;
    lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 1);
    for (const det of [1, 1.004]) {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = freq * det;
      lg.connect(o.frequency); o.connect(lp); o.start(t); o.stop(t + dur + 0.8);
    }
  }

  private pad(dest: AudioNode, freqs: number[], t: number, dur: number): void {
    const ctx = this.ctx!;
    for (const f of freqs) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.2);
      o.connect(g); g.connect(dest); const s = ctx.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(this.reverb);
      o.start(t); o.stop(t + dur + 1.4);
    }
  }

  // ---------------------------------------------------------------- music
  setMusic(mood: string | null): void {
    this.wantMood = mood;
    if (!this.ctx || mood === this.mood) return;
    const ctx = this.ctx, t = ctx.currentTime;
    if (this.moodGain) { const old = this.moodGain; old.gain.setTargetAtTime(0, t, 0.8); window.setTimeout(() => old.disconnect(), 5000); }
    window.clearInterval(this.timer);
    this.mood = mood; this.moodGain = null;
    if (!mood || !MOODS[mood]) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 2.5); g.connect(this.musicBus);
    this.moodGain = g; this.nextBar = t + 0.4; this.bar = 0;
    this.timer = window.setInterval(() => this.schedule(), 250);
  }

  private schedule(): void {
    const ctx = this.ctx, m = this.mood ? MOODS[this.mood] : null, out = this.moodGain;
    if (!ctx || !m || !out || ctx.state !== "running") return;
    while (this.nextBar < ctx.currentTime + 0.6) {
      const t = this.nextBar, chord = m.chords[this.bar % m.chords.length], barLen = m.beat * 4;
      if (m.pad) this.pad(out, chord.map((c) => midi(m.root + 12 + c)), t, barLen);
      if (m.cello && this.bar % 2 === 0) this.cello(out, midi(m.root - 12 + chord[0]), t, barLen * 2 - 0.4);
      for (let b = 0; b < 8; b++) {
        const strong = b % 2 === 0;
        if (Math.random() > (strong ? m.piano : m.piano * 0.35)) continue;
        const fromChord = Math.random() < 0.65;
        const step = fromChord ? chord[Math.floor(Math.random() * chord.length)] : chord[0] + m.scale[Math.floor(Math.random() * m.scale.length)];
        const oct = m.high && Math.random() < 0.4 ? 24 : 12;
        this.piano(out, midi(m.root + oct + step), t + b * (m.beat / 2) + Math.random() * 0.02, 0.07 + Math.random() * 0.07, 2.4 + Math.random());
      }
      if (this.bar % 4 === 0) this.piano(out, midi(m.root + chord[0]), t, 0.12, 4);
      this.nextBar += barLen; this.bar += 1;
    }
  }

  // ---------------------------------------------------------------- ambience
  setAmbience(kind: string | null): void {
    this.wantAmbience = kind;
    if (!this.ctx || kind === this.ambience?.kind) return;
    this.ambience?.stop(); this.ambience = null;
    if (!kind) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    const cfg: Record<string, [BiquadFilterType, number, number, number]> = {
      attic: ["lowpass", 240, 0.5, 0.05], room: ["lowpass", 180, 0.5, 0.035], wind: ["bandpass", 420, 0.6, 0.07],
      meadow: ["bandpass", 520, 0.5, 0.06], hall: ["lowpass", 320, 0.7, 0.04],
    };
    const [type, freq, q, level] = cfg[kind] ?? cfg.room;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 2);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = level * 0.5; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(f); f.connect(g); g.connect(this.sfxBus); src.start();
    let alive = true;
    const creak = () => { if (!alive) return; if (kind === "attic" && Math.random() < 0.6) this.sfx("creak", { gain: 0.25 }); window.setTimeout(creak, 14000 + Math.random() * 16000); };
    window.setTimeout(creak, 9000);
    this.ambience = { kind, stop: () => { alive = false; g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); window.setTimeout(() => { try { src.stop(); lfo.stop(); } catch { /* already stopped */ } g.disconnect(); }, 2500); } };
  }

  // ---------------------------------------------------------------- effects
  private burst(t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, peak: number, q = 0.8, wet = 0.2): void {
    const ctx = this.ctx!, src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.env(this.sfxBus, t, peak, Math.min(0.05, dur * 0.3), dur, wet);
    src.connect(f); f.connect(g); src.start(t, Math.random()); src.stop(t + dur + 0.1);
  }
  private ping(t: number, freq: number, dur: number, peak: number, type: OscillatorType = "sine", glideTo?: number, wet = 0.35): void {
    const ctx = this.ctx!, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    o.connect(this.env(this.sfxBus, t, peak, 0.006, dur, wet)); o.start(t); o.stop(t + dur + 0.1);
  }

  sfx(name: string, opts: { gain?: number; pitch?: number } = {}): void {
    if (!this.ctx || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime + 0.01, k = opts.gain ?? 1, p = opts.pitch ?? 1;
    switch (name) {
      case "chime": for (const [m, l] of [[1, 0.16], [2.76, 0.06], [5.4, 0.025]]) this.ping(t, 880 * p * m, 1.9, l * k); break;
      case "glint": this.ping(t, 1568 * p, 0.5, 0.06 * k); this.ping(t + 0.09, 2093 * p, 0.7, 0.05 * k); break;
      case "tap": this.ping(t, 620 * p, 0.09, 0.08 * k, "sine", 480, 0.1); break;
      case "place": this.ping(t, 420 * p, 0.1, 0.12 * k, "triangle", 300, 0.15); break;
      case "softno": this.ping(t, 392, 0.28, 0.06 * k); this.ping(t + 0.16, 330, 0.4, 0.06 * k); break;
      case "creak": {
        const ctx = this.ctx, o = ctx.createOscillator(), f = ctx.createBiquadFilter(); o.type = "sawtooth";
        o.frequency.setValueAtTime(82, t); o.frequency.linearRampToValueAtTime(64, t + 0.25); o.frequency.linearRampToValueAtTime(90, t + 0.5);
        f.type = "bandpass"; f.frequency.value = 420; f.Q.value = 3; o.connect(f); f.connect(this.env(this.sfxBus, t, 0.09 * k, 0.1, 0.5, 0.3)); o.start(t); o.stop(t + 0.8); break;
      }
      case "paper": this.burst(t, 0.16, "bandpass", 2600, 3800, 0.09 * k, 0.7, 0.1); this.burst(t + 0.08, 0.14, "bandpass", 3400, 2200, 0.06 * k, 0.7, 0.1); break;
      case "page": this.burst(t, 0.42, "bandpass", 1400, 4200, 0.1 * k, 0.6, 0.15); break;
      case "wing": this.burst(t, 0.22, "lowpass", 700, 260, 0.16 * k); this.burst(t + 0.26, 0.26, "lowpass", 620, 220, 0.13 * k); break;
      case "whoosh": this.burst(t, 1.4, "bandpass", 260, 1500, 0.1 * k, 0.9, 0.5); break;
      case "hoof": this.ping(t, 120 * p, 0.16, 0.34 * k, "sine", 52, 0.25); this.burst(t, 0.04, "bandpass", 1900, 1500, 0.1 * k, 1.2, 0.2); break;
      case "nicker": { for (let i = 0; i < 5; i++) this.burst(t + i * 0.07, 0.07, "bandpass", 520 - i * 30, 380, 0.07 * k, 2, 0.25); break; }
      case "success": [0, 2, 4].forEach((s, i) => this.piano(this.sfxBus, midi(COUNT_SCALE[s] + 12), t + i * 0.16, 0.13 * k, 1.8)); this.ping(t + 0.5, 1760, 1.6, 0.05 * k); break;
      case "box": this.sfx("creak", { gain: 0.8 }); this.ping(t + 0.35, 1175, 1.4, 0.07 * k); this.ping(t + 0.5, 1568, 1.6, 0.05 * k); break;
      case "breathIn": this.burst(t, 3.6, "lowpass", 300, 1100, 0.035 * k, 0.5, 0.4); break;
      case "breathOut": this.burst(t, 4.4, "lowpass", 1000, 260, 0.035 * k, 0.5, 0.4); break;
    }
  }

  /** A gentle rising note for counting: tone(0), tone(1), tone(2)… */
  tone(index: number, gain = 1): void {
    if (!this.ctx || this.ctx.state !== "running") return;
    this.piano(this.sfxBus, midi(COUNT_SCALE[Math.max(0, index) % COUNT_SCALE.length]), this.ctx.currentTime + 0.01, 0.2 * gain, 1.6);
  }

  // ---------------------------------------------------------------- narration
  private pickVoice(): SpeechSynthesisVoice | null {
    if (this.voice) return this.voice;
    const voices = window.speechSynthesis?.getVoices?.() ?? [];
    const en = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
    this.voice = en.find((v) => /samantha|google uk english female|serena|karen|libby|sonia|aria|jenny/i.test(v.name)) ?? en.find((v) => v.localService) ?? en[0] ?? null;
    return this.voice;
  }

  /**
   * Speaks a line. Order of preference: a recorded file named on the line
   * (for example an ElevenLabs take), then the device's own voice, then silence
   * (the words are always on screen).
   */
  narrate(line: Line): Promise<void> {
    this.stopNarration();
    const token = ++this.speakToken;
    if (E2E || !this.set.voiceOn || this.set.narration <= 0) return Promise.resolve();
    if (line.audio) {
      return new Promise((resolve) => {
        const a = new Audio(`${import.meta.env.BASE_URL}assets/${line.audio}`);
        a.volume = this.set.narration; this.narrAudio = a;
        a.onended = a.onerror = () => resolve();
        a.play().catch(() => resolve());
      });
    }
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return Promise.resolve();
    return new Promise((resolve) => {
      try {
        const u = new SpeechSynthesisUtterance(line.text.replace(/…/g, ", "));
        const v = this.pickVoice(); if (v) u.voice = v;
        u.lang = v?.lang ?? "en-US"; u.volume = this.set.narration;
        u.rate = line.speaker === "amaru" ? 0.82 : 0.9; u.pitch = line.speaker === "amaru" ? 0.7 : 1.05;
        const done = () => { if (token === this.speakToken) resolve(); };
        u.onend = done; u.onerror = done;
        window.setTimeout(done, 1500 + line.text.length * 110);
        synth.speak(u);
      } catch { resolve(); }
    });
  }

  stopNarration(): void {
    this.speakToken++;
    try { window.speechSynthesis?.cancel(); } catch { /* not available */ }
    if (this.narrAudio) { this.narrAudio.pause(); this.narrAudio = null; }
  }
}
