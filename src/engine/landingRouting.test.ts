import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  hasSavedUserProfile,
  resolveInitialLandingState,
} from './landingRouting.ts';
import { createInitialProgress } from './progressEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('hasSavedUserProfile identifies fresh guests vs returning/logged-in learners', () => {
  const fresh = createInitialProgress();
  assert.equal(hasSavedUserProfile(fresh, null), false);

  assert.equal(hasSavedUserProfile(fresh, { id: 'acc-1', email: 'cat@example.com' }), true);
  assert.equal(hasSavedUserProfile({ ...fresh, xp: 15 }, null), true);
  assert.equal(hasSavedUserProfile({ ...fresh, streakDays: 1 }, null), true);
  assert.equal(hasSavedUserProfile({ ...fresh, onboardingConfirmed: true }, null), true);
  assert.equal(
    hasSavedUserProfile(
      {
        ...fresh,
        first60sOnboarding: {
          completed: true,
          completedAtIso: '2026-12-18',
          calibratedLevel: 'A1',
          rewardClaimed: true,
          rewardCoinsAwarded: 25,
          selectedPromptsCount: 3,
        },
      },
      null
    ),
    true
  );
  assert.equal(
    hasSavedUserProfile({ ...fresh, solvedPuzzleIds: ['in-box-vs-on-desk'] }, null),
    true
  );
  assert.equal(
    hasSavedUserProfile(
      {
        ...fresh,
        lessonRecords: {
          'a1-1': {
            lessonId: 'a1-1',
            completedCount: 1,
            bestAccuracy: 100,
            firstAttemptAccuracy: 100,
            xpAwarded: true,
            lastCompletedAt: '2026-12-18',
            tracksCompleted: ['adults'],
            needsReview: false,
          },
        },
      },
      null
    ),
    true
  );
});

test('resolveInitialLandingState routes fresh guests to Landing, returning users to Dashboard, and preserves query deep links', () => {
  // Fresh guest -> Landing
  assert.equal(
    resolveInitialLandingState('', { visitedLanding: false, hasSavedProfile: false }),
    true
  );

  // A visit alone is not an established learner; a saved profile is.
  assert.equal(
    resolveInitialLandingState('', { visitedLanding: true, hasSavedProfile: false }),
    true
  );
  assert.equal(
    resolveInitialLandingState('', { visitedLanding: false, hasSavedProfile: true }),
    false
  );

  // Explicit ?landing=1 brings returning users back to Landing
  assert.equal(
    resolveInitialLandingState('?landing=1', { visitedLanding: true, hasSavedProfile: true }),
    true
  );

  // New visitors see the landing even with deep links; existing learners keep deep links.
  for (const search of [
    '?cinema=1',
    '?town=1',
    '?room=cozy-123',
    '?multiplayer=1',
    '?tariffs=1',
    '?home=1',
    '?dashboard=1',
    '?puzzles=1',
  ]) {
    assert.equal(
      resolveInitialLandingState(search, { visitedLanding: false, hasSavedProfile: false }),
      true,
      `Expected new visitor ${search} to begin at Landing`
    );
    assert.equal(resolveInitialLandingState(search,{visitedLanding:true,hasSavedProfile:true}),false);
  }
});

test('LandingView and DashboardView obey two-screen separation without duplicate stats or Quick Setup on Dashboard', () => {
  const landingSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LandingView.tsx'),
    'utf8'
  );
  const dashboardSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DashboardView.tsx'),
    'utf8'
  );
  const catStageSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/CatStage.tsx'),
    'utf8'
  );

  // Landing has no XP/streak/routine/mood-diary/referral stats
  assert.equal(landingSource.includes('CatMoodDiaryWidget'), false);
  assert.equal(landingSource.includes('dashboard-routine-card'), false);
  assert.equal(landingSource.includes('dashboard-daily-goal'), false);

  // Dashboard owns heading, sections, mobile accordions, and has no Quick Setup card
  assert.ok(dashboardSource.includes("t('dashboard.title')"));
  assert.equal(dashboardSource.includes('dashboard-onboarding-card'), false);
  assert.ok(fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/components/ProfileView.tsx'), 'utf8').includes('dashboard-accordion-diary'));
  assert.ok(dashboardSource.includes('dashboard-start-guide'));
  assert.ok(dashboardSource.includes('dashboard-invite-teaser'));

  // CatStage handles prefers-reduced-motion and IntersectionObserver offscreen pausing
  assert.ok(catStageSource.includes('prefers-reduced-motion: reduce'));
  assert.ok(catStageSource.includes('IntersectionObserver'));
});
