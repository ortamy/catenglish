import { SceneSpec } from '../types/learning';
import { shuffleDeterministically } from './progressEngine';

export interface SpatialQuizQuestion {
  id: string;
  targetPreposition: string;
  landmarkLabel: string;
  promptTemplate: string;
  completedSentence: string;
  options: string[];
  physicsCue: string;
  ruPhysicsCue: string;
  vectorFormula: string;
  contrastTip: string;
  relatedLessonId: string;
  scene: SceneSpec;
}

export const SPATIAL_QUIZ_BANK: SpatialQuizQuestion[] = [
  {
    id: 'sq-in-box',
    targetPreposition: 'in',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is ___ the mint box.',
    completedSentence: 'The cat is in the mint box.',
    options: ['in', 'on', 'under', 'behind'],
    physicsCue:
      'Four vertical cardboard walls wrap around the cat inside a 3D enclosed volume.',
    ruPhysicsCue:
      'Четыре вертикальные стенки окружают кота внутри замкнутого 3D-объёма.',
    vectorFormula: '[ 3D Box Walls: Cat ] = IN',
    contrastTip: 'ON rests on an open flat plane; IN sits enclosed inside 3D walls.',
    relatedLessonId: 'in-on-at',
    scene: {
      sceneId: 'box-place',
      action: 'sitInside',
      mood: 'curious',
      stageTheme: 'library',
      accessibleText: 'The cat sits enclosed inside the four walls of the mint box.',
      caption: 'Spatial Quiz · Inspect enclosure walls',
    },
  },
  {
    id: 'sq-on-counter',
    targetPreposition: 'on',
    landmarkLabel: 'Mint Counter',
    promptTemplate: 'The cat is sitting ___ the mint counter.',
    completedSentence: 'The cat is sitting on the mint counter.',
    options: ['on', 'under', 'in', 'next to'],
    physicsCue:
      'Gravity presses the cat onto an open flat 2D tabletop plane with zero surrounding walls.',
    ruPhysicsCue:
      'Кот опирается прямо на открытую плоскую 2D-поверхность стойки без стенок вокруг.',
    vectorFormula: '[Cat] ┴ [2D Flat Top Plane] = ON',
    contrastTip: 'UNDER hides beneath the legs; ON rests flush atop the surface plane.',
    relatedLessonId: 'in-on-at',
    scene: {
      sceneId: 'table-counter',
      action: 'sitOn',
      mood: 'happy',
      stageTheme: 'kitchen',
      accessibleText: 'The cat rests directly on top of the flat mint counter surface.',
      caption: 'Spatial Quiz · Inspect surface contact',
    },
  },
  {
    id: 'sq-under-table',
    targetPreposition: 'under',
    landmarkLabel: 'Mint Counter',
    promptTemplate: 'The cat is hiding ___ the mint table.',
    completedSentence: 'The cat is hiding under the mint table.',
    options: ['under', 'on', 'above', 'behind'],
    physicsCue:
      'The solid tabletop forms a ceiling directly overhead while the cat crouches beneath it.',
    ruPhysicsCue:
      'Столешница образует крышу прямо над головой, а кот прячется строго снизу.',
    vectorFormula: '[Tabletop Ceiling] / ↓ [Cat UNDER]',
    contrastTip: 'ON touches the upper surface; UNDER shelters directly below it.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'table-counter',
      action: 'hideUnder',
      mood: 'curious',
      stageTheme: 'kitchen',
      accessibleText: 'The cat crouches underneath the mint table between its four legs.',
      caption: 'Spatial Quiz · Inspect clearance below ceiling',
    },
  },
  {
    id: 'sq-under-sofa',
    targetPreposition: 'under',
    landmarkLabel: 'Mint Sofa',
    promptTemplate: 'The cat is hiding ___ the mint sofa.',
    completedSentence: 'The cat is hiding under the mint sofa.',
    options: ['under', 'on', 'in front of', 'above'],
    physicsCue:
      'The cat slips into the low vertical gap beneath the sofa cushions and above the floor.',
    ruPhysicsCue:
      'Кот пригнулся в низком зазоре строго под основанием мятного дивана.',
    vectorFormula: '[Sofa Base] / ↓ [Cat UNDER]',
    contrastTip: 'BEHIND hides past the backrest; UNDER tucks directly beneath the frame.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'sofa',
      action: 'hideUnder',
      mood: 'curious',
      stageTheme: 'library',
      accessibleText: 'The cat hides low underneath the mint sofa.',
      caption: 'Spatial Quiz · Inspect underside clearance',
    },
  },
  {
    id: 'sq-above-box',
    targetPreposition: 'above',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is floating ___ the mint box.',
    completedSentence: 'The cat is floating above the mint box.',
    options: ['above', 'under', 'in', 'next to'],
    physicsCue:
      'Empty air separates the hovering cat vertically higher than the box with zero surface touch.',
    ruPhysicsCue:
      'Между парящим котом и коробкой есть пустой зазор воздуха — это выше без касания.',
    vectorFormula: '[Cat] ↑ (Air Gap) ↑ [Mint Box] = ABOVE',
    contrastTip: 'ON requires direct surface touch; ABOVE floats higher with an air gap.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'box-place',
      action: 'hoverAbove',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'The cat floats in mid-air clearly above the open mint box.',
      caption: 'Spatial Quiz · Inspect vertical air gap',
    },
  },
  {
    id: 'sq-next-to-box',
    targetPreposition: 'next to',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is waiting ___ the mint box.',
    completedSentence: 'The cat is waiting next to the mint box.',
    options: ['next to', 'in', 'above', 'under'],
    physicsCue:
      'Both cat and box rest side-by-side on the same floor plane separated by a short horizontal gap.',
    ruPhysicsCue:
      'Кот и коробка стоят рядом на одном уровне пола с небольшим боковым зазором.',
    vectorFormula: '[Cat] ◀──(Side Gap)──▶ [Mint Box] = NEXT TO',
    contrastTip: 'IN encloses inside walls; NEXT TO parks alongside the outer wall.',
    relatedLessonId: 'in-front-behind-between',
    scene: {
      sceneId: 'box-place',
      action: 'waitBeside',
      mood: 'idle',
      stageTheme: 'library',
      accessibleText: 'The cat sits calmly beside the left wall of the mint box.',
      caption: 'Spatial Quiz · Inspect side-by-side floor position',
    },
  },
  {
    id: 'sq-behind-box',
    targetPreposition: 'behind',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is hiding ___ the mint box.',
    completedSentence: 'The cat is hiding behind the mint box.',
    options: ['behind', 'in front of', 'on', 'in'],
    physicsCue:
      'The mint box blocks the front sightline — the cat sits farther back on the rear Z-axis.',
    ruPhysicsCue:
      'Коробка перекрывает передний обзор — кот сидит дальше по оси глубины за ней.',
    vectorFormula: '[Viewer] ──▶ [Box] ──▶ [Cat BEHIND]',
    contrastTip: 'IN FRONT OF faces the viewer first; BEHIND sits shielded past the box.',
    relatedLessonId: 'in-front-behind-between',
    scene: {
      sceneId: 'box-place',
      action: 'sitBehind',
      mood: 'curious',
      stageTheme: 'library',
      accessibleText: 'The cat sits behind the mint box, peeking over the rear rim.',
      caption: 'Spatial Quiz · Inspect front-to-back depth',
    },
  },
  {
    id: 'sq-in-front-box',
    targetPreposition: 'in front of',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is sitting ___ the mint box.',
    completedSentence: 'The cat is sitting in front of the mint box.',
    options: ['in front of', 'behind', 'in', 'under'],
    physicsCue:
      'The cat occupies the foreground coordinate between the camera and the front box face.',
    ruPhysicsCue:
      'Кот находится на переднем плане — между зрителем и лицевой стенкой коробки.',
    vectorFormula: '[Viewer] ──▶ [Cat IN FRONT] ──▶ [Box]',
    contrastTip: 'BEHIND hides past the rear wall; IN FRONT OF stands clearly ahead of the box.',
    relatedLessonId: 'in-front-behind-between',
    scene: {
      sceneId: 'box-place',
      action: 'sitInFront',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'The cat sits on the floor directly in front of the mint box.',
      caption: 'Spatial Quiz · Inspect foreground depth',
    },
  },
  {
    id: 'sq-between-cats',
    targetPreposition: 'between',
    landmarkLabel: 'Two Friends',
    promptTemplate: 'The white cat is sitting ___ its two friends.',
    completedSentence: 'The white cat is sitting between its two friends.',
    options: ['between', 'behind', 'under', 'above'],
    physicsCue:
      'Two flanking anchors frame left and right while the highlighted white cat occupies the midpoint.',
    ruPhysicsCue:
      'Два друга ограничивают слева и справа, а белый кот занимает центральную точку между ними.',
    vectorFormula: '[Ginger Cat] ◀── [White Cat BETWEEN] ──▶ [Gray Cat]',
    contrastTip: 'NEXT TO pairs beside one object; BETWEEN centers cleanly between two anchors.',
    relatedLessonId: 'in-front-behind-between',
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'sitBetween',
      mood: 'happy',
      characterCount: 3,
      highlight: 'speaker',
      stageTheme: 'garden',
      accessibleText: 'The white cat sits centered directly between a ginger cat and a gray cat.',
      caption: 'Spatial Quiz · Inspect midpoint between two anchors',
    },
  },
  {
    id: 'sq-over-fence',
    targetPreposition: 'over',
    landmarkLabel: 'Mint Fence',
    promptTemplate: 'The cat is jumping ___ the mint fence.',
    completedSentence: 'The cat is jumping over the mint fence.',
    options: ['over', 'under', 'into', 'past'],
    physicsCue:
      'A high parabolic arc lifts the cat above the fence top from side A cleanly to side B.',
    ruPhysicsCue:
      'Высокая параболическая дуга переносит кота по воздуху НАД забором с одной стороны на другую.',
    vectorFormula: 'Side A ⌒(OVER Barrier)⌒▶ Side B',
    contrastTip: 'THROUGH penetrates an enclosed tube; OVER arcs cleanly above a barrier.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      stageTheme: 'garden',
      accessibleText: 'The cat leaps in a high arc cleanly over the mint fence.',
      caption: 'Spatial Quiz · Inspect parabolic clearance arc',
    },
  },
  {
    id: 'sq-through-tunnel',
    targetPreposition: 'through',
    landmarkLabel: 'Mint Tunnel',
    promptTemplate: 'The cat is running ___ the mint tunnel.',
    completedSentence: 'The cat is running through the mint tunnel.',
    options: ['through', 'over', 'under', 'on'],
    physicsCue:
      'Motion enters one tube opening, penetrates inside the 3D cylinder, and exits the far end.',
    ruPhysicsCue:
      'Движение входит с одного края 3D-трубы, проходит внутри и выходит с другой стороны.',
    vectorFormula: 'Entry ══(THROUGH 3D Tube)══▶ Exit',
    contrastTip: 'ACROSS crosses a flat open plane; THROUGH penetrates an enclosed 3D tunnel.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'tunnel-path',
      action: 'moveThrough',
      mood: 'happy',
      stageTheme: 'garden',
      accessibleText: 'The cat sprints straight inside and through the curved mint tunnel.',
      caption: 'Spatial Quiz · Inspect 3D cylinder penetration',
    },
  },
  {
    id: 'sq-past-chair',
    targetPreposition: 'past',
    landmarkLabel: 'Wooden Chair',
    promptTemplate: 'The cat is walking ___ the wooden chair.',
    completedSentence: 'The cat is walking past the wooden chair.',
    options: ['past', 'into', 'under', 'on'],
    physicsCue:
      'The trajectory runs along an outside parallel lane beside the chair and continues beyond it.',
    ruPhysicsCue:
      'Траектория идёт по внешней параллельной полосе сбоку от стула и уходит дальше.',
    vectorFormula: 'Start ──(PAST Bypass Lane)──▶ Beyond Chair',
    contrastTip: 'THROUGH enters inside; PAST glides cleanly along an exterior bypass lane.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'rug-chair',
      action: 'movePast',
      mood: 'idle',
      stageTheme: 'library',
      accessibleText: 'The cat walks along the open floor lane beside and past the chair.',
      caption: 'Spatial Quiz · Inspect exterior bypass lane',
    },
  },
  {
    id: 'sq-into-box',
    targetPreposition: 'into',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is jumping ___ the mint box.',
    completedSentence: 'The cat is jumping into the mint box.',
    options: ['into', 'out of', 'under', 'past'],
    physicsCue:
      'The launch vector starts on the open floor and crosses the outer wall inward into the box.',
    ruPhysicsCue:
      'Вектор прыжка стартует снаружи и пересекает границу стенки внутрь коробки.',
    vectorFormula: 'Outside Floor ──(INTO ▣)──▶ Inside Box',
    contrastTip: 'IN describes static containment; INTO captures the boundary crossing inward.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'box-place',
      action: 'jumpInto',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'The cat leaps in an inward arc from the floor into the mint box.',
      caption: 'Spatial Quiz · Inspect inward boundary arrow',
    },
  },
  {
    id: 'sq-out-of-box',
    targetPreposition: 'out of',
    landmarkLabel: 'Mint Box',
    promptTemplate: 'The cat is jumping ___ the mint box.',
    completedSentence: 'The cat is jumping out of the mint box.',
    options: ['out of', 'into', 'on', 'under'],
    physicsCue:
      'The coral trajectory originates inside the enclosed walls and clears the rim outward onto the floor.',
    ruPhysicsCue:
      'Красная траектория начинается внутри коробки и выносит кота наружу на пол.',
    vectorFormula: 'Inside Box ──(OUT OF ↗)──▶ Outside Floor',
    contrastTip: 'INTO moves from outside to inside; OUT OF reverses from inside to outside.',
    relatedLessonId: 'position-and-movement',
    scene: {
      sceneId: 'box-place',
      action: 'jumpOutOf',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'The cat leaps outward from inside the mint box onto the floor.',
      caption: 'Spatial Quiz · Inspect outward boundary arrow',
    },
  },
];

