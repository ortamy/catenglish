export type KokoroVoiceId =
  | 'af_heart'
  | 'af_bella'
  | 'am_adam'
  | 'am_michael'
  | 'bf_emma'
  | 'bm_george';

export type TtsVoicePresetId =
  | 'us-warm'
  | 'us-clear'
  | 'us-narrator'
  | 'uk-classic'
  | 'uk-crisp';

export type SpeakRole =
  | 'tutor'
  | 'narrator'
  | 'kid'
  | 'detective'
  | 'shopkeeper'
  | 'professor'
  | 'friend'
  | 'character';

export interface SpeakOptions {
  speakerId?: string;
  speakerName?: string;
  role?: SpeakRole;
  voiceId?: KokoroVoiceId;
  rate?: number;
  isSingleWord?: boolean;
  pitch?: number;
  volume?: number;
}

export interface VoicePresetDefinition {
  id: TtsVoicePresetId;
  label: string;
  accent: 'US' | 'UK';
  voiceId: KokoroVoiceId;
  description: string;
  speechLang: 'en-US' | 'en-GB';
  fallbackPitch: number;
  previewSample: string;
}

export interface TtsSettings {
  voicePreset: TtsVoicePresetId;
  slowWordClarity: boolean;
  qualityDtype: 'q8' | 'q4';
}

export const TTS_SETTINGS_STORAGE_KEY = 'catenglish_tts_settings_v1';

export const DEFAULT_TTS_SETTINGS: TtsSettings = {
  voicePreset: 'us-warm',
  slowWordClarity: true,
  qualityDtype: 'q8',
};

export const VOICE_PRESETS: Record<TtsVoicePresetId, VoicePresetDefinition> = {
  'us-warm': {
    id: 'us-warm',
    label: 'US Warm',
    accent: 'US',
    voiceId: 'af_heart',
    description: 'Warm, expressive studio tutor voice (Heart)',
    speechLang: 'en-US',
    fallbackPitch: 1.03,
    previewSample: 'Welcome back! Tap any word to hear it clearly.',
  },
  'us-clear': {
    id: 'us-clear',
    label: 'US Clear',
    accent: 'US',
    voiceId: 'af_bella',
    description: 'Bright, articulate American pronunciation (Bella)',
    speechLang: 'en-US',
    fallbackPitch: 1.06,
    previewSample: 'Let us practice clear pronunciation together.',
  },
  'us-narrator': {
    id: 'us-narrator',
    label: 'US Storyteller',
    accent: 'US',
    voiceId: 'am_michael',
    description: 'Steady, friendly American narrator (Michael)',
    speechLang: 'en-US',
    fallbackPitch: 0.96,
    previewSample: 'The ginger cat hopped gracefully onto the bench.',
  },
  'uk-classic': {
    id: 'uk-classic',
    label: 'UK Classic',
    accent: 'UK',
    voiceId: 'bf_emma',
    description: 'Crisp British storybook voice (Emma)',
    speechLang: 'en-GB',
    fallbackPitch: 1.02,
    previewSample: 'Shall we inspect the clues around the bookshop?',
  },
  'uk-crisp': {
    id: 'uk-crisp',
    label: 'UK Crisp',
    accent: 'UK',
    voiceId: 'bm_george',
    description: 'Distinguished British detective & professor (George)',
    speechLang: 'en-GB',
    fallbackPitch: 0.94,
    previewSample: 'Every preposition changes where the cat lands.',
  },
};

export const VOICE_PRESET_LIST: VoicePresetDefinition[] = [
  VOICE_PRESETS['us-warm'],
  VOICE_PRESETS['us-clear'],
  VOICE_PRESETS['us-narrator'],
  VOICE_PRESETS['uk-classic'],
  VOICE_PRESETS['uk-crisp'],
];

export const CHARACTER_VOICE_MAP: Record<
  string,
  { voiceId: KokoroVoiceId; speechLang: 'en-US' | 'en-GB'; pitch: number }
