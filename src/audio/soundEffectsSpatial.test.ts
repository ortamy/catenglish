import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computeSpatialMix,
  getAudioMixVolumes,
  playCatChirp,
  playCatMeow,
  playCorrectSound,
  playSpatialBoatSplash,
  playSpatialChestOpenChime,
  playWrongSound,
  setAudioMixVolumes,
  stopSpatialBoatEnginePurr,
  updateSpatialBoatEnginePurr,
} from './soundEffects.ts';

function withFakeAudioContext<T>(fn: (stats: { oscs: number; buffers: number; panners: number; stops: number }) => T): T {
  const stats = { oscs: 0, buffers: 0, panners: 0, stops: 0 };
  const makeParam = () => ({
    value: 0,
    setValueAtTime(v: number) {
      this.value = v;
    },
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
    },
    setTargetAtTime(v: number) {
      this.value = v;
    },
  });

  let createdCtx: FakeAudioContext | null = null;
  class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    sampleRate = 44100;
    destination = {};
    constructor() {
      createdCtx = this;
    }
    resume() {
      return Promise.resolve();
    }
    createOscillator() {
      stats.oscs += 1;
      return {
        type: 'sine',
        frequency: makeParam(),
        connect() {},
        start() {},
        stop() {
          stats.stops += 1;
        },
      };
    }
    createGain() {
      return {
        gain: makeParam(),
        connect() {},
      };
    }
    createBiquadFilter() {
      return {
        type: 'bandpass',
        frequency: makeParam(),
        Q: makeParam(),
        connect() {},
      };
    }
    createStereoPanner() {
      stats.panners += 1;
      return {
        pan: makeParam(),
        connect() {},
      };
    }
    createBuffer(_ch: number, len: number) {
      const data = new Float32Array(len);
      return { getChannelData: () => data };
    }
    createBufferSource() {
      stats.buffers += 1;
      return {
        buffer: null,
        connect() {},
        start() {},
        stop() {
          stats.stops += 1;
        },
      };
    }
  }

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { AudioContext: FakeAudioContext };
  try {
    return fn(stats);
  } finally {
    stopSpatialBoatEnginePurr();
    if (createdCtx) {
      (createdCtx as { state: string }).state = 'closed';
    }
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
}

test('computeSpatialMix calculates accurate stereo pan, distance rolloff, and NaN guards', () => {
  const center = computeSpatialMix(0, 0, 0, 0, 0, 0, 1, 0, 5, 40);
  assert.equal(center.pan, 0);
  assert.equal(center.gainScale, 1);

  const right = computeSpatialMix(10, 0, 0, 0, 0, 0, 1, 0, 5, 40);
  assert.ok(right.pan > 0.9, `expected right pan, got ${right.pan}`);
  assert.ok(right.gainScale > 0 && right.gainScale < 1);

  const left = computeSpatialMix(-10, 0, 0, 0, 0, 0, 1, 0, 5, 40);
  assert.ok(left.pan < -0.9, `expected left pan, got ${left.pan}`);

  const far = computeSpatialMix(60, 0, 0, 0, 0, 0, 1, 0, 5, 40);
  assert.equal(far.gainScale, 0);
  assert.equal(far.pan, 0);

  const invalid = computeSpatialMix(NaN, 0, 0, 0, 0, 0, 1, 0, 5, 40);
  assert.equal(invalid.gainScale, 0);
  assert.equal(invalid.pan, 0);
});

test('spatial boat splash, engine purr lifecycle, and chest chimes route through StereoPannerNode and honor enabled flag', () => {
  withFakeAudioContext((stats) => {
    const spatial = { pan: -0.45, gainScale: 0.85, distance: 4 };

    // Disabled sounds produce zero nodes
    playSpatialBoatSplash(false, 0.9, 0.3, spatial, true);
    updateSpatialBoatEnginePurr(false, true, 0.5, 0.5, spatial);
    playSpatialChestOpenChime(false, 'rare', spatial);
    assert.equal(stats.oscs, 0);
    assert.equal(stats.buffers, 0);

    // Impact splash creates dual-layer buffer sources with panners
    playSpatialBoatSplash(true, 0.85, 0.4, spatial, true);
    assert.ok(stats.buffers >= 2, 'impact splash should spawn wash + spray layers');
    assert.ok(stats.panners >= 2, 'splash layers should pan spatially');

    // Continuous engine purr creates base/sub/LFO oscillators once and modulates without recreating
    updateSpatialBoatEnginePurr(true, true, 0.5, 0.6, spatial);
    const oscsAfterStart = stats.oscs;
    assert.equal(oscsAfterStart, 3, 'engine purr uses 3 oscillators (base, sub, LFO)');
    updateSpatialBoatEnginePurr(true, true, 0.9, 0.8, { pan: 0.35, gainScale: 0.7, distance: 7 });
    assert.equal(stats.oscs, oscsAfterStart, 'updating engine purr must reuse active oscillators');

    stopSpatialBoatEnginePurr();
    assert.ok(stats.stops >= 3, 'stopping engine purr should stop all 3 oscillators');

    // Chest opening chimes (common & rare) spawn latch + arpeggio + coin clinks
    const oscBeforeChime = stats.oscs;
    playSpatialChestOpenChime(true, 'rare', { pan: 0.5, gainScale: 0.9, distance: 3.5 });
    assert.ok(stats.oscs - oscBeforeChime >= 10, 'rare chest chime should layer latch, arpeggio, and coin clinks');
  });
});

test('setAudioMixVolumes clamps values and scales/mutes cat meow and UI chirp playback', () => {
  try {
    setAudioMixVolumes({ catMeow: 2.8, uiChirp: -0.5 });
    assert.deepEqual(getAudioMixVolumes(), { catMeow: 2, uiChirp: 0 });

    setAudioMixVolumes({ catMeow: NaN, uiChirp: 0.65 });
    assert.deepEqual(getAudioMixVolumes(), { catMeow: 1, uiChirp: 0.65 });

    withFakeAudioContext((stats) => {
      // Muted channel produces zero oscillators
      setAudioMixVolumes({ catMeow: 0, uiChirp: 0 });
      playCatMeow(true, 'happy');
      playCatChirp(true);
      playCorrectSound(true);
      playWrongSound(true);
      assert.equal(stats.oscs, 0, 'zero mix volume should skip oscillator creation');

      // Active channels create oscillators when volume > 0
      setAudioMixVolumes({ catMeow: 0.5, uiChirp: 1.25 });
      playCatMeow(true, 'friendly');
      assert.equal(stats.oscs, 2, 'cat meow creates fundamental + harmonic oscillators');
      playCatChirp(true);
      assert.equal(stats.oscs, 3, 'cat chirp creates one oscillator');
      playCorrectSound(true);
      assert.equal(stats.oscs, 6, 'correct sound creates 3 oscillators');
      playWrongSound(true);
      assert.equal(stats.oscs, 8, 'wrong sound creates 2 oscillators');
    });
  } finally {
    setAudioMixVolumes({ catMeow: 1, uiChirp: 1 });
  }
});
