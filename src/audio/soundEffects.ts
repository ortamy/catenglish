// Procedural Web Audio API sound effects + Web Speech API English pronunciation
import { neuralTts } from './neuralTtsService.ts';
import type { SpeakOptions } from './ttsVoices.ts';

export type { SpeakOptions };

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state === 'closed') {
    audioCtx = null;
  }
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      try {
        audioCtx = new Ctx();
      } catch {
        return null;
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

let globalAudioUnlockInstalled = false;

export function unlockAudioContexts(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  neuralTts.unlockPlayback();
}

export function isAudioAutoplayUnlocked(): boolean {
  return neuralTts.isPlaybackUnlocked();
}

/**
 * Installs idempotent capture-phase listeners on the first user gesture so Web
 * Audio and SpeechSynthesis are unlocked cleanly on iOS Safari and mobile Chrome.
 */
export function installGlobalAudioUnlock(): () => void {
  if (typeof window === 'undefined' || globalAudioUnlockInstalled) {
    return () => {};
  }
  globalAudioUnlockInstalled = true;
  const events: Array<keyof WindowEventMap> = ['pointerdown', 'touchstart', 'keydown'];
  const cleanup = () => {
    events.forEach((ev) => window.removeEventListener(ev, onGesture, true));
    globalAudioUnlockInstalled = false;
  };
  const onGesture = () => {
    unlockAudioContexts();
    cleanup();
  };
  events.forEach((ev) => window.addEventListener(ev, onGesture, { capture: true, passive: true }));
  return cleanup;
}

export function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore blocked or disconnected Web Audio nodes
  }
}

export function playCorrectSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.09, 0); // C5
  playTone(659.25, 0.18, 'triangle', 0.09, 0.08); // E5
  playTone(783.99, 0.24, 'triangle', 0.09, 0.16); // G5
}

export function playWrongSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(260, 0.15, 'sine', 0.06, 0);
  playTone(215, 0.22, 'sine', 0.06, 0.09);
}

export function playCatChirp(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(540, now);
  osc.frequency.exponentialRampToValueAtTime(840, now + 0.09);
  osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

export function playCatMeow(
  enabled: boolean,
  mood: 'friendly' | 'happy' | 'curious' | 'sleepy' = 'friendly'
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  const startFreq = mood === 'sleepy' ? 390 : mood === 'happy' ? 560 : 480;
  const peakFreq = mood === 'sleepy' ? 460 : mood === 'curious' ? 880 : 790;
  const endFreq = mood === 'sleepy' ? 290 : mood === 'curious' ? 660 : 420;
  const duration = mood === 'sleepy' ? 0.44 : 0.36;

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.34);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(startFreq * 2, now);
  harmonic.frequency.exponentialRampToValueAtTime(peakFreq * 1.92, now + duration * 0.34);
  harmonic.frequency.exponentialRampToValueAtTime(endFreq * 1.85, now + duration);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(920, now);
  filter.frequency.exponentialRampToValueAtTime(1450, now + duration * 0.35);
  filter.frequency.exponentialRampToValueAtTime(760, now + duration);
  filter.Q.value = 1.8;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.095, now + 0.045);
  gain.gain.exponentialRampToValueAtTime(0.06, now + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  harmonic.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.03);
  harmonic.stop(now + duration + 0.03);
}

export function playCelebrateSound(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.24, 'triangle', 0.08, idx * 0.08);
  });
}

const CUBE_SCALE_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function playCubeTapPop(enabled: boolean, noteIndex = 0): void {
  if (!enabled) return;
  const freq = CUBE_SCALE_NOTES[Math.abs(noteIndex) % CUBE_SCALE_NOTES.length];
  playTone(freq, 0.14, 'triangle', 0.1, 0);
  playTone(freq * 1.5, 0.12, 'sine', 0.045, 0.045);
}

export function playCubePushSlide(enabled: boolean): void {
  if (!enabled) return;
  playTone(280, 0.12, 'sine', 0.06, 0);
  playTone(392, 0.16, 'triangle', 0.07, 0.08);
}

export const PHRASE_NORMAL_SPEED = 1.0;
export const PHRASE_SLOW_SPEED = 0.78;

