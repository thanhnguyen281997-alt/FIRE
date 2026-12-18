export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // Continuous ambient fire/spray nodes
  private fireGain: GainNode | null = null;
  private sprayGain: GainNode | null = null;
  private sprayFilter: BiquadFilterNode | null = null;
  private sparkGain: GainNode | null = null;

  private stepToggle = false;
  private lastCrackleTime = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.65;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
      this.setupLoops();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.65,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
    }
    return buffer;
  }

  private setupLoops(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // Fire ambient rumble loop
    const fireSrc = this.ctx.createBufferSource();
    fireSrc.buffer = this.noiseBuffer;
    fireSrc.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'bandpass';
    fireFilter.frequency.value = 340;
    fireFilter.Q.value = 0.85;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    fireSrc.connect(fireFilter);
    fireFilter.connect(this.fireGain);
    this.fireGain.connect(this.masterGain);
    fireSrc.start();

    // Extinguisher spray loop
    const spraySrc = this.ctx.createBufferSource();
    spraySrc.buffer = this.noiseBuffer;
    spraySrc.loop = true;
    this.sprayFilter = this.ctx.createBiquadFilter();
    this.sprayFilter.type = 'bandpass';
    this.sprayFilter.frequency.value = 1800;
    this.sprayFilter.Q.value = 0.9;
    this.sprayGain = this.ctx.createGain();
    this.sprayGain.gain.value = 0;
    spraySrc.connect(this.sprayFilter);
    this.sprayFilter.connect(this.sprayGain);
    this.sprayGain.connect(this.masterGain);
    spraySrc.start();

    // Electric buzz loop
    const buzzOsc = this.ctx.createOscillator();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.value = 100;
    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.value = 950;
    buzzFilter.Q.value = 3.5;
    this.sparkGain = this.ctx.createGain();
    this.sparkGain.gain.value = 0;
    buzzOsc.connect(buzzFilter);
    buzzFilter.connect(this.sparkGain);
    this.sparkGain.connect(this.masterGain);
    buzzOsc.start();
  }

  public updateAmbience(
    fireProximity: number,
    sparkProximity: number,
    nowSec: number,
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (this.fireGain) {
      this.fireGain.gain.setTargetAtTime(fireProximity * 0.24, t, 0.08);
    }
    if (this.sparkGain) {
      this.sparkGain.gain.setTargetAtTime(sparkProximity * 0.045, t, 0.08);
    }
    if (
      fireProximity > 0.2 &&
      nowSec - this.lastCrackleTime > 0.14 + Math.random() * 0.28
    ) {
      this.lastCrackleTime = nowSec;
      this.playFireCrackle(fireProximity);
    }
  }

  private playFireCrackle(intensity: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400 + Math.random() * 2200;
    const g = this.ctx.createGain();
    const vol = Math.min(0.18, intensity * (0.07 + Math.random() * 0.09));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 1.4, 0.07);
  }

  public setSprayActive(active: boolean, mode: 'co2' | 'abc' | 'water' | 'cloth' = 'co2'): void {
    if (!this.ctx || !this.sprayGain || !this.sprayFilter) return;
    const t = this.ctx.currentTime;
    if (!active) {
      this.sprayGain.gain.setTargetAtTime(0, t, 0.05);
      return;
    }
    if (mode === 'co2') {
      this.sprayFilter.frequency.setTargetAtTime(2400, t, 0.05);
      this.sprayGain.gain.setTargetAtTime(0.32, t, 0.04);
    } else if (mode === 'abc') {
      this.sprayFilter.frequency.setTargetAtTime(1450, t, 0.05);
      this.sprayGain.gain.setTargetAtTime(0.28, t, 0.04);
    } else if (mode === 'water') {
      this.sprayFilter.frequency.setTargetAtTime(980, t, 0.05);
      this.sprayGain.gain.setTargetAtTime(0.25, t, 0.04);
    } else {
      this.sprayFilter.frequency.setTargetAtTime(620, t, 0.05);
      this.sprayGain.gain.setTargetAtTime(0.14, t, 0.04);
    }
  }

  public playFootstep(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    this.stepToggle = !this.stepToggle;
    const baseFreq = this.stepToggle ? 92 : 108;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playToolSelect(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playMechanicalAction(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playDangerAlarm(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    // Flare-up low boom
    const boom = this.ctx.createOscillator();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(140, t);
    boom.frequency.exponentialRampToValueAtTime(34, t + 0.35);
    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(0.32, t);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    boom.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(t);
    boom.stop(t + 0.4);

    // Dual-tone warning siren
    const siren = this.ctx.createOscillator();
    siren.type = 'sawtooth';
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.16, t + 0.03);
    sg.gain.setValueAtTime(0.16, t + 0.55);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

    siren.frequency.setValueAtTime(880, t);
    siren.frequency.setValueAtTime(640, t + 0.18);
    siren.frequency.setValueAtTime(880, t + 0.36);
    siren.frequency.setValueAtTime(640, t + 0.52);

    siren.connect(filter);
    filter.connect(sg);
    sg.connect(this.masterGain);
    siren.start(t);
    siren.stop(t + 0.75);
  }

  public playWrongHint(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.setValueAtTime(195, t + 0.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  public playHazardResolved(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const start = t + idx * 0.075;
      osc.frequency.setValueAtTime(freq, start);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  }

  public playLevelComplete(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const start = t + idx * 0.1;
      osc.frequency.setValueAtTime(freq, start);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.18, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