> = {
  'inspector purr': { voiceId: 'bm_george', speechLang: 'en-GB', pitch: 0.93 },
  professor: { voiceId: 'bm_george', speechLang: 'en-GB', pitch: 0.94 },
  'professor cat': { voiceId: 'bm_george', speechLang: 'en-GB', pitch: 0.94 },
  'professor oak': { voiceId: 'bm_george', speechLang: 'en-GB', pitch: 0.92 },
  'dr. purr': { voiceId: 'bm_george', speechLang: 'en-GB', pitch: 0.95 },
  'professor nova': { voiceId: 'bf_emma', speechLang: 'en-GB', pitch: 1.03 },
  whiskers: { voiceId: 'bf_emma', speechLang: 'en-GB', pitch: 1.02 },
  echo: { voiceId: 'bf_emma', speechLang: 'en-GB', pitch: 1.01 },
  ginger: { voiceId: 'am_michael', speechLang: 'en-US', pitch: 0.97 },
  pixel: { voiceId: 'am_adam', speechLang: 'en-US', pitch: 0.95 },
  mochi: { voiceId: 'af_bella', speechLang: 'en-US', pitch: 1.06 },
  pip: { voiceId: 'af_bella', speechLang: 'en-US', pitch: 1.08 },
};

export function loadTtsSettings(): TtsSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_TTS_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(TTS_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TTS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<TtsSettings>;
    const voicePreset =
      parsed.voicePreset && parsed.voicePreset in VOICE_PRESETS
        ? parsed.voicePreset
        : DEFAULT_TTS_SETTINGS.voicePreset;
    const slowWordClarity =
      typeof parsed.slowWordClarity === 'boolean'
        ? parsed.slowWordClarity
        : DEFAULT_TTS_SETTINGS.slowWordClarity;
    const qualityDtype =
      parsed.qualityDtype === 'q4' || parsed.qualityDtype === 'q8'
        ? parsed.qualityDtype
        : DEFAULT_TTS_SETTINGS.qualityDtype;
    return {
      voicePreset,
      slowWordClarity,
      qualityDtype,
    };
  } catch {
    return { ...DEFAULT_TTS_SETTINGS };
  }
}

export function saveTtsSettings(settings: TtsSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(TTS_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / security restrictions
  }
}

export function isSingleWordText(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  // Single word or short lexical token without sentence-ending spaces
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return tokens.length === 1 && cleaned.length <= 24 && !/[.!?]/.test(cleaned);
}

export interface ResolvedSpeakTarget {
  voiceId: KokoroVoiceId;
  speed: number;
  speechLang: 'en-US' | 'en-GB';
  fallbackPitch: number;
}

export function resolveSpeakTarget(
  text: string,
  options: SpeakOptions | undefined,
  settings: TtsSettings
): ResolvedSpeakTarget {
  const preset = VOICE_PRESETS[settings.voicePreset] ?? VOICE_PRESETS['us-warm'];
  const normalizedName = (options?.speakerName ?? options?.speakerId ?? '').trim().toLowerCase();
  const mappedCharacter = normalizedName ? CHARACTER_VOICE_MAP[normalizedName] : undefined;

  let voiceId: KokoroVoiceId = preset.voiceId;
  let speechLang: 'en-US' | 'en-GB' = preset.speechLang;
  let fallbackPitch = options?.pitch ?? preset.fallbackPitch;

  if (options?.voiceId) {
    voiceId = options.voiceId;
    speechLang = voiceId.startsWith('b') ? 'en-GB' : 'en-US';
  } else if (mappedCharacter) {
    voiceId = mappedCharacter.voiceId;
    speechLang = mappedCharacter.speechLang;
    if (options?.pitch === undefined) {
      fallbackPitch = mappedCharacter.pitch;
    }
  } else if (options?.role === 'professor' || options?.role === 'detective') {
    voiceId = 'bm_george';
    speechLang = 'en-GB';
    if (options.pitch === undefined) fallbackPitch = 0.94;
  } else if (options?.role === 'shopkeeper' || options?.role === 'narrator') {
    voiceId = 'bf_emma';
    speechLang = 'en-GB';
    if (options.pitch === undefined) fallbackPitch = 1.02;
  } else if (options?.role === 'friend') {
    voiceId = 'am_michael';
    speechLang = 'en-US';
    if (options.pitch === undefined) fallbackPitch = 0.97;
  } else if (options?.role === 'kid') {
    voiceId = 'af_bella';
    speechLang = 'en-US';
    if (options.pitch === undefined) fallbackPitch = 1.07;
  }

  let rawSpeed = options?.rate ?? 1;
  if (
    options?.rate === undefined &&
    settings.slowWordClarity &&
    (options?.isSingleWord || isSingleWordText(text))
  ) {
    rawSpeed = 0.8;
  }
  const speed = Math.max(0.65, Math.min(1.35, Number(rawSpeed.toFixed(2))));

  return {
    voiceId,
    speed,
    speechLang,
    fallbackPitch,
  };
}