export function pickNextSpatialQuizQuestion(
  lastQuestionId?: string | null,
  randomFn: () => number = Math.random,
  excludeIds?: readonly string[]
): SpatialQuizQuestion {
  const excluded = new Set(excludeIds ?? []);
  if (lastQuestionId) {
    excluded.add(lastQuestionId);
  }
  const unseen = SPATIAL_QUIZ_BANK.filter((q) => !excluded.has(q.id));
  const candidates =
    unseen.length > 0
      ? unseen
      : SPATIAL_QUIZ_BANK.length > 1 && lastQuestionId
        ? SPATIAL_QUIZ_BANK.filter((q) => q.id !== lastQuestionId)
        : SPATIAL_QUIZ_BANK;

  const raw = randomFn();
  const clamped = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  const idx = Math.floor(clamped * candidates.length);
  return candidates[idx] ?? SPATIAL_QUIZ_BANK[0];
}

export function getShuffledSpatialOptions(
  question: SpatialQuizQuestion,
  roundSeed: string
): string[] {
  return shuffleDeterministically(question.options, `${question.id}:${roundSeed}`);
}

export function evaluateSpatialQuizAnswer(
  question: SpatialQuizQuestion,
  chosenOption: string
): { isCorrect: boolean; completedSentence: string } {
  return {
    isCorrect: chosenOption.trim().toLowerCase() === question.targetPreposition.toLowerCase(),
    completedSentence: question.completedSentence,
  };
}
