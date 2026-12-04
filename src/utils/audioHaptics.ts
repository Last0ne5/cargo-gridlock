// Procedural Web Audio API, Harbor Ambience BGM & Tactile Haptic Synthesizer for Cargo Gridlock

const SFX_STORAGE_KEY = 'sfx_enabled';
const BGM_STORAGE_KEY = 'bgm_enabled';
const VIBRATION_STORAGE_KEY = 'vibration_enabled';

function loadBoolPref(key: string, defaultVal: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultVal;
    return raw === 'true';
  } catch {
    return defaultVal;
  }
}

function saveBoolPref(key: string, val: boolean): void {
  try {
    localStorage.setItem(key, String(val));
  } catch {
    // Ignore storage errors
  }
}

class TactileAudioHapticsEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled: boolean = loadBoolPref(SFX_STORAGE_KEY, true);
  private bgmEnabled: boolean = loadBoolPref(BGM_STORAGE_KEY, true);
  private vibrationEnabled: boolean = loadBoolPref(VIBRATION_STORAGE_KEY, true);
  private lastHoverTickTime: number = 0;
  private lastTelegraphTime: number = 0;

  // Harbor Ambience BGM state
  private bgmRunning: boolean = false;
  private dieselOsc: OscillatorNode | null = null;
  private dieselGain: GainNode | null = null;
  private pinkNoiseSource: AudioBufferSourceNode | null = null;
  private pinkNoiseGain: GainNode | null = null;
  private foghornTimer: number | null = null;
  private craneMotorTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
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

  public setMuted(muted: boolean) {
    this.setSfxEnabled(!muted);
    this.setBgmEnabled(!muted);
  }

  public getMuted(): boolean {
    return !this.sfxEnabled && !this.bgmEnabled;
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    saveBoolPref(SFX_STORAGE_KEY, enabled);
  }

  public getSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    saveBoolPref(BGM_STORAGE_KEY, enabled);
    if (enabled) {
      this.startHarborAmbience();
    } else {
      this.stopHarborAmbience();
    }
  }

  public getBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setVibrationEnabled(enabled: boolean) {
    this.vibrationEnabled = enabled;
    saveBoolPref(VIBRATION_STORAGE_KEY, enabled);
  }

  public getVibrationEnabled(): boolean {
    return this.vibrationEnabled;
  }

  public vibrate(pattern: number | number[]) {
    if (!this.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  // ============================================================================
  // Section 16 — Ambient BGM: Harbour Ambience Loop (Seamless Web Audio Synth)
  // ============================================================================
  public startHarborAmbience() {
    if (!this.bgmEnabled || this.bgmRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.bgmRunning = true;
    const now = ctx.currentTime;

    // 1. Low-frequency oscillator: 40Hz gentle rumble (diesel engine hum) — volume 0.04
    const dieselOsc = ctx.createOscillator();
    const dieselGain = ctx.createGain();
    dieselOsc.type = 'sine';
    dieselOsc.frequency.setValueAtTime(40, now);
    dieselGain.gain.setValueAtTime(0.001, now);
    dieselGain.gain.linearRampToValueAtTime(0.04, now + 2.0);
    dieselOsc.connect(dieselGain);
    dieselGain.connect(ctx.destination);
    dieselOsc.start(now);
    this.dieselOsc = dieselOsc;
    this.dieselGain = dieselGain;

    // 2. Pink noise floor at volume 0.015: water/wind ambience
    const bufferSize = ctx.sampleRate * 6;
    const pinkBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = pinkBuffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const pinkSource = ctx.createBufferSource();
    pinkSource.buffer = pinkBuffer;
    pinkSource.loop = true;

    const pinkFilter = ctx.createBiquadFilter();
    pinkFilter.type = 'lowpass';
    pinkFilter.frequency.setValueAtTime(650, now);

    const pinkGain = ctx.createGain();
    pinkGain.gain.setValueAtTime(0.015, now);

    pinkSource.connect(pinkFilter);
    pinkFilter.connect(pinkGain);
    pinkGain.connect(ctx.destination);
    pinkSource.start(now);
    this.pinkNoiseSource = pinkSource;
    this.pinkNoiseGain = pinkGain;

    // 3. Distant foghorn every 45s (200Hz → 180Hz, 2.5s duration, slow attack/release)
    this.foghornTimer = window.setInterval(() => {
      if (this.bgmEnabled) {
        this.playAmbientDistantFoghorn();
      }
    }, 45000);

    // 4. Distant crane motor every 20s (600Hz bandpass, 0.8s, random pan)
    this.craneMotorTimer = window.setInterval(() => {
      if (this.bgmEnabled) {
        this.playAmbientDistantCraneMotor();
      }
    }, 20000);
  }

  public stopHarborAmbience() {
    this.bgmRunning = false;
    if (this.foghornTimer !== null) {
      clearInterval(this.foghornTimer);
      this.foghornTimer = null;
    }
    if (this.craneMotorTimer !== null) {
      clearInterval(this.craneMotorTimer);
      this.craneMotorTimer = null;
    }
    try {
      this.dieselOsc?.stop();
      this.dieselOsc?.disconnect();
    } catch {
      // Ignore
    }
    try {
      this.pinkNoiseSource?.stop();
      this.pinkNoiseSource?.disconnect();
    } catch {
      // Ignore
    }
    this.dieselOsc = null;
    this.dieselGain = null;
    this.pinkNoiseSource = null;
    this.pinkNoiseGain = null;
  }

  private playAmbientDistantFoghorn() {
    if (!this.bgmEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.linearRampToValueAtTime(180, now + 2.5);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.65);
    gain.gain.setValueAtTime(0.032, now + 1.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.55);
  }

  private playAmbientDistantCraneMotor() {
    if (!this.bgmEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.8);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    filter.Q.setValueAtTime(4.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

    noise.connect(filter);
    filter.connect(gain);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.random() * 1.4 - 0.7, now);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      gain.connect(ctx.destination);
    }

    noise.start(now);
  }

  // ============================================================================
  // Cargo SFX Cues
  // ============================================================================

  // Crisp metallic latch release when lifting a container from the loading bay
  public playPickup() {
    if (this.bgmEnabled && !this.bgmRunning) {
      this.startHarborAmbience();
    }
    this.vibrate(12);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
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

    this.vibrate(5);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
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

  // Warm magnetic resonance hum when hovering a position that dispatches 1 or more shipment rows
  public playLineTelegraph(lineCount: number) {
    const perfNow = performance.now();
    if (perfNow - this.lastTelegraphTime < 180) return;
    this.lastTelegraphTime = perfNow;

    this.vibrate(10);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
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

  // Heavy industrial magnetic latch clunk when loading a container onto the steel deck
  public playSnapLock(cellCount: number = 4) {
    if (this.bgmEnabled && !this.bgmRunning) {
      this.startHarborAmbience();
    }
    this.vibrate([25, 30, 18]);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Low sub-bass pneumatic deck thud (scaled by container mass)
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

  // Heavy bolt-lock clank when a Gold Anchor Crate is dispatched
  public playGoldAnchorClank() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /**
   * Section 5 — Line Clear & Scoring Feedback Audio Cues:
   * - Clear 1 line: Single foghorn blast
   * - Clear 2 lines: Two foghorn blasts
   * - Clear 3 lines: Three blasts + crowd cheer
   * - Clear 4+ lines: Air horn + crowd roar
   * - All-Clear: Ship departure horn
   * - Combo ×2 / ×3+: Ascending two-tone chime / full ascending chord
   */
  public playLineHoist(linesCleared: number, comboStreak: number, isAllClear: boolean = false) {
    this.vibrate(linesCleared > 1 ? [35, 40, 55, 30, 70] : [30, 25, 45]);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Foghorn blasts (1, 2, 3, or deep Ship Departure Horn for All-Clear / Air Horn for 4+)
    const blastCount = isAllClear ? 1 : Math.min(3, Math.max(1, linesCleared));
    for (let b = 0; b < blastCount; b++) {
      const startT = now + b * 0.24;
      const dur = isAllClear ? 0.85 : linesCleared >= 4 ? 0.55 : 0.22;
      const hornOsc = ctx.createOscillator();
      const hornFilter = ctx.createBiquadFilter();
      const hornGain = ctx.createGain();

      hornOsc.type = 'sawtooth';
      const baseHornFreq = isAllClear ? 110 : linesCleared >= 4 ? 290 : 146.83;
      hornOsc.frequency.setValueAtTime(baseHornFreq, startT);
      hornOsc.frequency.linearRampToValueAtTime(baseHornFreq * 0.94, startT + dur);

      hornFilter.type = 'lowpass';
      hornFilter.frequency.setValueAtTime(isAllClear ? 380 : 620, startT);

      hornGain.gain.setValueAtTime(0.001, startT);
      hornGain.gain.linearRampToValueAtTime(0.22, startT + 0.04);
      hornGain.gain.exponentialRampToValueAtTime(0.001, startT + dur);

      hornOsc.connect(hornFilter);
      hornFilter.connect(hornGain);
      hornGain.connect(ctx.destination);
      hornOsc.start(startT);
      hornOsc.stop(startT + dur + 0.02);
    }

    // 2. Crowd cheer / roar noise burst for 3+ lines or All-Clear
    if (linesCleared >= 3 || isAllClear) {
      const cheerDur = linesCleared >= 4 || isAllClear ? 0.75 : 0.45;
      const bufferSize = Math.floor(ctx.sampleRate * cheerDur);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + cheerDur);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.01, now);
      noiseGain.gain.linearRampToValueAtTime(0.16, now + 0.12);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + cheerDur);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      whiteNoise.start(now);
    }

    // 3. Combo ascending two-tone chime (Combo ×2) or full ascending chord (Combo ×3+)
    const streakPitchMultiplier = Math.pow(1.06, Math.min(comboStreak, 10));
    const baseNotes = isAllClear
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : comboStreak >= 3 || linesCleared >= 3
      ? [440, 554.37, 659.25, 880]
      : comboStreak === 2 || linesCleared === 2
      ? [440, 659.25]
      : [349.23, 440, 523.25];

    baseNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startTime = now + idx * 0.06;
      const finalFreq = freq * streakPitchMultiplier;

      osc.frequency.setValueAtTime(finalFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(finalFreq * 1.02, startTime + 0.24);

      gain.gain.setValueAtTime(0.18, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.29);
    });
  }

  // Muted mechanical clunk when dropping a container outside a valid deck socket
  public playInvalidDrop() {
    this.vibrate(18);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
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

  // High-tension metallic warning horn when Port Overloaded / Near-Miss occurs
  public playNearMissJam() {
    this.vibrate([50, 40, 50, 40, 90]);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const freq = idx === 0 ? 280 : 220;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.linearRampToValueAtTime(freq * 0.9, now + offset + 0.12);

      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  // Ship departure horn / Manifest Cleared fanfare
  public playAdRewardUnlock() {
    this.vibrate([25, 30, 60]);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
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
