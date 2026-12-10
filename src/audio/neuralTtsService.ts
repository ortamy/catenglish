import {
  buildTtsCacheKey,
  CachedAudioClip,
  getPersistedCachedClip,
  persistCachedClip,
} from './ttsCache';
import {
  DEFAULT_TTS_SETTINGS,
  loadTtsSettings,
  resolveSpeakTarget,
  saveTtsSettings,
  SpeakOptions,
  TtsSettings,
  TtsVoicePresetId,
  VOICE_PRESETS,
} from './ttsVoices';
import type { WorkerIncomingMessage, WorkerOutgoingMessage } from './kokoroTts.worker';

export type NeuralTtsEngineState = 'idle' | 'loading' | 'ready' | 'error';

export interface NeuralTtsStatusSnapshot {
  state: NeuralTtsEngineState;
  device: 'webgpu' | 'wasm' | null;
  progress: number;
  errorMessage?: string;
}

interface PendingSynthRequest {
  resolve: (clip: CachedAudioClip) => void;
  reject: (err: Error) => void;
}

class NeuralTtsService {
  private worker: Worker | null = null;
  private status: NeuralTtsStatusSnapshot = {
    state: 'idle',
    device: null,
    progress: 0,
  };
  private settings: TtsSettings = loadTtsSettings();
  private statusListeners = new Set<() => void>();
  private settingsListeners = new Set<() => void>();
  private nextRequestId = 1;
  private activePlayToken = 0;
  private activeWorkerRequestId: number | null = null;
  private pendingRequests = new Map<number, PendingSynthRequest>();
  private playbackCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;

  public getStatus = (): NeuralTtsStatusSnapshot => this.status;

  public getSettings = (): TtsSettings => this.settings;

  public subscribeStatus = (listener: () => void): (() => void) => {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  };

  public subscribeSettings = (listener: () => void): (() => void) => {
    this.settingsListeners.add(listener);
    return () => {
      this.settingsListeners.delete(listener);
    };
  };

  public updateSettings(patch: Partial<TtsSettings>): TtsSettings {
    const next: TtsSettings = {
      ...this.settings,
      ...patch,
    };
    this.settings = next;
    saveTtsSettings(next);
    this.emitSettings();
    return next;
  }

  public warmup(forceRetry = false): void {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      return;
    }
    if (this.status.state === 'loading' || this.status.state === 'ready') {
      return;
    }
    if (this.status.state === 'error' && !forceRetry) {
      return;
    }

    const worker = this.ensureWorker();
    if (!worker) return;

