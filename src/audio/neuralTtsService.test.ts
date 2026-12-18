import assert from 'node:assert/strict';
import test from 'node:test';
import { neuralTts } from './neuralTtsService.ts';
import { playDictionaryFilterToggle, playMorphemeBlockClick } from './soundEffects.ts';
import {
  buildTtsCacheKey,
  clearMemoryTtsCache,
  getMemoryCachedClip,
  setMemoryCachedClip,
} from './ttsCache.ts';
import {
  DEFAULT_TTS_SETTINGS,
  isSingleWordText,
  loadTtsSettings,
  resolveSpeakTarget,
  VOICE_PRESETS,
} from './ttsVoices.ts';

test('resolveSpeakTarget uses user preset for tutor sentences and 0.8x clarity for single words', () => {
  const settings = { ...DEFAULT_TTS_SETTINGS, voicePreset: 'uk-classic' as const, slowWordClarity: true };

  const sentenceTarget = resolveSpeakTarget('The cat jumped onto the bench.', undefined, settings);
  assert.equal(sentenceTarget.voiceId, VOICE_PRESETS['uk-classic'].voiceId);
  assert.equal(sentenceTarget.speechLang, 'en-GB');
  assert.equal(sentenceTarget.speed, 1);

  const wordTarget = resolveSpeakTarget('underneath', { isSingleWord: true }, settings);
  assert.equal(wordTarget.voiceId, 'bf_emma');
  assert.equal(wordTarget.speed, 0.8);

  const implicitWordTarget = resolveSpeakTarget('curious', undefined, settings);
  assert.equal(implicitWordTarget.speed, 0.8);

  const clarityDisabled = resolveSpeakTarget('curious', undefined, {
    ...settings,
    slowWordClarity: false,
  });
  assert.equal(clarityDisabled.speed, 1);
});

test('resolveSpeakTarget casts distinct Kokoro character voices for Meowscreeny roles', () => {
  const settings = DEFAULT_TTS_SETTINGS;

  assert.equal(
    resolveSpeakTarget('Follow the clues.', { speakerName: 'Inspector Purr' }, settings).voiceId,
    'bm_george'
  );
  assert.equal(
    resolveSpeakTarget('Mind the grammar bridge.', { speakerName: 'Professor Nova' }, settings).voiceId,
    'bf_emma'
  );
  assert.equal(
    resolveSpeakTarget('Look at this tiny box!', { speakerName: 'Ginger' }, settings).voiceId,
    'am_michael'
  );
  assert.equal(
    resolveSpeakTarget('Where did the fish go?', { speakerName: 'Mochi' }, settings).voiceId,
    'af_bella'
  );
  assert.equal(
    resolveSpeakTarget('Checking the arcade timer.', { speakerName: 'Pixel' }, settings).voiceId,
    'am_adam'
  );
  assert.equal(
    resolveSpeakTarget('Tap to spell cat!', { role: 'kid', rate: 0.88 }, settings).voiceId,
    'af_bella'
  );
  assert.equal(
    resolveSpeakTarget('Tap to spell cat!', { role: 'kid', rate: 0.88 }, settings).speed,
    0.88
  );
});

test('isSingleWordText distinguishes single lexical words from sentences and phrases', () => {
  assert.equal(isSingleWordText('jump'), true);
  assert.equal(isSingleWordText('  curiosity  '), true);
  assert.equal(isSingleWordText('jump over'), false);
  assert.equal(isSingleWordText('Wait!'), false);
});

test('TTS cache normalizes whitespace keys and preserves LRU audio clips', () => {
  clearMemoryTtsCache();
  const keyA = buildTtsCacheKey('  The   cat   slept. ', 'af_heart', 1);
  const keyB = buildTtsCacheKey('The cat slept.', 'af_heart', 1.0);
  assert.equal(keyA, keyB);
  assert.equal(keyA, 'af_heart|1.00|The cat slept.');

  const samples = new Float32Array([0.1, -0.1, 0.25]);
  setMemoryCachedClip(keyA, { samples, sampleRate: 24000 });
  const hit = getMemoryCachedClip(keyA);
  assert.ok(hit);
  assert.equal(hit.sampleRate, 24000);
  assert.equal(hit.samples.length, 3);
});

