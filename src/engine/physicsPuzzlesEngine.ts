import { CefrLevel, SceneSpec } from '../types/learning';

export type PuzzleMechanic =
  | 'trajectory-tuner'
  | 'vector-choice'
  | 'boundary-fit'
  | 'slowmo-timing';

export interface PuzzleVectorOption {
  id: string;
  label: string;
  vectorSummary: string;
  scene: SceneSpec;
}

export interface PuzzleBoundaryOption {
  id: string;
  label: string;
  specLabel: string;
  scene: SceneSpec;
}

export interface PhysicsPuzzleTargetMarker {
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface PhysicsPuzzleDefinition {
  id: string;
  order: number;
  title: string;
  level: CefrLevel;
  mechanic: PuzzleMechanic;
  mechanicLabel: string;
  xpReward: number;
  prompt: string;
  ruPrompt: string;
  physicsGoal: string;
  hint: string;
  ruHint: string;
  sentenceBeforeGap: string;
  sentenceAfterGap: string;
  phraseOptions: string[];
  correctPhrase: string;
  baseScene: SceneSpec;
  targetMarker: PhysicsPuzzleTargetMarker;
  requiresSlowMo?: boolean;
  // Trajectory tuner parameters
  tunerConfig?: {
    paramKind: 'arcPeakY' | 'reachScale' | 'catScale';
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    initialValue: number;
    validMin: number;
    validMax: number;
    barrierNote: string;
  };
  // Vector choice options
  vectorOptions?: PuzzleVectorOption[];
  correctVectorId?: string;
  // Boundary fit options
  boundaryOptions?: PuzzleBoundaryOption[];
  correctBoundaryId?: string;
  // Slow-mo timing checkpoint window (percent 0-100)
  timingWindow?: {
    minPercent: number;
    maxPercent: number;
    targetBadge: string;
    instruction: string;
  };
  successPhysicsNote: string;
}

export interface PuzzleAttemptInput {
  selectedPhrase: string | null;
  tunerValue?: number;
  selectedVectorId?: string | null;
  selectedBoundaryId?: string | null;
  capturedTimingPercent?: number | null;
}

export interface PuzzleEvaluationResult {
  passed: boolean;
  physicsPassed: boolean;
  phrasePassed: boolean;
  physicsFeedback: string;
  phraseFeedback: string;
  markerStatus: 'target' | 'hit' | 'miss';
}

export const PHYSICS_PUZZLES: PhysicsPuzzleDefinition[] = [
  {
    id: 'puzzle-box-rim-arc',
    order: 1,
    title: 'Clear the Cardboard Rim',
    level: 'A1',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Trajectory Arc',
    xpReward: 20,
    prompt: 'Tune the jump arc height so the cat clears the 0.78 m box rim and lands inside.',
    ruPrompt: 'Настрой высоту дуги прыжка, чтобы кот перелетел край коробки (0.78 м) и приземлился внутрь.',
    physicsGoal: 'Peak arc between 0.88 m and 1.38 m to clear the wall without overshooting.',
    hint: 'The cardboard rim stands at 0.78 m. Aim slightly above 0.88 m so the cat drops cleanly inside.',
    ruHint: 'Край коробки на высоте 0.78 м — задай пик дуги чуть выше 0.88 м.',
    sentenceBeforeGap: 'The cat leaps',
    sentenceAfterGap: 'the mint box.',
    phraseOptions: ['into', 'under', 'off', 'behind'],
    correctPhrase: 'into',
    baseScene: {
      sceneId: 'box-place',
      action: 'jumpInto',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'The cat prepares to jump into the mint box.',
      caption: 'Adjust Peak Arc Height and launch into the box.',
    },
    targetMarker: { x: 0, y: 0.09, z: 0.02, label: 'Inside Box Target' },
    tunerConfig: {
      paramKind: 'arcPeakY',
      label: 'Peak Arc Height',
      unit: 'm',
      min: 0.4,
      max: 1.65,
      step: 0.05,
      initialValue: 0.5,
      validMin: 0.88,
      validMax: 1.38,
      barrierNote: 'Box Rim Height: 0.78 m',
    },
    successPhysicsNote:
      'Clean parabolic entry! Rising above 0.78 m carried the cat across the rim into enclosed space.',
  },
  {
    id: 'puzzle-fence-hurdle',
    order: 2,
    title: 'Hurdle Plane Clearance',
    level: 'A1',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Trajectory Arc',
    xpReward: 20,
    prompt: 'Raise the vertical clearance so the cat sails cleanly above the 0.74 m fence plane.',
    ruPrompt: 'Подними дугу прыжка, чтобы кот чисто перелетел над барьером (0.74 м).',
    physicsGoal: 'Peak arc >= 0.95 m clears the vertical fence barrier at z = 0.',
    hint: 'A vertical barrier stands at 0.74 m. Any arc below 0.95 m clips the top rail!',
    ruHint: 'Верхняя перекладина на высоте 0.74 м — чтобы не задеть, нужно минимум 0.95 м.',
    sentenceBeforeGap: 'The cat jumps',
    sentenceAfterGap: 'the fence.',
    phraseOptions: ['over', 'through', 'under', 'inside'],
    correctPhrase: 'over',
    baseScene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      stageTheme: 'garden',
      accessibleText: 'The cat prepares to jump over the fence.',
      caption: 'Set hurdle clearance above 0.74 m and launch.',
    },
    targetMarker: { x: 0.45, y: 0.03, z: 1.15, label: 'Beyond Fence Target' },
    tunerConfig: {
      paramKind: 'arcPeakY',
      label: 'Hurdle Peak Height',
      unit: 'm',
      min: 0.45,
      max: 1.75,
      step: 0.05,
      initialValue: 0.55,
      validMin: 0.95,
      validMax: 1.75,
      barrierNote: 'Fence Top Rail: 0.74 m',
    },
    successPhysicsNote:
      'Zero barrier collision! An arc clearing the vertical plane above top height defines OVER.',
  },
  {
    id: 'puzzle-box-volume-fit',
    order: 3,
    title: 'Volume & Container Fit',
    level: 'A2',
    mechanic: 'boundary-fit',
    mechanicLabel: 'Boundary Fit',
    xpReward: 20,
    prompt: 'Select a container boundary wide enough for the cat’s volume and complete the phrase.',
    ruPrompt: 'Выбери контейнер достаточного объёма, чтобы кот поместился внутри, и дополни фразу.',
    physicsGoal: 'Container interior exceeds the cat body span (no wall collision).',
    hint: 'Compare the wireframe bounds: 0.56x compresses the walls, while 1.22x gives full clearance.',
    ruHint: 'Сравни каркас границ: 0.56x слишком тесно, а 1.22x даёт свободный объём.',
    sentenceBeforeGap: 'This mint box is',
    sentenceAfterGap: 'for the cat.',
    phraseOptions: ['big enough', 'too small', 'off the rim', 'behind'],
    correctPhrase: 'big enough',
    baseScene: {
      sceneId: 'tiny-vs-fit-box',
      action: 'squeezeFail',
      mood: 'curious',
      boxSize: 'tiny',
      stageTheme: 'library',
      accessibleText: 'A tiny box blocks the cat from fitting inside.',
      caption: 'Choose a valid container boundary to fit comfortably.',
    },
    targetMarker: { x: 0, y: 0.09, z: 0.02, label: 'Interior Volume Center' },
    boundaryOptions: [
      {
        id: 'tiny-box',
        label: 'Compact Box (0.56×)',
        specLabel: '0.85 m span · Wall block',
        scene: {
          sceneId: 'tiny-vs-fit-box',
          action: 'squeezeFail',
          mood: 'curious',
          boxSize: 'tiny',
          stageTheme: 'library',
          accessibleText: 'The cat tries to squeeze into a tiny box and bounces back.',
          caption: 'Tiny box volume: wall blocks entry.',
        },
      },
      {
        id: 'wide-box',
        label: 'Wide Fit Box (1.22×)',
        specLabel: '1.85 m span · Full fit',
        scene: {
          sceneId: 'tiny-vs-fit-box',
          action: 'fitComfortably',
          mood: 'happy',
          boxSize: 'adequate',
          stageTheme: 'library',
          accessibleText: 'The cat fits comfortably inside the wide box.',
          caption: 'Adequate box volume: comfortable interior fit.',
        },
      },
    ],
    correctBoundaryId: 'wide-box',
    successPhysicsNote:
      'Boundary match! ENOUGH means the surrounding volume meets or exceeds the object inside it.',
  },
  {
    id: 'puzzle-tunnel-vector',
    order: 4,
    title: 'Enclosed Tube Vector',
    level: 'A2',
    mechanic: 'vector-choice',
    mechanicLabel: 'Vector Direction',
    xpReward: 20,
    prompt: 'Pick the movement vector that drives straight through the tunnel portals to the exit.',
    ruPrompt: 'Выбери вектор движения, ведущий прямо сквозь порталы туннеля к выходу.',
    physicsGoal: 'Follow the interior axis from Entry Ring (x=-1.05) to Exit Ring (x=+1.05).',
    hint: 'Choose the vector running inside the enclosed tube axis rather than stopping outside or leaping above.',
    ruHint: 'Нужен вектор вдоль внутренней оси цилиндра — от входа до выхода.',
    sentenceBeforeGap: 'The cat sprints',
    sentenceAfterGap: 'the mint tunnel.',
    phraseOptions: ['through', 'over', 'off', 'under'],
    correctPhrase: 'through',
    baseScene: {
      sceneId: 'tunnel-path',
      action: 'waitBeside',
      mood: 'curious',
      stageTheme: 'garden',
      accessibleText: 'The cat stands near the mint tunnel.',
      caption: 'Select the matching 3D trajectory vector.',
    },
    targetMarker: { x: 1.45, y: 0.03, z: -0.05, label: 'Tunnel Exit Target' },
    vectorOptions: [
      {
        id: 'vec-through',
        label: 'Linear Axis (+X Interior)',
        vectorSummary: 'Entry Ring → Tube Axis → Exit Ring',
        scene: {
          sceneId: 'tunnel-path',
          action: 'moveThrough',
          mood: 'happy',
          stageTheme: 'garden',
          accessibleText: 'The cat runs straight through the tunnel.',
          caption: 'Linear path passes inside the enclosed cylinder.',
        },
      },
      {
        id: 'vec-over',
        label: 'High Arc (+Y Over)',
        vectorSummary: 'Parabolic arc above surface',
        scene: {
          sceneId: 'fence',
          action: 'jumpOver',
          mood: 'curious',
          stageTheme: 'garden',
          accessibleText: 'The cat leaps high in the air.',
          caption: 'Parabolic arc goes above instead of inside.',
        },
      },
      {
        id: 'vec-wait',
        label: 'Stationary Anchor',
        vectorSummary: '0.0 m/s outside entrance',
        scene: {
          sceneId: 'tunnel-path',
          action: 'waitBeside',
          mood: 'idle',
          stageTheme: 'garden',
          accessibleText: 'The cat waits outside the tunnel.',
          caption: 'No forward displacement along tunnel axis.',
        },
      },
    ],
    correctVectorId: 'vec-through',
    successPhysicsNote:
      'Portal-to-portal transit complete! Entering one side and exiting the opposite side defines THROUGH.',
  },
  {
    id: 'puzzle-sofa-clearance',
    order: 5,
    title: 'Underside Shelter Clearance',
    level: 'A2',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Clearance Fit',
    xpReward: 25,
    prompt: 'Lower the cat’s crouch scale so its body clears beneath the 0.58 m sofa underside.',
    ruPrompt: 'Уменьши высоту пригибания кота, чтобы он поместился под диваном (клиренс 0.58 м).',
    physicsGoal: 'Cat crouch scale <= 0.50x keeps body height below the 0.58 m underside plane.',
    hint: 'A standing cat (~0.92 m tall) cannot slip beneath a 0.58 m clearance. Lower crouch scale to 0.50x or less!',
    ruHint: 'В полный рост кот выше проёма 0.58 м — уменьши масштаб приседа до 0.50x или ниже.',
    sentenceBeforeGap: 'The cat hides quietly',
    sentenceAfterGap: 'the sofa.',
    phraseOptions: ['under', 'on top of', 'above', 'across'],
    correctPhrase: 'under',
    baseScene: {
      sceneId: 'sofa',
      action: 'hideUnder',
      mood: 'curious',
      stageTheme: 'library',
      accessibleText: 'The cat inspects the underside clearance beneath the sofa.',
      caption: 'Adjust crouch scale to fit inside the lower clearance box.',
    },
    targetMarker: { x: 0, y: 0.03, z: 0.14, label: 'Sofa Underside Zone' },
    tunerConfig: {
      paramKind: 'catScale',
      label: 'Cat Crouch Scale',
      unit: '×',
      min: 0.25,
      max: 0.9,
      step: 0.05,
      initialValue: 0.75,
      validMin: 0.25,
      validMax: 0.5,
      barrierNote: 'Sofa Underside Clearance: 0.58 m',
    },
    successPhysicsNote:
      'Tucked cleanly beneath the sofa base! UNDER occupies the sheltered volume directly below an upper plane.',
  },
  {
    id: 'puzzle-slowmo-rim-timing',
    order: 6,
    title: 'Slow-Mo Threshold Lock',
    level: 'B1',
    mechanic: 'slowmo-timing',
    mechanicLabel: 'Slow-Mo Timing',
    xpReward: 25,
    requiresSlowMo: true,
    prompt: 'Inspect the jump in Slow-Mo and lock the timeline right as the cat crosses the box rim threshold (35%–68%).',
    ruPrompt: 'Отследи прыжок в Slow-Mo и зафиксируй момент, когда кот пересекает край коробки (35%–68%).',
    physicsGoal: 'Scrub or pause inside the 35%–68% threshold crossing zone and complete the spatial rule.',
    hint: 'Drag the Slow-Mo scrubber (or Pause mid-jump) until the boundary badge reads Rim Threshold, then click Lock Frame!',
    ruHint: 'Передвинь ползунок Slow-Mo (или поставь паузу в полёте), пока не увидишь «Rim Threshold», и нажми проверку.',
    sentenceBeforeGap: 'At peak elevation, the cat crosses',
    sentenceAfterGap: 'the open rim into containment.',
    phraseOptions: ['over', 'under', 'below', 'behind'],
    correctPhrase: 'over',
    baseScene: {
      sceneId: 'box-place',
      action: 'jumpInto',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'The cat jumps in slow motion over the rim into the box.',
      caption: 'Use Slow-Mo scrubber to lock the Rim Threshold frame.',
    },
    targetMarker: { x: -0.68, y: 0.79, z: 0.02, label: 'Rim Threshold Plane' },
    timingWindow: {
      minPercent: 35,
      maxPercent: 68,
      targetBadge: 'Rim Threshold',
      instruction: 'Lock the timeline between 35% and 68% while the cat is crossing y >= 0.72 m.',
    },
    successPhysicsNote:
      'Threshold locked! Slow-Mo reveals the exact instant vertical clearance crosses the container rim boundary.',
  },
  {
    id: 'puzzle-table-exit-reach',
    order: 7,
    title: 'Edge Drop Horizontal Reach',
    level: 'B1',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Trajectory Reach',
    xpReward: 25,
    prompt: 'Tune horizontal push reach so the cat clears the tabletop edge and lands on the floor pad.',
    ruPrompt: 'Настрой горизонтальный импульс, чтобы кот соскочил со стола точно на точку приземления.',
    physicsGoal: 'Horizontal reach >= 0.85x lands beyond table edge (x >= 1.25 m).',
    hint: 'The tabletop extends to x = +0.98 m. Set reach >= 0.85x so the downward arc clears the rim!',
    ruHint: 'Край столешницы на x = +0.98 м — задай импульс не меньше 0.85x.',
    sentenceBeforeGap: 'The cat leaps',
    sentenceAfterGap: 'the counter onto the studio floor.',
    phraseOptions: ['off', 'into', 'inside', 'under'],
    correctPhrase: 'off',
    baseScene: {
      sceneId: 'table-counter',
      action: 'jumpOff',
      mood: 'happy',
      stageTheme: 'kitchen',
      accessibleText: 'The cat jumps off the table onto the floor.',
      caption: 'Adjust Horizontal Reach to hit the floor landing target.',
    },
    targetMarker: { x: 1.48, y: 0.03, z: 0.15, label: 'Floor Landing Pad' },
    tunerConfig: {
      paramKind: 'reachScale',
      label: 'Horizontal Push Reach',
      unit: '×',
      min: 0.3,
      max: 1.25,
      step: 0.05,
      initialValue: 0.4,
      validMin: 0.85,
      validMax: 1.18,
      barrierNote: 'Table Edge at x = +0.98 m',
    },
    successPhysicsNote:
      'Clean surface separation! Moving away from contact with an upper horizontal plane defines OFF.',
  },
  {
    id: 'puzzle-requester-direction',
    order: 8,
    title: 'Origin-to-Crate Transfer',
    level: 'B1',
    mechanic: 'vector-choice',
    mechanicLabel: 'Vector Origin',
    xpReward: 25,
    prompt: 'Direct the transfer vector away from the speaker origin ("Here") toward the far crate ("There").',
    ruPrompt: 'Направь вектор передачи от говорящего («Здесь») к дальнему ящику («Там»).',
    physicsGoal: 'Outward vector from Here (-1.15) to There (+1.25) matches TAKE.',
    hint: 'BRING pulls inward toward the speaker ("here"); TAKE pushes outward toward a distant target ("there").',
    ruHint: 'BRING тянет к говорящему («сюда»), а TAKE уносит от него к дальней цели («туда»).',
    sentenceBeforeGap: 'Please',
    sentenceAfterGap: 'the toy fish over to the crate.',
    phraseOptions: ['take', 'bring', 'sit', 'hover'],
    correctPhrase: 'take',
    baseScene: {
      sceneId: 'requester-path',
      action: 'receiveObject',
      mood: 'curious',
      showToyItem: true,
      stageTheme: 'market',
      accessibleText: 'Speaker origin pad and far crate path.',
      caption: 'Pick the outward vs. inward perspective vector.',
    },
    targetMarker: { x: 1.25, y: 0.48, z: -0.15, label: 'Far Crate ("There")' },
    vectorOptions: [
      {
        id: 'vec-take-out',
        label: 'Outward Flow (Here → There)',
        vectorSummary: 'x: -0.75 m → +1.15 m away from speaker',
        scene: {
          sceneId: 'requester-path',
          action: 'receiveObject',
          mood: 'happy',
          showToyItem: true,
          stageTheme: 'market',
          accessibleText: 'Toy fish travels outward away from the speaker toward the crate.',
          caption: 'Outward vector away from speaker origin.',
        },
      },
      {
        id: 'vec-bring-in',
        label: 'Inward Flow (There → Here)',
        vectorSummary: 'x: +0.95 m → -0.75 m toward speaker',
        scene: {
          sceneId: 'requester-path',
          action: 'giveObject',
          mood: 'curious',
          showToyItem: true,
          stageTheme: 'market',
          accessibleText: 'Toy fish travels inward toward the speaker.',
          caption: 'Inward vector returns toward speaker.',
        },
      },
    ],
    correctVectorId: 'vec-take-out',
    successPhysicsNote:
      'Perspective locked! Verbs like BRING and TAKE encode which direction the vector travels relative to the speaker.',
  },
  {
    id: 'puzzle-passive-focus',
    order: 9,
    title: 'Spotlight Receiver Plinth',
    level: 'B2',
    mechanic: 'boundary-fit',
    mechanicLabel: 'Force Focus',
    xpReward: 30,
    prompt: 'Place the toy fish onto the elevated spotlight plinth so the receiver—not the actor—holds sentence focus.',
    ruPrompt: 'Подними игрушку на центральный пьедестал так, чтобы фокус сцены был на получателе действия.',
    physicsGoal: 'Activate the Receiver Plinth boundary (y = 0.56 m) instead of the floor actor focus.',
    hint: 'When the target sits up on the lit plinth while the actor steps back, the structure shifts to passive receiver focus.',
    ruHint: 'Когда цель на освещённом пьедестале, а исполнитель отходит в тень — это пассивный фокус.',
    sentenceBeforeGap: 'The coral fish',
    sentenceAfterGap: 'onto the spotlight plinth.',
    phraseOptions: ['was placed', 'placed the cat', 'jumped off', 'waited under'],
    correctPhrase: 'was placed',
    baseScene: {
      sceneId: 'passive-stage',
      action: 'focusAgent',
      mood: 'curious',
      showToyItem: true,
      highlight: 'speaker',
      stageTheme: 'arena',
      accessibleText: 'Active vs passive spotlight stage.',
      caption: 'Shift stage spotlight onto the receiver plinth.',
    },
    targetMarker: { x: 0.45, y: 0.42, z: 0.05, label: 'Receiver Plinth Focus' },
    boundaryOptions: [
      {
        id: 'focus-agent',
        label: 'Actor Spotlight (Active)',
        specLabel: 'Actor leads · Toy on floor',
        scene: {
          sceneId: 'passive-stage',
          action: 'focusAgent',
          mood: 'curious',
          showToyItem: true,
          highlight: 'speaker',
          stageTheme: 'arena',
          accessibleText: 'Spotlight highlights the cat acting on the toy.',
          caption: 'Active focus: actor carries the primary ring.',
        },
      },
      {
        id: 'focus-receiver',
        label: 'Receiver Plinth (Passive)',
        specLabel: 'Target elevated · Plinth lit',
        scene: {
          sceneId: 'passive-stage',
          action: 'focusReceiver',
          mood: 'teaching',
          showToyItem: true,
          highlight: 'toy',
          stageTheme: 'arena',
          accessibleText: 'Spotlight elevates the coral fish onto the receiver plinth.',
          caption: 'Passive focus: receiver stands on the lit plinth.',
        },
      },
    ],
    correctBoundaryId: 'focus-receiver',
    successPhysicsNote:
      'Spotlight shifted! Passive framing moves the receiver object onto the elevated anchor before the action verb.',
  },
  {
    id: 'puzzle-clause-inversion',
    order: 10,
    title: 'Front-Loaded Inversion Jump',
    level: 'C1',
    mechanic: 'vector-choice',
    mechanicLabel: 'Structural Weight',
    xpReward: 35,
    prompt: 'Choose the backward fronting trajectory that pulls emphasis to the front of the clause bridge, then finish the inverted clause.',
    ruPrompt: 'Выбери вектор инверсии, переносящий акцент на передний край моста, и заверши фразу.',
    physicsGoal: 'Fronting arc leaps from right plinth (x=+0.95) to front-left focus (x=-0.98, z=+0.28).',
    hint: 'Negative fronting ("Seldom...") shifts dramatic weight forward—flipping auxiliary + subject order right behind it.',
    ruHint: 'Отрицательное вынесение вперёд («Seldom...») перебрасывает вес в начало и меняет порядок глагола.',
    sentenceBeforeGap: 'Seldom',
    sentenceAfterGap: 'such a high leap across the bridge.',
    phraseOptions: [
      'does the cat make',
      'the cat makes',
      'makes the cat',
      'cat does make',
    ],
    correctPhrase: 'does the cat make',
    baseScene: {
      sceneId: 'clause-bridge',
      action: 'linkCauseEffect',
      mood: 'teaching',
      clauseLabels: ['SELDOM', 'DOES CAT LEAP', 'FRONTED WEIGHT'],
      stageTheme: 'arena',
      accessibleText: 'Two plinths joined by a clause bridge.',
      caption: 'Select the inversion trajectory that pulls focus forward.',
    },
    targetMarker: { x: -0.98, y: 0.45, z: 0.28, label: 'Fronted Focus Plinth' },
    vectorOptions: [
      {
        id: 'vec-linear',
        label: 'Standard Left → Right Flow',
        vectorSummary: 'x: -0.95 → +0.95 normal word order',
        scene: {
          sceneId: 'clause-bridge',
          action: 'linkCauseEffect',
          mood: 'teaching',
          clauseLabels: ['SUBJECT FIRST', 'STANDARD FLOW', 'CLAUSE LINK'],
          stageTheme: 'arena',
          accessibleText: 'Cat walks normally from left plinth to right plinth.',
          caption: 'Standard forward sentence weight.',
        },
      },
      {
        id: 'vec-invert',
        label: 'Fronting Arc (Right → Front Left)',
        vectorSummary: 'High arc pulls weight to front spotlight',
        scene: {
          sceneId: 'clause-bridge',
          action: 'invertClauses',
          mood: 'teaching',
          clauseLabels: ['SELDOM (FRONT)', 'DOES CAT LEAP', 'INVERSION'],
          stageTheme: 'arena',
          accessibleText: 'Cat leaps forward onto the front-left spotlight plinth.',
          caption: 'Inverted jump puts heavy focus at the front edge.',
        },
      },
    ],
    correctVectorId: 'vec-invert',
    successPhysicsNote:
      'Fronting impulse locked! Moving heavy emphasis forward triggers auxiliary inversion right after the fronted marker.',
  },
  {
    id: 'puzzle-ball-reach-table',
    order: 11,
    title: 'Short Hop onto Cushion',
    level: 'A1',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Trajectory Arc',
    xpReward: 20,
    prompt: 'Dial the hop arc height just high enough (0.45 m–0.75 m) to step onto the low plush cushion.',
    ruPrompt: 'Настрой высоту небольшого прыжка (0.45–0.75 м), чтобы кот мягко опустился на подушку.',
    physicsGoal: 'Arc peak between 0.45 m and 0.75 m lands softly atop the cushion surface.',
    hint: 'Do not overshoot past 0.75 m! Set the arc between 0.45 m and 0.75 m for a calm ON landing.',
    ruHint: 'Не перелетай выше 0.75 м: диапазон 0.45–0.75 м приземлит кота точно на подушку.',
    sentenceBeforeGap: 'The kitten hops',
    sentenceAfterGap: 'the soft cushion.',
    phraseOptions: ['onto', 'through', 'below', 'between'],
    correctPhrase: 'onto',
    baseScene: {
      sceneId: 'cushion-stool',
      action: 'sitOn',
      mood: 'happy',
      stageTheme: 'cafe',
      accessibleText: 'The cat prepares a gentle hop onto the soft floor cushion.',
      caption: 'Tune a gentle arc to settle ONTO the cushion.',
    },
    targetMarker: { x: -0.45, y: 0.28, z: 0.05, label: 'Cushion Top Pad' },
    tunerConfig: {
      paramKind: 'arcPeakY',
      label: 'Hop Peak Height',
      unit: 'm',
      min: 0.2,
      max: 1.2,
      step: 0.05,
      initialValue: 0.25,
      validMin: 0.45,
      validMax: 0.75,
      barrierNote: 'Cushion Top at y = 0.28 m',
    },
    successPhysicsNote:
      'Soft surface touchdown! Moving from floor level up to rest on an open top plane defines ONTO.',
  },
  {
    id: 'puzzle-doorway-approach',
    order: 12,
    title: 'Threshold Wait Vector',
    level: 'A2',
    mechanic: 'vector-choice',
    mechanicLabel: 'Point Vector',
    xpReward: 20,
    prompt: 'Select the stationary threshold vector that parks the cat at the doorway point without entering.',
    ruPrompt: 'Выбери вектор ожидания прямо у порога двери — без прохода внутрь.',
    physicsGoal: 'Pick the Beside Threshold vector parked at x = +0.68 m rather than crossing through.',
    hint: 'BESIDE marks a point parked next to the jamb; THROUGH crosses all the way across the portal.',
    ruHint: 'BESIDE фиксирует точку рядом с проёмом, а не проход насквозь.',
    sentenceBeforeGap: 'The cat waits calmly',
    sentenceAfterGap: 'the wooden doorway.',
    phraseOptions: ['beside', 'through', 'inside', 'into'],
    correctPhrase: 'beside',
    baseScene: {
      sceneId: 'doorway',
      action: 'waitBeside',
      mood: 'curious',
      stageTheme: 'library',
      accessibleText: 'Cat sitting patiently next to the wooden doorway.',
      caption: 'Pick the parked point vs. crossing vector.',
    },
    targetMarker: { x: 0.68, y: 0.05, z: 0.15, label: 'Doorway Jamb Point' },
    vectorOptions: [
      {
        id: 'vec-wait-jamb',
        label: 'Park at Jamb Point',
        vectorSummary: 'Stationary beside x = +0.68 m doorway frame',
        scene: {
          sceneId: 'doorway',
          action: 'waitBeside',
          mood: 'happy',
          stageTheme: 'library',
          accessibleText: 'Cat waiting right beside the doorway edge.',
          caption: 'Parked outside next to the jamb.',
        },
      },
      {
        id: 'vec-dash-through',
        label: 'Dash Through Portal',
        vectorSummary: 'Crosses open threshold from front to back',
        scene: {
          sceneId: 'doorway',
          action: 'moveThrough',
          mood: 'happy',
          stageTheme: 'library',
          accessibleText: 'Cat dashing completely through the doorway.',
          caption: 'Linear motion across the doorway.',
        },
      },
    ],
    correctVectorId: 'vec-wait-jamb',
    successPhysicsNote:
      'Threshold anchor locked! Zero crossing motion keeps the position parked cleanly BESIDE the doorway.',
  },
  {
    id: 'puzzle-tiny-vs-wide-cushion',
    order: 13,
    title: 'Wide vs. Tight Box Envelope',
    level: 'A2',
    mechanic: 'boundary-fit',
    mechanicLabel: 'Volume Match',
    xpReward: 22,
    prompt: 'Select the tight compact box that explains why the chunky tabby cannot squeeze inside comfortably.',
    ruPrompt: 'Выбери тесную коробку, в которой пухлому коту физически не хватает объёма.',
    physicsGoal: 'Activate the Compact 0.85 m box boundary matching TOO SMALL framing.',
    hint: 'Inspect the wireframe envelope: when the hull is narrower than the cat, TOO SMALL blocks entry.',
    ruHint: 'Посмотри на размер каркаса: если объём меньше кота, работает граница TOO SMALL.',
    sentenceBeforeGap: 'This cardboard box is',
    sentenceAfterGap: 'for a full stretch.',
    phraseOptions: ['too small', 'wide enough', 'far behind', 'high above'],
    correctPhrase: 'too small',
    baseScene: {
      sceneId: 'tiny-vs-fit-box',
      action: 'fitComfortably',
      boxSize: 'adequate',
      mood: 'happy',
      stageTheme: 'library',
      accessibleText: 'Wide box ready for boundary comparison.',
      caption: 'Compare compact vs. adequate box boundary.',
    },
    targetMarker: { x: 0, y: 0.42, z: 0, label: 'Compact Boundary Envelope' },
    boundaryOptions: [
      {
        id: 'compact-box',
        label: 'Compact Box (0.85 × 0.48 m)',
        specLabel: 'Walls squeeze inward · overflow',
        scene: {
          sceneId: 'tiny-vs-fit-box',
          action: 'squeezeFail',
          boxSize: 'tiny',
          mood: 'surprised',
          stageTheme: 'library',
          accessibleText: 'Cat squeezed tightly inside a tiny cardboard box.',
          caption: 'Hull smaller than body -> TOO SMALL',
        },
      },
      {
        id: 'spacious-box',
        label: 'Spacious Box (1.85 × 0.78 m)',
        specLabel: 'Generous interior clearance',
        scene: {
          sceneId: 'tiny-vs-fit-box',
          action: 'fitComfortably',
          boxSize: 'adequate',
          mood: 'happy',
          stageTheme: 'library',
          accessibleText: 'Cat resting comfortably inside a spacious cardboard box.',
          caption: 'Clearance around paws -> ADEQUATE',
        },
      },
    ],
    correctBoundaryId: 'compact-box',
    successPhysicsNote:
      'Boundary mismatch proven! When container walls clip inside shoulder width, TOO + adjective expresses excess restraint.',
  },
  {
    id: 'puzzle-fence-peak-timing',
    order: 14,
    title: 'Fence Apex Slow-Mo Lock',
    level: 'B1',
    mechanic: 'slowmo-timing',
    mechanicLabel: 'Slow-Mo Timing',
    xpReward: 25,
    requiresSlowMo: true,
    prompt: 'Scrub the fence vault in Slow-Mo and capture the exact apex window (40%–65%) high above the top rail.',
    ruPrompt: 'Замедлив прыжок через забор, поймай верхнюю точку дуги (40%–65%) над перекладиной.',
    physicsGoal: 'Lock the Slow-Mo scrubber inside 40%–65% while flying directly above the fence.',
    hint: 'Wait until the cat clears the wooden rail at center span (between 40% and 65%) and lock the frame!',
    ruHint: 'Поймай центр дуги ровно над перекладиной (40%–65%) и нажми Lock Frame.',
    sentenceBeforeGap: 'At mid-air apex, the cat sails',
    sentenceAfterGap: 'the wooden garden fence.',
    phraseOptions: ['over', 'into', 'under', 'inside'],
    correctPhrase: 'over',
    baseScene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      stageTheme: 'garden',
      accessibleText: 'Cat vaulting in slow motion above the wooden garden fence.',
      caption: 'Lock Slow-Mo right above the fence top rail.',
    },
    targetMarker: { x: 0, y: 1.48, z: 0, label: 'Fence Apex Zone' },
    timingWindow: {
      minPercent: 40,
      maxPercent: 65,
      targetBadge: 'Apex Over Rail',
      instruction: 'Lock the scrubber between 40% and 65% directly above z = 0 fence rail.',
    },
    successPhysicsNote:
      'Apex captured! OVER traces an airborne arc sweeping vertically clear above a barrier without touching it.',
  },
  {
    id: 'puzzle-stair-climb-arc',
    order: 15,
    title: 'Stepped Ascent Push',
    level: 'B2',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Elevation Reach',
    xpReward: 30,
    prompt: 'Calibrate forward climbing reach (0.75×–1.05×) so every paw hits all four rising stair treads cleanly.',
    ruPrompt: 'Откалибруй шаг подъёма (0.75×–1.05×), чтобы лапы чётко прошли все четыре ступени вверх.',
    physicsGoal: 'Reach scale between 0.75x and 1.05x carries steps smoothly to y = 1.04 m.',
    hint: 'Below 0.75x stalls on step two; above 1.05x leaps past the top landing.',
    ruHint: 'Меньше 0.75x кот застревает внизу, а больше 1.05x перелетает верхнюю ступень.',
    sentenceBeforeGap: 'Step by step, the agile cat climbs',
    sentenceAfterGap: 'the sunlit oak staircase.',
    phraseOptions: ['up', 'under', 'between', 'behind'],
    correctPhrase: 'up',
    baseScene: {
      sceneId: 'stairs',
      action: 'climbUp',
      mood: 'curious',
      stageTheme: 'library',
      accessibleText: 'Cat climbing four rising oak stairs.',
      caption: 'Tune climbing reach cleanly up the 4-riser staircase.',
    },
    targetMarker: { x: 0.95, y: 1.04, z: 0, label: 'Top Stair Landing' },
    tunerConfig: {
      paramKind: 'reachScale',
      label: 'Step Climb Reach',
      unit: '×',
      min: 0.35,
      max: 1.35,
      step: 0.05,
      initialValue: 0.45,
      validMin: 0.75,
      validMax: 1.05,
      barrierNote: '4-Riser Top Tread y = 1.04 m',
    },
    successPhysicsNote:
      'Elevation climbed! UP combines horizontal progression with steady vertical gain across stepped terrain.',
  },
  {
    id: 'puzzle-passive-camera-shift',
    order: 16,
    title: 'Clause Weight & Result Flow',
    level: 'C1',
    mechanic: 'vector-choice',
    mechanicLabel: 'Clause Vector',
    xpReward: 35,
    prompt: 'Select the linked cause-to-result bridge vector that drives momentum cleanly forward into a consequence.',
    ruPrompt: 'Выбери прямой вектор причины и следствия по мосту, чтобы результат вытекал из условия.',
    physicsGoal: 'Link left Cause plinth directly toward right Result plinth via So/Therefore momentum.',
    hint: 'SO pushes weight forward from Cause (left) to Result (right); BECAUSE pulls attention back toward origin.',
    ruHint: 'SO толкает вектор вперёд от причины к следствию, а BECAUSE возвращает фокус назад к причине.',
    sentenceBeforeGap: 'The harbor lantern glowed brightly,',
    sentenceAfterGap: 'every boat steered safely ashore.',
    phraseOptions: ['so', 'although', 'unless', 'despite'],
    correctPhrase: 'so',
    baseScene: {
      sceneId: 'clause-bridge',
      action: 'linkCauseEffect',
      mood: 'teaching',
      clauseLabels: ['CAUSE: LANTERN LIT', 'SO →', 'RESULT: SAFE PORT'],
      stageTheme: 'arena',
      accessibleText: 'Cause and effect plinths joined across a lit clause bridge.',
      caption: 'Select the forward result vs. inverted emphasis flow.',
    },
    targetMarker: { x: 0.98, y: 0.42, z: 0, label: 'Result Plinth' },
    vectorOptions: [
      {
        id: 'vec-cause-result',
        label: 'Forward Flow (Cause → Result)',
        vectorSummary: 'x: -0.98 m → +0.98 m driven consequence',
        scene: {
          sceneId: 'clause-bridge',
          action: 'linkCauseEffect',
          mood: 'happy',
          clauseLabels: ['LANTERN GLOWED', 'SO →', 'BOATS SAFE'],
          stageTheme: 'arena',
          accessibleText: 'Cat walks forward along the bridge from Cause plinth to Result plinth.',
          caption: 'Cause triggers forward momentum into Result.',
        },
      },
      {
        id: 'vec-inverted-back',
        label: 'Fronted Flip (Result → Origin)',
        vectorSummary: 'Reverses order back toward left spotlight',
        scene: {
          sceneId: 'clause-bridge',
          action: 'invertClauses',
          mood: 'curious',
          clauseLabels: ['INVERTED', 'REVERSE ←', 'EMPHASIS'],
          stageTheme: 'arena',
          accessibleText: 'Cat flips weight backward onto the front focus plinth.',
          caption: 'Backward inversion focuses cause emphasis instead of result.',
        },
      },
    ],
    correctVectorId: 'vec-cause-result',
    successPhysicsNote:
      'Clause vector aligned! Coordinating "so" transfers impulse linearly from Cause into Result.',
  },
  {
    id: 'puzzle-concessive-vault-c2',
    order: 17,
    title: 'Albeit Fence Margin Arc',
    level: 'C2',
    mechanic: 'trajectory-tuner',
    mechanicLabel: 'Concessive Margin',
    xpReward: 40,
    prompt: 'Tune the vault apex strictly inside the narrow clearance band (1.15–1.45 m) — cleared cleanly, albeit with minimal margin!',
    ruPrompt: 'Настрой пик прыжка в узком коридоре 1.15–1.45 м — чисто, хотя и с минимальным запасом (albeit).',
    physicsGoal: 'Peak height between 1.15 m and 1.45 m clears the 0.85 m rail without overshooting.',
    hint: 'ALBEIT qualifies a success with a subtle caveat ("even though with minimal margin"); keep arc between 1.15 m and 1.45 m.',
    ruHint: 'ALBEIT уточняет успех небольшой оговоркой («хотя и с минимальным запасом»). Диапазон: 1.15–1.45 м.',
    sentenceBeforeGap: 'The agile cat cleared the wooden fence,',
    sentenceAfterGap: 'with barely a whisper of height to spare.',
    phraseOptions: ['albeit', 'lest', 'whereby', 'notwithstanding'],
    correctPhrase: 'albeit',
    baseScene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      stageTheme: 'garden',
      accessibleText: 'Cat vaults over the wooden fence within a tight clearance margin.',
      caption: 'Tune tight concessive clearance (1.15–1.45 m) above rail.',
    },
    targetMarker: { x: 0, y: 1.3, z: 0.72, label: 'Narrow Clear Zone' },
    tunerConfig: {
      paramKind: 'arcPeakY',
      label: 'Vault Apex Height',
      unit: 'm',
      min: 0.65,
      max: 1.9,
      step: 0.05,
      initialValue: 0.8,
      validMin: 1.15,
      validMax: 1.45,
      barrierNote: 'Fence Top Rail y = 0.85 m',
    },
    successPhysicsNote:
      'Precision margin mastered! Formal "albeit" attaches a crisp qualifying concession directly to the main clause.',
  },
  {
    id: 'puzzle-inversion-bridge-c2',
    order: 18,
    title: 'Negative Inversion Pivot',
    level: 'C2',
    mechanic: 'vector-choice',
    mechanicLabel: 'Inversion Pivot',
    xpReward: 45,
    prompt: 'Activate the inverted emphasis vector that fronts "Scarcely had..." before pairing with its correlative timing linker.',
    ruPrompt: 'Выбери вектор инверсии для усиления «Scarcely had...» и подбери точный парный союз времени.',
    physicsGoal: 'Fronted negative adverbial ("Scarcely had...") pulls spotlight emphasis back onto the inverted pivot plinth.',
    hint: '"Scarcely / Hardly had..." pairs strictly with "when" (unlike "No sooner ... than").',
    ruHint: 'Конструкция «Scarcely / Hardly had...» всегда требует парного союза «when» (а «No sooner» — «than»).',
    sentenceBeforeGap: 'Scarcely had the harbor fog lifted',
    sentenceAfterGap: 'the nimble cat dashed onto the stone bridge.',
    phraseOptions: ['when', 'than', 'until', 'whereas'],
    correctPhrase: 'when',
    baseScene: {
      sceneId: 'clause-bridge',
      action: 'invertClauses',
      mood: 'teaching',
      clauseLabels: ['SCARCELY HAD...', 'WHEN →', 'CAT DASHED'],
      stageTheme: 'arena',
      accessibleText: 'Cat performs an inverted emphasis turn on the fronted clause plinth.',
      caption: 'Pair negative inversion ("Scarcely had") with its exact vector & linker.',
    },
    targetMarker: { x: -0.98, y: 0.42, z: 0, label: 'Inverted Focus Plinth' },
    vectorOptions: [
      {
        id: 'vec-inverted-pivot',
        label: 'Fronted Inversion (Scarcely had... → when)',
        vectorSummary: 'Pivots spotlight back to inverted auxiliary clause',
        scene: {
          sceneId: 'clause-bridge',
          action: 'invertClauses',
          mood: 'happy',
          clauseLabels: ['SCARCELY HAD...', 'WHEN →', 'DASHED'],
          stageTheme: 'arena',
          accessibleText: 'Cat shifts onto the fronted inversion focus plinth.',
          caption: 'Negative inversion locks dramatic immediacy onto the opening clause.',
        },
      },
      {
        id: 'vec-linear-forward',
        label: 'Plain Chronological (Uninverted)',
        vectorSummary: 'Standard left-to-right flow without fronted auxiliary',
        scene: {
          sceneId: 'clause-bridge',
          action: 'linkCauseEffect',
          mood: 'curious',
          clauseLabels: ['PLAIN ORDER', 'SO →', 'DELAYED'],
          stageTheme: 'arena',
          accessibleText: 'Cat walks in standard uninverted order across the bridge.',
          caption: 'Plain forward order misses the fronted negative inversion focus.',
        },
      },
    ],
    correctVectorId: 'vec-inverted-pivot',
    successPhysicsNote:
      'C2 Inversion mastered! "Scarcely had + subject + past participle ... when" creates immediate dramatic sequence.',
  },
];

