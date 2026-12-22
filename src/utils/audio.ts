// Procedural cute retro Web Audio synthesizer — zero external audio files.
const MUTE_STORAGE_KEY = 'ahmad_sound_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        // Gentle low-pass filter keeps retro square/triangle blips cozy & toy-like
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3400;
        filter.Q.value = 0.7;

        const master = this.ctx.createGain();
        master.gain.value = 0.85;

        filter.connect(master);
        master.connect(this.ctx.destination);

        this.masterFilter = filter;
        this.masterGain = master;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return {
        ctx: this.ctx,
        out: this.masterFilter ?? this.masterGain ?? this.ctx.destination,
      };
    } catch {
      return null;
    }
  }

  private tone(
    ctx: AudioContext,
    out: AudioNode,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number | null,
    startOffset: number,
    duration: number,
    peakGain: number
  ) {
    const start = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        start + duration * 0.85
      );
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
      } catch {
        // ignore storage errors
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // Cute tactile button pop
  public playClick() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 660, 880, 0, 0.065, 0.11);
    this.tone(audio.ctx, audio.out, 'square', 990, 1180, 0.01, 0.04, 0.025);
  }

  // Crisp playful filter / tab tick
  public playSelect() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 520, 740, 0, 0.075, 0.1);
    this.tone(audio.ctx, audio.out, 'sine', 1046.5, 1174.66, 0.02, 0.055, 0.04);
  }

  // Cheerful rising fifth for forward navigation
  public playNav() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 392.0, 440.0, 0, 0.08, 0.09);
    this.tone(audio.ctx, audio.out, 'triangle', 587.33, 659.25, 0.055, 0.12, 0.1);
    this.tone(audio.ctx, audio.out, 'square', 880.0, null, 0.06, 0.05, 0.02);
  }

  // Gentle falling fourth for going back / home
  public playBack() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 587.33, 523.25, 0, 0.07, 0.08);
    this.tone(audio.ctx, audio.out, 'triangle', 440.0, 392.0, 0.05, 0.11, 0.085);
  }

  // Sparkling quick triad for opening project preview modal
  public playOpenModal() {
    const audio = this.ensureContext();
    if (!audio) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      this.tone(audio.ctx, audio.out, 'triangle', freq, null, i * 0.038, 0.14, 0.085);
    });
    this.tone(audio.ctx, audio.out, 'square', 1046.5, null, 0.09, 0.07, 0.02);
  }

  // Soft downward tuck for closing modal / dialogue
  public playCloseModal() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 659.25, 523.25, 0, 0.075, 0.075);
    this.tone(audio.ctx, audio.out, 'sine', 440.0, 349.23, 0.045, 0.1, 0.06);
  }

  // Classic retro coin-ding when copying email
  public playCopy() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'square', 987.77, null, 0, 0.075, 0.05);
    this.tone(audio.ctx, audio.out, 'square', 1318.51, null, 0.065, 0.22, 0.055);
    this.tone(audio.ctx, audio.out, 'triangle', 1318.51, null, 0.065, 0.26, 0.07);
  }

  // Playful chiptune discovery sparkle (pentatonic climb)
  public playSpark(count = 1) {
    const audio = this.ensureContext();
    if (!audio) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = notes[(Math.max(1, count) - 1) % notes.length];
    this.tone(audio.ctx, audio.out, 'triangle', freq, null, 0, 0.34, 0.12);
    this.tone(audio.ctx, audio.out, 'square', freq * 2, null, 0.02, 0.12, 0.03);
    this.tone(audio.ctx, audio.out, 'sine', freq * 1.5, null, 0.04, 0.2, 0.04);
  }

  // Bouncy retro jump boing
  public playJump() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 240, 560, 0, 0.16, 0.11);
    this.tone(audio.ctx, audio.out, 'square', 320, 640, 0.01, 0.08, 0.022);
  }

  // Cozy level-up fanfare for entering the 3D world or unlocking chapters
  public playChapterUnlock() {
    const audio = this.ensureContext();
    if (!audio) return;
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      this.tone(audio.ctx, audio.out, 'triangle', freq, null, i * 0.055, 0.42, 0.085);
      this.tone(audio.ctx, audio.out, 'square', freq * 2, null, i * 0.055, 0.14, 0.018);
    });
  }

  // Cheerful retro milestone chime (e.g., exploring projects milestone)
  public playMilestone() {
    const audio = this.ensureContext();
    if (!audio) return;
    const seq: [number, number, number][] = [
      [523.25, 0.0, 0.12],
      [659.25, 0.075, 0.12],
      [783.99, 0.15, 0.12],
      [1046.5, 0.225, 0.28],
    ];
    seq.forEach(([freq, offset, dur]) => {
      this.tone(audio.ctx, audio.out, 'triangle', freq, null, offset, dur, 0.095);
      this.tone(audio.ctx, audio.out, 'square', freq, null, offset, dur * 0.6, 0.032);
    });
  }

  // Joyful full-stage completion fanfare
  public playCelebration() {
    const audio = this.ensureContext();
    if (!audio) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      this.tone(audio.ctx, audio.out, 'triangle', freq, null, i * 0.07, 0.62, 0.1);
      this.tone(audio.ctx, audio.out, 'square', freq, null, i * 0.07, 0.18, 0.028);
    });
  }

  // Friendly two-note retro hello
  public playWave() {
    const audio = this.ensureContext();
    if (!audio) return;
    this.tone(audio.ctx, audio.out, 'triangle', 587.33, 622.25, 0, 0.12, 0.095);
    this.tone(audio.ctx, audio.out, 'triangle', 783.99, 830.61, 0.085, 0.18, 0.1);
    this.tone(audio.ctx, audio.out, 'sine', 1174.66, null, 0.09, 0.12, 0.03);
  }

  // Breezy sunlit stage warp chime
  public playStageChange() {
    const audio = this.ensureContext();
    if (!audio) return;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      this.tone(audio.ctx, audio.out, 'triangle', freq, null, i * 0.05, 0.36, 0.07);
      this.tone(audio.ctx, audio.out, 'square', freq * 2, null, i * 0.05, 0.09, 0.015);
    });
  }
}

export const sound = new SoundEngine();