export function isSpeechPlaybackSupported(): boolean {
  return neuralTts.isSpeechSupported();
}

export function resolvePhraseSpeedRate(slow = false): number {
  return slow ? PHRASE_SLOW_SPEED : PHRASE_NORMAL_SPEED;
}

export function speakEnglish(
  text: string,
  enabled: boolean,
  rate?: number,
  pitch?: number,
  options?: SpeakOptions
): void {
  if (!enabled) {
    neuralTts.stopSpeaking();
    return;
  }
  void neuralTts.speak(text, enabled, {
    ...options,
    rate: options?.rate ?? rate,
    pitch: options?.pitch ?? pitch,
  });
}

export async function speakEnglishPhrase(
  text: string,
  enabled: boolean,
  options?: {
    slow?: boolean;
    rate?: number;
    pitch?: number;
    onUnavailable?: () => void;
  }
): Promise<boolean> {
  if (!enabled) {
    neuralTts.stopSpeaking();
    return false;
  }
  const rate = options?.rate ?? resolvePhraseSpeedRate(Boolean(options?.slow));
  const played = await neuralTts.speak(text, enabled, {
    rate,
    pitch: options?.pitch,
  });
  if (!played) {
    options?.onUnavailable?.();
  }
  return played;
}

export function stopSpeaking(): void {
  neuralTts.stopSpeaking();
}

export function warmupVoiceEngine(): void {
  neuralTts.warmup();
}

export function playGambitTick(
  enabled: boolean,
  urgent = false,
  scarredPitch = false
): void {
  if (!enabled) return;
  const base = urgent ? 760 : 520;
  const freq = scarredPitch ? base * 0.82 : base;
  playTone(freq, 0.06, urgent ? 'triangle' : 'sine', urgent ? 0.055 : 0.03, 0);
}

export function playGambitSynergy(enabled: boolean, scarredPitch = false): void {
  if (!enabled) return;
  const factor = scarredPitch ? 0.85 : 1;
  playTone(587.33 * factor, 0.14, 'triangle', 0.085, 0);
  playTone(783.99 * factor, 0.16, 'triangle', 0.09, 0.07);
  playTone(1046.5 * factor, 0.24, 'sine', 0.095, 0.15);
}

export function playGambitCashOut(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((freq, i) => {
    playTone(freq, 0.22, 'triangle', 0.085, i * 0.065);
  });
}

export function playGambitScarPact(enabled: boolean): void {
  if (!enabled) return;
  playTone(220, 0.26, 'sawtooth', 0.05, 0);
  playTone(277.18, 0.28, 'triangle', 0.07, 0.11);
  playTone(196, 0.36, 'sine', 0.075, 0.24);
}

export function playGambitBust(enabled: boolean): void {
  if (!enabled) return;
  playTone(293.66, 0.18, 'sawtooth', 0.055, 0);
  playTone(220, 0.22, 'triangle', 0.065, 0.12);
  playTone(146.83, 0.35, 'sine', 0.07, 0.24);
}

export type MorphemeClickKind = 'prefix' | 'root' | 'suffix' | 'particle';

const MORPHEME_CLICK_TONES: Record<
  MorphemeClickKind,
  { base: number; overtone: number }
> = {
  prefix: { base: 587.33, overtone: 739.99 }, // D5 -> F#5
  root: { base: 523.25, overtone: 783.99 }, // C5 -> G5
  suffix: { base: 659.25, overtone: 987.77 }, // E5 -> B5
  particle: { base: 698.46, overtone: 1046.5 }, // F5 -> C6
};

export function playMorphemeBlockClick(
  enabled: boolean,
  kind: MorphemeClickKind = 'root',
  activating = true
): void {
  if (!enabled) return;
  const tones = MORPHEME_CLICK_TONES[kind] ?? MORPHEME_CLICK_TONES.root;
  if (activating) {
    playTone(tones.base, 0.095, 'triangle', 0.065, 0);
    playTone(tones.overtone, 0.13, 'sine', 0.034, 0.024);
  } else {
    playTone(tones.base, 0.08, 'sine', 0.045, 0);
    playTone(tones.base * 0.85, 0.1, 'sine', 0.03, 0.024);
  }
}

