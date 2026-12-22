import type { ExerciseItem, ExploreOption, Lesson, SceneSpec } from '../types/learning';

const TARGET_MIN_EXERCISES = 6;

interface ContrastItem {
  id: string;
  label: string;
  sentence: string;
  explanation: string;
  ruExplanation: string;
  physicsCue: string;
  ruPhysicsCue: string;
  vectorFormula: string;
  scene: SceneSpec;
}

function sanitizeSceneForExercise(scene: SceneSpec): SceneSpec {
  if (scene.showToyItem === true && scene.propItem && scene.propItem !== 'fish') {
    return {
      ...scene,
      showToyItem: false,
    };
  }
  return scene;
}

function buildContrastPair(lesson: Lesson): {
  a: ContrastItem;
  b: ContrastItem;
} {
  const defaultPhysics =
    lesson.understand.physicsCue ||
    `Follow the live 3D visual cue for ${lesson.title}.`;
  const defaultRuPhysics =
    lesson.understand.ruPhysicsCue ||
    `Следуй за 3D-подсказкой в уроке «${lesson.title}».`;
  const defaultFormula =
    lesson.understand.vectorFormula ||
    `[Anchor] ──▶ [${lesson.title}]`;

  const opts = lesson.exploreOptions;
  if (opts.length >= 2) {
    const oA = opts[0];
    const oB = opts[1];
    return {
      a: {
        id: oA.id || `${lesson.id}-opt-a`,
        label: oA.label,
        sentence: oA.exampleSentence,
        explanation: oA.explanation,
        ruExplanation: oA.ruExplanation,
        physicsCue: oA.physicsCue || defaultPhysics,
        ruPhysicsCue: oA.ruPhysicsCue || defaultRuPhysics,
        vectorFormula: oA.vectorFormula || defaultFormula,
        scene: sanitizeSceneForExercise(oA.scene),
      },
      b: {
        id: oB.id || `${lesson.id}-opt-b`,
        label: oB.label,
        sentence: oB.exampleSentence,
        explanation: oB.explanation,
        ruExplanation: oB.ruExplanation,
        physicsCue: oB.physicsCue || defaultPhysics,
        ruPhysicsCue: oB.ruPhysicsCue || defaultRuPhysics,
        vectorFormula: oB.vectorFormula || defaultFormula,
        scene: sanitizeSceneForExercise(oB.scene),
      },
    };
  }

  const cA = lesson.understand.contrastA;
  const cB = lesson.understand.contrastB;
  return {
    a: {
      id: `${lesson.id}-contrast-a`,
      label: cA.label,
      sentence: cA.example,
      explanation: cA.note,
      ruExplanation: lesson.understand.ruExplanation,
      physicsCue: defaultPhysics,
      ruPhysicsCue: defaultRuPhysics,
      vectorFormula: defaultFormula,
      scene: sanitizeSceneForExercise(cA.scene),
    },
    b: {
      id: `${lesson.id}-contrast-b`,
      label: cB.label,
      sentence: cB.example,
      explanation: cB.note,
      ruExplanation: lesson.understand.ruExplanation,
      physicsCue: defaultPhysics,
      ruPhysicsCue: defaultRuPhysics,
      vectorFormula: defaultFormula,
      scene: sanitizeSceneForExercise(cB.scene),
    },
  };
}

function buildDistinctExploreOption(id: string, item: ContrastItem): ExploreOption {
  return {
    id,
    label: item.label,
    exampleSentence: item.sentence,
    explanation: item.explanation,
    ruExplanation: item.ruExplanation,
    physicsCue: item.physicsCue,
    ruPhysicsCue: item.ruPhysicsCue,
    vectorFormula: item.vectorFormula,
    scene: item.scene,
  };
}

/**
 * Ensures every curriculum lesson meets the Wave 2 density target (>= 6 exercises)
 * while enriching the mix of interactive 3D exercise types (choose-scene, switch-compare, drag-position).
 * All existing exercises are preserved verbatim at the start of `lesson.exercises`.
 */
