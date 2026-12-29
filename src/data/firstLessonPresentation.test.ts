import assert from 'node:assert/strict';
import {test} from 'node:test';
import { LESSONS_12 } from './lessons12';
import { learnerLessonSubtitle, plainFirstLesson } from './firstLessonPresentation';
import { CURRICULUM_LESSON_SUMMARIES } from './curriculumIndex';
const original=LESSONS_12[0];
const jargon=/Actor Anchor|Action Vector|Domino Chain|Object Packaging|Launch Vector|\[to →\]/i;

test('localized first lesson presentation has simple visible copy, while preserving authored exercise and scene contracts',()=>{
 for(const locale of ['en','ru','es'] as const){
  const p=plainFirstLesson(original,locale);
  assert.equal(p.id,original.id);
  assert.equal(p.estimatedLevel,'A1');
  assert.equal(p.subtitle,learnerLessonSubtitle(original,locale));
  assert.equal(p.exercises.length,original.exercises.length);
  for(let i=0;i<p.exercises.length;i++){
   const x=p.exercises[i],old=original.exercises[i];
   assert.equal(x.id,old.id);assert.equal(x.stage,old.stage);assert.equal(x.type,old.type);
   assert.equal(x.correctAnswer,old.correctAnswer);assert.deepEqual(x.options,old.options);assert.deepEqual(x.acceptedAnswers,old.acceptedAnswers);assert.deepEqual(x.tokens,old.tokens);
   assert.equal(x.spokenSentence,old.spokenSentence);assert.equal(x.vectorFormula,old.vectorFormula);assert.equal(x.physicsCue,old.physicsCue);
   assert.deepEqual({...x.scene,caption:undefined},{...old.scene,caption:undefined});
   assert.doesNotMatch([x.prompt,x.hint,x.explanation,x.scene.caption].join(' '),jargon);
  }
  for(let i=0;i<p.exploreOptions.length;i++){
   const x=p.exploreOptions[i],old=original.exploreOptions[i];
   assert.equal(x.id,old.id);assert.equal(x.exampleSentence,old.exampleSentence);assert.equal(x.vectorFormula,old.vectorFormula);
   assert.deepEqual({...x.scene,caption:undefined},{...old.scene,caption:undefined});
   assert.doesNotMatch([x.label,x.explanation,x.scene.caption].join(' '),jargon);
  }
  assert.doesNotMatch([p.subtitle,p.understand.title,p.understand.explanation,p.understand.contrastA.note,p.understand.contrastB.note].join(' '),jargon);
  assert.equal(p.understand.vectorFormula,original.understand.vectorFormula);
 }
 assert.equal(learnerLessonSubtitle(original,'en'),'Watch the cat and build a simple English sentence.');
 assert.equal(learnerLessonSubtitle(original,'ru'),'Посмотри, что делает кот, и собери английское предложение.');
 assert.equal(learnerLessonSubtitle(original,'es'),'Mira qué hace el gato y construye una frase en inglés.');
 assert.equal(CURRICULUM_LESSON_SUMMARIES[0].subtitle,original.subtitle);
 assert.equal(CURRICULUM_LESSON_SUMMARIES[0].firstObjective,original.objectives[0]);
 assert.strictEqual(plainFirstLesson(LESSONS_12[1],'ru'),LESSONS_12[1]);
 assert.match(original.exploreOptions[0].vectorFormula!,jargon);
});