export type DictionaryFilterSoundKind = 'cefr' | 'family';

export function playDictionaryFilterToggle(
  enabled: boolean,
  kind: DictionaryFilterSoundKind = 'cefr',
  activating = true
): void {
  if (!enabled) return;
  if (kind === 'family') {
    if (activating) {
      playTone(440, 0.065, 'triangle', 0.038, 0); // A4 warm root anchor
      playTone(659.25, 0.085, 'sine', 0.026, 0.02); // E5 gentle lift
    } else {
      playTone(523.25, 0.06, 'sine', 0.028, 0); // C5
      playTone(392.0, 0.075, 'sine', 0.022, 0.02); // G4 settle
    }
    return;
  }

  // 'cefr' filter toggle: ultra-light crystalline tap
  if (activating) {
    playTone(587.33, 0.06, 'sine', 0.036, 0); // D5
    playTone(783.99, 0.07, 'sine', 0.022, 0.018); // G5
  } else {
    playTone(659.25, 0.055, 'sine', 0.028, 0); // E5
    playTone(523.25, 0.065, 'sine', 0.02, 0.018); // C5 settle
  }
}

let cachedNoiseBuffer: AudioBuffer | null = null;
function getProceduralNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 0x517cc1b7;
  for (let i = 0; i < len; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  cachedNoiseBuffer = buf;
  return buf;
}

/**
 * Muted soft grass rustle for off-path steps during Lost Compass FOLLOW_ACTIVE.
 */
export function playGrassRustleSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getProceduralNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(580, now + 0.095);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.042, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.12);
  } catch {
    // Ignore audio context edge states
  }
}

/**
 * Heavy stone-grind rumble + latch clunk when the Lost Compass temple gate slides open.
 */
export function playStoneGrindSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = getProceduralNoiseBuffer(ctx);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(145, now + 0.44);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.085, now + 0.045);
    nGain.gain.exponentialRampToValueAtTime(0.045, now + 0.34);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.48);

    // Sub rumble + final stone latch settle
    playTone(118, 0.28, 'sawtooth', 0.045, 0);
    playTone(92, 0.26, 'triangle', 0.055, 0.14);
    playTone(76, 0.14, 'triangle', 0.075, 0.4);
  } catch {
    // Ignore audio context edge states
  }
}

/**
 * Brass chest latch click + bright golden glint arpeggio for Golden Fish reveal.
 */
export function playChestSparkleRevealSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(392.0, 0.08, 'triangle', 0.08, 0);
  playTone(587.33, 0.14, 'triangle', 0.09, 0.06);
  playTone(880.0, 0.18, 'triangle', 0.09, 0.14);
  playTone(1174.66, 0.22, 'sine', 0.095, 0.22);
  playTone(1567.98, 0.28, 'sine', 0.08, 0.31);
}

export type MeowlandSurfaceKind = 'sand' | 'grass' | 'pier' | 'water' | 'snow' | 'stone';

let lastFootstepMs = 0;
let lastHullFoleyMs = 0;
let footstepParity = 0;

/**
 * Procedural surface-reactive footstep & landing Foley synchronized with walkCycle zero-crossings.
 */
