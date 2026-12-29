import type { UiLocale } from '../i18n/types.ts';
import type { ExerciseItem, Lesson, SceneSpec } from '../types/learning.ts';

type Copy = readonly [en:string,ru:string,es:string];
const firstId='build-a-sentence';
const pick=(copy:Copy,locale:UiLocale)=>copy[locale==='ru'?1:locale==='es'?2:0];
const subtitle:Copy=['Watch the cat and build a simple English sentence.','Посмотри, что делает кот, и собери английское предложение.','Mira qué hace el gato y construye una frase en inglés.'];
export function learnerLessonSubtitle(lesson: Pick<Lesson,'id'|'subtitle'>,locale:UiLocale):string {
  return lesson.id===firstId?pick(subtitle,locale):lesson.subtitle;
}
const explore:Record<string,{label:Copy;explanation:Copy}>={
 'eat-fish':{label:['Eats fish','Ест рыбу','Come pescado'],explanation:['Say who first, then what they do: The cat eats fish.','Сначала кто, потом что делает: The cat eats fish.','Primero quién, luego qué hace: The cat eats fish.']},
 'cat-sleeps':{label:['Sleeps','Спит','Duerme'],explanation:['The cat sleeps. The sentence is complete without another object.','The cat sleeps. Кот просто спит, больше ничего не нужно.','The cat sleeps. Basta decir quién y qué hace.']},
 'brush-shift':{label:['Brush the cat','Расчеши кота','Cepilla al gato'],explanation:['A brush is a thing. To brush means to use it.','A brush — щётка. To brush — расчёсывать.','A brush es un cepillo. To brush significa cepillar.']},
 'cat-jumps':{label:['Jumps','Прыгает','Salta'],explanation:['The cat jumps! Say who and what they do.','Кот прыгает! Назови кто и что делает.','¡El gato salta! Di quién y qué hace.']},
};
type ExerciseCopy={prompt:Copy;hint:Copy;explanation:Copy;caption:Copy};
const exerciseCopy:Record<string,ExerciseCopy>={
 'bs-choose-1':{
  prompt:['Which sentence matches the scene?','Какое предложение подходит к сцене?','¿Qué frase coincide con la escena?'],
  hint:['Look at who is eating.','Посмотри, кто ест.','Mira quién está comiendo.'],
  explanation:['The cat eats fish. Put the cat first, then eats, then fish.','The cat eats fish. Сначала кот, потом действие, потом рыба.','The cat eats fish. Primero el gato, luego eats y fish.'],
  caption:['Watch the cat.','Посмотри на кота.','Mira al gato.']},
 'bs-choose-brush':{
  prompt:['Choose the missing word. The brush is on the table.','Выбери пропущенное слово. Щётка на столе.','Elige la palabra que falta. El cepillo está en la mesa.'],
  hint:['Use a for one thing.','Для одного предмета используй a.','Usa a para una cosa.'],
  explanation:['A green brush is a thing. To brush means to use it.','A green brush — зелёная щётка. To brush — расчёсывать.','A green brush es un cepillo verde. To brush significa cepillar.'],
  caption:['Look at the table.','Посмотри на стол.','Mira la mesa.']},
 'bs-choose-2':{
  prompt:['Which scene matches “The cat sleeps.”?','Какая сцена подходит к “The cat sleeps.”?','¿Qué escena coincide con “The cat sleeps.”?'],
  hint:['Find the cat with closed eyes.','Найди кота с закрытыми глазами.','Busca al gato con los ojos cerrados.'],
  explanation:['The cat sleeps. No other thing is needed in the sentence.','The cat sleeps. Для этого предложения больше ничего не нужно.','The cat sleeps. La frase está completa sin otro objeto.'],
  caption:['Pick the matching scene.','Выбери подходящую сцену.','Elige la escena correcta.']},
 'bs-build-1':{
  prompt:['Put the words in order.','Собери предложение из слов.','Ordena las palabras.'],
  hint:['Who? Then what do they do?','Кто? Потом что делает?','¿Quién? Luego, ¿qué hace?'],
  explanation:['The cat eats fish. Great! You built an English sentence.','The cat eats fish. Отлично! Ты собрал английское предложение.','The cat eats fish. ¡Muy bien! Formaste una frase en inglés.'],
  caption:['Put the words in order.','Собери слова по порядку.','Ordena las palabras.']},
 'bs-apply-error':{
  prompt:['Fix the word order.','Исправь порядок слов.','Corrige el orden de las palabras.'],
  hint:['Start with The cat.','Начни с The cat.','Empieza con The cat.'],
  explanation:['The cat drinks milk. Say who first, then the action.','The cat drinks milk. Сначала кто, потом действие.','The cat drinks milk. Primero quién, luego la acción.'],
  caption:['Fix the sentence.','Исправь предложение.','Corrige la frase.']},
 'bs-apply-transfer':{
  prompt:['Choose the word that completes the sentence about the bird.','Выбери слово, которое завершает предложение о птице.','Elige la palabra que completa la frase del pájaro.'],
  hint:['What does a bird do in the morning?','Что делает птица утром?','¿Qué hace un pájaro por la mañana?'],
  explanation:['The small bird sings. Sings is enough; carries and opens need us to say what.','The small bird sings. Sings достаточно, а после carries и opens нужно сказать что.','The small bird sings. Sings basta; con carries u opens hay que decir qué.'],
  caption:['Look at the bird.','Посмотри на птицу.','Mira al pájaro.']},
 'bs-apply-typed':{
  prompt:['Complete “The cat ___.” (sleep / sleeps)','Дополни “The cat ___.” (sleep / sleeps)','Completa “The cat ___.” (sleep / sleeps)'],
  hint:['One cat: add -s to sleep.','Один кот: добавь -s к sleep.','Un gato: añade -s a sleep.'],
  explanation:['The cat sleeps. With one cat, use sleeps.','The cat sleeps. Когда кот один, пишем sleeps.','The cat sleeps. Con un solo gato, usa sleeps.'],
  caption:['Type the missing word.','Введи пропущенное слово.','Escribe la palabra que falta.']},
};
const feedback:Record<string,Copy>={
 'Fish eats the cat.':['That would mean the fish eats the cat! Look at the bowl.','Тогда рыба ест кота! Посмотри на миску.','¡Eso diría que el pez se come al gato! Mira el cuenco.'],
 'Eats the cat fish.':['Start with The cat.','Начни с The cat.','Empieza con The cat.'],
};
const contrastNotes:Record<string,Copy>={
 'The cat eats fish.':['The cat is eating the fish.','Кот ест рыбу.','El gato come el pescado.'],
 'Fish eats the cat.':feedback['Fish eats the cat.'],
 a:['A brush is one thing.','A brush — один предмет.','A brush es una cosa.'],
 to:['To brush is an action, not a thing.','To brush — действие, не предмет.','To brush es una acción, no una cosa.'],
 into:['Into means moving inside something.','Into означает движение внутрь.','Into indica movimiento hacia dentro.'],
};
const sceneCaption=(scene:SceneSpec,caption:string):SceneSpec=>({...scene,caption});

