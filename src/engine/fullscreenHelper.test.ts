import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  exitFullscreenSync,
  FullscreenDocumentLike,
  FullscreenElementLike,
  getFullscreenElement,
  isNativeFullscreenActiveFor,
  requestFullscreenSync,
  subscribeFullscreenChange,
} from './fullscreenHelper.ts';
import { EN_TRANSLATIONS } from '../i18n/locales/en.ts';
import { RU_TRANSLATIONS } from '../i18n/locales/ru.ts';
import { ES_TRANSLATIONS } from '../i18n/locales/es.ts';

const WORKSPACE_ROOT = process.cwd();

test('requestFullscreenSync invokes standard requestFullscreen synchronously and reports native entry', async () => {
  let calledSync = false;
  let enteredCount = 0;
  let rejectedCount = 0;

  const el: FullscreenElementLike = {
    requestFullscreen: () => {
      calledSync = true;
      return Promise.resolve();
    },
  };

  const outcome = requestFullscreenSync(el, {
    onNativeEntered: () => {
      enteredCount += 1;
    },
    onNativeRejected: () => {
      rejectedCount += 1;
    },
  });

  assert.equal(calledSync, true);
  assert.equal(outcome, 'requested');
  await Promise.resolve();
  assert.equal(enteredCount, 1);
  assert.equal(rejectedCount, 0);
});

test('requestFullscreenSync falls back to webkitRequestFullscreen and handles rejected iframe promises gracefully', async () => {
  let webkitCalled = false;
  let enteredCount = 0;
  let rejectedCount = 0;

  const el: FullscreenElementLike = {
    webkitRequestFullscreen: () => {
      webkitCalled = true;
      return Promise.reject(new Error('Disallowed by iframe permissions policy'));
    },
  };

  const outcome = requestFullscreenSync(el, {
    onNativeEntered: () => {
      enteredCount += 1;
    },
    onNativeRejected: () => {
      rejectedCount += 1;
    },
  });

  assert.equal(webkitCalled, true);
  assert.equal(outcome, 'requested');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(enteredCount, 0);
  assert.equal(rejectedCount, 1);
});

test('requestFullscreenSync handles synchronous throws and null elements without throwing', () => {
  let rejectedCount = 0;
  const throwingEl: FullscreenElementLike = {
    requestFullscreen: () => {
      throw new Error('Blocked');
    },
  };

  assert.equal(
    requestFullscreenSync(throwingEl, {
      onNativeRejected: () => {
        rejectedCount += 1;
      },
    }),
    'blocked'
  );
  assert.equal(
    requestFullscreenSync(null, {
      onNativeRejected: () => {
        rejectedCount += 1;
      },
    }),
    'unsupported'
  );
  assert.equal(rejectedCount, 2);
});

test('getFullscreenElement, exitFullscreenSync, and subscribeFullscreenChange support standard and webkit APIs', () => {
  const hostEl = {} as Element;
  let webkitExited = false;
  const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();

  const fakeDoc: FullscreenDocumentLike = {
    webkitFullscreenElement: hostEl,
    webkitExitFullscreen: () => {
      webkitExited = true;
      return Promise.resolve();
    },
    addEventListener: (type, listener) => {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener);
    },
  };

  assert.equal(getFullscreenElement(fakeDoc), hostEl);
  assert.equal(isNativeFullscreenActiveFor(hostEl, fakeDoc), true);
  assert.equal(exitFullscreenSync(fakeDoc, {} as Element), false);
  assert.equal(exitFullscreenSync(fakeDoc, hostEl), true);
  assert.equal(webkitExited, true);

  let changeHits = 0;
  const unsub = subscribeFullscreenChange(() => {
    changeHits += 1;
  }, fakeDoc);

  assert.equal(listeners.get('fullscreenchange')?.size, 1);
  assert.equal(listeners.get('webkitfullscreenchange')?.size, 1);

  for (const l of listeners.get('webkitfullscreenchange') ?? []) {
    if (typeof l === 'function') l({} as Event);
  }
  assert.equal(changeHits, 1);

  unsub();
  assert.equal(listeners.get('fullscreenchange')?.size, 0);
  assert.equal(listeners.get('webkitfullscreenchange')?.size, 0);
});

