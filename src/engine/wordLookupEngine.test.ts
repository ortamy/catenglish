import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContextLookupResult,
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
