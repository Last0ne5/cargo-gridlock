// Procedural Web Audio API & Tactile Haptic Synthesizer for Cargo Gridlock

class TactileAudioHapticsEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private lastHoverTickTime: number = 0;
  private lastTelegraphTime: number = 0;

  private ensureContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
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

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public vibrate(pattern: number | number[]) {
    if (this.isMuted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  // Crisp metallic latch release when lifting a container from the loading bay
  public playPickup() {
    const ctx = this.ensureContext();
    this.vibrate(12);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.055);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  // Subtle magnetic socket tick as the ghost outline moves from cell to cell
  public playHoverTick() {
    const perfNow = performance.now();
    if (perfNow - this.lastHoverTickTime < 45) return;
    this.lastHoverTickTime = perfNow;

    const ctx = this.ensureContext();
    this.vibrate(5);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.025);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // Warm magnetic resonance hum when hovering a position that completes 1 or more lines
  public playLineTelegraph(lineCount: number) {
    const perfNow = performance.now();
    if (perfNow - this.lastTelegraphTime < 180) return;
    this.lastTelegraphTime = perfNow;

    const ctx = this.ensureContext();
    this.vibrate(10);
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseFreq = 440 + Math.min(lineCount, 4) * 80;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.09);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Heavy industrial container drop + sequential dual bolt-lock clicks
  public playSnapLock(cellCount: number = 4) {
    const ctx = this.ensureContext();
    this.vibrate([25, 30, 18]);
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Low sub-bass pneumatic deck thud (scaled by piece mass)
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    const startPitch = Math.max(95, 145 - cellCount * 6);
    bassOsc.frequency.setValueAtTime(startPitch, now);
    bassOsc.frequency.exponentialRampToValueAtTime(36, now + 0.11);

    bassGain.gain.setValueAtTime(0.34, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    bassOsc.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + 0.13);

    // 2. First metallic twist-lock pin click (at +25ms)
    const pin1 = ctx.createOscillator();
    const pin1Gain = ctx.createGain();
    pin1.type = 'square';
    pin1.frequency.setValueAtTime(1120, now + 0.025);
    pin1.frequency.exponentialRampToValueAtTime(520, now + 0.055);

    pin1Gain.gain.setValueAtTime(0.11, now + 0.025);
    pin1Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    pin1.connect(pin1Gain);
    pin1Gain.connect(ctx.destination);
    pin1.start(now + 0.025);
    pin1.stop(now + 0.065);

    // 3. Second locking bolt engagement chime (at +60ms)
    const pin2 = ctx.createOscillator();
    const pin2Gain = ctx.createGain();
    pin2.type = 'triangle';
    pin2.frequency.setValueAtTime(1680, now + 0.058);
    pin2.frequency.exponentialRampToValueAtTime(980, now + 0.095);

    pin2Gain.gain.setValueAtTime(0.14, now + 0.058);
    pin2Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    pin2.connect(pin2Gain);
    pin2Gain.connect(ctx.destination);
    pin2.start(now + 0.058);
    pin2.stop(now + 0.105);
  }

  // Pneumatic crane hoist + harmonic arpeggio when 1 or more rows/columns clear
  public playLineHoist(linesCleared: number, comboStreak: number, isAllClear: boolean = false) {
    const ctx = this.ensureContext();
    this.vibrate(linesCleared > 1 ? [35, 40, 55, 30, 70] : [30, 25, 45]);
    if (!ctx) return;

    const now = ctx.currentTime;

    // White noise pneumatic air release buffer
    const bufferSize = ctx.sampleRate * 0.18;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + 0.17);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    whiteNoise.start(now);

    // Ascending industrial chord notes (pitch boosts with comboStreak)
    const streakPitchMultiplier = Math.pow(1.06, Math.min(comboStreak, 10));
    const baseNotes = isAllClear
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : linesCleared >= 3
      ? [440, 554.37, 659.25, 880, 1108.73]
      : linesCleared === 2
      ? [392, 493.88, 587.33, 783.99]
      : [349.23, 440, 523.25];

    baseNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startTime = now + idx * 0.055;
      const finalFreq = freq * streakPitchMultiplier;

      osc.frequency.setValueAtTime(finalFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(finalFreq * 1.02, startTime + 0.24);

      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.29);
    });
  }

  // Muted mechanical clunk when dropping a piece outside a valid socket
  public playInvalidDrop() {
    const ctx = this.ensureContext();
    this.vibrate(18);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.linearRampToValueAtTime(75, now + 0.09);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // High-tension metallic shear alert when a Near-Miss Cliffhanger occurs
  public playNearMissJam() {
    const ctx = this.ensureContext();
    this.vibrate([50, 40, 50, 40, 90]);
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const freq = idx === 0 ? 280 : 235;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.linearRampToValueAtTime(freq * 0.9, now + offset + 0.11);

      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  // Reward Ad completion power-up chime
  public playAdRewardUnlock() {
    const ctx = this.ensureContext();
    this.vibrate([25, 30, 60]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}

export const soundEngine = new TactileAudioHapticsEngine();
