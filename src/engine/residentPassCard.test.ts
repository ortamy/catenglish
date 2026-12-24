import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { isMeowlandPassCardEnabled } from '../config/featureFlags.ts';
import {
  buildDefaultCanvasStrings,
  buildNeutralResidentPassCode,
  buildPassCardCaption,
  resolveCatCardThemePalette,
  sanitizeCardLearnerName,
  sanitizeCardPublicUrl,
} from './catCardPassEngine.ts';
import {
  clearRecordedProductEvents,
  getRecordedProductEvents,
  trackProductEvent,
} from './productAnalytics.ts';

const WORKSPACE_ROOT = process.cwd();

test('VITE_MEOWLAND_PASS_CARD flag defaults on and supports clean rollback off', () => {
  assert.equal(isMeowlandPassCardEnabled(undefined), true);
  assert.equal(isMeowlandPassCardEnabled('true'), true);
  assert.equal(isMeowlandPassCardEnabled('1'), true);
  assert.equal(isMeowlandPassCardEnabled('false'), false);
  assert.equal(isMeowlandPassCardEnabled('OFF'), false);
  assert.equal(isMeowlandPassCardEnabled('0'), false);
  assert.equal(isMeowlandPassCardEnabled('disabled'), false);
});

test('Resident Pass generates neutral non-sequential code and strips all PII from name & URL', () => {
  const code = buildNeutralResidentPassCode({
    track: 'adults',
    personaId: 'pink-teacher',
    level: 7,
  });
  assert.equal(code, 'ML-AD-PNK-L07');
  assert.equal(
    buildNeutralResidentPassCode({ track: 'kids', personaId: 'classic', level: 2 }),
    'ML-KD-CLS-L02'
  );

  // Rejects email addresses cleanly
  assert.equal(sanitizeCardLearnerName('alice@example.com'), 'Catenglish Scholar');
  assert.equal(sanitizeCardLearnerName('Milo The Cat'), 'Milo The Cat');

  // Kids track hides all external/referral URLs completely
  assert.equal(
    sanitizeCardPublicUrl('https://catenglish.example/?ref=CAT-123&gift=1', {
      variant: 'share',
      isKidsRestricted: true,
    }),
    ''
  );
  assert.equal(
    sanitizeCardPublicUrl('https://catenglish.example/?ref=CAT-123&gift=1', {
      variant: 'pass',
      isKidsRestricted: true,
    }),
    ''
  );

  // Pass variant strips referral/PII parameters while keeping clean origin
  assert.equal(
    sanitizeCardPublicUrl(
      'https://catenglish.example/?ref=CAT-123&playerId=p1&email=a@b.c&sessionId=s9',
      {
        variant: 'pass',
        isKidsRestricted: false,
      }
    ),
    'https://catenglish.example'
  );

  // Share variant preserves gift invite URL on non-kids track
  assert.equal(
    sanitizeCardPublicUrl('https://catenglish.example/?ref=CAT-123&gift=1', {
      variant: 'share',
      isKidsRestricted: false,
    }),
    'https://catenglish.example/?ref=CAT-123&gift=1'
  );
});

test('Resident Pass supports light/dark canvas palettes and localized EN/RU/ES captions without external links on kids track', () => {
  const light = resolveCatCardThemePalette('light');
  const dark = resolveCatCardThemePalette('dark');
  assert.equal(light.cardFill, '#ffffff');
  assert.equal(dark.cardFill, '#161e24');
  assert.notEqual(light.titleText, dark.titleText);

  const defaults = buildDefaultCanvasStrings({
    personaName: 'Classic Cat',
    level: 4,
    levelTitle: 'Explorer',
    streakDays: 5,
    equippedNames: ['Beret'],
    beaconsLit: 2,
    shareUrl: 'https://catenglish.example',
    residentCode: 'ML-AD-CLS-L04',
  });
  assert.equal(defaults.passStudioBadge, 'MEOWLAND · RESIDENT PASS');
  assert.equal(defaults.residentCodeFooter, 'Resident ID: ML-AD-CLS-L04');

  const enCaption = buildPassCardCaption({
    personaName: 'Classic Cat',
    level: 4,
    streakDays: 5,
    xp: 220,
    equippedCount: 1,
    beaconsLit: 2,
    residentCode: 'ML-AD-CLS-L04',
    shareUrl: 'https://catenglish.example',
    hideExternalLinks: false,
    locale: 'en',
  });
  assert.ok(enCaption.includes('ML-AD-CLS-L04'));
  assert.ok(enCaption.includes('https://catenglish.example'));

  const ruKidsCaption = buildPassCardCaption({
    personaName: 'Classic Cat',
    level: 4,
    streakDays: 5,
    xp: 220,
    equippedCount: 1,
    residentCode: 'ML-KD-CLS-L04',
    shareUrl: 'https://catenglish.example',
    hideExternalLinks: true,
    locale: 'ru',
  });
  assert.ok(ruKidsCaption.includes('Пропуск') || ruKidsCaption.includes('пропуск'));
  assert.equal(ruKidsCaption.includes('https://'), false);

  const esCaption = buildPassCardCaption({
    personaName: 'Classic Cat',
    level: 4,
    streakDays: 5,
    xp: 220,
    equippedCount: 1,
    residentCode: 'ML-TN-CLS-L04',
    shareUrl: 'https://catenglish.example',
    hideExternalLinks: false,
    locale: 'es',
  });
  assert.ok(esCaption.includes('Pase') || esCaption.includes('pase'));
});

test('resident_pass_viewed and resident_pass_shared record cleanly with zero PII', () => {
  clearRecordedProductEvents();
  trackProductEvent('resident_pass_viewed', { surface: 'profile', variant: 'pass' });
  trackProductEvent('resident_pass_shared', {
    surface: 'profile',
    variant: 'pass',
    channel: 'web-share-file',
  });

  const events = getRecordedProductEvents();
  assert.deepEqual(
    events.map((e) => e.name),
    ['resident_pass_viewed', 'resident_pass_shared']
  );
  for (const event of events) {
    const serialized = JSON.stringify(event);
    assert.equal(serialized.includes('email'), false);
    assert.equal(serialized.includes('playerId'), false);
    assert.equal(serialized.includes('referralCode'), false);
  }
  clearRecordedProductEvents();
});

test('ShareCatCardPanel and ProfileView wire pass variant, 1200x630 canvas, Web Share API, and zero extra WebGL stages', () => {
  const shareCardSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/ShareCatCardPanel.tsx'),
    'utf8'
  );
  const profileSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/ProfileView.tsx'),
    'utf8'
  );

  assert.ok(shareCardSrc.includes('canvas.width = 1200'));
  assert.ok(shareCardSrc.includes('canvas.height = 630'));
  assert.ok(shareCardSrc.includes('navigator.share'));
  assert.ok(shareCardSrc.includes('navigator.canShare'));
  assert.ok(shareCardSrc.includes('share-card-native-share-btn'));
  assert.ok(shareCardSrc.includes('meowland-resident-pass-card'));
  assert.ok(shareCardSrc.includes('isKidsRestrictedTrack'));
  assert.equal(shareCardSrc.includes('new THREE.WebGLRenderer'), false);
  assert.equal(shareCardSrc.includes('ProfileCatAvatar3D'), false);

  assert.ok(profileSrc.includes('isMeowlandPassCardEnabled'));
  assert.ok(profileSrc.includes('variant="pass"'));
  assert.ok(profileSrc.includes('resident_pass_viewed'));
  assert.ok(profileSrc.includes('resident_pass_shared'));
  assert.equal(profileSrc.includes('referralCode'), false);
});
