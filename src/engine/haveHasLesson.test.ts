import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { resolveExerciseContrastPair } from './contrastSceneResolver';
import { lookupWord } from './wordLookupEngine';

test('A1 Possession Zone (have-got-possession) covers 5 scene roles, Origin & Lore, and 5-step exercises', () => {
  const lesson = CURRICULUM_LESSONS.find((l) => l.id === 'have-got-possession');
  assert.ok(lesson, 'Expected lesson have-got-possession in curriculum');
  assert.equal(lesson.levelLabel, 'A1 · Possession Zone');

  // Stage 1: Explore covers I, you, he-she-it, we, they with distinct roleCue & valid highlight cues
  const pronounKeys = lesson.exploreOptions.map((o) => o.roleCue?.pronounKey);
  assert.deepEqual(pronounKeys, ['I', 'you', 'he-she-it', 'we', 'they']);

  const heSheItOpt = lesson.exploreOptions.find((o) => o.roleCue?.pronounKey === 'he-she-it');
  assert.ok(heSheItOpt);
  assert.equal(heSheItOpt.roleCue?.verbForm, 'has (got)');
  assert.equal(heSheItOpt.scene.highlight, 'friend-cat');
  assert.equal(heSheItOpt.scene.characterCount, 2);

  const theyOpt = lesson.exploreOptions.find((o) => o.roleCue?.pronounKey === 'they');
  assert.ok(theyOpt);
  assert.equal(theyOpt.roleCue?.verbForm, 'have (got)');
  assert.equal(theyOpt.scene.characterCount, 3);
  assert.equal(theyOpt.scene.highlight, 'friend-cat');

  // Stage 2: Origin & Lore drawer explains theater persona and historical -s survival honestly
  const lore = lesson.understand.originLore;
  assert.ok(lore, 'Expected originLore on understand block');
  assert.ok(lore.sections.length >= 2);
  const fullLoreText = lore.sections.map((s) => `${s.heading} ${s.body}`).join(' ').toLowerCase();
  assert.ok(fullLoreText.includes('persona') || fullLoreText.includes('theater'));
  assert.ok(fullLoreText.includes('hath') || fullLoreText.includes('dropped'));
  assert.ok(lore.takeaway.length > 10);

  // Stages 3-5: Choose, Build, Apply all present
  const chooseExercises = lesson.exercises.filter((e) => e.stage === 'choose');
  const buildExercises = lesson.exercises.filter((e) => e.stage === 'build');
  const applyExercises = lesson.exercises.filter((e) => e.stage === 'apply');
  assert.ok(chooseExercises.length >= 2, 'Expected Choose stage exercises');
  assert.ok(buildExercises.length >= 2, 'Expected Build stage exercises including sentence-builder');
  assert.ok(applyExercises.length >= 2, 'Expected Apply stage exercises');
  assert.ok(buildExercises.some((e) => e.type === 'sentence-builder'));

  // Contrast pair resolution works cleanly for choose item
  const pair = resolveExerciseContrastPair(chooseExercises[0], 'have', 'wrong');
  assert.ok(pair);
  assert.equal(pair.correctSide.scene.highlight, 'friend-cat');
  assert.equal(pair.incorrectSide.scene.characterCount, 3);
});

test('Words in have-got-possession sentences and prompts resolve cleanly via lookupWord', () => {
  const lesson = CURRICULUM_LESSONS.find((l) => l.id === 'have-got-possession');
  assert.ok(lesson);

  const texts: string[] = [
    ...lesson.exploreOptions.map((o) => o.exampleSentence),
    lesson.understand.contrastA.example,
    lesson.understand.contrastB.example,
    ...lesson.exercises.map((e) => e.spokenSentence),
  ];

  const missing: string[] = [];
  for (const text of texts) {
    const words = text.split(/[^A-Za-z’']+/).filter(Boolean);
    for (const raw of words) {
      const clean = raw.replace(/[’']/g, "'");
      if (clean.toLowerCase() === 'leo') continue; // Proper cat name
      if (!lookupWord(clean)) {
        missing.push(clean);
      }
    }
  }
  assert.deepEqual(missing, [], `Expected all lesson example words in dictionary, missing: ${missing.join(', ')}`);
});
