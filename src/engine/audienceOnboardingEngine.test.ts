import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDashboardTrackLabelKey,
  resolveAudiencePathSettings,
  resolveLandingResumeDestination,
  shouldQualifyAudienceFromLanding,
  suggestLearnerForTrack,
} from './audienceOnboardingEngine.ts';
import { resolveInitialLandingState } from './landingRouting.ts';

test('first visit with no saved profile and no visited flag always starts on Landing', () => {
  assert.equal(
    resolveInitialLandingState('', { visitedLanding: false, hasSavedProfile: false }),
    true
  );
  assert.equal(
    resolveInitialLandingState('?landing=1', { visitedLanding: true, hasSavedProfile: true }),
    true
  );
});

test('shouldQualifyAudienceFromLanding gates fresh guests entering product flows only', () => {
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: false }, 'dashboard'),
    true
  );
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: false }, 'warmup'),
    true
  );
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: false }, 'talk'),
    true
  );
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: false }, 'alphabet'),
    true
  );
  // Returning/confirmed users enter directly without re-showing onboarding
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: true }, 'dashboard'),
    false
  );
  // Tariffs and landing itself never block behind onboarding
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: false }, 'tariffs'),
    false
  );
  assert.equal(
    shouldQualifyAudienceFromLanding({ onboardingConfirmed: false }, 'landing'),
    false
  );
});

test('suggestLearnerForTrack pairs kids with child and teens/adults with self', () => {
  assert.equal(suggestLearnerForTrack('kids'), 'child');
  assert.equal(suggestLearnerForTrack('teens'), 'self');
  assert.equal(suggestLearnerForTrack('adults'), 'self');
});

test('resolveAudiencePathSettings assigns distinct UI views and scaffolding per audience track', () => {
  const kids = resolveAudiencePathSettings({
    track: 'kids',
    preferredCefrLevel: 'A1',
    learnerFor: 'child',
    mainLearningGoal: 'school',
  });
  assert.equal(kids.defaultHomeView, 'kids-home');
  assert.equal(kids.scaffoldingMode, 'guided');

  const teensA2 = resolveAudiencePathSettings({
    track: 'teens',
    preferredCefrLevel: 'A2',
    learnerFor: 'self',
    mainLearningGoal: 'speak',
  });
  assert.equal(teensA2.defaultHomeView, 'teens-home');
  assert.equal(teensA2.scaffoldingMode, 'light');

  const teensB1 = resolveAudiencePathSettings({
    track: 'teens',
    preferredCefrLevel: 'B1+',
    learnerFor: 'self',
    mainLearningGoal: 'travel',
  });
  assert.equal(teensB1.scaffoldingMode, 'english-only');

  const adultsA1 = resolveAudiencePathSettings({
    track: 'adults',
    preferredCefrLevel: 'A1',
    learnerFor: 'self',
    mainLearningGoal: 'work-or-study',
  });
  assert.equal(adultsA1.defaultHomeView, 'adults-home');
  assert.equal(adultsA1.scaffoldingMode, 'guided');

  const adultsB1 = resolveAudiencePathSettings({
    track: 'adults',
    preferredCefrLevel: 'B1+',
    learnerFor: 'self',
    mainLearningGoal: 'work-or-study',
  });
  assert.equal(adultsB1.scaffoldingMode, 'english-only');
});

test('resolveLandingResumeDestination routes kids past adult warmup and preserves specific game picks', () => {
  assert.equal(resolveLandingResumeDestination('warmup', 'kids'), 'dashboard');
  assert.equal(resolveLandingResumeDestination('warmup', 'teens'), 'warmup');
  assert.equal(resolveLandingResumeDestination('warmup', 'adults'), 'warmup');
  assert.equal(resolveLandingResumeDestination('talk', 'kids'), 'talk');
  assert.equal(resolveLandingResumeDestination('alphabet', 'kids'), 'alphabet');
  assert.equal(resolveLandingResumeDestination(null, 'adults'), 'dashboard');
});

test('getDashboardTrackLabelKey maps all 3 audience tracks', () => {
  assert.equal(getDashboardTrackLabelKey('kids'), 'dashboard.trackPath.kids');
  assert.equal(getDashboardTrackLabelKey('teens'), 'dashboard.trackPath.teens');
  assert.equal(getDashboardTrackLabelKey('adults'), 'dashboard.trackPath.adults');
});