export function playFootstepFoley(
  enabled: boolean,
  surface: MeowlandSurfaceKind,
  speedNorm = 1,
  isLanding = false
): void {
  if (!enabled) return;
  const nowWall = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const minInterval = isLanding ? 40 : 95;
  if (nowWall - lastFootstepMs < minInterval) return;
  lastFootstepMs = nowWall;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const clSpeed = Math.max(0.25, Math.min(1.4, speedNorm));
    const intensity = isLanding ? 1.35 : 0.72 + clSpeed * 0.28;
    const pitchJitter = footstepParity === 0 ? 1.0 : 0.94;
    footstepParity = 1 - footstepParity;

    const src = ctx.createBufferSource();
    src.buffer = getProceduralNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    let dur = isLanding ? 0.13 : 0.085;
    let peak = 0.036 * intensity;

    if (surface === 'water') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1050 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(2250, now + 0.09);
      filter.Q.value = 1.6;
      dur = isLanding ? 0.18 : 0.115;
      peak = 0.052 * intensity;
    } else if (surface === 'snow') {
      // Frost Hearth crisp crunch
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2650 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(1320, now + 0.095);
      filter.Q.value = 1.9;
      dur = isLanding ? 0.15 : 0.105;
      peak = 0.044 * intensity;
    } else if (surface === 'pier') {
      // Hollow timber knock
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(360 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(210, now + 0.07);
      filter.Q.value = 2.6;
      dur = isLanding ? 0.12 : 0.075;
      peak = 0.048 * intensity;
      playTone(170 * pitchJitter, isLanding ? 0.09 : 0.055, 'triangle', 0.034 * intensity, 0);
    } else if (surface === 'sand') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1420 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      filter.Q.value = 1.2;
      dur = isLanding ? 0.14 : 0.095;
      peak = 0.034 * intensity;
    } else if (surface === 'grass') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1860 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.085);
      filter.Q.value = 1.4;
      dur = isLanding ? 0.13 : 0.09;
      peak = 0.035 * intensity;
    } else {
      // Compact stone tap
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(880 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.06);
      filter.Q.value = 2.1;
      dur = isLanding ? 0.11 : 0.065;
      peak = 0.038 * intensity;
      if (isLanding) {
        playTone(145 * pitchJitter, 0.08, 'sine', 0.035, 0);
      }
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.min(0.11, peak), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  } catch {
    // Ignore audio context edge states
  }
}

/**
 * Continuous rate-limited hull-speed water wash & spray Foley for open-sea sailing.
 */
export function playHullWaterFoley(
  enabled: boolean,
  speedRatio: number,
  turningAbs = 0
): void {
  if (!enabled || speedRatio < 0.08) return;
  const nowWall = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const intervalMs = 420 - Math.min(1, speedRatio) * 180;
  if (nowWall - lastHullFoleyMs < intervalMs) return;
  lastHullFoleyMs = nowWall;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const clampedSpeed = Math.max(0.08, Math.min(1.2, speedRatio));
    const turnBoost = Math.min(0.4, Math.max(0, turningAbs) * 0.35);

    const src = ctx.createBufferSource();
    src.buffer = getProceduralNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340 + clampedSpeed * 520 + turnBoost * 420, now);
    filter.frequency.exponentialRampToValueAtTime(240 + clampedSpeed * 280, now + 0.28);
    filter.Q.value = 0.85;

    const gain = ctx.createGain();
    const peak = Math.min(0.06, 0.014 + clampedSpeed * 0.032 + turnBoost * 0.02);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.34);
  } catch {
    // Ignore audio context edge states
  }
}

let lastReefSurfWarnMs = 0;
let lastBouncePopMs = 0;

/**
 * Low-bandpass surf roar Foley near outer mountain reefs & cliff ring walls.
 */
export function playReefSurfWarningFoley(enabled: boolean, warningFactor: number): void {
  if (!enabled || warningFactor < 0.2) return;
  const nowWall = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const cooldown = 780 - Math.min(1, warningFactor) * 260;
  if (nowWall - lastReefSurfWarnMs < cooldown) return;
  lastReefSurfWarnMs = nowWall;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const w = Math.min(1, Math.max(0.2, warningFactor));
    const src = ctx.createBufferSource();
    src.buffer = getProceduralNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(190 + w * 240, now);
    filter.frequency.exponentialRampToValueAtTime(115, now + 0.42);
    filter.Q.value = 1.15;

    const gain = ctx.createGain();
    const peak = Math.min(0.08, 0.018 + w * 0.048);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.065);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.47);
  } catch {
    // Ignore audio context edge states
  }
}

/**
 * Springy ascending pop + airy shimmer for bounce mushrooms and thermal updrafts.
 */
export function playBouncePopSound(enabled: boolean): void {
  if (!enabled) return;
  const nowWall = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowWall - lastBouncePopMs < 140) return;
  lastBouncePopMs = nowWall;

  playTone(340, 0.09, 'triangle', 0.07, 0);
  playTone(540, 0.11, 'sine', 0.08, 0.04);
  playTone(760, 0.14, 'sine', 0.06, 0.08);
}




