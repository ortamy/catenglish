import type { HydratedVocabCard } from './vocabDeckEngine';

export interface DeckTextMatch {
  card: HydratedVocabCard;
  matchedTerm: string;
}

/**
 * Finds unlocked (prioritizing challenging/due) deck words appearing inside a sentence
 * or text block so Meowscreeny & Meowland can spotlight them gently.
 */
export function findDeckWordsInText(
  text: string,
  cards: HydratedVocabCard[],
  limit = 6
): DeckTextMatch[] {
  const lower = text.toLowerCase();
  const unlocked = cards.filter((c) => c.isUnlocked);
  const matches: DeckTextMatch[] = [];

  for (const card of unlocked) {
    const raw = card.entry.word.trim();
    const parts = raw.toLowerCase().includes(' vs. ')
      ? raw.split(/\s+vs\.\s+/i).map((p) => p.trim())
      : [raw];

    for (const term of parts) {
      if (term.length < 2) continue;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}(?:s|ed|ing|d)?\\b`, 'i');
      const hit = lower.match(regex);
      if (hit?.[0]) {
        matches.push({ card, matchedTerm: term });
        break;
      }
    }
    if (matches.length >= limit) break;
  }

  return matches;
}