test('Node environment gracefully loads defaults and safely no-ops speech without network calls', async () => {
  const loaded = loadTtsSettings();
  assert.deepEqual(loaded, DEFAULT_TTS_SETTINGS);

  neuralTts.warmup();
  assert.equal(neuralTts.getStatus().state, 'idle');

  await neuralTts.speak('Hello whiskers', true);
  neuralTts.stopSpeaking();
  assert.equal(neuralTts.getStatus().state, 'idle');
});

test('neuralTts terminates crashed worker and spawns a fresh worker on retry warmup', () => {
  const globalObj = globalThis as unknown as {
    window?: unknown;
    Worker?: unknown;
  };
  const prevWindow = globalObj.window;
  const prevWorker = globalObj.Worker;

  const createdWorkers: Array<{
    posted: unknown[];
    terminated: boolean;
    onerror: ((err: { message?: string }) => void) | null;
    onmessage: ((event: MessageEvent) => void) | null;
    postMessage: (msg: unknown) => void;
    terminate: () => void;
  }> = [];

  class FakeWorker {
    public posted: unknown[] = [];
    public terminated = false;
    public onerror: ((err: { message?: string }) => void) | null = null;
    public onmessage: ((event: MessageEvent) => void) | null = null;
    constructor() {
      createdWorkers.push(this);
    }
    postMessage(msg: unknown) {
      this.posted.push(msg);
    }
    terminate() {
      this.terminated = true;
    }
  }

  try {
    globalObj.window = {};
    globalObj.Worker = FakeWorker;

    neuralTts.warmup(true);
    assert.equal(createdWorkers.length, 1);
    assert.equal(neuralTts.getStatus().state, 'loading');

    createdWorkers[0].onerror?.({ message: 'CDN offline' });
    assert.equal(createdWorkers[0].terminated, true);
    assert.equal(neuralTts.getStatus().state, 'error');

    neuralTts.warmup(true);
    assert.equal(createdWorkers.length, 2);
    assert.equal(neuralTts.getStatus().state, 'loading');

    // Leave singleton cleanly reset back to ready/idle? Simulate ready & reset state cleanly via message
    createdWorkers[1].onmessage?.({
      data: { type: 'status', status: 'error', error: 'cleanup' },
    } as MessageEvent);
    createdWorkers[1].onerror?.({ message: 'cleanup' });
  } finally {
    globalObj.window = prevWindow;
    globalObj.Worker = prevWorker;
  }
});

test('neuralTts warmup watchdog terminates stalled worker and recovers to error state', async () => {
  const globalObj = globalThis as unknown as {
    window?: unknown;
    Worker?: unknown;
  };
  const prevWindow = globalObj.window;
  const prevWorker = globalObj.Worker;

  const createdWorkers: Array<{
    terminated: boolean;
    onerror: ((err: { message?: string }) => void) | null;
    onmessage: ((event: MessageEvent) => void) | null;
    postMessage: (msg: unknown) => void;
    terminate: () => void;
  }> = [];

  class StallingWorker {
    public terminated = false;
    public onerror: ((err: { message?: string }) => void) | null = null;
    public onmessage: ((event: MessageEvent) => void) | null = null;
    constructor() {
      createdWorkers.push(this);
    }
    postMessage() {
      // Simulate silent network hang: never posts ready/error back
    }
    terminate() {
      this.terminated = true;
    }
  }

  try {
    globalObj.window = {};
    globalObj.Worker = StallingWorker;

    neuralTts.warmup(true, 25);
    assert.equal(createdWorkers.length, 1);
    assert.equal(neuralTts.getStatus().state, 'loading');

    await new Promise((resolve) => setTimeout(resolve, 60));

    assert.equal(createdWorkers[0].terminated, true);
    assert.equal(neuralTts.getStatus().state, 'error');
    assert.match(neuralTts.getStatus().errorMessage ?? '', /timed out/i);

    // Speaking while in error state safely falls back without throwing
    await neuralTts.speak('Gentle rain outside', true);
    neuralTts.stopSpeaking();
  } finally {
    globalObj.window = prevWindow;
    globalObj.Worker = prevWorker;
  }
});

