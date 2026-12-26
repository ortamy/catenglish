import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  isWebGLContextBlocked,
  probeWebGLCapability,
  resetSoftwareWebGLCache,
} from './webglLifecycle.ts';

const WORKSPACE_ROOT = process.cwd();

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(full, out);
    } else if ((entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

test('source guard: zero WEBGL_lose_context calls, zero high-performance powerPreference, and single safe WebGLRenderer factory', () => {
  const srcFiles = collectTsFiles(path.join(WORKSPACE_ROOT, 'src'));
  const loseContextMatches: string[] = [];
  const highPerfMatches: string[] = [];
  const rawRendererMatches: string[] = [];

  for (const filePath of srcFiles) {
    const rel = path.relative(WORKSPACE_ROOT, filePath).replace(/\\/g, '/');
    const content = fs.readFileSync(filePath, 'utf8');
    if (/\bWEBGL_lose_context\b|\bloseContext\s*\(/.test(content)) {
      loseContextMatches.push(rel);
    }
    if (/['"]high-performance['"]/.test(content)) {
      highPerfMatches.push(rel);
    }
    if (
      rel !== 'src/three/webglLifecycle.ts' &&
      /new\s+[A-Za-z0-9_.]*WebGLRenderer\s*\(/.test(content)
    ) {
      rawRendererMatches.push(rel);
    }
  }

  assert.deepEqual(loseContextMatches, []);
  assert.deepEqual(highPerfMatches, []);
  assert.deepEqual(rawRendererMatches, []);
});

test('webglLifecycle safe defaults in headless Node environment', () => {
  resetSoftwareWebGLCache();
  assert.equal(detectSoftwareWebGL(), true);
  const report = probeWebGLCapability();
  assert.equal(report.supported, false);
  assert.equal(report.isSoftwareGl, true);
  assert.equal(createSafeWebGLRenderer(), null);
});

test('createSafeWebGLRenderer short-circuits blocked contexts without constructing THREE.WebGLRenderer', () => {
  resetSoftwareWebGLCache();
  const prevDoc = (globalThis as { document?: unknown }).document;

  let getContextCalls = 0;
  let rendererConstructed = 0;

  const listeners = new Map<string, Array<(ev: Event) => void>>();
  const mockCanvas = {
    addEventListener: (type: string, fn: (ev: Event) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    removeEventListener: (type: string, fn: (ev: Event) => void) => {
      const list = listeners.get(type) ?? [];
      listeners.set(
        type,
        list.filter((item) => item !== fn)
      );
    },
    getContext: () => {
      getContextCalls += 1;
      for (const fn of listeners.get('webglcontextcreationerror') ?? []) {
        fn({
          statusMessage:
            'Could not create a WebGL context, Web page caused context loss and was blocked, BindToCurrentSequence failed',
        } as unknown as Event);
      }
      return null;
    },
  };

  (globalThis as { document: unknown }).document = {
    createElement: () => mockCanvas,
  };

  try {
    const fakeModule = {
      WebGLRenderer: class FakeRenderer {
        constructor() {
          rendererConstructed += 1;
        }
      } as unknown as new () => never,
    };

    const first = createSafeWebGLRenderer({ antialias: true }, fakeModule);
    assert.equal(first, null);
    assert.equal(rendererConstructed, 0);
    assert.equal(isWebGLContextBlocked(), true);

    const callsAfterFirst = getContextCalls;
    const second = createSafeWebGLRenderer({ antialias: true }, fakeModule);
    assert.equal(second, null);
    assert.equal(getContextCalls, callsAfterFirst);
    assert.equal(rendererConstructed, 0);
  } finally {
    resetSoftwareWebGLCache();
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document: unknown }).document = prevDoc;
    }
  }
});

test('createSafeWebGLRenderer passes pre-acquired context with default powerPreference when WebGL2 succeeds', () => {
  resetSoftwareWebGLCache();
  const prevDoc = (globalThis as { document?: unknown }).document;

  const mockGl = {
    RENDERER: 0x1f01,
    getExtension: (name: string) =>
      name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : null,
    getParameter: () => 'ANGLE (Intel, Intel(R) UHD Graphics Direct3D11)',
  };

  const listeners = new Map<string, Array<(ev: Event) => void>>();
  let capturedGetContextAttrs: Record<string, unknown> | undefined;
  const mockCanvas = {
    addEventListener: (type: string, fn: (ev: Event) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    removeEventListener: (type: string, fn: (ev: Event) => void) => {
      const list = listeners.get(type) ?? [];
      listeners.set(
        type,
        list.filter((item) => item !== fn)
      );
    },
    getContext: (_id: string, attrs?: Record<string, unknown>) => {
      capturedGetContextAttrs = attrs;
      return mockGl;
    },
  };

  (globalThis as { document: unknown }).document = {
    createElement: () => mockCanvas,
  };

  try {
    let capturedRendererParams: Record<string, unknown> | undefined;
    const fakeModule = {
      WebGLRenderer: class FakeRenderer {
        constructor(params: Record<string, unknown>) {
          capturedRendererParams = params;
        }
      } as unknown as new () => never,
    };

    const renderer = createSafeWebGLRenderer({ antialias: true }, fakeModule);
    assert.ok(renderer);
    assert.equal(capturedGetContextAttrs?.powerPreference, 'default');
    assert.equal(capturedRendererParams?.context, mockGl);
    assert.equal(capturedRendererParams?.powerPreference, 'default');
    assert.equal(detectSoftwareWebGL(), false);
    assert.equal(isWebGLContextBlocked(), false);
  } finally {
    resetSoftwareWebGLCache();
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document: unknown }).document = prevDoc;
    }
  }
});

test('Landing below-the-fold 3D scenes defer WebGL initialization until near viewport', () => {
  const landingSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LandingView.tsx'),
    'utf8'
  );
  assert.ok(landingSrc.includes('deferUntilViewport={true}'));

  for (const rel of [
    'src/components/MeowlandCatParade3D.tsx',
    'src/three/FinalCtaCatSketch3D.tsx',
    'src/components/IslandChain3D.tsx',
    'src/three/FooterCatPerched3D.tsx',
    'src/components/GameModePortrait3D.tsx',
    'src/three/CatStage.tsx',
  ]) {
    const src = fs.readFileSync(path.join(WORKSPACE_ROOT, rel), 'utf8');
    assert.ok(src.includes('240px'), `${rel} defers off-screen boot via 240px rootMargin`);
    assert.ok(src.includes('IntersectionObserver'), `${rel} uses IntersectionObserver`);
  }
});

test('transient WebGL context allocation failure does not permanently disable other stages', () => {
  resetSoftwareWebGLCache();
  const prevDoc = (globalThis as { document?: unknown }).document;
  let fail = true;
  const gl = { RENDERER: 0x1f01, getExtension: () => null, getParameter: () => 'GPU' };
  const canvas = { addEventListener() {}, removeEventListener() {}, getContext: () => fail ? null : gl };
  (globalThis as { document: unknown }).document = { createElement: () => canvas };
  const fakeModule = { WebGLRenderer: class FakeRenderer {} as unknown as new () => never };
  try {
    assert.equal(createSafeWebGLRenderer({}, fakeModule), null);
    assert.equal(isWebGLContextBlocked(), false);
    fail = false;
    assert.ok(createSafeWebGLRenderer({}, fakeModule));
  } finally {
    resetSoftwareWebGLCache();
    if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document: unknown }).document = prevDoc;
  }
});
