import { KokoroVoiceId } from './ttsVoices';

export interface CachedAudioClip {
  samples: Float32Array;
  sampleRate: number;
}

interface PersistedAudioRecord {
  key: string;
  samplesBuffer: ArrayBuffer;
  sampleRate: number;
  lastUsedAt: number;
}

const MEMORY_CACHE_LIMIT = 120;
const IDB_NAME = 'catenglish_tts_audio_cache_v1';
const IDB_STORE = 'clips';
const IDB_VERSION = 1;
const IDB_MAX_ENTRIES = 180;

const memoryCache = new Map<string, CachedAudioClip>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

export function buildTtsCacheKey(
  text: string,
  voiceId: KokoroVoiceId,
  speed: number
): string {
  const normalized = text.trim().replace(/\s+/g, ' ');
  return `${voiceId}|${speed.toFixed(2)}|${normalized}`;
}

export function getMemoryCachedClip(key: string): CachedAudioClip | null {
  const existing = memoryCache.get(key);
  if (!existing) return null;
  // Refresh LRU order
  memoryCache.delete(key);
  memoryCache.set(key, existing);
  return existing;
}

export function setMemoryCachedClip(key: string, clip: CachedAudioClip): void {
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  }
  memoryCache.set(key, clip);
  while (memoryCache.size > MEMORY_CACHE_LIMIT) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey === undefined) break;
    memoryCache.delete(oldestKey);
  }
}

export function clearMemoryTtsCache(): void {
  memoryCache.clear();
}

function openTtsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          const store = db.createObjectStore(IDB_STORE, { keyPath: 'key' });
          store.createIndex('lastUsedAt', 'lastUsedAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function getPersistedCachedClip(key: string): Promise<CachedAudioClip | null> {
  const mem = getMemoryCachedClip(key);
  if (mem) return mem;

  const db = await openTtsDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as PersistedAudioRecord | undefined;
        if (!record || !(record.samplesBuffer instanceof ArrayBuffer)) {
          resolve(null);
          return;
        }
        const samples = new Float32Array(record.samplesBuffer.slice(0));
        const clip: CachedAudioClip = {
          samples,
          sampleRate: record.sampleRate || 24000,
        };
        setMemoryCachedClip(key, clip);
        try {
          store.put({
            ...record,
            lastUsedAt: Date.now(),
          });
        } catch {
          // Ignore touch update error
        }
        resolve(clip);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function persistCachedClip(
  key: string,
  clip: CachedAudioClip
): Promise<void> {
  setMemoryCachedClip(key, clip);

  const db = await openTtsDb();
  if (!db) return;

  try {
    const copy = new Float32Array(clip.samples.length);
    copy.set(clip.samples);
    const record: PersistedAudioRecord = {
      key,
      samplesBuffer: copy.buffer,
      sampleRate: clip.sampleRate,
      lastUsedAt: Date.now(),
    };

    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(record);

      const countReq = store.count();
      countReq.onsuccess = () => {
        const total = countReq.result;
        if (total > IDB_MAX_ENTRIES) {
          const excess = total - IDB_MAX_ENTRIES;
          const idx = store.index('lastUsedAt');
          let deleted = 0;
          const cursorReq = idx.openCursor();
          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (cursor && deleted < excess) {
              cursor.delete();
              deleted += 1;
              cursor.continue();
            }
          };
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {
    // Ignore IndexedDB quota / private mode failures
  }
}