export function enrichLessonDensityWave2(lesson: Lesson): Lesson {
  if (lesson.exercises.length >= TARGET_MIN_EXERCISES) {
    return lesson;
  }

  const existing = lesson.exercises;
  const existingIds = new Set(existing.map((e) => e.id));
  const hasType = (t: ExerciseItem['type']) => existing.some((e) => e.type === t);
  const pair = buildContrastPair(lesson);
  const tag = lesson.reviewTags[0] ?? lesson.category;
  const added: ExerciseItem[] = [];

  const pushUnique = (ex: ExerciseItem) => {
    if (existing.length + added.length >= TARGET_MIN_EXERCISES) return;
    if (existingIds.has(ex.id)) return;
    existingIds.add(ex.id);
    added.push(ex);
  };

  // 1. Add choose-scene if missing (real contrast scenes from the lesson itself)
  if (!hasType('choose-scene')) {
    const pickA = (lesson.order % 2) === 0;
    const target = pickA ? pair.a : pair.b;
    const other = pickA ? pair.b : pair.a;
    const correctId = `${lesson.id}-cs-target`;
    const otherId = `${lesson.id}-cs-other`;
    pushUnique({
      id: `${lesson.id}-w2-cs`,
      stage: 'choose',
      type: 'choose-scene',
      reviewTag: tag,
      prompt: `Which 3D scene matches: "${target.sentence}"?`,
      spokenSentence: target.sentence,
      hint: `Compare how "${target.label}" differs from "${other.label}".`,
      ruHint: `Сравни сцены: «${target.label}» против «${other.label}».`,
      physicsCue: target.physicsCue,
      ruPhysicsCue: target.ruPhysicsCue,
      vectorFormula: target.vectorFormula,
      scene: target.scene,
      sceneChoices: [
        { id: correctId, label: target.label, scene: target.scene },
        { id: otherId, label: other.label, scene: other.scene },
      ],
      correctAnswer: correctId,
      explanation: target.explanation,
      ruExplanation: target.ruExplanation,
    });
  }

  // 2. Add switch-compare if missing (interactive toggle between two real lesson ExploreOptions)
  if (!hasType('switch-compare')) {
    const pickB = (lesson.order % 2) === 1;
    const target = pickB ? pair.b : pair.a;
    const other = pickB ? pair.a : pair.b;
    const optTargetId = `${lesson.id}-sc-a`;
    const optOtherId = `${lesson.id}-sc-b`;
    pushUnique({
      id: `${lesson.id}-w2-sc`,
      stage: 'apply',
      type: 'switch-compare',
      isTransfer: true,
      reviewTag: tag,
      prompt: `Switch between both scenes and select the one matching "${target.label}".`,
      spokenSentence: target.sentence,
      hint: `Toggle both options to see how the scene shifts before confirming.`,
      ruHint: `Переключи обе сцены и выбери подходящую под «${target.label}».`,
      physicsCue: target.physicsCue,
      ruPhysicsCue: target.ruPhysicsCue,
      vectorFormula: target.vectorFormula,
      scene: target.scene,
      compareOptions: [
        buildDistinctExploreOption(optTargetId, target),
        buildDistinctExploreOption(optOtherId, other),
      ],
      correctAnswer: optTargetId,
      explanation: target.explanation,
      ruExplanation: target.ruExplanation,
    });
  }

  // 3. Add drag-position if missing (scene-target placement using real lesson contrast frames)
  if (!hasType('drag-position')) {
    const rawThirdScene = lesson.exploreOptions[2]?.scene ?? lesson.defaultScene;
    const thirdScene = sanitizeSceneForExercise(rawThirdScene);
    const thirdLabel = lesson.exploreOptions[2]?.label ?? `${lesson.title} overview`;
    const posTargetId = `${lesson.id}-dp-target`;
    const posAltId = `${lesson.id}-dp-alt`;
    const posThirdId = `${lesson.id}-dp-third`;
    const targets = [
      { id: posTargetId, label: pair.a.label, scene: pair.a.scene },
      { id: posAltId, label: pair.b.label, scene: pair.b.scene },
      ...(thirdScene.sceneId !== pair.a.scene.sceneId || thirdScene.action !== pair.a.scene.action
        ? [{ id: posThirdId, label: thirdLabel, scene: thirdScene }]
        : []),
    ];
    pushUnique({
      id: `${lesson.id}-w2-dp`,
      stage: 'apply',
      type: 'drag-position',
      isTransfer: true,
      reviewTag: tag,
      prompt: `Place the cat in the scene that fits: "${pair.a.sentence}"`,
      spokenSentence: pair.a.sentence,
      hint: `Aim for the target matching "${pair.a.label}".`,
      ruHint: `Поставь кота в сцену, соответствующую «${pair.a.label}».`,
      physicsCue: pair.a.physicsCue,
      ruPhysicsCue: pair.a.ruPhysicsCue,
      vectorFormula: pair.a.vectorFormula,
      scene: pair.b.scene,
      positionTargets: targets,
      correctAnswer: posTargetId,
      explanation: pair.a.explanation,
      ruExplanation: pair.a.ruExplanation,
    });
  }

  // 4. Add contrast sentence check if still below TARGET_MIN_EXERCISES
  if (existing.length + added.length < TARGET_MIN_EXERCISES) {
    pushUnique({
      id: `${lesson.id}-w2-cs2`,
      stage: 'apply',
      type: 'choose-scene',
      isTransfer: true,
      reviewTag: tag,
      prompt: `Quick check: pick the scene illustrating "${pair.b.sentence}"`,
      spokenSentence: pair.b.sentence,
      hint: `Watch for the cue of "${pair.b.label}".`,
      ruHint: `Ориентируйся на признак «${pair.b.label}».`,
      physicsCue: pair.b.physicsCue,
      ruPhysicsCue: pair.b.ruPhysicsCue,
      vectorFormula: pair.b.vectorFormula,
      scene: pair.b.scene,
      sceneChoices: [
        { id: `${lesson.id}-cs2-b`, label: pair.b.label, scene: pair.b.scene },
        { id: `${lesson.id}-cs2-a`, label: pair.a.label, scene: pair.a.scene },
      ],
      correctAnswer: `${lesson.id}-cs2-b`,
      explanation: pair.b.explanation,
      ruExplanation: pair.b.ruExplanation,
    });
  }

  // 5. Fallback switch-compare if still below TARGET_MIN_EXERCISES
  if (existing.length + added.length < TARGET_MIN_EXERCISES) {
    pushUnique({
      id: `${lesson.id}-w2-sc2`,
      stage: 'apply',
      type: 'switch-compare',
      isTransfer: true,
      reviewTag: tag,
      prompt: `Compare both forms and lock in "${pair.b.sentence}"`,
      spokenSentence: pair.b.sentence,
      hint: `Look closely at "${pair.b.label}" vs "${pair.a.label}".`,
      ruHint: `Сравни «${pair.b.label}» и «${pair.a.label}».`,
      physicsCue: pair.b.physicsCue,
      ruPhysicsCue: pair.b.ruPhysicsCue,
      vectorFormula: pair.b.vectorFormula,
      scene: pair.b.scene,
      compareOptions: [
        buildDistinctExploreOption(`${lesson.id}-sc2-b`, pair.b),
        buildDistinctExploreOption(`${lesson.id}-sc2-a`, pair.a),
      ],
      correctAnswer: `${lesson.id}-sc2-b`,
      explanation: pair.b.explanation,
      ruExplanation: pair.b.ruExplanation,
    });
  }

  if (added.length === 0) return lesson;
  return {
    ...lesson,
    exercises: [...existing, ...added],
  };
}
