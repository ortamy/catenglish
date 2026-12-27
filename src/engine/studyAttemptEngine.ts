import type { StumbleRating } from './retentionEngine';

/**
 * A synchronous guard for events received before the next React render.
 * Keys belong to a single mounted study session, not persistent rewards.
 * Only a deliberate retry can release an answer; advancing never releases a
 * previous card's key. This prevents rapid taps/Enter from awarding twice or
 * skipping over an unseen exercise.
 */
export function createStudyAttemptGate() {
  const actions = new Set<string>();
  return {
    claim(key: string): boolean {
      if (actions.has(key)) return false;
      actions.add(key);
      return true;
    },
    release(key: string): void {
      actions.delete(key);
    },
    reset(): void {
      actions.clear();
    },
  };
}

/** A wrong answer cannot graduate a spaced-review item. */
export function resolveQuickSessionRating(isCorrect: boolean, requested?: StumbleRating): StumbleRating {
  if (!isCorrect) return 'again';
  return requested ?? 'good';
}