    this.setStatus({
      state: 'loading',
      device: null,
      progress: Math.max(1, this.status.progress),
      errorMessage: undefined,
    });
    const msg: WorkerIncomingMessage = {
      type: 'warmup',
      dtype: this.settings.qualityDtype,
    };
    worker.postMessage(msg);
  }

  public stopSpeaking(): void {
    this.activePlayToken += 1;

    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already-stopped AudioBufferSourceNode
      }
      this.activeSource = null;
    }

    if (this.activeWorkerRequestId !== null && this.worker) {
      const id = this.activeWorkerRequestId;
      this.activeWorkerRequestId = null;
      const pending = this.pendingRequests.get(id);
      if (pending) {
        this.pendingRequests.delete(id);
        pending.reject(new Error('Cancelled'));
      }
      const cancelMsg: WorkerIncomingMessage = { type: 'cancel', id };
      this.worker.postMessage(cancelMsg);
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore blocked speechSynthesis
      }
    }
  }

  public async speak(
    text: string,
    enabled: boolean,
    options?: SpeakOptions
  ): Promise<void> {
    const cleaned = text.trim();
    if (!enabled || !cleaned) {
      this.stopSpeaking();
      return;
    }

    this.stopSpeaking();
    const myToken = this.activePlayToken;

    const target = resolveSpeakTarget(cleaned, options, this.settings);
    const cacheKey = buildTtsCacheKey(cleaned, target.voiceId, target.speed);

    // 1. Check in-memory / IndexedDB cache first (plays immediately even before worker warms up)
    const cached = await getPersistedCachedClip(cacheKey);
    if (myToken !== this.activePlayToken) return;
    if (cached) {
      const played = await this.playPcmClip(cached, myToken);
      if (played) return;
    }

    // 2. If browser doesn't support Workers or Web Audio, use browser fallback
    if (
      typeof window === 'undefined' ||
      typeof Worker === 'undefined' ||
      !this.canUseWebAudio()
    ) {
      this.speakFallbackBrowser(cleaned, target.speechLang, target.speed, target.fallbackPitch);
      return;
    }

    // 3. If neural model is not ready yet, kick off background warmup and play instant fallback now
    if (this.status.state !== 'ready') {
      if (this.status.state === 'idle') {
        this.warmup();
      }
      this.speakFallbackBrowser(cleaned, target.speechLang, target.speed, target.fallbackPitch);
      return;
    }

    // 4. Synthesize off the main thread in the Kokoro Web Worker
    try {
      const clip = await this.requestWorkerSynthesis(
        cleaned,
        target.voiceId,
        target.speed
      );
      if (myToken !== this.activePlayToken) return;
      void persistCachedClip(cacheKey, clip);
      const played = await this.playPcmClip(clip, myToken);
      if (!played && myToken === this.activePlayToken) {
        this.speakFallbackBrowser(cleaned, target.speechLang, target.speed, target.fallbackPitch);
      }
    } catch {
      if (myToken !== this.activePlayToken) return;
      this.speakFallbackBrowser(cleaned, target.speechLang, target.speed, target.fallbackPitch);
    }
  }

  public previewPreset(presetId: TtsVoicePresetId, enabled = true): void {
    const preset = VOICE_PRESETS[presetId] ?? VOICE_PRESETS[DEFAULT_TTS_SETTINGS.voicePreset];
    void this.speak(preset.previewSample, enabled, {
      voiceId: preset.voiceId,
      rate: 1,
      pitch: preset.fallbackPitch,
    });
  }

  private emitStatus(): void {
    for (const listener of this.statusListeners) {
      listener();
    }
  }

  private emitSettings(): void {
    for (const listener of this.settingsListeners) {
      listener();
    }
  }

  private setStatus(next: NeuralTtsStatusSnapshot): void {
    this.status = next;
    this.emitStatus();
  }

  private ensureWorker(): Worker | null {
    if (this.worker) return this.worker;
    if (typeof Worker === 'undefined') return null;

    try {
      const worker = new Worker(new URL('./kokoroTts.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<WorkerOutgoingMessage>) => {
        const msg = event.data;
        if (!msg) return;

        if (msg.type === 'status') {
          this.setStatus({
            state: msg.status,
            device: msg.device ?? this.status.device,
            progress:
              typeof msg.progress === 'number' ? msg.progress : this.status.progress,
            errorMessage: msg.error,
          });
          return;
        }

        if (msg.type === 'audio') {
          const pending = this.pendingRequests.get(msg.id);
          if (!pending) return;
          this.pendingRequests.delete(msg.id);
          if (this.activeWorkerRequestId === msg.id) {
            this.activeWorkerRequestId = null;
          }
          pending.resolve({
            samples: new Float32Array(msg.audioBuffer),
            sampleRate: msg.sampleRate || 24000,
          });
          return;
        }

        if (msg.type === 'synth-error') {
          const pending = this.pendingRequests.get(msg.id);
          if (!pending) return;
          this.pendingRequests.delete(msg.id);
          if (this.activeWorkerRequestId === msg.id) {
            this.activeWorkerRequestId = null;
          }
          pending.reject(new Error(msg.error));
        }
      };

      worker.onerror = (err) => {
        this.setStatus({
          state: 'error',
          device: null,
          progress: 0,
          errorMessage: err.message || 'Neural voice worker failed',
        });
        for (const [, pending] of this.pendingRequests) {
          pending.reject(new Error('Worker crashed'));
        }
        this.pendingRequests.clear();
        this.activeWorkerRequestId = null;
      };

      this.worker = worker;
      return worker;
    } catch (err) {
      this.setStatus({
        state: 'error',
        device: null,
        progress: 0,
        errorMessage: err instanceof Error ? err.message : 'Unable to start voice worker',
      });
      return null;
    }
  }

  private requestWorkerSynthesis(
    text: string,
    voice: TtsVoicePresetId extends never ? never : ReturnType<typeof resolveSpeakTarget>['voiceId'],
    speed: number
  ): Promise<CachedAudioClip> {
    const worker = this.ensureWorker();
    if (!worker) {
      return Promise.reject(new Error('Worker unavailable'));
    }

    const id = this.nextRequestId++;
    this.activeWorkerRequestId = id;

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(id, { resolve, reject });
      const msg: WorkerIncomingMessage = {
        type: 'synthesize',
        id,
        text,
        voice,
        speed,
        dtype: this.settings.qualityDtype,
      };
      worker.postMessage(msg);
    });
  }

  private canUseWebAudio(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    );
  }

  private getPlaybackContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.playbackCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.playbackCtx = new Ctx();
      }
    }
    return this.playbackCtx;
  }

  private async playPcmClip(clip: CachedAudioClip, token: number): Promise<boolean> {
    const ctx = this.getPlaybackContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (token !== this.activePlayToken) return true;

      const audioBuffer = ctx.createBuffer(1, clip.samples.length, clip.sampleRate);
      audioBuffer.getChannelData(0).set(clip.samples);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        if (this.activeSource === source) {
          this.activeSource = null;
        }
      };

      this.activeSource = source;
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  private speakFallbackBrowser(
    text: string,
    lang: 'en-US' | 'en-GB',
    speed: number,
    pitch: number
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = Math.max(0.7, Math.min(1.25, speed * 0.94));
      utterance.pitch = pitch;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Graceful no-op if speech synthesis is blocked
    }
  }
}

export const neuralTts = new NeuralTtsService();
