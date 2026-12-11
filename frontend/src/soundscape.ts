// Procedural Web Audio API woodland ambience, realistic surface footsteps & soft UI feedback.
// Original synthesis only — zero unlicensed external audio files, zero autoplay before user gesture.

type SurfaceType = "grass" | "wood" | "pebble" | "leaves" | "moss_water" | "roots";

function surfaceForArea(areaId?: string): SurfaceType {
  switch (areaId) {
    case "brook_bridge":
      return "wood";
    case "windy_hill":
      return "pebble";
    case "leaf_gate":
      return "leaves";
    case "lotus_pond":
      return "moss_water";
    case "old_oak":
    case "lantern_tree":
      return "roots";
    case "flower_meadow":
    default:
      return "grass";
  }
}

class GardenSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private brookFilter: BiquadFilterNode | null = null;
  private brookSource: AudioBufferSourceNode | null = null;
  private breezeLfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private cricketInterval: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private running = false;
  private ducked = false;
  private volume = 0.28;
  private sfxEnabled = true;
  private currentArea = "flower_meadow";
  private footstepTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const seconds = 2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }
    this.noiseBuffer = buffer;
    return buffer;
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

  public setAreaAmbience(areaId: string) {
    this.currentArea = areaId || "flower_meadow";
    if (!this.ctx || !this.brookFilter || !this.breezeLfo || !this.lfoGain) return;
    const t = this.ctx.currentTime;
    const profiles: Record<string, { freq: number; q: number; lfoHz: number; lfoDepth: number }> = {
      flower_meadow: { freq: 440, q: 0.65, lfoHz: 0.11, lfoDepth: 120 },
      brook_bridge: { freq: 620, q: 0.55, lfoHz: 0.17, lfoDepth: 190 },
      windy_hill: { freq: 760, q: 0.9, lfoHz: 0.26, lfoDepth: 280 },
      leaf_gate: { freq: 390, q: 0.72, lfoHz: 0.09, lfoDepth: 100 },
      lotus_pond: { freq: 520, q: 0.5, lfoHz: 0.13, lfoDepth: 150 },
      old_oak: { freq: 320, q: 0.85, lfoHz: 0.07, lfoDepth: 80 },
      lantern_tree: { freq: 340, q: 0.8, lfoHz: 0.08, lfoDepth: 90 },
    };
    const p = profiles[this.currentArea] || profiles.flower_meadow;
    this.brookFilter.frequency.setTargetAtTime(p.freq, t, 0.45);
    this.brookFilter.Q.setTargetAtTime(p.q, t, 0.45);
    this.breezeLfo.frequency.setTargetAtTime(p.lfoHz, t, 0.45);
    this.lfoGain.gain.setTargetAtTime(p.lfoDepth, t, 0.45);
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

    const seconds = 4;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0;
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
    this.brookFilter = filter;
    this.breezeLfo = lfo;
    this.lfoGain = lfoGain;
    this.setAreaAmbience(this.currentArea);
    this.applyAmbienceLevel();

    this.cricketInterval = window.setInterval(() => {
      if (!this.running || document.hidden || this.ducked) return;
      this.playSoftTwinkle(
        this.currentArea === "old_oak" || this.currentArea === "lotus_pond" ? 0.032 : 0.022,
      );
    }, 5600);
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
    this.brookFilter = null;
    this.breezeLfo = null;
    this.lfoGain = null;
  }

  private clearFootstepTimers() {
    this.footstepTimers.forEach((id) => window.clearTimeout(id));
    this.footstepTimers = [];
  }

  // Realistic single footstep combining organic low-end weight + surface texture burst
  private playSingleFootstep(surface: SurfaceType, weight = 1.0, pitchOffset = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // 1. Soft paw/step body thump
    const osc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    const thumpFilter = ctx.createBiquadFilter();
    thumpFilter.type = "lowpass";

    const baseFreq =
      surface === "wood"
        ? 195 + pitchOffset
        : surface === "roots"
          ? 125 + pitchOffset
          : surface === "pebble"
            ? 145 + pitchOffset
            : 108 + pitchOffset;

    osc.type = surface === "wood" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(baseFreq * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, baseFreq * 0.48), now + 0.065);

    thumpFilter.frequency.value = surface === "wood" ? 560 : 320;
    const thumpPeak = (surface === "wood" ? 0.085 : 0.075) * weight;
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(thumpPeak, now + 0.009);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + (surface === "wood" ? 0.095 : 0.075));

    osc.connect(thumpFilter);
    thumpFilter.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);

    // 2. Surface texture transient (grass rustle, dry leaves, pebble crunch, water splash, wood tap)
    const texSrc = ctx.createBufferSource();
    texSrc.buffer = this.getNoiseBuffer(ctx);
    const texFilter = ctx.createBiquadFilter();
    const texGain = ctx.createGain();

    let dur = 0.07;
    let peak = 0.055 * weight;

    if (surface === "leaves") {
      texFilter.type = "bandpass";
      texFilter.frequency.value = 2350 + Math.random() * 550;
      texFilter.Q.value = 1.1;
      dur = 0.095;
      peak = 0.072 * weight;
    } else if (surface === "pebble") {
      texFilter.type = "bandpass";
      texFilter.frequency.value = 1650 + Math.random() * 450;
      texFilter.Q.value = 1.6;
      dur = 0.065;
      peak = 0.068 * weight;
    } else if (surface === "wood") {
      texFilter.type = "bandpass";
      texFilter.frequency.value = 720 + Math.random() * 140;
      texFilter.Q.value = 2.4;
      dur = 0.055;
      peak = 0.052 * weight;
    } else if (surface === "moss_water") {
      texFilter.type = "bandpass";
      texFilter.frequency.value = 1100 + Math.random() * 350;
      texFilter.Q.value = 1.2;
      dur = 0.085;
      peak = 0.052 * weight;
    } else if (surface === "roots") {
      texFilter.type = "bandpass";
      texFilter.frequency.value = 980 + Math.random() * 260;
      texFilter.Q.value = 1.3;
      dur = 0.08;
      peak = 0.05 * weight;
    } else {
      // grass
      texFilter.type = "bandpass";
      texFilter.frequency.value = 1450 + Math.random() * 400;
      texFilter.Q.value = 0.9;
      dur = 0.085;
      peak = 0.058 * weight;
    }

    texGain.gain.setValueAtTime(0.0001, now);
    texGain.gain.linearRampToValueAtTime(peak, now + 0.007);
    texGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    texSrc.connect(texFilter);
    texFilter.connect(texGain);
    texGain.connect(this.masterGain);
    texSrc.start(now, Math.random() * 1.1, dur + 0.02);
  }

  public playFootsteps(friendId = "bobo", areaId = "flower_meadow", stepCount = 4) {
    if (!this.sfxEnabled) return;
    this.clearFootstepTimers();
    const surface = surfaceForArea(areaId);

    // Distinct authentic character gaits
    const gaitConfig: Record<
      string,
      { offsetsMs: number[]; weight: number; pitch: number }
    > = {
      mimi: { offsetsMs: [30, 175, 430, 575], weight: 0.78, pitch: 24 },
      nori: { offsetsMs: [30, 210, 390, 570], weight: 0.68, pitch: 18 },
      bobo: { offsetsMs: [25, 200, 380, 560], weight: 0.98, pitch: 0 },
      lulu: { offsetsMs: [25, 175, 325, 475, 625], weight: 0.85, pitch: 12 },
      tilo: { offsetsMs: [40, 320, 600], weight: 1.15, pitch: -24 },
      pip: { offsetsMs: [20, 130, 240, 350, 460], weight: 0.62, pitch: 32 },
    };

    const gait = gaitConfig[friendId] || gaitConfig.bobo;
    const schedule = gait.offsetsMs.slice(0, Math.max(2, stepCount));
    schedule.forEach((delay, idx) => {
      const id = window.setTimeout(() => {
        const subtlePitchJitter = (idx % 2 === 0 ? 4 : -4) + (Math.random() * 6 - 3);
        const stepWeight = gait.weight * (idx === 0 || idx === schedule.length - 1 ? 0.85 : 1.0);
        this.playSingleFootstep(surface, stepWeight, gait.pitch + subtlePitchJitter);
      }, delay);
      this.footstepTimers.push(id);
    });
  }

  // Environmental flourish when changing area or turning to a new story scene
  public playSceneTransition(
    prevAreaId: string | undefined,
    nextAreaId: string,
    friendId = "bobo",
    withPageTurn = true,
  ) {
    if (!this.sfxEnabled) return;
    if (withPageTurn) this.playPageTurn();
    this.setAreaAmbience(nextAreaId);
    this.playFootsteps(friendId, nextAreaId, 4);

    if (prevAreaId && prevAreaId !== nextAreaId) {
      if (nextAreaId === "windy_hill") {
        this.playBreezeWhoosh();
      } else if (nextAreaId === "brook_bridge" || nextAreaId === "lotus_pond") {
        window.setTimeout(() => this.playWaterRipple(), 220);
      } else if (nextAreaId === "old_oak" || nextAreaId === "lantern_tree") {
        window.setTimeout(() => this.playSoftTwinkle(0.036), 280);
      }
    }
  }

  private playBreezeWhoosh() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(860, now + 0.35);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.72);
    bp.Q.value = 1.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.74);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now, 0, 0.76);
  }

  private playWaterRipple() {
    const notes = [880, 1046.5, 1174.66];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => this.playSineChime(freq, 0.025, 0.22), idx * 65);
    });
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