/** Only a presentation projection for lesson 1. Original IDs, English answers,
 * scene geometry/action, scoring, physics cues and teacher formulas stay intact. */
export function plainFirstLesson(lesson:Lesson,locale:UiLocale):Lesson{
 if(lesson.id!==firstId)return lesson;
 const rule:Copy=['Say who first, then what they do. “The cat sleeps” is complete. “The cat eats fish” adds what the cat eats. A brush is a thing; to brush is an action.','Сначала назови кто, потом что делает. “The cat sleeps” — готовое предложение. “The cat eats fish” добавляет что ест кот. A brush — предмет, to brush — действие.','Primero di quién, luego qué hace. “The cat sleeps” es una frase completa. “The cat eats fish” añade qué come. A brush es un objeto; to brush es una acción.'];
 const a=lesson.understand.contrastA,b=lesson.understand.contrastB;
 const explanations=(item:ExerciseItem):ExerciseItem=>{
  const copy=exerciseCopy[item.id];if(!copy)return item;
  const mappedContrast=item.contrastScenes?Object.fromEntries(Object.entries(item.contrastScenes).map(([key,v])=>{
    const n=contrastNotes[key];
    return [key,n?{...v,note:pick(n,locale),ruNote:pick(n,'ru'),scene:sceneCaption(v.scene,key)}:v];
  })):undefined;
  const mappedFeedback=item.contrastFeedback?Object.fromEntries(Object.entries(item.contrastFeedback).map(([key,v])=>[key,feedback[key]?pick(feedback[key],locale):v])):undefined;
  return {...item,prompt:pick(copy.prompt,locale),hint:pick(copy.hint,locale),
    ruHint:pick(copy.hint,'ru'),ruPromptHint:pick(copy.prompt,'ru'),
    explanation:pick(copy.explanation,locale),ruExplanation:pick(copy.explanation,'ru'),
    scene:sceneCaption(item.scene,pick(copy.caption,locale)),
    ...(mappedContrast?{contrastScenes:mappedContrast}:{}),...(mappedFeedback?{contrastFeedback:mappedFeedback}:{})};
 };
 return {...lesson,subtitle:learnerLessonSubtitle(lesson,locale),
  trackNotes:{
   kids:pick(['Who? What do they do?','Кто? Что делает?','¿Quién? ¿Qué hace?'],locale),
   teens:pick(['Say who, then the action.','Скажи кто, потом действие.','Di quién y luego la acción.'],locale),
   adults:pick(['In a simple English sentence, start with the subject, then the verb.','В простом английском предложении сначала подлежащее, потом глагол.','En una frase sencilla en inglés, empieza por el sujeto y después el verbo.'],locale),
  },
  exploreOptions:lesson.exploreOptions.map(item=>{
   const v=explore[item.id];return v?{...item,label:pick(v.label,locale),explanation:pick(v.explanation,locale),ruExplanation:pick(v.explanation,'ru'),scene:sceneCaption(item.scene,item.exampleSentence)}:item;
  }),
  understand:{...lesson.understand,title:pick(['Who does what?','Кто что делает?','¿Quién hace qué?'],locale),explanation:pick(rule,locale),ruExplanation:pick(rule,'ru'),
   contrastA:{...a,label:pick(['The cat eats fish','Кот ест рыбу','El gato come pescado'],locale),note:pick(['The sentence tells us what the cat eats.','Предложение говорит, что ест кот.','La frase dice qué come el gato.'],locale),scene:sceneCaption(a.scene,'The cat eats fish.')},
   contrastB:{...b,label:pick(['The cat sleeps','Кот спит','El gato duerme'],locale),note:pick(['Who and what they do is enough here.','Здесь достаточно сказать кто и что делает.','Aquí basta decir quién y qué hace.'],locale),scene:sceneCaption(b.scene,'The cat sleeps.')}},
  exercises:lesson.exercises.map(explanations),
 };
}
export function firstLessonBuilderTip(locale:UiLocale):string {
 return pick(['Say who first, then what they do.','Сначала кто, потом что делает.','Primero quién, luego qué hace.'],locale);
}
