import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADVENTURE_EASE_EXIT,
  ADVENTURE_EASE_SPRING,
  ADVENTURE_MOTION,
  ADVENTURE_MODAL_PANEL_PRESET,
  getAdventureChipStaggerProps,
} from './adventureMotion.ts';

const ROOT = process.cwd();

test('ADVENTURE_MOTION specifies exact spring, exit, chip stagger, tap, and shudder contracts', () => {
  assert.equal(ADVENTURE_MOTION.modalEnter.durationMs, 240);
  assert.deepEqual([...ADVENTURE_EASE_SPRING], [0.22, 1.32, 0.36, 1]);
  assert.equal(ADVENTURE_MOTION.modalEnter.yFrom, 18);
  assert.equal(ADVENTURE_MOTION.modalEnter.scaleFrom, 0.94);

  assert.equal(ADVENTURE_MOTION.modalExit.durationMs, 140);
  assert.deepEqual([...ADVENTURE_EASE_EXIT], [0.4, 0, 1, 1]);

  assert.equal(ADVENTURE_MOTION.chipStagger.stepMs, 35);
  assert.equal(ADVENTURE_MOTION.pressSpring.activeScale, 0.965);
  assert.equal(ADVENTURE_MOTION.pressSpring.durationMs, 80);
  assert.equal(ADVENTURE_MOTION.wrongShudder.durationMs, 220);

  assert.equal(ADVENTURE_MODAL_PANEL_PRESET.initial.y, 18);
  assert.equal(ADVENTURE_MODAL_PANEL_PRESET.initial.scale, 0.94);

  const chip2 = getAdventureChipStaggerProps(2, false);
  assert.equal(chip2.transition.delay, 0.07);
  const chipReduced = getAdventureChipStaggerProps(2, true);
  assert.equal(chipReduced.initial.y, 0);
});

test('Meowland kinetic UI components wrap modals in AnimatePresence and animate numeric deltas & hull damage', () => {
  const seaModal = fs.readFileSync(path.join(ROOT, 'src/components/OpenSeaEventModal.tsx'), 'utf8');
  assert.ok(seaModal.includes('ADVENTURE_MODAL_PANEL_PRESET'));
  assert.ok(seaModal.includes('<AnimatePresence>'));
  assert.ok(seaModal.includes('NumberTicker'));
  assert.ok(seaModal.includes('ADVENTURE_WRONG_SHUDDER_TRANSITION'));
  assert.ok(seaModal.includes('restoreModalTriggerFocus'));
  assert.ok(seaModal.includes('hullDamagedFlash'));

  const trialModal = fs.readFileSync(path.join(ROOT, 'src/components/MeowlandTrialModal.tsx'), 'utf8');
  assert.ok(trialModal.includes('ADVENTURE_MODAL_PANEL_PRESET'));
  assert.ok(trialModal.includes('<AnimatePresence>'));
  assert.ok(trialModal.includes('NumberTicker'));
  assert.ok(trialModal.includes('ADVENTURE_WRONG_SHUDDER_TRANSITION'));
  assert.ok(trialModal.includes('restoreModalTriggerFocus'));

  const hud = fs.readFileSync(path.join(ROOT, 'src/components/OpenSeaHUD.tsx'), 'utf8');
  assert.ok(hud.includes('ADVENTURE_HUD_BADGE_PRESET'));
  assert.ok(hud.includes('<AnimatePresence>'));
  assert.ok(hud.includes('NumberTicker'));
  assert.ok(hud.includes('open-sea-hull-damage-vignette'));

  const townView = fs.readFileSync(path.join(ROOT, 'src/components/CatTownView.tsx'), 'utf8');
  assert.ok(townView.includes('soundEnabled={progress.soundEnabled}'));
  assert.ok(townView.includes('<OpenSeaEventModal') && townView.includes('event={activeSeaEvent}'));

  const ticker = fs.readFileSync(path.join(ROOT, 'src/components/NumberTicker.tsx'), 'utf8');
  assert.ok(ticker.includes('flashOnIncrease'));
  assert.ok(ticker.includes('data-delta-flash'));
});