test('All Games-tab modes unify Play -> Fullscreen via shared helper, fixed inset-0 fallback, TopNav/SiteFooter hiding, and single-word Exit', () => {
  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  const townViewSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/CatTownView.tsx'),
    'utf8'
  );
  const townStageSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/CatTownStage.tsx'),
    'utf8'
  );
  const sleuthShellSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SleuthpawyFullscreenShell.tsx'),
    'utf8'
  );
  const wordLookupSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/context/WordLookupContext.tsx'),
    'utf8'
  );

  // Synchronous requestGameHostFullscreenSync invocation before async chunk preload / state flip
  const syncOnPlayIdx = appSource.indexOf('onPlay={(subMode)');
  const asyncOnPlayIdx = appSource.indexOf('onPlay={async (subMode)');
  const modeOnPlayIdx = syncOnPlayIdx !== -1 ? syncOnPlayIdx : asyncOnPlayIdx;
  const modeSyncCallIdx = appSource.indexOf('requestGameHostFullscreenSync()', modeOnPlayIdx);
  const modeStateFlipIdx = appSource.indexOf('setEnteredModePlay(true)', modeOnPlayIdx);
  assert.ok(modeOnPlayIdx !== -1 && modeSyncCallIdx > modeOnPlayIdx && modeSyncCallIdx < modeStateFlipIdx);

  const sleuthLaunchIdx = appSource.indexOf('const launchSleuthpawyFullscreen');
  const sleuthSyncIdx = appSource.indexOf('requestGameHostFullscreenSync()', sleuthLaunchIdx);
  const sleuthStateIdx = appSource.indexOf("setDetectiveViewMode('fullscreen')", sleuthLaunchIdx);
  assert.ok(sleuthLaunchIdx !== -1 && sleuthSyncIdx > sleuthLaunchIdx && sleuthSyncIdx < sleuthStateIdx);

  // Unified fullscreen fallback hides TopNav and SiteFooter cleanly
  assert.ok(appSource.includes('{!isAnyGameFullscreen && ('));
  assert.ok(appSource.includes('data-testid={isGameHostFullscreen ? \'game-mode-fullscreen-shell\' : undefined}'));
  assert.ok(appSource.includes('fixed inset-0 z-50'));
  assert.ok(appSource.includes('subscribeFullscreenChange'));
  assert.ok(appSource.includes("e.key !== 'Escape'"));
  assert.ok(appSource.includes('data-testid="active-mode-exit-btn"'));
  assert.ok(appSource.includes('data-testid="active-mode-topbar"'));
  assert.ok(appSource.includes('data-testid="active-mode-back-overview"'));
  assert.ok(appSource.includes('data-testid="active-mode-back-games"'));

  // CatTownView & Sleuthpawy use shared helper + localized single-word Exit button
  assert.ok(townViewSource.includes("from '../engine/fullscreenHelper'"));
  assert.ok(townViewSource.includes('onFullscreenChange'));
  assert.ok(townStageSource.includes('data-testid="town-exit-fullscreen-btn"'));
  assert.ok(townStageSource.includes("t('common.exit')"));
  assert.ok(townStageSource.includes('whitespace-nowrap shrink-0'));
  assert.ok(sleuthShellSource.includes('data-testid="sleuthpawy-fullscreen-exit-btn"'));
  assert.ok(sleuthShellSource.includes("t('common.exit')"));
  assert.ok(sleuthShellSource.includes('whitespace-nowrap shrink-0'));
  assert.ok(wordLookupSource.includes('getFullscreenElement()'));

  // Single-word Exit localization across all locales
  assert.equal(EN_TRANSLATIONS['common.exit'], 'Exit');
  assert.equal(RU_TRANSLATIONS['common.exit'], 'Выход');
  assert.equal(ES_TRANSLATIONS['common.exit'], 'Salir');
});
