import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { EN_TRANSLATIONS } from '../i18n/locales/en.ts';
import { RU_TRANSLATIONS } from '../i18n/locales/ru.ts';
import { ES_TRANSLATIONS } from '../i18n/locales/es.ts';
import { FR_TRANSLATIONS } from '../i18n/locales/fr.ts';
import { DE_TRANSLATIONS } from '../i18n/locales/de.ts';
import { TR_TRANSLATIONS } from '../i18n/locales/tr.ts';
import {
  createInitialGambitRun,
  submitGambitAnswer,
  tickGambitTimer,
} from './catGambitEngine.ts';
import { reconcileSyncedProgressWithServer } from './economySecurity.ts';
import { GAME_MODES, getGameModeProgressSummary } from './gamesCatalog.ts';
import { PHYSICS_PUZZLES } from './physicsPuzzlesEngine.ts';
import {
  createInitialProgress,
  recordMeowthonBlockInProgress,
} from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { enqueueStumbleItemInProgress } from './retentionEngine.ts';
import { loadProgress } from './storage.ts';

const WORKSPACE_ROOT = process.cwd();

test('GamesHubView distinguishes labs and challenges filter labels across all locales', () => {
  const hubSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/GamesHubView.tsx'),
    'utf8'
  );
  assert.match(hubSrc, /t\('games\.filter\.labs'\)/);
  assert.match(hubSrc, /t\('games\.filter\.challenges'\)/);

  const dicts = [
    EN_TRANSLATIONS,
    RU_TRANSLATIONS,
    ES_TRANSLATIONS,
    FR_TRANSLATIONS,
    DE_TRANSLATIONS,
    TR_TRANSLATIONS,
  ];
  for (const dict of dicts) {
    assert.ok(dict['games.filter.labs'] && dict['games.filter.labs'].trim().length > 0);
    assert.ok(
      dict['games.filter.challenges'] && dict['games.filter.challenges'].trim().length > 0
    );
    assert.notEqual(dict['games.filter.labs'], dict['games.filter.challenges']);
    assert.ok(dict['games.filter.puzzles'] && dict['games.filter.puzzles'].trim().length > 0);
  }
});

test('gamesCatalog uses dynamic PHYSICS_PUZZLES.length and tracks Meowthon best score & runs', () => {
  const labMode = GAME_MODES.find((m) => m.id === 'lab');
  assert.ok(labMode);
  const puzzleHighlight = labMode.highlights.find((h) => h.id === 'puzzles');
  const puzzleSub = labMode.subLaunchers?.find((s) => s.id === 'puzzles');
  assert.equal(puzzleHighlight?.title, `${PHYSICS_PUZZLES.length} Meowphysics`);
  assert.equal(puzzleSub?.description, `Solve ${PHYSICS_PUZZLES.length} trajectory challenges`);

  const fresh = createInitialProgress('adults');
  assert.equal(
    getGameModeProgressSummary('lab', fresh),
    `Verb Lab · ${PHYSICS_PUZZLES.length} slow-mo puzzles`
  );
  assert.equal(
    getGameModeProgressSummary('lab', { ...fresh, solvedPuzzleIds: ['p1', 'p2', 'p3'] }),
    `3/${PHYSICS_PUZZLES.length} physics puzzles solved`
  );

  assert.equal(getGameModeProgressSummary('meowthon', fresh), '2–4 player lesson marathon');
  assert.equal(
    getGameModeProgressSummary('meowthon', {
      ...fresh,
      meowthonBestScore: 480,
      meowthonRunsCompleted: 2,
    }),
    'Best score 480 · 2 runs'
  );
});

