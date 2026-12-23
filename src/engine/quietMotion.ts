/**
 * Quiet UI motion tokens & presets for Catenglish.
 * Strict non-spring discipline: no bounce, no overshoot, short tween curves only.
 * Never apply layout/scale transforms to containers wrapping live 3D <canvas> elements
 * or fullscreen stage hosts.
 */

export const QUIET_EASE = [0.22, 1, 0.36, 1] as const;

export const QUIET_DURATION = {
  micro: 0.12,
  list: 0.16,
  panel: 0.18,
  view: 0.2,
} as const;

export interface QuietTweenTransition {
  type: 'tween';
  duration: number;
  ease: readonly [number, number, number, number];
}

export const QUIET_MICRO_TRANSITION: QuietTweenTransition = {
  type: 'tween',
  duration: QUIET_DURATION.micro,
  ease: QUIET_EASE,
};

export const QUIET_LIST_TRANSITION: QuietTweenTransition = {
  type: 'tween',
  duration: QUIET_DURATION.list,
  ease: QUIET_EASE,
};

export const QUIET_PANEL_TRANSITION: QuietTweenTransition = {
  type: 'tween',
  duration: QUIET_DURATION.panel,
  ease: QUIET_EASE,
};

export const QUIET_VIEW_TRANSITION: QuietTweenTransition = {
  type: 'tween',
  duration: QUIET_DURATION.view,
  ease: QUIET_EASE,
};

export const QUIET_TAB_INDICATOR_TRANSITION: QuietTweenTransition = {
  type: 'tween',
  duration: QUIET_DURATION.list,
  ease: QUIET_EASE,
};

export const QUIET_BACKDROP_PRESET = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: {
    type: 'tween' as const,
    duration: QUIET_DURATION.micro,
    ease: QUIET_EASE,
  },
} as const;

export const QUIET_DIALOG_PRESET = {
  initial: { opacity: 0, y: 10, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.99 },
  transition: QUIET_PANEL_TRANSITION,
} as const;

export const QUIET_BOTTOM_SHEET_PRESET = {
  initial: { opacity: 0, y: 12, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.992 },
  transition: QUIET_PANEL_TRANSITION,
} as const;

export const QUIET_MENU_PRESET = {
  initial: { opacity: 0, y: -6, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.99 },
  transition: QUIET_MICRO_TRANSITION,
} as const;

export const QUIET_VIEW_PRESET = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: QUIET_VIEW_TRANSITION,
} as const;

export const QUIET_PANEL_PRESET = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -2 },
  transition: QUIET_LIST_TRANSITION,
} as const;

/**
 * Fade-only preset for cards containing pooled 2D/3D <canvas> medallions.
 * Intentionally avoids `scale` and `layout` transforms so canvases never blur or reallocate.
 */
export const QUIET_CANVAS_SAFE_CARD_PRESET = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: QUIET_LIST_TRANSITION,
} as const;

export const QUIET_STAGGER_STEP = 0.04;

export const QUIET_ENTER_EXIT_TOKENS = {
  enterMs: 240,
  exitMs: 160,
  staggerMs: 40,
} as const;

export const QUIET_IN_VIEW_VIEWPORT = {
  once: true,
  amount: 0.15,
} as const;

export function resolveMotionConfigMode(
  reducedMotion?: boolean,
  staticSceneMode?: boolean
): 'always' | 'user' {
  return reducedMotion || staticSceneMode ? 'always' : 'user';
}

export function resolveMotionAttribute(
  reducedMotion?: boolean,
  staticSceneMode?: boolean
): 'quiet' | 'reduced' {
  return reducedMotion || staticSceneMode ? 'reduced' : 'quiet';
}
