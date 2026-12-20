import { ComponentType, lazy, LazyExoticComponent } from 'react';

/**
 * Resilient lazy wrapper that retries dynamic imports on transient network or dev server hiccups.
 * Automatically retries up to `retries` times with exponential backoff before rejecting.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 3,
  delayMs = 600
): LazyExoticComponent<T> {
  return lazy(() => {
    return new Promise<{ default: T }>((resolve, reject) => {
      let attempts = 0;

      const tryImport = () => {
        factory()
          .then(resolve)
          .catch((err: unknown) => {
            attempts += 1;
            if (attempts >= retries) {
              reject(err);
              return;
            }
            const nextDelay = delayMs * Math.pow(1.5, attempts - 1);
            setTimeout(tryImport, nextDelay);
          });
      };

      tryImport();
    });
  });
}