test('playMorphemeBlockClick plays distinct Web Audio chimes for prefix, root, suffix, particle and honors enabled flag', () => {
  const globalObj = globalThis as unknown as {
    window?: unknown;
  };
  const prevWindow = globalObj.window;

  const createdFrequencies: number[] = [];
  const createdContexts: Array<{ state: 'running' | 'suspended' | 'closed' }> = [];
  class FakeAudioContext {
    public state: 'running' | 'suspended' | 'closed' = 'running';
    public currentTime = 0;
    public destination = {};
    constructor() {
      createdContexts.push(this);
    }
    resume() {
      return Promise.resolve();
    }
    createOscillator() {
      return {
        type: 'sine',
        frequency: {
          setValueAtTime: (freq: number) => {
            createdFrequencies.push(freq);
          },
        },
        connect: () => {},
        start: () => {},
        stop: () => {},
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
      };
    }
  }

  try {
    globalObj.window = { AudioContext: FakeAudioContext };

    playMorphemeBlockClick(false, 'prefix', true);
    assert.equal(createdFrequencies.length, 0);

    for (const kind of ['prefix', 'root', 'suffix', 'particle'] as const) {
      playMorphemeBlockClick(true, kind, true);
    }
    assert.equal(createdFrequencies.length, 8);
    // Distinct base frequencies for prefix, root, suffix, particle
    assert.equal(
      new Set([
        createdFrequencies[0],
        createdFrequencies[2],
        createdFrequencies[4],
        createdFrequencies[6],
      ]).size,
      4
    );

    const beforeDeselect = createdFrequencies.length;
    playMorphemeBlockClick(true, 'root', false);
    assert.equal(createdFrequencies.length, beforeDeselect + 2);
    assert.ok(
      createdFrequencies[beforeDeselect + 1] < createdFrequencies[beforeDeselect],
      'Deselecting settles downward politely'
    );
  } finally {
    for (const ctx of createdContexts) ctx.state = 'closed';
    globalObj.window = prevWindow;
  }
});

test('playDictionaryFilterToggle plays subtle ascending/settling chimes for CEFR and family filters and honors enabled flag', () => {
  const globalObj = globalThis as unknown as {
    window?: unknown;
  };
  const prevWindow = globalObj.window;

  const createdFrequencies: number[] = [];
  const createdContexts: Array<{ state: 'running' | 'suspended' | 'closed' }> = [];
  class FakeAudioContext {
    public state: 'running' | 'suspended' | 'closed' = 'running';
    public currentTime = 0;
    public destination = {};
    constructor() {
      createdContexts.push(this);
    }
    resume() {
      return Promise.resolve();
    }
    createOscillator() {
      return {
        type: 'sine',
        frequency: {
          setValueAtTime: (freq: number) => {
            createdFrequencies.push(freq);
          },
        },
        connect: () => {},
        start: () => {},
        stop: () => {},
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
      };
    }
  }

  try {
    globalObj.window = { AudioContext: FakeAudioContext };

    playDictionaryFilterToggle(false, 'cefr', true);
    playDictionaryFilterToggle(false, 'family', true);
    assert.equal(createdFrequencies.length, 0);

    playDictionaryFilterToggle(true, 'cefr', true);
    assert.equal(createdFrequencies.length, 2);
    assert.ok(createdFrequencies[1] > createdFrequencies[0], 'CEFR activate ascends gently');

    playDictionaryFilterToggle(true, 'cefr', false);
    assert.equal(createdFrequencies.length, 4);
    assert.ok(createdFrequencies[3] < createdFrequencies[2], 'CEFR reset settles gently');

    playDictionaryFilterToggle(true, 'family', true);
    assert.equal(createdFrequencies.length, 6);
    assert.ok(createdFrequencies[5] > createdFrequencies[4], 'Root family activate ascends gently');
    assert.notEqual(createdFrequencies[4], createdFrequencies[0], 'Family chime differs from CEFR chime');

    playDictionaryFilterToggle(true, 'family', false);
    assert.equal(createdFrequencies.length, 8);
    assert.ok(createdFrequencies[7] < createdFrequencies[6], 'Root family reset settles gently');
  } finally {
    for (const ctx of createdContexts) ctx.state = 'closed';
    globalObj.window = prevWindow;
  }
});


