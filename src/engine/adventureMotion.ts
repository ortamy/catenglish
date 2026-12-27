/**
 * Kinetic Adventure UI Motion presets for Meowland HUD & active gameplay encounter panels.
 * Non-Meowland settings, account, dictionary, and legal views intentionally remain on QUIET_MOTION.
 */

export const ADVENTURE_EASE_SPRING = [0.22, 1.32, 0.36, 1] as const;
export const ADVENTURE_EASE_EXIT = [0.4, 0, 1, 1] as const;
export const ADVENTURE_EASE_SNAP = [0.22, 1, 0.36, 1] as const;

export const ADVENTURE_MOTION = {
  modalEnter: {
    durationSec: 0.24,
    durationMs: 240,
    ease: ADVENTURE_EASE_SPRING,
    yFrom: 18,
    yTo: 0,
    scaleFrom: 0.94,
    scaleTo: 1,
  },
  modalExit: {
    durationSec: 0.14,
    durationMs: 140,
    ease: ADVENTURE_EASE_EXIT,
    yTo: 10,
    scaleTo: 0.96,
  },
  chipStagger: {
    stepSec: 0.035,
    stepMs: 35,
    durationSec: 0.18,
    yFrom: 8,
  },
  pressSpring: {
    activeScale: 0.965,
    durationSec: 0.08,
    durationMs: 80,
    ease: ADVENTURE_EASE_SNAP,
  },
  wrongShudder: {
    keyframesX: [0, -8, 7, -5, 3, 0] as readonly number[],
    durationSec: 0.22,
    durationMs: 220,
    ease: ADVENTURE_EASE_SNAP,
  },
  deltaFlashMs: 180,
  hullDamageMs: 260,
} as const;

export const ADVENTURE_BACKDROP_PRESET = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: {
      type: 'tween' as const,
      duration: 0.18,
      ease: ADVENTURE_EASE_SNAP,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      type: 'tween' as const,
      duration: ADVENTURE_MOTION.modalExit.durationSec,
      ease: ADVENTURE_EASE_EXIT,
    },
  },
} as const;

export const ADVENTURE_MODAL_PANEL_PRESET = {
  initial: {
    opacity: 0,
    y: ADVENTURE_MOTION.modalEnter.yFrom,
    scale: ADVENTURE_MOTION.modalEnter.scaleFrom,
  },
  animate: {
    opacity: 1,
    y: ADVENTURE_MOTION.modalEnter.yTo,
    scale: ADVENTURE_MOTION.modalEnter.scaleTo,
    transition: {
      type: 'tween' as const,
      duration: ADVENTURE_MOTION.modalEnter.durationSec,
      ease: ADVENTURE_EASE_SPRING,
    },
  },
  exit: {
    opacity: 0,
    y: ADVENTURE_MOTION.modalExit.yTo,
    scale: ADVENTURE_MOTION.modalExit.scaleTo,
    transition: {
      type: 'tween' as const,
      duration: ADVENTURE_MOTION.modalExit.durationSec,
      ease: ADVENTURE_EASE_EXIT,
    },
  },
} as const;

export const ADVENTURE_HUD_BADGE_PRESET = {
  initial: { opacity: 0, y: 10, scale: 0.94 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'tween' as const,
      duration: 0.2,
      ease: ADVENTURE_EASE_SPRING,
    },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.96,
    transition: {
      type: 'tween' as const,
      duration: ADVENTURE_MOTION.modalExit.durationSec,
      ease: ADVENTURE_EASE_EXIT,
    },
  },
} as const;

export const ADVENTURE_TAP_PROPS = {
  whileTap: { scale: ADVENTURE_MOTION.pressSpring.activeScale },
  transition: {
    type: 'tween' as const,
    duration: ADVENTURE_MOTION.pressSpring.durationSec,
    ease: ADVENTURE_EASE_SNAP,
  },
} as const;

export function getAdventureChipStaggerProps(index: number, reduced = false) {
  if (reduced) {
    return {
      initial: { opacity: 1, y: 0 },
      animate: { opacity: 1, y: 0 },
      transition: { type: 'tween' as const, duration: 0.01 },
    };
  }
  const safeIdx = Math.max(0, Math.min(8, index));
  return {
    initial: { opacity: 0, y: ADVENTURE_MOTION.chipStagger.yFrom },
    animate: { opacity: 1, y: 0 },
    transition: {
      type: 'tween' as const,
      duration: ADVENTURE_MOTION.chipStagger.durationSec,
      delay: safeIdx * ADVENTURE_MOTION.chipStagger.stepSec,
      ease: ADVENTURE_EASE_SNAP,
    },
  };
}

export const ADVENTURE_WRONG_SHUDDER_TRANSITION = {
  type: 'tween' as const,
  duration: ADVENTURE_MOTION.wrongShudder.durationSec,
  ease: ADVENTURE_EASE_SNAP,
};

/**
 * Restores keyboard focus cleanly back to the element that triggered the modal,
 * or to a safe interactive canvas/stage fallback when the original trigger detached.
 */
export function restoreModalTriggerFocus(previousEl: HTMLElement | null): void {
  if (typeof document === 'undefined') return;
  const run = () => {
    try {
      if (previousEl && previousEl.isConnected && typeof previousEl.focus === 'function') {
        previousEl.focus({ preventScroll: true });
        return;
      }
      const fallback = document.querySelector<HTMLElement>(
        '[data-testid="open-sea-take-helm-btn"], [data-testid="town-recenter-cat"], [data-testid="cat-town-stage"], main'
      );
      if (fallback && typeof fallback.focus === 'function') {
        if (!fallback.hasAttribute('tabindex') && fallback.tagName === 'DIV') {
          fallback.setAttribute('tabindex', '-1');
        }
        fallback.focus({ preventScroll: true });
      }
    } catch {
      // Ignore focus errors in headless environments
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(run);
  } else {
    run();
  }
}
