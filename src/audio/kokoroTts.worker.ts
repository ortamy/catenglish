import { KokoroTTS } from 'kokoro-js';
import type { KokoroVoiceId } from './ttsVoices';

const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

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

let ttsInstance: KokoroTTS | null = null;
let loadPromise: Promise<KokoroTTS> | null = null;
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

async function ensureModelLoaded(dtype: 'q8' | 'q4' = 'q8'): Promise<KokoroTTS> {
  if (ttsInstance && loadedDtype === dtype) {
    return ttsInstance;
  }
  if (loadPromise && loadedDtype === dtype) {
    return loadPromise;
  }

  loadedDtype = dtype;
  let lastProgress = 0;

  postToMain({
    type: 'status',
    status: 'loading',
    progress: 2,
  });

  const handleProgress = (info: { status?: string; progress?: number; loaded?: number; total?: number }) => {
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
    const hasWebGpu = await detectWebGpuSupport();
    const candidates: Array<'webgpu' | 'wasm'> = hasWebGpu ? ['webgpu', 'wasm'] : ['wasm'];
    let lastError: unknown = null;

    for (const device of candidates) {
      try {
        const instance = await KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
          dtype,
          device,
          progress_callback: handleProgress,
        });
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
    postToMain({
      type: 'status',
      status: 'error',
      error: message,
    });
    loadPromise = null;
    throw new Error(message);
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
