import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareWebGL: boolean | null = null;
let cachedWebGLSupported: boolean | null = null;
let webglContextBlocked = false;

const BLOCKED_ERROR_PATTERN = /blocked|disabled|BindToCurrentSequence|too many|could not create/i;
const SOFTWARE_GPU_PATTERN = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

export interface WebGLCapabilityReport {
  supported: boolean;
  isSoftwareGl: boolean;
  blocked: boolean;
}

/** Returns true if Chromium / driver has blocked WebGL context creation for this session. */
export function isWebGLContextBlocked(): boolean {
  return webglContextBlocked;
}

/** Marks WebGL context creation as blocked so subsequent stages skip GPU allocation cleanly. */
export function markWebGLContextBlocked(): void {
  webglContextBlocked = true;
  cachedWebGLSupported = false;
  cachedSoftwareWebGL = true;
}

/**
 * Probes WebGL2 support and software rasterizer status ONCE per session without
 * forcing manual context loss, avoiding Chromium origin context-loss penalties.
 */
export function probeWebGLCapability(): WebGLCapabilityReport {
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true, blocked: false };
  }
  if (webglContextBlocked) {
    return { supported: false, isSoftwareGl: true, blocked: true };
  }
  if (cachedWebGLSupported !== null && cachedSoftwareWebGL !== null) {
    return {
      supported: cachedWebGLSupported,
      isSoftwareGl: cachedSoftwareWebGL,
      blocked: webglContextBlocked,
    };
  }

  let creationErrorMsg = '';
  const probeCanvas = document.createElement('canvas');
  const onCreationError = (ev: Event) => {
    const status = (ev as { statusMessage?: string }).statusMessage;
    if (typeof status === 'string') {
      creationErrorMsg += ` ${status}`;
    }
  };
  probeCanvas.addEventListener('webglcontextcreationerror', onCreationError);

  try {
    const gl = probeCanvas.getContext('webgl2', {
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
    if (!gl) {
      cachedWebGLSupported = false;
      cachedSoftwareWebGL = true;
      if (BLOCKED_ERROR_PATTERN.test(creationErrorMsg)) {
        webglContextBlocked = true;
      }
      return { supported: false, isSoftwareGl: true, blocked: webglContextBlocked };
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    cachedWebGLSupported = true;
    cachedSoftwareWebGL = SOFTWARE_GPU_PATTERN.test(gpu);
    return { supported: true, isSoftwareGl: cachedSoftwareWebGL, blocked: false };
  } catch {
    cachedWebGLSupported = false;
    cachedSoftwareWebGL = true;
    if (BLOCKED_ERROR_PATTERN.test(creationErrorMsg)) {
      webglContextBlocked = true;
    }
    return { supported: false, isSoftwareGl: true, blocked: webglContextBlocked };
  } finally {
    probeCanvas.removeEventListener('webglcontextcreationerror', onCreationError);
  }
}

/**
 * Detects SwiftShader / llvmpipe / software WebGL renderers or headless environments
 * so 3D stages can disable heavy shadows, cap DPR, and pace frames with fenceSync.
 */
export function detectSoftwareWebGL(): boolean {
  return probeWebGLCapability().isSoftwareGl;
}

/** Reset cached detection (for testability). */
export function resetSoftwareWebGLCache(): void {
  cachedSoftwareWebGL = null;
  cachedWebGLSupported = null;
  webglContextBlocked = false;
}

export interface SafeWebGLRendererModule {
  WebGLRenderer: new (parameters?: THREE.WebGLRendererParameters) => THREE.WebGLRenderer;
}

/**
 * Pre-acquires a WebGL2 context quietly with standardized `powerPreference: 'default'`
 * BEFORE constructing `THREE.WebGLRenderer`, returning `null` cleanly if WebGL is
 * blocked or unavailable without emitting Three.js creation errors.
 */
export function createSafeWebGLRenderer(
  parameters: THREE.WebGLRendererParameters = {},
  threeModule: SafeWebGLRendererModule = THREE
): THREE.WebGLRenderer | null {
  if (typeof document === 'undefined') return null;
  if (webglContextBlocked || cachedWebGLSupported === false) return null;

  const targetCanvas =
    parameters.canvas && typeof (parameters.canvas as HTMLCanvasElement).getContext === 'function'
      ? (parameters.canvas as HTMLCanvasElement)
      : document.createElement('canvas');

  let gl: WebGL2RenderingContext | null = null;
  if (parameters.context) {
    gl = parameters.context as WebGL2RenderingContext;
  } else {
    let creationErrorMsg = '';
    const onCreationError = (ev: Event) => {
      const status = (ev as { statusMessage?: string }).statusMessage;
      if (typeof status === 'string') {
        creationErrorMsg += ` ${status}`;
      }
    };
    targetCanvas.addEventListener('webglcontextcreationerror', onCreationError);

    const baseAttrs: WebGLContextAttributes = {
      alpha: true,
      depth: parameters.depth ?? true,
      stencil: parameters.stencil ?? false,
      antialias: parameters.antialias ?? false,
      premultipliedAlpha: parameters.premultipliedAlpha ?? true,
      preserveDrawingBuffer: parameters.preserveDrawingBuffer ?? false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    };

    try {
      gl = targetCanvas.getContext('webgl2', baseAttrs) as WebGL2RenderingContext | null;
      if (!gl && baseAttrs.antialias && !BLOCKED_ERROR_PATTERN.test(creationErrorMsg)) {
        gl = targetCanvas.getContext('webgl2', {
          ...baseAttrs,
          antialias: false,
        }) as WebGL2RenderingContext | null;
      }
    } catch {
      gl = null;
    } finally {
      targetCanvas.removeEventListener('webglcontextcreationerror', onCreationError);
    }

    if (!gl) {
      if (BLOCKED_ERROR_PATTERN.test(creationErrorMsg) || !targetCanvas.getContext('webgl2')) {
        markWebGLContextBlocked();
      }
      return null;
    }

    if (cachedWebGLSupported === null || cachedSoftwareWebGL === null) {
      try {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        cachedWebGLSupported = true;
        cachedSoftwareWebGL = SOFTWARE_GPU_PATTERN.test(gpu);
      } catch {
        cachedWebGLSupported = true;
        cachedSoftwareWebGL = true;
      }
    }
  }

  try {
    return new threeModule.WebGLRenderer({
      ...parameters,
      canvas: targetCanvas,
      context: gl,
      powerPreference: 'default',
    });
  } catch {
    return null;
  }
}

/**
 * Generates an environment reflection cubemap texture from Three's RoomEnvironment
 * and immediately disposes both the temporary RoomEnvironment scene and PMREMGenerator
 * so no internal geometries or render targets leak.
 */
export function createRoomEnvironmentTexture(
  renderer: THREE.WebGLRenderer,
  sigma = 0.04
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  try {
    return pmrem.fromScene(roomEnv, sigma).texture;
  } finally {
    roomEnv.dispose();
    pmrem.dispose();
  }
}

/**
 * Schedules the next frame using WebGL2 fenceSync GPU completion polling under software WebGL
 * or requestAnimationFrame on hardware GPUs. Returns an idempotent cancel function.
 */
export function scheduleWebGLFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isCancelled: () => boolean,
  callback: () => void,
  softwareDelayMs = 64
): () => void {
  if (isCancelled()) return () => {};

  if (!isSoftwareGl) {
    const rafId = window.requestAnimationFrame(() => {
      if (!isCancelled()) callback();
    });
    return () => window.cancelAnimationFrame(rafId);
  }

  let timerId = 0;
  let innerCancelled = false;
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  const canFence =
    Boolean(gl) &&
    typeof gl?.fenceSync === 'function' &&
    typeof gl?.getSyncParameter === 'function';
  let sync: WebGLSync | null = canFence
    ? gl!.fenceSync(gl!.SYNC_GPU_COMMANDS_COMPLETE, 0)
    : null;
  gl?.flush?.();

  const cleanupSync = () => {
    if (sync && gl) {
      try {
        gl.deleteSync(sync);
      } catch {
        // Ignore deleted/lost context sync cleanup
      }
      sync = null;
    }
  };

  if (!sync) {
    timerId = window.setTimeout(() => {
      if (!innerCancelled && !isCancelled()) callback();
    }, softwareDelayMs);
    return () => {
      innerCancelled = true;
      window.clearTimeout(timerId);
    };
  }

  const poll = () => {
    if (innerCancelled || isCancelled()) {
      cleanupSync();
      return;
    }
    const status = gl!.getSyncParameter(sync!, gl!.SYNC_STATUS);
    if (status === gl!.UNSIGNALED) {
      timerId = window.setTimeout(poll, 5);
    } else {
      cleanupSync();
      timerId = window.setTimeout(() => {
        if (!innerCancelled && !isCancelled()) callback();
      }, softwareDelayMs);
    }
  };

  timerId = window.setTimeout(poll, 5);
  return () => {
    innerCancelled = true;
    window.clearTimeout(timerId);
    cleanupSync();
  };
}

export interface ManagedRenderLoopOptions {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  onTick: (dt: number, elapsed: number) => void;
  reducedMotion?: () => boolean;
  staticSceneMode?: () => boolean;
  isActive?: () => boolean;
  onPaused?: () => void;
  onResume?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  softwareDelayMs?: number;
  maxDt?: number;
}

export interface ManagedRenderLoop {
  start: () => void;
  stop: () => void;
  renderOnce: () => void;
  isDisposed: () => boolean;
  dispose: () => void;
}

/**
 * Unified WebGL render loop controller handling document visibilitychange pause,
 * webglcontextlost/webglcontextrestored recovery, software-WebGL fenceSync pacing,
 * reducedMotion, and staticSceneMode.
 */
export function createManagedRenderLoop(
  options: ManagedRenderLoopOptions
): ManagedRenderLoop {
  const {
    renderer,
    isSoftwareGl,
    onTick,
    reducedMotion,
    staticSceneMode,
    isActive,
    onPaused,
    onResume,
    onContextLost,
    onContextRestored,
    softwareDelayMs = 64,
    maxDt = 0.05,
  } = options;

  let disposed = false;
  let contextLost = false;
  let running = false;
  let lastTimeMs = performance.now();
  let elapsedSec = 0;
  let cancelPending: (() => void) | null = null;

  const clearScheduled = () => {
    cancelPending?.();
    cancelPending = null;
  };

  const canContinue = () =>
    !disposed &&
    !contextLost &&
    !(typeof document !== 'undefined' && document.hidden) &&
    (isActive ? isActive() : true);

  const step = () => {
    if (!canContinue()) {
      running = false;
      return;
    }

    const nowMs = performance.now();
    const rawDt = Math.min(maxDt, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
    lastTimeMs = nowMs;

    const isStatic = Boolean(staticSceneMode?.());
    const isReduced = Boolean(reducedMotion?.());
    const effectiveDt = isStatic ? 0 : rawDt;
    if (!isReduced && !isStatic) {
      elapsedSec += effectiveDt;
    }

    onTick(effectiveDt, elapsedSec);

    if (isStatic || !running || !canContinue()) {
      running = false;
      return;
    }

    cancelPending = scheduleWebGLFrame(
      renderer,
      isSoftwareGl,
      () => !running || !canContinue(),
      step,
      softwareDelayMs
    );
  };

  const onVisibilityChange = () => {
    if (disposed) return;
    if (typeof document !== 'undefined' && document.hidden) {
      clearScheduled();
      running = false;
      onPaused?.();
    } else if (!contextLost) {
      lastTimeMs = performance.now();
      onResume?.();
      if (!staticSceneMode?.()) {
        start();
      } else {
        renderOnce();
      }
    }
  };

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    running = false;
    clearScheduled();
    onContextLost?.();
  };

  const handleContextRestored = () => {
    if (disposed) return;
    contextLost = false;
    lastTimeMs = performance.now();
    onContextRestored?.();
    if (!staticSceneMode?.()) {
      start();
    } else {
      renderOnce();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  const start = () => {
    if (disposed || contextLost) return;
    if (staticSceneMode?.()) {
      renderOnce();
      return;
    }
    if (running) return;
    running = true;
    lastTimeMs = performance.now();
    step();
  };

  const stop = () => {
    running = false;
    clearScheduled();
  };

  const renderOnce = () => {
    if (disposed || contextLost) return;
    onTick(0, elapsedSec);
  };

  const dispose = () => {
    disposed = true;
    running = false;
    clearScheduled();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
  };

  return {
    start,
    stop,
    renderOnce,
    isDisposed: () => disposed,
    dispose,
  };
}
