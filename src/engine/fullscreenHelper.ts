export interface FullscreenElementLike {
  requestFullscreen?: () => Promise<void> | void;
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export interface FullscreenDocumentLike {
  fullscreenElement?: Element | null;
  webkitFullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void> | void;
  webkitExitFullscreen?: () => Promise<void> | void;
  addEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

export type FullscreenRequestOutcome = 'requested' | 'unsupported' | 'blocked';

export interface RequestFullscreenCallbacks {
  onNativeEntered?: () => void;
  onNativeRejected?: () => void;
}

export function getFullscreenElement(
  doc: FullscreenDocumentLike | null | undefined = typeof document !== 'undefined'
    ? (document as unknown as FullscreenDocumentLike)
    : null
): Element | null {
  if (!doc) return null;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function isNativeFullscreenActiveFor(
  el: Element | FullscreenElementLike | null | undefined,
  doc?: FullscreenDocumentLike | null
): boolean {
  if (!el) return false;
  return getFullscreenElement(doc) === (el as unknown as Element);
}

/**
 * Invoke native browser Fullscreen API (standard + webkit fallback) synchronously
 * inside a Play click handler before async scene setup. Rejections or sandbox
 * blocks never throw so callers seamlessly stay in their in-app `fixed inset-0`
 * fullscreen viewport mode.
 */
export function requestFullscreenSync(
  el: FullscreenElementLike | null | undefined,
  callbacks?: RequestFullscreenCallbacks
): FullscreenRequestOutcome {
  if (!el) {
    callbacks?.onNativeRejected?.();
    return 'unsupported';
  }

  const requestFn =
    typeof el.requestFullscreen === 'function'
      ? el.requestFullscreen.bind(el)
      : typeof el.webkitRequestFullscreen === 'function'
        ? el.webkitRequestFullscreen.bind(el)
        : null;

  if (!requestFn) {
    callbacks?.onNativeRejected?.();
    return 'unsupported';
  }

  try {
    const result = requestFn();
    if (result && typeof (result as Promise<void>).then === 'function') {
      (result as Promise<void>)
        .then(() => {
          callbacks?.onNativeEntered?.();
        })
        .catch(() => {
          callbacks?.onNativeRejected?.();
        });
    } else {
      callbacks?.onNativeEntered?.();
    }
    return 'requested';
  } catch {
    callbacks?.onNativeRejected?.();
    return 'blocked';
  }
}

export function exitFullscreenSync(
  doc: FullscreenDocumentLike | null | undefined = typeof document !== 'undefined'
    ? (document as unknown as FullscreenDocumentLike)
    : null,
  targetEl?: Element | FullscreenElementLike | null
): boolean {
  if (!doc) return false;
  const activeEl = getFullscreenElement(doc);
  if (!activeEl) return false;
  if (targetEl && activeEl !== (targetEl as unknown as Element)) {
    return false;
  }

  const exitFn =
    typeof doc.exitFullscreen === 'function'
      ? doc.exitFullscreen.bind(doc)
      : typeof doc.webkitExitFullscreen === 'function'
        ? doc.webkitExitFullscreen.bind(doc)
        : null;

  if (!exitFn) return false;

  try {
    const result = exitFn();
    if (result && typeof (result as Promise<void>).catch === 'function') {
      (result as Promise<void>).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export function subscribeFullscreenChange(
  handler: () => void,
  doc: FullscreenDocumentLike | null | undefined = typeof document !== 'undefined'
    ? (document as unknown as FullscreenDocumentLike)
    : null
): () => void {
  if (!doc || typeof doc.addEventListener !== 'function' || typeof doc.removeEventListener !== 'function') {
    return () => {};
  }

  const listener: EventListener = () => {
    handler();
  };

  doc.addEventListener('fullscreenchange', listener);
  doc.addEventListener('webkitfullscreenchange', listener);

  return () => {
    doc.removeEventListener?.('fullscreenchange', listener);
    doc.removeEventListener?.('webkitfullscreenchange', listener);
  };
}
