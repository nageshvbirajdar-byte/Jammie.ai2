const SOUND_PREF_KEY = 'jammie_sound_enabled';

function loadInitialSoundPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SOUND_PREF_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // Ignore storage errors
  }
  return true;
}

class SoundFxManager {
  private ctx: AudioContext | null = null;
  private _enabled = loadInitialSoundPreference();
  private hasUserInteracted = false;
  private lastHoverAt = 0;
  private listeners = new Set<(enabled: boolean) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      const handleFirstInteraction = () => {
        this.hasUserInteracted = true;
        if (this._enabled) {
          this.unlock();
        }
      };
      window.addEventListener('pointerdown', handleFirstInteraction, {
        once: true,
        passive: true,
      });
      window.addEventListener('keydown', handleFirstInteraction, {
        once: true,
        passive: true,
      });
    }
  }

  public get enabled(): boolean {
    return this._enabled;
  }

  public set enabled(value: boolean) {
    if (this._enabled === value) return;
    this._enabled = value;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SOUND_PREF_KEY, String(value));
      } catch {
        // Ignore storage errors
      }
    }
    if (value && this.hasUserInteracted) {
      this.unlock();
    }
    this.listeners.forEach((fn) => fn(this._enabled));
  }

  public subscribe(listener: (enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private shouldPlay(): boolean {
    if (!this._enabled || !this.hasUserInteracted || typeof window === 'undefined') {
      return false;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.hasUserInteracted = true;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private getContext(): AudioContext | null {
    if (!this.shouldPlay()) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      // Respect browser autoplay rules: attempt resume silently; if blocked, skip cleanly
      void this.ctx.resume().catch(() => {});
      if (this.ctx.state === 'suspended') {
        return null;
      }
    }
    return this.ctx;
  }

  /** Subtle warm wooden tap for important button hovers (throttled) */
  public playHover(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 85) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.lastHoverAt = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.028);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.026, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.036);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** Warm tactile pop when clicking Reveal My Business or popping toast */
  public playRevealStart(): void {
    this.unlock();
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { start: 0, f1: 240, f2: 520, dur: 0.11, peak: 0.075 },
      { start: 0.055, f1: 392, f2: 659.25, dur: 0.16, peak: 0.065 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + n.start;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f1, t);
      osc.frequency.exponentialRampToValueAtTime(n.f2, t + n.dur * 0.75);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(n.peak, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + n.dur + 0.01);
    }
  }

  /** Soft airy whoosh when switching screens */
  public playScreenSwitch(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gentle filtered noise whoosh
    const dur = 0.15;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  /** Cork pop + gentle liquid pour when the jam bottle opens */
  public playBottleOpen(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Soft cork pop
    const cork = ctx.createOscillator();
    const corkGain = ctx.createGain();
    cork.type = 'sine';
    cork.frequency.setValueAtTime(160, now);
    cork.frequency.exponentialRampToValueAtTime(590, now + 0.055);
    cork.frequency.exponentialRampToValueAtTime(320, now + 0.12);
    corkGain.gain.setValueAtTime(0.001, now);
    corkGain.gain.linearRampToValueAtTime(0.09, now + 0.012);
    corkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    cork.connect(corkGain);
    corkGain.connect(ctx.destination);
    cork.start(now);
    cork.stop(now + 0.15);

    // 2. Warm viscous jam plops as it pours
    const plops = [0.16, 0.25, 0.34];
    plops.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const base = 240 + idx * 45;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.65, t + 0.065);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.045, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  /** Subtle droplet plop as each spill lands */
  public playSpillAppear(index: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [330, 392, 440, 493.88, 587.33];
    const base = scale[index % scale.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.075);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.038, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Tactile liquid droplet click when selecting a Five Spills insight */
  public playSpillSelect(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.07);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(620, now);
    harmonic.frequency.exponentialRampToValueAtTime(930, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    harmonic.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.14);
    harmonic.stop(now + 0.14);
  }

  public playPop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playChoice(points: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = points >= 18 ? 'sine' : 'triangle';
    const base = points >= 18 ? 440 : points >= 10 ? 330 : 220;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Crystalline glass-and-jam tap as each of the 7 lenses locks into orbit */
  public playLensClick(index: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99];
    const base = scale[index % scale.length];

    const osc = ctx.createOscillator();
    const sparkle = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.88, now);
    osc.frequency.exponentialRampToValueAtTime(base, now + 0.06);

    sparkle.type = 'triangle';
    sparkle.frequency.setValueAtTime(base * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

    osc.connect(gain);
    sparkle.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    sparkle.start(now);
    osc.stop(now + 0.15);
    sparkle.stop(now + 0.15);
  }

  /** Warm converging glow + glossy jam droplet fall into the bottle */
  public playJamDropLock(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [523.25, 659.25, 783.99];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.03;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.036, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });

    const dropOsc = ctx.createOscillator();
    const dropGain = ctx.createGain();
    const dropStart = now + 0.26;
    dropOsc.type = 'sine';
    dropOsc.frequency.setValueAtTime(520, dropStart);
    dropOsc.frequency.exponentialRampToValueAtTime(210, dropStart + 0.18);
    dropOsc.frequency.exponentialRampToValueAtTime(420, dropStart + 0.27);
    dropGain.gain.setValueAtTime(0.001, dropStart);
    dropGain.gain.linearRampToValueAtTime(0.075, dropStart + 0.02);
    dropGain.gain.exponentialRampToValueAtTime(0.0008, dropStart + 0.3);
    dropOsc.connect(dropGain);
    dropGain.connect(ctx.destination);
    dropOsc.start(dropStart);
    dropOsc.stop(dropStart + 0.31);
  }

  public playFanfare(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  /** Crisp metallic jar-lid click and thread release */
  public playLidClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1480, now);
    clickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.045);

    clickGain.gain.setValueAtTime(0.001, now);
    clickGain.gain.linearRampToValueAtTime(0.085, now + 0.005);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.065);
  }

  /** Warm low-frequency jam pressure swell inside the jar */
  public playJamRumble(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(132, now + 0.42);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(540, now + 0.42);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Satisfying vacuum-seal pop when the jar cracks open */
  public playJarPop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const pop = ctx.createOscillator();
    const gain = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(140, now);
    pop.frequency.exponentialRampToValueAtTime(740, now + 0.045);
    pop.frequency.exponentialRampToValueAtTime(290, now + 0.15);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    pop.connect(gain);
    gain.connect(ctx.destination);
    pop.start(now);
    pop.stop(now + 0.18);
  }

  /** Short warm reveal chime when the obstacle or archetype lands */
  public playRevealChime(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 987.77];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.052, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Swish + jam spread sweep + warm stamp thud */
  public playSpreadSweep(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const dur = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + dur);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.06, now + 0.04);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);

    const stamp = ctx.createOscillator();
    const sGain = ctx.createGain();
    const t = now + 0.14;
    stamp.type = 'triangle';
    stamp.frequency.setValueAtTime(320, t);
    stamp.frequency.exponentialRampToValueAtTime(110, t + 0.09);
    sGain.gain.setValueAtTime(0.001, t);
    sGain.gain.linearRampToValueAtTime(0.08, t + 0.01);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    stamp.connect(sGain);
    sGain.connect(ctx.destination);
    stamp.start(t);
    stamp.stop(t + 0.13);
  }

  /** Crisp 3D card flip & stamp bounce */
  public playCardFlip(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const soundFx = new SoundFxManager();
