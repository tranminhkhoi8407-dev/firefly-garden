// Procedural Web Audio API woodland ambience & soft UI feedback.
// Original synthesis only — zero unlicensed external audio files, zero autoplay before user gesture.

class GardenSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private brookSource: AudioBufferSourceNode | null = null;
  private breezeLfo: OscillatorNode | null = null;
  private cricketInterval: number | null = null;
  private running = false;
  private ducked = false;
  private volume = 0.28;
  private sfxEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(this.ctx.destination);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0;
      this.ambienceGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(options: { volume?: number; sfxEnabled?: boolean }) {
    if (typeof options.volume === "number") {
      this.volume = Math.max(0, Math.min(0.8, options.volume));
      this.applyAmbienceLevel();
    }
    if (typeof options.sfxEnabled === "boolean") {
      this.sfxEnabled = options.sfxEnabled;
    }
  }

  public setNarrationDucking(ducked: boolean) {
    this.ducked = ducked;
    this.applyAmbienceLevel();
  }

  private applyAmbienceLevel() {
    if (!this.ctx || !this.ambienceGain || !this.running) return;
    const target = this.ducked ? this.volume * 0.25 : this.volume;
    this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  public startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceGain || this.running) return;
    this.running = true;

    // Gentle filtered pink-ish noise buffer representing soft woodland brook & breeze
    const seconds = 4;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.045;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 460;
    filter.Q.value = 0.65;

    // Slow gentle breeze modulation on filter frequency
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    source.connect(filter);
    filter.connect(this.ambienceGain);

    source.start();
    lfo.start();

    this.brookSource = source;
    this.breezeLfo = lfo;
    this.applyAmbienceLevel();

    // Very soft occasional twilight bell/firefly twinkle
    this.cricketInterval = window.setInterval(() => {
      if (!this.running || document.hidden || this.ducked) return;
      this.playSoftTwinkle(0.025);
    }, 6200);
  }

  public stopAmbience() {
    this.running = false;
    if (this.cricketInterval !== null) {
      window.clearInterval(this.cricketInterval);
      this.cricketInterval = null;
    }
    if (this.ctx && this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
    try {
      this.brookSource?.stop();
      this.breezeLfo?.stop();
    } catch {
      /* already stopped */
    }
    this.brookSource = null;
    this.breezeLfo = null;
  }

  public playPageTurn() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const len = Math.floor(ctx.sampleRate * 0.11);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.04;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 950;
    src.connect(hp);
    hp.connect(this.masterGain);
    src.start();
  }

  public playBloomChime() {
    if (!this.sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => this.playSineChime(freq, 0.045, 0.45), idx * 110);
    });
  }

  public playSparkChime() {
    if (!this.sfxEnabled) return;
    const notes = [783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => this.playSineChime(freq, 0.04, 0.28), idx * 75);
    });
  }

  public playHighFiveChime() {
    if (!this.sfxEnabled) return;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => this.playSineChime(freq, 0.042, 0.34), idx * 70);
    });
  }

  public playFriendMotif(friendId: string) {
    if (!this.sfxEnabled) return;
    const motifs: Record<string, number[]> = {
      mimi: [659.25, 783.99, 987.77],
      nori: [587.33, 739.99, 880],
      bobo: [392.0, 493.88, 587.33],
      lulu: [523.25, 659.25, 783.99, 659.25],
      tilo: [329.63, 392.0, 493.88],
      pip: [698.46, 880.0, 1046.5],
    };
    const notes = motifs[friendId] || motifs.bobo;
    notes.forEach((freq, idx) => {
      window.setTimeout(() => this.playSineChime(freq, 0.042, 0.32), idx * 85);
    });
  }

  private playSoftTwinkle(gainAmt: number) {
    const notes = [659.25, 783.99, 880];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    this.playSineChime(freq, gainAmt, 0.35);
  }

  private playSineChime(freq: number, peak: number, dur: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

export const soundscape = new GardenSoundscape();
