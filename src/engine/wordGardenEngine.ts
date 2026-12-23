export interface WordGardenItem {
  wordId: string;
  word: string;
  translation: string;
  srsStage: number; // 0 (seed), 1 (sprout), 2 (bloom), 3 (golden tree)
  waterCount: number;
  lastWateredIso: string;
  nextReviewIso: string;
  isGoldenWord: boolean;
}

export interface WordGardenPlot {
  plotIndex: number;
  cardId: string;
  word: string;
  translation: string;
  srsStage: number;
  waterCount: number;
  totalUsages: number;
  modesWithoutHint: Record<'spoken' | 'written' | 'dialogue', boolean>;
  lastWateredIso: string | null;
}

export interface WordGardenState {
  items: Record<string, WordGardenItem>;
  plots: WordGardenPlot[];
  totalWaterings: number;
  goldenWordsHarvested: number;
}

export function createInitialWordGardenState(): WordGardenState {
  const plots: WordGardenPlot[] = [];
  for (let i = 0; i < 4; i++) {
    plots.push({
      plotIndex: i,
      cardId: '',
      word: '',
      translation: '',
      srsStage: 0,
      waterCount: 0,
      totalUsages: 0,
      modesWithoutHint: { spoken: false, written: false, dialogue: false },
      lastWateredIso: null,
    });
  }
  return {
    items: {},
    plots,
    totalWaterings: 0,
    goldenWordsHarvested: 0,
  };
}

export function plantWordInGarden(
  state: WordGardenState,
  payload: { cardId: string; word: string; translation?: string }
): WordGardenState {
  const emptyIndex = state.plots.findIndex((p) => !p.cardId);
  const targetIndex = emptyIndex >= 0 ? emptyIndex : 0;
  const nextPlots = state.plots.map((p, idx) =>
    idx === targetIndex
      ? {
          ...p,
          cardId: payload.cardId,
          word: payload.word,
          translation: payload.translation ?? payload.word,
          srsStage: 0,
          waterCount: 0,
          totalUsages: 0,
          modesWithoutHint: { spoken: false, written: false, dialogue: false },
          lastWateredIso: new Date().toISOString(),
        }
      : p
  );
  return { ...state, plots: nextPlots };
}

export function evaluateGardenPlotStage(plot: WordGardenPlot): number {
  if (!plot.cardId) return 0;
  if (plot.waterCount >= 5) return 3;
  if (plot.waterCount >= 3) return 2;
  if (plot.waterCount >= 1) return 1;
  return 0;
}

export function recordGardenWordUsage(
  state: WordGardenState,
  payload: { cardId: string; mode: 'spoken' | 'written' | 'dialogue'; usedHint: boolean }
): { nextState: WordGardenState; unlockedGolden: boolean; xpAwarded: number } {
  const nowIso = new Date().toISOString();
  let unlockedGolden = false;
  const xpAwarded = payload.usedHint ? 6 : 20;

  const nextPlots = state.plots.map((p) => {
    if (p.cardId === payload.cardId) {
      const nextWater = p.waterCount + 1;
      let stage = p.srsStage;
      if (nextWater >= 5) stage = 3;
      else if (nextWater >= 3) stage = 2;
      else if (nextWater >= 1) stage = 1;
      const nextModes = {
        ...p.modesWithoutHint,
        [payload.mode]: !payload.usedHint || p.modesWithoutHint[payload.mode],
      };
      return {
        ...p,
        waterCount: nextWater,
        totalUsages: p.totalUsages + 1,
        srsStage: stage,
        modesWithoutHint: nextModes,
        lastWateredIso: nowIso,
      };
    }
    return p;
  });

  const existingItem = state.items[payload.cardId] ?? {
    wordId: payload.cardId,
    word: payload.cardId,
    translation: '',
    srsStage: 0,
    waterCount: 0,
    lastWateredIso: nowIso,
    nextReviewIso: nowIso,
    isGoldenWord: false,
  };

  const nextWaterCount = existingItem.waterCount + 1;
  let nextStage = existingItem.srsStage;
  if (nextWaterCount >= 5) nextStage = 3;
  else if (nextWaterCount >= 3) nextStage = 2;
  else if (nextWaterCount >= 1) nextStage = 1;

  const isGolden = nextStage === 3 && !existingItem.isGoldenWord;
  if (isGolden) unlockedGolden = true;

  const nextState: WordGardenState = {
    ...state,
    plots: nextPlots,
    items: {
      ...state.items,
      [payload.cardId]: {
        ...existingItem,
        srsStage: nextStage,
        waterCount: nextWaterCount,
        lastWateredIso: nowIso,
        isGoldenWord: existingItem.isGoldenWord || isGolden,
      },
    },
    totalWaterings: state.totalWaterings + 1,
    goldenWordsHarvested: state.goldenWordsHarvested + (unlockedGolden ? 1 : 0),
  };

  return { nextState, unlockedGolden, xpAwarded };
}

export function waterWordGardenItem(
  state: WordGardenState,
  wordId: string,
  word: string,
  translation: string,
  nowIso = new Date().toISOString()
): WordGardenState {
  const res = recordGardenWordUsage(state, {
    cardId: wordId,
    mode: 'spoken',
    usedHint: false,
  });
  return res.nextState;
}
