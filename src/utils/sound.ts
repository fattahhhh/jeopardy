// Offline-ready Web Audio API sound synthesizer for SOSMIN

class SoundEngine {
  private ctx: AudioContext | null = null;
  private volume = 0.7;
  private muted = false;
  private finalInterval: number | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopFinalMusic();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    startOffset = 0,
    gainScale = 0.35
  ) {
    if (this.muted || this.volume <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.001, this.volume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTileSelect() {
    this.playTone(523.25, 0.09, 'triangle', 0, 0.28);
    this.playTone(659.25, 0.14, 'triangle', 0.06, 0.25);
  }

  public playCorrect() {
    this.playTone(523.25, 0.12, 'triangle', 0, 0.35);
    this.playTone(659.25, 0.12, 'triangle', 0.09, 0.35);
    this.playTone(783.99, 0.22, 'triangle', 0.18, 0.4);
    this.playTone(1046.5, 0.35, 'sine', 0.27, 0.32);
  }

  public playWrong() {
    this.playTone(220, 0.18, 'sawtooth', 0, 0.22);
    this.playTone(185, 0.32, 'sawtooth', 0.14, 0.24);
  }

  public playTick(urgent = false) {
    this.playTone(urgent ? 980 : 740, 0.055, 'sine', 0, urgent ? 0.32 : 0.18);
  }

  public playTimeUp() {
    this.playTone(300, 0.16, 'square', 0, 0.24);
    this.playTone(240, 0.22, 'square', 0.14, 0.24);
    this.playTone(180, 0.38, 'square', 0.28, 0.26);
  }

  public playDailyDouble() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', idx * 0.075, 0.35);
    });
  }

  public playFinalMusic() {
    this.stopFinalMusic();
    if (this.muted || this.volume <= 0) return;

    const pattern = [440, 493.88, 523.25, 493.88, 440, 392, 440, 523.25];
    let step = 0;

    const tick = () => {
      if (this.muted) return;
      const note = pattern[step % pattern.length];
      this.playTone(note, 0.28, 'sine', 0, 0.16);
      step++;
    };

    tick();
    this.finalInterval = window.setInterval(tick, 460);
  }

  public stopFinalMusic() {
    if (this.finalInterval !== null) {
      clearInterval(this.finalInterval);
      this.finalInterval = null;
    }
  }

  public playWinnerFanfare() {
    const melody = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.38, d: 0.26 },
      { f: 783.99, t: 0.62, d: 0.14 },
      { f: 1046.5, t: 0.76, d: 0.55 },
    ];
    melody.forEach((m) => this.playTone(m.f, m.d, 'triangle', m.t, 0.38));
  }
}

export const sound = new SoundEngine();
