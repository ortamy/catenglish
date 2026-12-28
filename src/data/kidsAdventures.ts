import type { CatAction, SceneId, SceneSpec, UserProgress } from '../types/learning.ts';

export interface KidsWord { id: string; word: string; scene: SceneSpec }
export interface KidsAdventure { id: string; title: [string,string,string]; words: [KidsWord,KidsWord,KidsWord] }
const word = (id: string, label: string, sceneId: SceneId, action: CatAction, description: string, extras: Partial<SceneSpec> = {}): KidsWord => ({
  id, word: label, scene: { sceneId, action, mood: action === 'sleep' ? 'sleepy' : 'happy', caption: label, accessibleText: description, ...extras },
});
export const KIDS_ADVENTURES: readonly KidsAdventure[] = [
  {id:'actions',title:['Action time','Что делает кот?','Hora de actuar'],words:[
    word('eat','eat','fish-meal','eatFish','The cat eats a fish.',{stageTheme:'kitchen'}),
    word('sleep','sleep','studio-neutral','sleep','The cat sleeps.'),
    word('jump','jump','studio-neutral','pounceSpring','The cat jumps.',{stageTheme:'garden'}),
  ]},
  {id:'places',title:['Hide and seek','Прятки','Escondite'],words:[
    word('in','in','box-place','sitInside','The cat sits inside a box.'),
    word('on','on','table-counter','sitOn','The cat sits on a table.'),
    word('under','under','sofa','hideUnder','The cat hides under the sofa.'),
  ]},
  {id:'motion',title:['Up and down','Вверх и вниз','Arriba y abajo'],words:[
    word('up','up','stairs','climbUp','The cat climbs up the steps.'),
    word('down','down','stairs','climbDown','The cat climbs down the steps.'),
    word('over','over','fence','jumpOver','The cat jumps over a fence.'),
  ]},
  {id:'box',title:['Box adventure','Приключение с коробкой','Aventura en la caja'],words:[
    word('into','into','box-place','jumpInto','The cat jumps into the box.'),
    word('out','out','box-place','jumpOutOf','The cat jumps out of the box.'),
    word('through','through','tunnel-path','moveThrough','The cat moves through a tunnel.'),
  ]},
  {id:'friends',title:['Friends','Друзья','Amigos'],words:[
    word('give','give','two-cats-exchange','giveObject','The white cat gives a gift to its friend.',{characterCount:2,propItem:'gift',highlight:'speaker'}),
    word('receive','receive','two-cats-exchange','receiveObject','The white cat receives a gift.',{characterCount:2,propItem:'gift',highlight:'speaker'}),
    word('brush','brush','two-cats-exchange','brushCat','The cat brushes its friend.',{characterCount:2,propItem:'brush'}),
  ]},
  {id:'senses',title:['Little detective','Маленький детектив','Pequeño detective'],words:[
    word('look','look','bird-perch','watchBird','The cat looks at a bird.',{showBird:true}),
    word('listen','listen','headphones-music','listenTo','The cat listens with headphones.',{showHeadphones:true}),
    word('find','find','toy-back','discover','The cat discovers a toy.',{showToyItem:true}),
  ]},
  {id:'positions',title:['Where is cat?','Где кот?','¿Dónde está el gato?'],words:[
    word('behind','behind','box-place','sitBehind','The cat sits behind the box.'),
    word('front','in front','box-place','sitInFront','The cat sits in front of the box.'),
    word('beside','beside','box-place','waitBeside','The cat stands beside the box.'),
  ]},
  {id:'things',title:['Cat’s things','Вещи кота','Cosas del gato'],words:[
    word('ball','ball','studio-neutral','idle','The cat is next to a ball.',{propItem:'ball'}),
    word('fish','fish','fish-meal','lookHungry','The cat looks at a fish.'),
    word('book','book','studio-neutral','idle','The cat is next to a book.',{propItem:'book'}),
  ]},
  {id:'travel',title:['Across the garden','Прогулка','Por el jardín'],words:[
    word('across','across','studio-neutral','moveAcross','The cat moves across the garden.',{stageTheme:'garden'}),
    word('past','past','doorway','movePast','The cat passes the doorway.'),
    word('off','off','table-counter','jumpOff','The cat jumps off the table.'),
  ]},
  {id:'review',title:['Cat’s big day','День кота','El gran día del gato'],words:[
    word('review-eat','eat','fish-meal','eatFish','The cat eats a fish.',{stageTheme:'kitchen'}),
    word('review-jump','jump','studio-neutral','pounceSpring','The cat jumps.',{stageTheme:'garden'}),
    word('review-sleep','sleep','studio-neutral','sleep','The cat sleeps.'),
  ]},
];
const ids = new Set(KIDS_ADVENTURES.map(a=>a.id));
export function mergeKidsAdventureIds(...lists: unknown[]): string[] {
  const valid = new Set(lists.flatMap(list => Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string' && ids.has(id)) : []));
  return KIDS_ADVENTURES.map(a=>a.id).filter(id=>valid.has(id));
}
export function recordKidsAdventure(progress: UserProgress, id: string): UserProgress {
  if (!ids.has(id) || mergeKidsAdventureIds(progress.kidsAdventureCompletedIds).includes(id)) return progress;
  return {...progress, kidsAdventureCompletedIds: mergeKidsAdventureIds(progress.kidsAdventureCompletedIds,[id])};
}
// Representative grounded frame for reduced-motion and WebGL fallback.
export function kidsPoseProgress(w: KidsWord): number {
  if (w.id==='off') return 0.85;
  if (w.id==='into') return 0.76;
  if (['jump','review-jump','over','out'].includes(w.id)) return 0.46;
  if (['eat','review-eat','find'].includes(w.id)) return 0.35;
  if (['up','down','across','past','through'].includes(w.id)) return 0.72;
  return 1;
}
export function kidsCamera(w: KidsWord): 'wide'|'right'|'front' {
  if (['into','out','over','off','on','up','down','jump','review-jump'].includes(w.id)) return 'wide';
  if (w.id==='behind') return 'right';
  return 'front';
}
export const kidsFrame = (id: string) => '/kids-frames/'+id+'.webp';
export function getKidsNext(completed: string[]) { return KIDS_ADVENTURES.find(a=>!completed.includes(a.id)) ?? KIDS_ADVENTURES[0]; }
export function kidsChoices(adventure: KidsAdventure, index: number) {
  const target = adventure.words[index % 3];
  return { target, choices: [0,1,2].map(i=>adventure.words[(i+index*2+1)%3]) };
}
