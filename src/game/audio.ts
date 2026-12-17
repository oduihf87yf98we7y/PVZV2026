class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicVolume = 0.55;
  private sfxVolume = 0.8;
  private lastChompTime = 0;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private pendingTimeouts: Set<ReturnType<typeof setTimeout>> = new Set();
  private sfxSuppressedDepth = 0;

  runWithoutSfx(fn: () => void) {
    this.sfxSuppressedDepth++;
    try {
      fn();
    } finally {
      this.sfxSuppressedDepth = Math.max(0, this.sfxSuppressedDepth - 1);
    }
  }

  private scheduleTimeout(fn: () => void, delayMs: number) {
    if (this.sfxSuppressedDepth > 0) return;
    const id = setTimeout(() => {
      this.pendingTimeouts.delete(id);
      fn();
    }, delayMs);
    this.pendingTimeouts.add(id);
  }

  stopAll() {
    this.stopMusicLoop();
    for (const id of this.pendingTimeouts) {
      clearTimeout(id);
    }
    this.pendingTimeouts.clear();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusicLoop();
    } else if (this.musicVolume > 0 && typeof window !== 'undefined') {
      this.ensureMusicLoop();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolumes(musicPct: number, sfxPct: number) {
    this.musicVolume = Math.max(0, Math.min(1, musicPct / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfxPct / 100));
    if (this.musicVolume <= 0 || this.muted) {
      this.stopMusicLoop();
    } else if (typeof window !== 'undefined') {
      this.ensureMusicLoop();
    }
  }

  private getCtx(ignoreVolume = false): AudioContext | null {
    if ((!ignoreVolume && this.sfxSuppressedDepth > 0) || (this.muted && !ignoreVolume) || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private musicThemeId = 'modern_day';

  private getThemeMusicConfig(): { notes: number[]; wave: OscillatorType; stepMs: number } {
    const id = this.musicThemeId;
    if (id.includes('egypt') || id.includes('arabia') || id.includes('dune')) {
      return { notes: [293.66, 311.13, 392.0, 440.0, 466.16, 440.0, 392.0, 311.13], wave: 'triangle', stepMs: 480 };
    }
    if (id.includes('dark') || id.includes('gothic') || id.includes('haunted') || id.includes('shadow')) {
      return { notes: [220.0, 261.63, 311.13, 246.94, 220.0, 196.0, 246.94, 207.65], wave: 'sawtooth', stepMs: 560 };
    }
    if (id.includes('neon') || id.includes('future') || id.includes('cyber') || id.includes('space')) {
      return { notes: [329.63, 440.0, 493.88, 659.25, 493.88, 440.0, 392.0, 329.63], wave: 'square', stepMs: 360 };
    }
    if (id.includes('pirate') || id.includes('beach') || id.includes('atlantis')) {
      return { notes: [293.66, 349.23, 440.0, 349.23, 392.0, 523.25, 440.0, 329.63], wave: 'triangle', stepMs: 440 };
    }
    if (id.includes('frost') || id.includes('glacier') || id.includes('arctic')) {
      return { notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 659.25], wave: 'sine', stepMs: 540 };
    }
    return { notes: [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23], wave: 'triangle', stepMs: 520 };
  }

  setMusicTheme(worldId?: string) {
    const next = worldId || 'modern_day';
    if (next === this.musicThemeId) return;
    this.musicThemeId = next;
    if (this.musicTimer) {
      this.stopMusicLoop();
      this.ensureMusicLoop();
    }
  }

  ensureMusicLoop() {
    if (this.musicTimer || this.muted || this.musicVolume <= 0 || typeof window === 'undefined') return;
    const cfg = this.getThemeMusicConfig();
    this.musicTimer = setInterval(() => {
      if (this.muted || this.musicVolume <= 0 || !this.ctx || this.ctx.state !== 'running') return;
      const activeCfg = this.getThemeMusicConfig();
      const freq = activeCfg.notes[this.musicStep % activeCfg.notes.length];
      this.musicStep++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = activeCfg.wave;
      osc.frequency.setValueAtTime(freq, now);
      const peak = (activeCfg.wave === 'square' || activeCfg.wave === 'sawtooth' ? 0.015 : 0.03) * this.musicVolume;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    }, cfg.stepMs);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
  ) {
    if (this.sfxVolume <= 0) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    const scaledPeak = Math.max(0.001, gainPeak * this.sfxVolume);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playTestSfx() {
    this.playTone(480, 720, 0.12, 'sine', 0.09);
  }

  // Disparo Guisante: barrido 320 Hz -> 180 Hz (80 ms, sine)
  playShoot() {
    this.playTone(320, 180, 0.08, 'sine', 0.055);
  }

  playSpore() {
    this.playTone(280, 150, 0.075, 'sine', 0.045);
  }

  // Impacto: pulso corto 140 Hz (50 ms, triangle)
  playHit() {
    this.playTone(140, 100, 0.05, 'triangle', 0.055);
  }

  playChomp() {
    const nowMs = Date.now();
    if (nowMs - this.lastChompTime < 220) return;
    this.lastChompTime = nowMs;
    this.playTone(140, 75, 0.09, 'sawtooth', 0.035);
  }

  playPlant() {
    this.playTone(260, 440, 0.1, 'sine', 0.07);
  }

  playShovel() {
    this.playTone(240, 120, 0.11, 'triangle', 0.06);
  }

  // Recoger Sol: acorde ascendente 523 Hz -> 784 Hz (140 ms, sine)
  playSun() {
    this.playTone(523, 784, 0.14, 'sine', 0.08);
  }

  // Explosión: ruido blanco filtrado paso-bajo + caída 90 Hz -> 30 Hz (350 ms)
  playExplosion() {
    if (this.sfxVolume <= 0) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    this.playTone(90, 30, 0.35, 'sawtooth', 0.12);
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.35);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 * this.sfxVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  // Aplastamiento de Zombistein: golpe seco grave + retumbo de suelo (280 ms)
  playSmash() {
    if (this.sfxVolume <= 0) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    this.playTone(115, 34, 0.28, 'triangle', 0.14);
    this.playTone(72, 26, 0.24, 'sawtooth', 0.085);
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12 * this.sfxVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  // Rayo Eléctrico: sawtooth modulado 650 Hz -> 220 Hz (110 ms)
  playZap() {
    this.playTone(650, 220, 0.11, 'sawtooth', 0.06);
  }

  playWarp() {
    this.playTone(340, 760, 0.24, 'sine', 0.07);
  }

  playWind() {
    this.playTone(180, 310, 0.35, 'triangle', 0.05);
  }

  playPlantFood() {
    this.playTone(440, 880, 0.18, 'triangle', 0.08);
    this.scheduleTimeout(() => this.playTone(660, 1100, 0.22, 'sine', 0.08), 80);
  }

  // Llave Universal / Desbloqueo de Mundo: arpegio 440 -> 554 -> 659 -> 880 Hz
  playKeyUnlock() {
    [440, 554, 659, 880].forEach((freq, i) => {
      this.scheduleTimeout(() => this.playTone(freq, freq * 1.02, 0.18, 'triangle', 0.085), i * 85);
    });
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.scheduleTimeout(() => this.playTone(freq, freq * 1.02, 0.22, 'triangle', 0.08), i * 110);
    });
  }

  playHeal() {
    this.playTone(420, 680, 0.16, 'sine', 0.055);
  }

  playAcid() {
    this.playTone(190, 95, 0.14, 'triangle', 0.05);
  }

  playLotusPush() {
    this.playTone(240, 480, 0.18, 'sine', 0.065);
  }

  playDefeat() {
    [340, 290, 220, 150].forEach((freq, i) => {
      this.scheduleTimeout(() => this.playTone(freq, freq * 0.9, 0.26, 'sawtooth', 0.065), i * 140);
    });
  }

  playCustomShoot(sound: 'plop' | 'laser' | 'explosion' | 'whip' | 'whistle' = 'plop') {
    if (sound === 'laser') {
      this.playTone(880, 220, 0.12, 'sawtooth', 0.05);
    } else if (sound === 'explosion') {
      this.playExplosion();
    } else if (sound === 'whip') {
      this.playTone(190, 620, 0.09, 'triangle', 0.065);
    } else if (sound === 'whistle') {
      this.playTone(620, 980, 0.13, 'sine', 0.055);
    } else {
      this.playShoot();
    }
  }

  playZombieVoice(
    voice: 'normal' | 'deep' | 'high' | 'metallic' | 'chicken' | 'silent' = 'normal',
    event: 'spawn' | 'death' = 'spawn',
  ) {
    if (voice === 'silent') return;
    if (voice === 'deep') {
      this.playTone(event === 'spawn' ? 115 : 85, 52, 0.24, 'sawtooth', 0.055);
    } else if (voice === 'high') {
      this.playTone(event === 'spawn' ? 420 : 540, 280, 0.14, 'triangle', 0.05);
    } else if (voice === 'metallic') {
      this.playTone(340, 180, 0.16, 'square', 0.04);
    } else if (voice === 'chicken') {
      this.playTone(540, 720, 0.08, 'triangle', 0.055);
      this.scheduleTimeout(() => this.playTone(660, 460, 0.09, 'triangle', 0.05), 85);
    } else {
      this.playTone(event === 'spawn' ? 175 : 130, 95, 0.15, 'sawtooth', 0.04);
    }
  }
}

export const soundEngine = new SoundEngine();