export type PhysicsLevelFilter = 'ALL' | 'A1-A2' | 'B1-B2' | 'C1-C2';

export const PHYSICS_LEVEL_FILTERS: Array<{ id: PhysicsLevelFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'A1-A2', label: 'A1–A2' },
  { id: 'B1-B2', label: 'B1–B2' },
  { id: 'C1-C2', label: 'C1–C2' },
];

export function filterPhysicsPuzzlesByLevel(
  levelFilter: PhysicsLevelFilter = 'ALL'
): PhysicsPuzzleDefinition[] {
  if (levelFilter === 'A1-A2') {
    return PHYSICS_PUZZLES.filter((p) => p.level === 'A1' || p.level === 'A2');
  }
  if (levelFilter === 'B1-B2') {
    return PHYSICS_PUZZLES.filter((p) => p.level === 'B1' || p.level === 'B2');
  }
  if (levelFilter === 'C1-C2') {
    return PHYSICS_PUZZLES.filter((p) => p.level === 'C1' || p.level === 'C2');
  }
  return PHYSICS_PUZZLES;
}

export function buildPuzzlePreviewScene(
  puzzle: PhysicsPuzzleDefinition,
  attempt: PuzzleAttemptInput
): SceneSpec {
  if (puzzle.mechanic === 'vector-choice' && puzzle.vectorOptions && attempt.selectedVectorId) {
    const match = puzzle.vectorOptions.find((v) => v.id === attempt.selectedVectorId);
    if (match) return match.scene;
  }
  if (
    puzzle.mechanic === 'boundary-fit' &&
    puzzle.boundaryOptions &&
    attempt.selectedBoundaryId
  ) {
    const match = puzzle.boundaryOptions.find((b) => b.id === attempt.selectedBoundaryId);
    if (match) return match.scene;
  }
  return puzzle.baseScene;
}