test('Meowthon progression records, sanitizes legacy saves, merges, and reconciles cleanly', () => {
  const initial = createInitialProgress('teens', '2026-04-10');
  assert.equal(initial.meowthonBestScore, 0);
  assert.equal(initial.meowthonRunsCompleted, 0);

  const first = recordMeowthonBlockInProgress(initial, {
    xp: 45,
    coins: 30,
    scoreValue: 520,
    todayIso: '2026-04-10',
  });
  assert.equal(first.nextProgress.meowthonBestScore, 520);
  assert.equal(first.nextProgress.meowthonRunsCompleted, 1);
  assert.equal(first.nextProgress.xp, initial.xp + 45);

  const second = recordMeowthonBlockInProgress(first.nextProgress, {
    xp: 35,
    coins: 20,
    scoreValue: 390,
    todayIso: '2026-04-10',
  });
  assert.equal(second.nextProgress.meowthonBestScore, 520);
  assert.equal(second.nextProgress.meowthonRunsCompleted, 2);

  // Backward-compatible legacy save without meowthon fields
  const originalWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    },
  };
  try {
    store.set(
      'catenglish_progress_v2',
      JSON.stringify({
        track: 'adults',
        xp: 120,
        meowthonBestScore: -15,
      })
    );
    const loaded = loadProgress();
    assert.equal(loaded.meowthonBestScore, 0);
    assert.equal(loaded.meowthonRunsCompleted, 0);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }

  const merged = mergeUserProgress(
    { ...initial, meowthonBestScore: 610, meowthonRunsCompleted: 2 },
    { ...initial, meowthonBestScore: 410, meowthonRunsCompleted: 5 }
  );
  assert.equal(merged.meowthonBestScore, 610);
  assert.equal(merged.meowthonRunsCompleted, 5);

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: { ...initial, meowthonBestScore: 300, meowthonRunsCompleted: 4 },
    serverProgress: { ...initial, meowthonBestScore: 700, meowthonRunsCompleted: 2 },
    serverReferralCode: 'MEOW9999',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.equal(reconciled.meowthonBestScore, 700);
  assert.equal(reconciled.meowthonRunsCompleted, 4);
});

test('Gambit wrong/timed-out feedback and Stumble Deck game-mistake wiring work end-to-end', () => {
  const run = createInitialGambitRun({ startImmediately: true, seed: 42 });
  const wrongOpt = run.currentChallenge.options.find(
    (o) => o !== run.currentChallenge.correctAnswer
  )!;
  const afterWrong = submitGambitAnswer(run, wrongOpt);
  assert.equal(afterWrong.lastTurnFeedback?.isCorrect, false);
  assert.equal(afterWrong.lastTurnFeedback?.challengeId, run.currentChallenge.id);
  assert.equal(afterWrong.lastTurnFeedback?.prompt, run.currentChallenge.prompt);
  assert.ok(afterWrong.lastTurnFeedback?.reviewTag);

  const runTimeout = tickGambitTimer(
    { ...run, turnRemainingSec: 0.05 },
    0.1
  );
  assert.equal(runTimeout.lastTurnFeedback?.timedOut, true);
  assert.equal(runTimeout.lastTurnFeedback?.challengeId, run.currentChallenge.id);

  let prog = createInitialProgress('adults', '2026-04-10');
  prog = enqueueStumbleItemInProgress(prog, {
    id: `game:gambit:${run.currentChallenge.id}`,
    lessonId: 'meowclawy',
    exerciseId: run.currentChallenge.id,
    reviewTag: afterWrong.lastTurnFeedback!.reviewTag!,
    prompt: run.currentChallenge.prompt,
    correctAnswer: run.currentChallenge.correctAnswer,
    missed: true,
    sourceKind: 'game',
    todayIso: '2026-04-10',
  });
  assert.equal(prog.reviewQueue.length, 1);
  assert.equal(prog.reviewQueue[0].sourceKind, 'game');
  assert.equal(prog.reviewQueue[0].timesMissed, 1);

  // Verify App & shells wire onRecordMistake cleanly
  const appSrc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  const gambitShellSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowclawyFullscreenShell.tsx'),
    'utf8'
  );
  const meowthonShellSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowthonFullscreenShell.tsx'),
    'utf8'
  );
  const physicsViewSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/PhysicsPuzzlesView.tsx'),
    'utf8'
  );
  const tinkerShellSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TinkerdenyFullscreenShell.tsx'),
    'utf8'
  );

  assert.match(appSrc, /handleRecordGameMistake/);
  assert.match(appSrc, /handleRecordMeowthonBlockFinish/);
  assert.match(appSrc, /onRecordMistake=\{handleRecordGameMistake\}/);
  assert.match(gambitShellSrc, /game:gambit:\$\{challengeId\}/);
  assert.match(meowthonShellSrc, /game:meowthon:\$\{activeQuestion\.lessonId\}:\$\{activeQuestion\.id\}/);
  assert.match(physicsViewSrc, /game:physics:\$\{puzzle\.id\}/);
  assert.match(tinkerShellSrc, /onRecordMistake=\{onRecordMistake\}/);
});
