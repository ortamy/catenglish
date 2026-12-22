import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContextLookupResult,
  describeWordMorphology,
  lookupWord,
  normalizeLookupToken,
  tokenizeSentenceForLookup,
} from './wordLookupEngine';

test('normalizeLookupToken strips punctuation and diacritics', () => {
  assert.equal(normalizeLookupToken('Café!'), 'cafe');
  assert.equal(normalizeLookupToken('"bench,"'), 'bench');
});

test('lookupWord resolves verbs, prepositions, props, and inflected forms', () => {
  const behind = lookupWord('behind');
  assert.ok(behind);
  assert.equal(behind.partOfSpeech, 'preposition');
  assert.equal(behind.level, 'A1');
  assert.ok(behind.physicsTip);

  const jumping = lookupWord('jumping!');
  assert.ok(jumping);
  assert.equal(jumping.word, 'jump');

  const benches = lookupWord('benches');
  assert.ok(benches);
  assert.equal(benches.word, 'bench');

  const cafe = lookupWord('café');
  assert.ok(cafe);
  assert.equal(cafe.word, 'café');

  const figured = lookupWord('figured');
  assert.ok(figured);
  assert.equal(figured.lemma, 'figure');

  const running = lookupWord('running');
  assert.ok(running);
  assert.equal(running.lemma, 'run');

  const days = lookupWord('days');
  assert.ok(days);
  assert.equal(days.lemma, 'day');

  assert.equal(lookupWord('12345'), null);
});

test('tokenizeSentenceForLookup detects inflected phrasal verbs and multi-word expressions', () => {
  const sentence = 'Leo figured out the clue and got over it next to the sofa.';
  const segments = tokenizeSentenceForLookup(sentence);
  const clickableEntries = segments
    .filter((s) => s.entry !== null)
    .map((s) => ({ surface: s.matchedSurface, lemma: s.entry!.lemma, pos: s.entry!.partOfSpeech }));

  assert.ok(
    clickableEntries.some(
      (x) => x.surface === 'figured out' && x.lemma === 'figure out' && x.pos === 'phrasal verb'
    ),
    'should detect inflected "figured out" as phrase "figure out"'
  );
  assert.ok(
    clickableEntries.some(
      (x) => x.surface === 'got over' && x.lemma === 'get over' && x.pos === 'phrasal verb'
    ),
    'should detect inflected "got over" as phrase "get over"'
  );
  assert.ok(
    clickableEntries.some((x) => x.surface === 'next to' && x.lemma === 'next to'),
    'should detect "next to" as single preposition phrase'
  );
});

test('buildContextLookupResult provides kids vs standard explanations and Russian context highlights', () => {
  const sentence = 'The cat looks unhappy beside its empty bowl.';
  const sentenceRu = 'Кот выглядит несчастным рядом со своей пустой миской.';
  const segments = tokenizeSentenceForLookup(sentence);
  const unhappySeg = segments.find((s) => s.matchedSurface.toLowerCase() === 'unhappy');
  assert.ok(unhappySeg && unhappySeg.entry);

  const kidsResult = buildContextLookupResult(sentence, unhappySeg, {
    track: 'kids',
    sentenceRu,
  });
  const teensResult = buildContextLookupResult(sentence, unhappySeg, {
    track: 'teens',
    sentenceRu,
  });

  assert.ok(kidsResult && teensResult);
  assert.equal(kidsResult.isSynthesizedRu, false);
  assert.equal(kidsResult.sentenceRu, sentenceRu);
  assert.ok(kidsResult.matchedRuHighlights.some((h) => h.toLowerCase().includes('несчаст')));
  assert.notEqual(kidsResult.explanation, teensResult.explanation);

  // Also test synthesized context fallback when explicit sentenceRu is omitted
  const synth = buildContextLookupResult(sentence, unhappySeg, { track: 'kids' });
  assert.ok(synth);
  assert.equal(synth.isSynthesizedRu, true);
  assert.ok(synth.sentenceRu.length > 5);
  assert.ok(synth.matchedRuHighlights.length >= 1);
});

test('handles "The cat jumps.", separable phrasal verbs, verb cluster words, and morphology hints', () => {
  const simpleSegs = tokenizeSentenceForLookup('The cat jumps.');
  const theSeg = simpleSegs.find((s) => s.matchedSurface === 'The');
  const catSeg = simpleSegs.find((s) => s.matchedSurface === 'cat');
  const jumpsSeg = simpleSegs.find((s) => s.matchedSurface === 'jumps');
  assert.ok(theSeg?.entry && catSeg?.entry && jumpsSeg?.entry);
  assert.equal(theSeg.entry.lemma, 'the');
  assert.ok(theSeg.entry.ruTranslation.toLowerCase().includes('артикль'));

  const theCtx = buildContextLookupResult('The cat jumps.', theSeg, { track: 'teens' });
  assert.ok(theCtx);
  assert.equal(theCtx.sentenceRu, 'Кот прыгает.');
  assert.deepEqual(theCtx.matchedRuHighlights, []);

  const jumpsMorph = describeWordMorphology('jumps', jumpsSeg.entry);
  assert.equal(jumpsMorph.isInflected, true);
  assert.equal(jumpsMorph.baseLemma, 'jump');

  // Separable & contiguous phrasal verbs
  const sepSegs = tokenizeSentenceForLookup('She looked it up quickly.');
  assert.ok(
    sepSegs.some((s) => s.matchedSurface === 'looked it up' && s.entry?.lemma === 'look up'),
    'should detect separable phrasal verb "looked it up" as "look up"'
  );
  assert.ok(lookupWord('look it up')?.lemma === 'look up');
  assert.ok(lookupWord('looks at')?.lemma === 'look at');

  const lookAtSegs = tokenizeSentenceForLookup('He looks at the bird.');
  assert.ok(
    lookAtSegs.some((s) => s.matchedSurface === 'looks at' && s.entry?.lemma === 'look at'),
    'should detect inflected "looks at" as phrase "look at"'
  );

  // Core verb cluster & curriculum gaps closed
  for (const w of ['see', 'watch', 'hear', 'listen', 'walk', 'pace', 'sneak', 'eavesdrop', 'stared', 'glanced', 'children']) {
    assert.ok(lookupWord(w), `expected lookupWord("${w}") to resolve`);
  }
  assert.equal(lookupWord('children')?.lemma, 'child');
});