export function evaluatePhysicsPuzzleAttempt(
  puzzle: PhysicsPuzzleDefinition,
  attempt: PuzzleAttemptInput
): PuzzleEvaluationResult {
  const phrasePassed = attempt.selectedPhrase === puzzle.correctPhrase;
  let physicsPassed = false;
  let physicsFeedback = '';

  switch (puzzle.mechanic) {
    case 'trajectory-tuner': {
      const cfg = puzzle.tunerConfig!;
      const val = attempt.tunerValue ?? cfg.initialValue;
      if (val >= cfg.validMin && val <= cfg.validMax) {
        physicsPassed = true;
        physicsFeedback = `${cfg.label} (${val.toFixed(2)}${cfg.unit}) hits the target zone cleanly!`;
      } else if (val < cfg.validMin) {
        physicsPassed = false;
        physicsFeedback =
          cfg.paramKind === 'catScale'
            ? `Too tall/short? Scale ${val.toFixed(2)}× needs <= ${cfg.validMax.toFixed(2)}× to clear underside.`
            : `${cfg.label} (${val.toFixed(2)}${cfg.unit}) is too low/short — blocked before target (needs >= ${cfg.validMin.toFixed(2)}${cfg.unit}).`;
      } else {
        physicsPassed = false;
        physicsFeedback =
          cfg.paramKind === 'catScale'
            ? `Crouch scale ${val.toFixed(2)}× collides with the ${cfg.barrierNote.toLowerCase()} — lower to <= ${cfg.validMax.toFixed(2)}×.`
            : `${cfg.label} (${val.toFixed(2)}${cfg.unit}) overshoots the landing zone (stay <= ${cfg.validMax.toFixed(2)}${cfg.unit}).`;
      }
      break;
    }

    case 'vector-choice': {
      const chosenId = attempt.selectedVectorId ?? null;
      if (!chosenId) {
        physicsPassed = false;
        physicsFeedback = 'Select a 3D movement vector first.';
      } else if (chosenId === puzzle.correctVectorId) {
        physicsPassed = true;
        physicsFeedback = 'Vector aligned! The path connects origin to target cleanly.';
      } else {
        physicsPassed = false;
        physicsFeedback =
          'That vector misses the target path — check arrow direction and endpoint.';
      }
      break;
    }

    case 'boundary-fit': {
      const chosenId = attempt.selectedBoundaryId ?? null;
      if (!chosenId) {
        physicsPassed = false;
        physicsFeedback = 'Choose a boundary configuration on stage.';
      } else if (chosenId === puzzle.correctBoundaryId) {
        physicsPassed = true;
        physicsFeedback = 'Boundary calibrated! Volume and spotlight match the physical goal.';
      } else {
        physicsPassed = false;
        physicsFeedback =
          'Boundary mismatch — inspect the wireframe envelope and try the other zone.';
      }
      break;
    }

    case 'slowmo-timing': {
      const win = puzzle.timingWindow!;
      const pct = attempt.capturedTimingPercent;
      if (pct === null || pct === undefined) {
        physicsPassed = false;
        physicsFeedback = `Use Slow-Mo to scrub between ${win.minPercent}% and ${win.maxPercent}% (${win.targetBadge}).`;
      } else if (pct >= win.minPercent && pct <= win.maxPercent) {
        physicsPassed = true;
        physicsFeedback = `Frame locked at ${pct}% — right on ${win.targetBadge}!`;
      } else if (pct < win.minPercent) {
        physicsPassed = false;
        physicsFeedback = `Locked at ${pct}% (too early — still approaching before ${win.minPercent}%).`;
      } else {
        physicsPassed = false;
        physicsFeedback = `Locked at ${pct}% (too late — already passed ${win.maxPercent}%).`;
      }
      break;
    }
  }

  const phraseFeedback = phrasePassed
    ? `Phrase complete: "${puzzle.sentenceBeforeGap} ${puzzle.correctPhrase} ${puzzle.sentenceAfterGap}"`
    : attempt.selectedPhrase
      ? `"${attempt.selectedPhrase}" does not match the 3D spatial physics here.`
      : 'Pick the word or phrase that describes this 3D physics motion.';

  const passed = physicsPassed && phrasePassed;
  return {
    passed,
    physicsPassed,
    phrasePassed,
    physicsFeedback,
    phraseFeedback,
    markerStatus: passed ? 'hit' : physicsPassed ? 'target' : 'miss',
  };
}
