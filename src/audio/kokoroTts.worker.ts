import type { KokoroVoiceId } from './ttsVoices';

const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const KOKORO_MODULE_URLS = [
  'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js',
  'https://unpkg.com/kokoro-js@1.2.1/dist/kokoro.web.js',
];
const KOKORO_IMPORT_TIMEOUT_MS = 10_000;
const KOKORO_MODEL_LOAD_TIMEOUT_MS = 45_000;

interface KokoroProgressInfo {
  status?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

interface KokoroRawAudio {
  audio: Float32Array;
  sampling_rate?: number;
}

interface KokoroTtsInstance {
  generate(
    text: string,
    options: {
      voice: KokoroVoiceId;
      speed: number;
    }
  ): Promise<KokoroRawAudio>;
}

interface KokoroModule {
  KokoroTTS: {
    from_pretrained(
      modelId: string,
      options: {
        dtype?: 'fp32' | 'fp16' | 'q8' | 'q4' | 'q4f16';
        device?: 'wasm' | 'webgpu' | 'cpu' | null;
        progress_callback?: (info: KokoroProgressInfo) => void;
      }
    ): Promise<KokoroTtsInstance>;
  };
}

export type WorkerIncomingMessage =
  | { type: 'warmup'; dtype?: 'q8' | 'q4' }
  | {
      type: 'synthesize';
      id: number;
      text: string;
      voice: KokoroVoiceId;
      speed: number;
      dtype?: 'q8' | 'q4';
    }
  | { type: 'cancel'; id: number };

export type WorkerOutgoingMessage =
  | {
      type: 'status';
      status: 'loading' | 'ready' | 'error';
      device?: 'webgpu' | 'wasm';
      progress?: number;
      error?: string;
    }
  | {
      type: 'audio';
      id: number;
      audioBuffer: ArrayBuffer;
      sampleRate: number;
    }
  | {
      type: 'synth-error';
      id: number;
      error: string;
    };

let ttsInstance: KokoroTtsInstance | null = null;
let loadPromise: Promise<KokoroTtsInstance> | null = null;
let loadedDevice: 'webgpu' | 'wasm' | null = null;
let loadedDtype: 'q8' | 'q4' = 'q8';
const cancelledIds = new Set<number>();
let taskQueue: Promise<void> = Promise.resolve();

function postToMain(message: WorkerOutgoingMessage, transfer?: Transferable[]): void {
  if (transfer && transfer.length > 0) {
    (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage(
      message,
      transfer
    );
  } else {
    self.postMessage(message);
  }
}

async function detectWebGpuSupport(): Promise<boolean> {
  try {
    const nav = self.navigator as unknown as {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (!nav?.gpu || typeof nav.gpu.requestAdapter !== 'function') {
      return false;
    }
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  });
}

async function loadKokoroRuntime(): Promise<KokoroModule> {
  let lastError: unknown = null;
  for (const url of KOKORO_MODULE_URLS) {
    try {
      const mod = await withTimeout(
        import(/* @vite-ignore */ url) as Promise<KokoroModule>,
        KOKORO_IMPORT_TIMEOUT_MS,
        `Timed out loading neural speech runtime from ${url}`
      );
      if (typeof mod?.KokoroTTS?.from_pretrained === 'function') {
        return mod;
      }
      lastError = new Error(`Invalid Kokoro module export from ${url}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to load Kokoro TTS runtime');
}

async function ensureModelLoaded(dtype: 'q8' | 'q4' = 'q8'): Promise<KokoroTtsInstance> {
  if (ttsInstance && loadedDtype === dtype) {
    return ttsInstance;
  }
  if (loadPromise && loadedDtype === dtype) {
    return loadPromise;
  }

  ttsInstance = null;
  loadPromise = null;
  loadedDtype = dtype;
  let lastProgress = 0;

  postToMain({
    type: 'status',
    status: 'loading',
    progress: 2,
  });

  const handleProgress = (info: KokoroProgressInfo) => {
    let pct = lastProgress;
    if (typeof info.progress === 'number' && Number.isFinite(info.progress)) {
      pct = Math.round(info.progress);
    } else if (
      typeof info.loaded === 'number' &&
      typeof info.total === 'number' &&
      info.total > 0
    ) {
      pct = Math.round((info.loaded / info.total) * 100);
    }
    pct = Math.max(lastProgress, Math.min(99, pct));
    if (pct > lastProgress) {
      lastProgress = pct;
      postToMain({
        type: 'status',
        status: 'loading',
        progress: pct,
      });
    }
  };

  loadPromise = (async () => {
    try {
      const { KokoroTTS } = await loadKokoroRuntime();
      const hasWebGpu = await detectWebGpuSupport();
      const candidates: Array<'webgpu' | 'wasm'> = hasWebGpu ? ['webgpu', 'wasm'] : ['wasm'];
      let lastError: unknown = null;

      for (const device of candidates) {
        try {
          const instance = await withTimeout(
            KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
              dtype,
              device,
              progress_callback: handleProgress,
            }),
            KOKORO_MODEL_LOAD_TIMEOUT_MS,
            `Timed out initializing Kokoro TTS (${device})`
          );
          ttsInstance = instance;
          loadedDevice = device;
          postToMain({
            type: 'status',
            status: 'ready',
            device,
            progress: 100,
          });
          return instance;
        } catch (err) {
          lastError = err;
        }
      }

      const message =
        lastError instanceof Error ? lastError.message : 'Unable to initialize Kokoro TTS';
      throw new Error(message);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to initialize Kokoro TTS';
      postToMain({
        type: 'status',
        status: 'error',
        error: message,
      });
      loadPromise = null;
      throw err instanceof Error ? err : new Error(message);
    }
  })();

  return loadPromise;
}

self.onmessage = (event: MessageEvent<WorkerIncomingMessage>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'cancel') {
    cancelledIds.add(msg.id);
    if (cancelledIds.size > 200) {
      const oldest = cancelledIds.values().next().value;
      if (oldest !== undefined) cancelledIds.delete(oldest);
    }
    return;
  }

  if (msg.type === 'warmup') {
    taskQueue = taskQueue.then(async () => {
      try {
        await ensureModelLoaded(msg.dtype ?? 'q8');
      } catch {
        // Error already posted to main thread
      }
    });
    return;
  }

  if (msg.type === 'synthesize') {
    taskQueue = taskQueue.then(async () => {
      if (cancelledIds.has(msg.id)) {
        return;
      }
      try {
        const tts = await ensureModelLoaded(msg.dtype ?? 'q8');
        if (cancelledIds.has(msg.id)) {
          return;
        }
        const raw = await tts.generate(msg.text, {
          voice: msg.voice,
          speed: msg.speed,
        });
        if (cancelledIds.has(msg.id)) {
          return;
        }
        const samples = new Float32Array(raw.audio.length);
        samples.set(raw.audio);
        const sampleRate = raw.sampling_rate || 24000;
        postToMain(
          {
            type: 'audio',
            id: msg.id,
            audioBuffer: samples.buffer,
            sampleRate,
          },
          [samples.buffer]
        );
      } catch (err) {
        if (cancelledIds.has(msg.id)) return;
        postToMain({
          type: 'synth-error',
          id: msg.id,
          error: err instanceof Error ? err.message : 'Neural synthesis failed',
        });
      }
    });
  }
};

export { loadedDevice };
