import {
  ContrastSceneEntry,
  ExerciseItem,
  SceneSpec,
} from '../types/learning';

export interface ContrastSide {
  label: string;
  badge: string;
  explanation: string;
  ruExplanation?: string;
  vectorFormula?: string;
  scene: SceneSpec;
}

export interface ResolvedContrastPair {
  correctSide: ContrastSide;
  incorrectSide: ContrastSide;
}

function scenesAreEquivalent(a: SceneSpec, b: SceneSpec): boolean {
  return (
    a.sceneId === b.sceneId &&
    a.action === b.action &&
    (a.highlight ?? 'none') === (b.highlight ?? 'none') &&
    (a.boxSize ?? 'normal') === (b.boxSize ?? 'normal') &&
    (a.characterCount ?? 1) === (b.characterCount ?? 1) &&
    (a.timeDisplay?.kind ?? '') === (b.timeDisplay?.kind ?? '') &&
    (a.timeDisplay?.label ?? '') === (b.timeDisplay?.label ?? '')
  );
}

function normalizeChoiceText(text: string): string {
  return text.trim().toLowerCase();
}

function pickContrastingOption(exercise: ExerciseItem, submittedAnswer: string, feedback: 'correct' | 'wrong'): string {
  const trimmed = submittedAnswer.trim();
  if (feedback === 'wrong' && trimmed.length > 0 && trimmed !== exercise.correctAnswer) {
    return trimmed;
  }

  if (exercise.options && exercise.options.length > 1) {
    const withExplicitScene = exercise.options.find(
      (opt) => opt !== exercise.correctAnswer && Boolean(exercise.contrastScenes?.[opt])
    );
    if (withExplicitScene) return withExplicitScene;

    const withContrastNote = exercise.options.find(
      (opt) => opt !== exercise.correctAnswer && Boolean(exercise.contrastFeedback?.[opt])
    );
    if (withContrastNote) return withContrastNote;

    const firstOther = exercise.options.find((opt) => opt !== exercise.correctAnswer);
    if (firstOther) return firstOther;
  }

  if (exercise.erroneousSentence && exercise.erroneousSentence !== exercise.correctAnswer) {
    return exercise.erroneousSentence;
  }

  const lower = normalizeChoiceText(exercise.correctAnswer);
  if (/\binto\b/.test(lower)) return 'out of';
  if (/\bout of\b/.test(lower)) return 'into';
  if (/\bthrough\b/.test(lower)) return 'over';
  if (/\bacross\b/.test(lower)) return 'into';
  if (/\bpast\b/.test(lower)) return 'under';
  if (/\bover\b/.test(lower)) return 'under';
  if (/\bunder\b/.test(lower)) return 'on';
  if (/\bin front of\b/.test(lower)) return 'behind';
  if (/\bbehind\b/.test(lower)) return 'in front of';
  if (/\bbetween\b/.test(lower)) return 'in front of';
  if (/\babove\b/.test(lower)) return 'under';
  if (/\bwon\b|\bwin\b/.test(lower)) return 'beat';
  if (/\bbeat\b/.test(lower)) return 'won';
  if (/\bthere are\b/.test(lower)) return 'There is';
  if (/\bthere is\b/.test(lower)) return 'There are';
  if (/\bup\b/.test(lower)) return 'down';
  if (/\bdown\b/.test(lower)) return 'up';
  if (/\boff\b/.test(lower)) return 'on';
  if (/\bborrow\b/.test(lower)) return 'lend';
  if (/\blend\b/.test(lower)) return 'borrow';
  if (/\bbring\b/.test(lower)) return 'take';
  if (/\btake\b/.test(lower)) return 'bring';
  if (/\blook for\b/.test(lower)) return 'find';
  if (/\bfind\b|\bfound\b/.test(lower)) return 'look for';
  if (/\blisten to\b/.test(lower)) return 'hear';
  if (/\bhear\b/.test(lower)) return 'listen to';
  if (/\bwatch\b/.test(lower)) return 'see';
  if (/\bsee\b/.test(lower)) return 'watch';
  if (/\bexcited\b/.test(lower)) return 'exciting';
  if (/\bbored\b/.test(lower)) return 'boring';
  if (/\bboring\b/.test(lower)) return 'bored';
  if (/\btall enough\b/.test(lower)) return 'too tall';
  if (/\braises\b/.test(lower)) return 'rises';
  if (/\brose\b|\bris(?:e|es|en)\b/.test(lower)) return 'raised';
  if (/\braised\b|\braise\b/.test(lower)) return 'rises';
  if (/\bsaid\b|\bsays\b|\bsay\b/.test(lower)) return 'told';
  if (/\btold\b|\btells\b|\btell\b/.test(lower)) return 'said';
  if (/\blearn(?:s|ed)?\b/.test(lower)) return 'teach';
  if (/\btaught\b|\bteach(?:es)?\b/.test(lower)) return 'learn';
  if (/\bmake(?:s)?\b|\bmade\b/.test(lower)) return 'do';
  if (/\bdo(?:es)?\b/.test(lower)) return 'make';
  if (/\blose(?:s)?\b|\blost\b/.test(lower)) return 'miss';
  if (/\bmiss(?:es|ed)?\b/.test(lower)) return 'lose';
  if (/\bremember(?:s|ed)?\b/.test(lower)) return 'remind';
  if (/\bremind(?:s|ed)?\b/.test(lower)) return 'remember';
  if (/\bat\b/.test(lower)) return 'in';
  if (/\bon\b/.test(lower)) return 'in';
  if (/\bin\b/.test(lower)) return 'on';
  if (lower === 'a') return 'to';
  if (lower === 'sleeps' || lower.includes('sleeps')) return 'The cat eats fish.';
  if (lower === 'the cat eats fish.') return 'Fish eats the cat.';
  if (lower === 'are') return 'is';
  if (lower === 'is') return 'are';

  return `Alternative to "${exercise.correctAnswer}"`;
}

function inferSpatialDescriptor(
  choiceText: string,
  baseScene: SceneSpec,
  exercise: ExerciseItem,
  isCorrect: boolean
): { explanation: string; ruExplanation?: string; vectorFormula?: string; scene: SceneSpec } {
  const lower = normalizeChoiceText(choiceText);
  const tag = exercise.reviewTag.toLowerCase();
  const promptLower = normalizeChoiceText(exercise.prompt + ' ' + (exercise.gapTemplate ?? ''));

  // 1. Check explicit contrastScenes first
  const explicit: ContrastSceneEntry | undefined = exercise.contrastScenes?.[choiceText];
  if (explicit) {
    return {
      explanation:
        explicit.note ??
        (isCorrect ? exercise.explanation : exercise.contrastFeedback?.[choiceText] ?? exercise.explanation),
      ruExplanation: explicit.ruNote ?? (isCorrect ? exercise.ruExplanation : undefined),
      vectorFormula: explicit.vectorFormula,
      scene: explicit.scene,
    };
  }

  // 2. Time expressions (months / days / clock coordinates)
  if (tag.includes('time') || baseScene.sceneId === 'calendar-clock') {
    const firstPart = lower.split('/')[0].trim();
    if (firstPart === 'in' || /\bin\s+(june|july|may|monday|2026)/.test(lower)) {
      return {
        explanation:
          'IN creates a wide 3D time container (months/years) — wrong for a single day tile like Monday.',
        ruExplanation:
          'IN — широкий контейнер времени (месяцы, годы), поэтому не подходит к одной плитке дня.',
        vectorFormula: '[ Wide Time Container: JUNE ] = IN',
        scene: {
          sceneId: 'calendar-clock',
          action: 'idle',
          mood: isCorrect ? 'happy' : 'curious',
          timeDisplay: { kind: 'month', label: 'JUNE' },
          accessibleText: 'Cat beside calendar displaying wide month container JUNE.',
          caption: isCorrect ? 'IN · Wide 3D time container' : 'IN puts an event inside a wide month box',
        },
      };
    }
    if (firstPart === 'on' || /\bon\s+(monday|friday|tuesday)/.test(lower)) {
      return {
        explanation:
          'ON pins an event onto a single flat 2D calendar day tile (e.g. on Monday / on Friday).',
        ruExplanation:
          'ON крепит событие на плоскую 2D-плитку конкретного дня календаря.',
        vectorFormula: 'Event ┴ [Calendar Day Tile: MON 5] = ON',
        scene: {
          sceneId: 'calendar-clock',
          action: 'idle',
          mood: isCorrect ? 'happy' : 'curious',
          timeDisplay: { kind: 'day', label: 'MON 5' },
          accessibleText: 'Cat beside calendar tile showing MON 5.',
          caption: isCorrect ? 'ON · Flat 2D calendar day tile' : 'ON pins onto a single day tile',
        },
      };
    }
    if (firstPart === 'at' || /\bat\s+(eight|8:00|monday|june)/.test(lower)) {
      return {
        explanation:
          'AT snaps onto one razor-sharp coordinate tick on the clock dial (e.g. at 8:00), not a whole day or month.',
        ruExplanation:
          'AT попадает точно в деление на циферблате (at 8:00), а не в день недели.',
        vectorFormula: 'Clock Needle ● [8:00 Pinpoint] = AT',
        scene: {
          sceneId: 'calendar-clock',
          action: 'waitBeside',
          mood: isCorrect ? 'idle' : 'surprised',
          timeDisplay: { kind: 'clock', label: '8:00' },
          accessibleText: 'Cat standing beside clock pinpoint showing 8:00.',
          caption: isCorrect ? 'AT · Exact clock coordinate' : 'AT locks onto an exact clock tick',
        },
      };
    }
    if (/\bunder\b/.test(lower)) {
      return {
        explanation:
          '"Under" places weight physically below furniture in 3D space — never on a calendar day tile.',
        ruExplanation: '"Under" — физически под объектом в пространстве, а не на календаре.',
        vectorFormula: '[Object] ↓ Under Furniture',
        scene: {
          sceneId: 'sofa',
          action: 'hideUnder',
          mood: 'curious',
          accessibleText: 'Cat crouching underneath the sofa.',
          caption: 'UNDER · Directly beneath furniture',
        },
      };
    }
  }

  // 3. Articles & Conversion: [a] brush vs [to] brush
  if (tag === 'parts-of-speech' || promptLower.includes('brush')) {
    if (lower === 'a' || lower.includes('a brush') || lower.includes('a green brush')) {
      return {
        explanation:
          '[a] packages one static physical brush resting quietly on the table surface.',
        ruExplanation:
          'Артикль [a] упаковывает один статичный предмет на столе (a brush).',
        vectorFormula: '[a] Object Packaging = static physical item',
        scene: {
          sceneId: 'table-counter',
          action: 'waitBeside',
          mood: 'curious',
          accessibleText: 'A green brush packaged neatly on the counter.',
          caption: '[a] brush · Static packaged object',
        },
      };
    }
    if (lower === 'to' || lower.includes('to brush')) {
      return {
        explanation:
          '[to] fires a directional launch vector — activating the brushing motion onto fur instead of handing over a tool.',
        ruExplanation:
          'Частица [to] запускает вектор действия по шерсти вместо передачи самого предмета.',
        vectorFormula: '[to →] Launch Vector = active motion',
        scene: {
          sceneId: 'two-cats-exchange',
          action: 'giveObject',
          mood: 'happy',
          characterCount: 2,
          accessibleText: 'Cat launching an active grooming vector toward its friend.',
          caption: '[to →] brush · Active launch vector',
        },
      };
    }
  }

  // 4. Spatial Prepositions & Movement Vectors
  if (/\binto\b/.test(lower)) {
    return {
      explanation:
        'INTO crosses the outer box boundary inward from outside to inside.',
      ruExplanation: 'INTO пересекает границу коробки снаружи внутрь.',
      vectorFormula: 'Outside ──(INTO ▣)──▶ Inside Box',
      scene: {
        sceneId: 'box-place',
        action: 'jumpInto',
        mood: isCorrect ? 'happy' : 'curious',
        accessibleText: 'Cat arcing inward into the mint box.',
        caption: 'INTO · Boundary crossing inward',
      },
    };
  }
  if (/\bout of\b/.test(lower)) {
    return {
      explanation:
        'OUT OF crosses the container boundary outward from inside to the floor.',
      ruExplanation: 'OUT OF выводит траекторию изнутри коробки наружу.',
      vectorFormula: 'Inside Box ──(OUT OF ↗)──▶ Outside Floor',
      scene: {
        sceneId: 'box-place',
        action: 'jumpOutOf',
        mood: 'happy',
        accessibleText: 'Cat leaping out from inside the box onto the floor.',
        caption: 'OUT OF · Boundary crossing outward',
      },
    };
  }
  if (/\bthrough\b/.test(lower)) {
    return {
      explanation:
        'THROUGH penetrates an enclosed 3D tube from one opening straight out the other side.',
      ruExplanation: 'THROUGH проходит сквозь замкнутый 3D-туннель от входа до выхода.',
      vectorFormula: 'Entry ══(THROUGH)══▶ Exit inside 3D tunnel',
      scene: {
        sceneId: 'tunnel-path',
        action: 'moveThrough',
        mood: 'happy',
        accessibleText: 'Cat running cleanly inside and through the mint tunnel.',
        caption: 'THROUGH · 3D tunnel penetration',
      },
    };
  }
  if (/\bacross\b/.test(lower)) {
    return {
      explanation:
        'ACROSS glides side-to-side over a flat 2D open plane from one edge to the opposite edge.',
      ruExplanation: 'ACROSS пересекает плоскую 2D-поверхность от края до края.',
      vectorFormula: 'Edge A ──(ACROSS 2D Plane)──▶ Edge B',
      scene: {
        sceneId: 'rug-chair',
        action: 'moveAcross',
        mood: 'happy',
        accessibleText: 'Cat moving side-to-side across the flat mint rug.',
        caption: 'ACROSS · 2D surface crossing',
      },
    };
  }
  if (/\bpast\b/.test(lower)) {
    return {
      explanation:
        'PAST slips along an exterior bypass lane beside and beyond an object without entering or going under.',
      ruExplanation: 'PAST проходит по касательной мимо объекта сбоку и дальше.',
      vectorFormula: 'Start ──(PAST Bypass)──▶ Beyond Object',
      scene: {
        sceneId: 'rug-chair',
        action: 'movePast',
        mood: 'idle',
        accessibleText: 'Cat running along the bypass path beside the chair.',
        caption: 'PAST · Outside trajectory bypass',
      },
    };
  }
  if (/\bover\b/.test(lower) && !/\bgot over\b/.test(lower)) {
    return {
      explanation:
        'OVER launches on a high curved arc clearing ABOVE the obstacle rather than passing inside.',
      ruExplanation: 'OVER описывает высокую дугу перелёта НАД препятствием.',
      vectorFormula: 'Side A ⌒(OVER Barrier)⌒▶ Side B',
      scene: {
        sceneId: 'fence',
        action: 'jumpOver',
        mood: 'happy',
        accessibleText: 'Cat arcing high above a mint fence.',
        caption: 'OVER · High clearance arc above barrier',
      },
    };
  }
  if (/\bunder\b/.test(lower)) {
    return {
      explanation:
        'UNDER anchors directly beneath an overhead shelter or piece of furniture.',
      ruExplanation: 'UNDER размещает объект строго под укрытием или мебелью.',
      vectorFormula: '[Furniture Ceiling] / ↓ [Cat UNDER]',
      scene: {
        sceneId: 'sofa',
        action: 'hideUnder',
        mood: 'curious',
        accessibleText: 'Cat crouching underneath the mint sofa.',
        caption: 'UNDER · Positioned beneath cover',
      },
    };
  }
  if (/\bin front of\b/.test(lower)) {
    const useSofa = baseScene.sceneId === 'sofa' || promptLower.includes('sofa');
    return {
      explanation: useSofa
        ? 'IN FRONT OF places the kitten ahead of the mint sofa along your front sightline.'
        : 'IN FRONT OF places the cat ahead of the box along your front sightline.',
      ruExplanation: useSofa
        ? 'IN FRONT OF ставит котёнка перед диваном на переднем плане.'
        : 'IN FRONT OF ставит кота на передний план перед коробкой.',
      vectorFormula: useSofa
        ? '[Viewer] ──▶ [Cat IN FRONT] ──▶ [Mint Sofa]'
        : '[Viewer] ──▶ [Cat IN FRONT] ──▶ [Mint Box]',
      scene: {
        sceneId: useSofa ? 'sofa' : 'box-place',
        action: 'sitInFront',
        mood: 'happy',
        accessibleText: useSofa
          ? 'Cat sitting in front of the mint sofa.'
          : 'Cat sitting in front of the mint box.',
        caption: 'IN FRONT OF · Foreground depth',
      },
    };
  }
  if (/\bbehind\b/.test(lower)) {
    const useSofa = baseScene.sceneId === 'sofa' || promptLower.includes('sofa');
    return {
      explanation: useSofa
        ? 'BEHIND places the kitten behind the mint sofa on the far side of your sightline.'
        : 'BEHIND places the cat behind the box on the far side of your sightline.',
      ruExplanation: useSofa
        ? 'BEHIND прячет котёнка позади мятного дивана.'
        : 'BEHIND прячет кота за задней стенкой коробки.',
      vectorFormula: useSofa
        ? '[Viewer] ──▶ [Mint Sofa] ──▶ [Kitten BEHIND]'
        : '[Viewer] ──▶ [Mint Box] ──▶ [Cat BEHIND]',
      scene: {
        sceneId: useSofa ? 'sofa' : 'box-place',
        action: 'sitBehind',
        mood: 'curious',
        accessibleText: useSofa
          ? 'Kitten hiding behind the mint sofa.'
          : 'Cat hiding behind the mint box.',
        caption: 'BEHIND · Rear depth occlusion',
      },
    };
  }
  if (/\bbetween\b/.test(lower)) {
    return {
      explanation:
        'BETWEEN centers the white cat directly between two flanking anchors.',
      ruExplanation: 'BETWEEN центрирует кота ровно между двумя крайними опорами.',
      vectorFormula: '[Anchor A] ◀── [Cat BETWEEN] ──▶ [Anchor B]',
      scene: {
        sceneId: 'two-cats-exchange',
        action: 'sitBetween',
        mood: 'happy',
        characterCount: 3,
        highlight: 'speaker',
        accessibleText: 'White cat centered between two companion cats.',
        caption: 'BETWEEN · Two-anchor midpoint',
      },
    };
  }
  if (/\babove\b/.test(lower)) {
    return {
      explanation:
        'ABOVE floats vertically higher than the box with a clear gap of air underneath.',
      ruExplanation: 'ABOVE держит объект выше коробки с воздушным зазором без касания.',
      vectorFormula: '[Cat] ↑ (Air Gap) ↑ [Mint Box] = ABOVE',
      scene: {
        sceneId: 'box-place',
        action: 'hoverAbove',
        mood: 'happy',
        accessibleText: 'Cat floating above the mint box.',
        caption: 'ABOVE · Vertical air gap',
      },
    };
  }
  if (/\bclimb up\b|\bup\b|\bgot up\b|\bget up\b/.test(lower)) {
    return {
      explanation:
        'UP / GET UP pushes energy along a rising vertical vector toward a higher level.',
      ruExplanation: 'UP / GET UP направляет вектор вертикально вверх.',
      vectorFormula: 'Low Level ──(↑ UP)──▶ Higher Level',
      scene: {
        sceneId: 'stairs',
        action: 'climbUp',
        mood: 'happy',
        accessibleText: 'Cat climbing upward along mint stairs.',
        caption: 'UP · Upward vertical motion vector',
      },
    };
  }
  if (/\bcalm down\b/.test(lower) || baseScene.action === 'calmDown' || (/\bdown\b/.test(lower) && promptLower.includes('calm'))) {
    return {
      explanation:
        'CALM DOWN drops agitated energy downward toward a peaceful, low-energy rest baseline.',
      ruExplanation: 'CALM DOWN снижает всплеск возбуждения вниз к спокойному отдыху.',
      vectorFormula: '[High Jitter] ──(↓ DOWN)──▶ [Calm Rest]',
      scene: {
        sceneId: baseScene.sceneId === 'sofa' ? 'sofa' : 'studio-neutral',
        action: 'calmDown',
        mood: 'happy',
        accessibleText: 'Cat settling calmly down with low-energy posture.',
        caption: 'calm down · energy drops ↓ to flat calm',
      },
    };
  }
  if (/\bdown\b/.test(lower)) {
    return {
      explanation:
        'DOWN drops height or agitation downward toward a flat calm baseline.',
      ruExplanation: 'DOWN снижает высоту или возбуждение вниз к спокойному уровню.',
      vectorFormula: 'High Level ──(↓ DOWN)──▶ Calm Baseline',
      scene: {
        sceneId: 'stairs',
        action: 'climbDown',
        mood: 'idle',
        accessibleText: 'Cat stepping downward along mint stairs.',
        caption: 'DOWN · Downward vertical motion vector',
      },
    };
  }
  if (/\boff\b|\bjumped off\b/.test(lower)) {
    return {
      explanation:
        'OFF breaks surface contact, launching downward off the supporting plane.',
      ruExplanation: 'OFF отрывает от плоской поверхности вниз.',
      vectorFormula: '[Surface Plane] ↘(OFF) Floor',
      scene: {
        sceneId: 'table-counter',
        action: 'jumpOff',
        mood: 'happy',
        accessibleText: 'Cat leaping off the flat counter surface.',
        caption: 'OFF · Detaching downward from surface',
      },
    };
  }

  // Place IN vs ON vs AT
  if (/\bat\b/.test(lower) && (baseScene.sceneId === 'doorway' || tag.includes('place') || lower.includes('door'))) {
    return {
      explanation:
        'AT drops an exact pinpoint coordinate marker right at the doorway threshold.',
      ruExplanation: 'AT ставит точную точку-координату у порога двери.',
      vectorFormula: '● [Doorway Coordinate Pin] = AT',
      scene: {
        sceneId: 'doorway',
        action: 'waitBeside',
        mood: 'idle',
        accessibleText: 'Cat anchored cleanly at the doorway pin.',
        caption: 'AT · Exact coordinate pinpoint',
      },
    };
  }
  if (/\bin the door\b|\bin the box\b|\bin\b/.test(lower) && (tag.includes('place') || baseScene.sceneId === 'doorway' || baseScene.sceneId === 'table-counter' || baseScene.sceneId === 'box-place')) {
    return {
      explanation:
        'IN encloses the cat inside 3D walls or inside the solid frame itself.',
      ruExplanation: 'IN помещает объект внутрь объёмных стенок контейнера.',
      vectorFormula: '[ 3D Enclosed Walls: Cat ] = IN',
      scene: {
        sceneId: 'box-place',
        action: 'sitInside',
        mood: 'curious',
        accessibleText: 'Cat sitting enclosed inside the 3D mint box.',
        caption: 'IN · Enclosed 3D container volume',
      },
    };
  }
  if (/\bon\b/.test(lower) && (tag.includes('place') || baseScene.sceneId === 'table-counter' || baseScene.sceneId === 'doorway')) {
    return {
      explanation:
        'ON establishes direct 2D contact against a flat horizontal or vertical surface.',
      ruExplanation: 'ON означает прямой контакт с плоской 2D-поверхностью.',
      vectorFormula: 'Object ┴ [2D Flat Surface] = ON',
      scene: {
        sceneId: 'table-counter',
        action: 'sitOn',
        mood: 'happy',
        accessibleText: 'Cat resting on the flat counter surface.',
        caption: 'ON · 2D surface contact',
      },
    };
  }

  // 5. Phrasal Verbs (LOOK UP AT vs LOOK INTO vs FIGURE OUT vs GET OVER)
  if (/\blook up at\b|\blooks up at\b/.test(lower)) {
    return {
      explanation:
        'LOOK UP AT fires an upward gaze beam skyward and pins it onto an elevated target.',
      ruExplanation: 'LOOK UP AT направляет луч взгляда вверх точно на высокую цель.',
      vectorFormula: '[Eyes] ──(↗ UP + AT)──▶ [High Perch]',
      scene: {
        sceneId: 'bird-perch',
        action: 'noticeBird',
        mood: 'curious',
        showBird: true,
        accessibleText: 'Cat tilting head upward to lock gaze on the high bird perch.',
        caption: 'LOOK UP AT · Upward gaze locked AT target',
      },
    };
  }
  if (/\blooks into\b|\blook into\b/.test(lower)) {
    return {
      explanation:
        'LOOK INTO steers a probe beam across a container boundary to inspect inside a 3D volume.',
      ruExplanation: 'LOOK INTO направляет взгляд внутрь закрытого 3D-объёма или сути.',
      vectorFormula: '[Observer] ──(INTO ▣)──▶ [Inside Container]',
      scene: {
        sceneId: 'box-place',
        action: 'inspectClues',
        mood: 'curious',
        accessibleText: 'Cat peering straight into the open container.',
        caption: 'LOOK INTO · Gaze probing inside container',
      },
    };
  }
  if (/\bfigure\b.*\bout\b|\bfigured out\b/.test(lower)) {
    return {
      explanation:
        'FIGURE OUT pulls a hidden answer OUT from tangled clues into clear view.',
      ruExplanation: 'FIGURE OUT вытягивает скрытый ответ наружу из путаницы.',
      vectorFormula: '[Tangled Clues] ──(OUT ↗)──▶ [Clear Solution]',
      scene: {
        sceneId: 'word-blocks',
        action: 'discover',
        mood: 'happy',
        wordBlocksLabels: ['CLUE', 'SOLVE'],
        accessibleText: 'Cat pulling the hidden solution out of clue blocks.',
        caption: 'FIGURE OUT · Solution pulled into open view',
      },
    };
  }
  if (/\bgot over\b|\bget over\b/.test(lower)) {
    return {
      explanation:
        'GET OVER traces a smooth recovery arc above a setback, resting clear on the other side.',
      ruExplanation: 'GET OVER проводит траекторию по дуге над проблемой к восстановлению.',
      vectorFormula: '[Setback] ──(⌒ OVER)──▶ [Calm Recovery]',
      scene: {
        sceneId: 'cushion-stool',
        action: 'recoverRest',
        mood: 'happy',
        accessibleText: 'Cat resting peacefully on the cushion after overcoming a hurdle.',
        caption: 'GET OVER · Clearance arc past setback',
      },
    };
  }

  // 6. Borrow vs Lend & Bring vs Take
  if (/\bborrow/.test(lower)) {
    const keepProp = baseScene.propItem;
    return {
      explanation:
        'BORROW stands at the receiving anchor: the transfer arrow pulls the item INWARD toward you.',
      ruExplanation: 'BORROW — взгляд получателя: стрелка тянет вещь К ВАМ.',
      vectorFormula: 'Owner ──▶ [Receiver ← BORROW]',
      scene: {
        sceneId: 'two-cats-exchange',
        action: 'receiveObject',
        mood: 'curious',
        characterCount: 2,
        highlight: 'speaker',
        showToyItem: !keepProp,
        ...(keepProp ? { propItem: keepProp } : {}),
        accessibleText: 'Main cat highlighted at the receiving end of the transfer.',
        caption: 'BORROW · Inward pull to receiver',
      },
    };
  }
  if (/\blend|\blent/.test(lower)) {
    const keepProp = baseScene.propItem;
    return {
      explanation:
        'LEND stands at the owner anchor: the transfer arrow pushes the item OUTWARD to someone else.',
      ruExplanation: 'LEND — взгляд дающего: стрелка направляет вещь ОТ ВЛАДЕЛЬЦА.',
      vectorFormula: '[Owner: LEND →] ──▶ Receiver',
      scene: {
        sceneId: 'two-cats-exchange',
        action: 'giveObject',
        mood: 'happy',
        characterCount: 2,
        highlight: 'friend-cat',
        showToyItem: !keepProp,
        ...(keepProp ? { propItem: keepProp } : {}),
        accessibleText: 'Owner cat highlighted sending the item outward.',
        caption: 'LEND · Outward push from owner',
      },
    };
  }
  if (/\bbring\b/.test(lower)) {
    const keepProp = baseScene.propItem;
    return {
      explanation:
        'BRING carries cargo INWARD toward the speaker/requester anchor coordinate.',
      ruExplanation: 'BRING несёт предмет К точке-якорю говорящего.',
      vectorFormula: 'Cargo ──▶ [Anchor Pin: BRING]',
      scene: {
        sceneId: 'requester-path',
        action: 'receiveObject',
        mood: 'happy',
        characterCount: 2,
        highlight: 'requester',
        showToyItem: !keepProp,
        ...(keepProp ? { propItem: keepProp } : {}),
        accessibleText: 'Cat carrying the item toward the waiting requester pin.',
        caption: 'BRING · Vector toward anchor pin',
      },
    };
  }
  if (/\btake\b/.test(lower)) {
    const keepProp = baseScene.propItem;
    return {
      explanation:
        'TAKE carries cargo OUTWARD away from the speaker’s current anchor point.',
      ruExplanation: 'TAKE уносит предмет ОТ текущей точки говорящего дальше.',
      vectorFormula: '[Anchor Pin] ──▶ Distant Spot: TAKE',
      scene: {
        sceneId: 'requester-path',
        action: 'giveObject',
        mood: 'curious',
        characterCount: 2,
        highlight: 'speaker',
        showToyItem: !keepProp,
        ...(keepProp ? { propItem: keepProp } : {}),
        accessibleText: 'Cat carrying the item away from the speaker anchor.',
        caption: 'TAKE · Vector away from anchor pin',
      },
    };
  }

  // 7. Look for vs Find
  if (/\blooking for\b|\blook for\b|\blooked for\b/.test(lower)) {
    return {
      explanation:
        'LOOK FOR sweeps a wide search beam while the target remains unlocated.',
      ruExplanation: 'LOOK FOR сканирует пространство, пока цель ещё не найдена.',
      vectorFormula: 'Eyes ↷ [Scanning Radar Beam]',
      scene: {
        sceneId: 'toy-back',
        action: 'searchFor',
        mood: 'curious',
        showToyItem: true,
        accessibleText: 'Cat scanning left and right searching for its missing toy.',
        caption: 'LOOK FOR · Active scanning sweep',
      },
    };
  }
  if (/\bfind\b|\bfound\b/.test(lower)) {
    return {
      explanation:
        'FIND snaps a sharp target lock onto the item the instant discovery succeeds.',
      ruExplanation: 'FIND фиксирует точку находки в момент обнаружения цели.',
      vectorFormula: 'Eyes ● [Target Locked & Found]',
      scene: {
        sceneId: 'toy-back',
        action: 'discover',
        mood: 'happy',
        showToyItem: true,
        accessibleText: 'Cat holding its discovered toy fish happily in front.',
        caption: 'FIND · Instant target lock',
      },
    };
  }

  // 8. Hear vs Listen to & See vs Watch
  if (/\blisten/.test(lower)) {
    return {
      explanation:
        'LISTEN TO extends an aimed attention cable directly onto the chosen sound source.',
      ruExplanation: 'LISTEN TO направляет сфокусированный луч внимания на звук.',
      vectorFormula: 'Focus ──(to)──▶ Sound Source [LISTEN TO]',
      scene: {
        sceneId: 'headphones-music',
        action: 'listenTo',
        mood: 'happy',
        showHeadphones: true,
        accessibleText: 'Cat wearing headphones focusing on music.',
        caption: 'LISTEN TO · Aimed attention cable',
      },
    };
  }
  if (/\bhear\b/.test(lower)) {
    return {
      explanation:
        'HEAR captures an incoming sound wave landing on open ears automatically.',
      ruExplanation: 'HEAR фиксирует звуковую волну, которая сама достигает ушей.',
      vectorFormula: 'Sound Wave ~~▶ Open Ears [HEAR]',
      scene: {
        sceneId: 'fallen-bowl',
        action: 'noticeSound',
        mood: 'surprised',
        showFallenBowl: true,
        accessibleText: 'Cat startled as sound waves arrive from a fallen bowl.',
        caption: 'HEAR · Incoming wave arrival',
      },
    };
  }
  if (/\bwatch/.test(lower)) {
    return {
      explanation:
        'WATCH locks a continuous tracking ray onto sustained motion over time.',
      ruExplanation: 'WATCH удерживает непрерывный луч слежения за движением.',
      vectorFormula: 'Eyes ══▶ Moving Trajectory [WATCH]',
      scene: {
        sceneId: 'bird-perch',
        action: 'watchBird',
        mood: 'happy',
        showBird: true,
        accessibleText: 'Cat steadily tracking the moving bird.',
        caption: 'WATCH · Continuous tracking beam',
      },
    };
  }
  if (/\bsee\b/.test(lower)) {
    return {
      explanation:
        'SEE registers a visual snapshot landing immediately in your field of view.',
      ruExplanation: 'SEE фиксирует попадание объекта в поле зрения.',
      vectorFormula: 'Light Flash → Eyes [SEE]',
      scene: {
        sceneId: 'bird-perch',
        action: 'noticeBird',
        mood: 'curious',
        showBird: true,
        accessibleText: 'Cat noticing the bird entering its field of view.',
        caption: 'SEE · Instant visual capture',
      },
    };
  }

  // 9. Energy Emitter (-ing) vs Receiver (-ed) & Raises vs Rises
  if (tag === 'ed-vs-ing' || /\b(bored|boring|excited|exciting|tired|tiring|interested|interesting)\b/.test(lower)) {
    const firstPart = lower.split('/')[0].trim();
    const isEmitterFirst =
      firstPart.endsWith('ing') ||
      /\b(the student cat is boring|the lesson is boring|boring \/ bored|tiring \/ tired)\b/.test(lower);
    if (isEmitterFirst) {
      return {
        explanation:
          '[-ing] marks an External Emitter Source broadcasting energy waves outward into the room.',
        ruExplanation:
          '[-ing] — внешний излучатель, рассылающий волны эффекта наружу.',
        vectorFormula: '[Emitter Source -ing] ~~~▶ Outward Waves',
        scene: {
          sceneId: 'classroom-lecture',
          action: 'lecture',
          mood: 'teaching',
          professorMode: true,
          characterCount: 2,
          highlight: 'speaker',
          accessibleText: 'Professor broadcasting lecture energy outward.',
          caption: '-ING · External emitter source',
        },
      };
    }
    return {
      explanation:
        '[-ed] marks an Internal Receiver State absorbing those incoming waves inside.',
      ruExplanation: '[-ed] — внутренний приёмник, впитывающий состояние.',
      vectorFormula: 'Incoming Wave ~~~▶ [Internal Receiver -ed]',
      scene: {
        sceneId: 'classroom-lecture',
        action: 'lookBored',
        mood: 'bored',
        professorMode: true,
        characterCount: 2,
        highlight: 'friend-cat',
        accessibleText: 'Student cat slumped inward absorbing the feeling.',
        caption: '-ED · Internal receiver state',
      },
    };
  }

  if (/\braises\b/.test(lower) && /\brises\b/.test(lower)) {
    const mistRaises = /\bmist raises\b/.test(lower);
    return {
      explanation: mistRaises
        ? 'Reversed forces! "Raises" requires an external target object pushed upward; mist lifts itself solo with "rises".'
        : 'Mist rises on its own (self-ascent with zero target), while the cat raises a paw (external upward push on a target).',
      ruExplanation: mistRaises
        ? 'Силы перепутаны: raises требует внешний объект, а туман поднимается сам (rises).'
        : 'Туман поднимается сам (rises), а кот прикладывает силу к цели-лапе (raises).',
      vectorFormula: mistRaises
        ? '✕ Mist [raises?] + Cat [rises paw?]'
        : '[Mist ↑ RISES solo] · [Cat ──▶ Paw RAISES]',
      scene: {
        sceneId: 'classroom-lecture',
        action: mistRaises ? 'lookBored' : 'lecture',
        mood: mistRaises ? 'surprised' : 'teaching',
        professorMode: true,
        accessibleText: mistRaises
          ? 'Confused cat reacting to swapped upward force vectors.'
          : 'Professor cat demonstrating external lift vs self-ascent.',
        caption: mistRaises ? 'Swapped lift vectors (✕)' : 'RAISES (+ target) vs RISES (solo)',
      },
    };
  }

  // 9b. New interactive verb contrast pairs (say/tell, learn/teach, do/make, lose/miss, remember/remind, rise/raise)
  if (tag === 'say-tell') {
    const isSay = /\bsay\b|\bsays\b|\bsaid\b/.test(lower);
    return {
      explanation: isSay
        ? 'SAY launches spoken words outward into air (bridge listeners with "to").'
        : 'TELL locks directly onto a listener sitting right after the verb.',
      ruExplanation: isSay
        ? 'SAY выпускает слова в пространство; адресат вводится через «to».'
        : 'TELL нацеливается сразу на слушателя без предлога.',
      vectorFormula: isSay ? '[Speaker] ~~(SAY)~~▶ [Words]' : '[Speaker] ──(TELL)──▶ [Listener]',
      scene: {
        sceneId: 'two-cats-exchange',
        action: isSay ? 'sayWords' : 'tellListener',
        mood: isCorrect ? 'happy' : 'curious',
        characterCount: 2,
        highlight: isSay ? 'speaker' : 'listener',
        accessibleText: isSay ? 'Cat speaking words outward.' : 'Cat directing message straight to listener.',
        caption: isSay ? 'SAY · Outward speech wave' : 'TELL · Direct listener target',
      },
    };
  }
  if (tag === 'learn-teach') {
    const isTeach = /\bteach\b|\bteaches\b|\btaught\b/.test(lower);
    return {
      explanation: isTeach
        ? 'TEACH radiates guidance outward from mentor to pupil.'
        : 'LEARN absorbs skill inward inside the learner’s own mind.',
      ruExplanation: isTeach
        ? 'TEACH передаёт знания наружу ученику.'
        : 'LEARN втягивает навык внутрь к самому ученику.',
      vectorFormula: isTeach ? '[Mentor] ──(TEACH)──▶ [Pupil]' : '[Skill] ──▶ [Learner ← LEARN]',
      scene: isTeach
        ? {
            sceneId: 'classroom-lecture',
            action: 'lecture',
            mood: 'teaching',
            professorMode: true,
            characterCount: 2,
            highlight: 'speaker',
            accessibleText: 'Professor cat teaching a pupil at the board.',
            caption: 'TEACH · Outward mentor beam',
          }
        : {
            sceneId: 'word-blocks',
            action: 'doTask',
            mood: isCorrect ? 'happy' : 'curious',
            wordBlocksLabels: ['LEARN', 'SKILL'],
            accessibleText: 'Kitten learning with blocks on its own.',
            caption: 'LEARN · Inward absorption',
          },
    };
  }
  if (tag === 'do-make') {
    const isMake = /\bmake\b|\bmakes\b|\bmade\b/.test(lower);
    return {
      explanation: isMake
        ? 'MAKE assembles parts into a brand-new creation, plan, or mistake.'
        : 'DO runs through a preset chore, task, or favor checklist.',
      ruExplanation: isMake
        ? 'MAKE собирает новый результат, план или ошибку.'
        : 'DO выполняет готовое задание, работу или услугу.',
      vectorFormula: isMake ? '[Parts] ──(MAKE)──▶ [Creation]' : '[Actor] ──(DO)──▶ [Routine]',
      scene: isMake
        ? {
            sceneId: 'word-blocks',
            action: 'makeBuild',
            mood: 'happy',
            wordBlocksLabels: ['MAKE', 'NEW'],
            accessibleText: 'Cat assembling blocks into a new tower.',
            caption: 'MAKE · Assemble new outcome',
          }
        : {
            sceneId: 'table-counter',
            action: 'doTask',
            mood: 'curious',
            accessibleText: 'Cat running through routine work at the counter.',
            caption: 'DO · Run preset task',
          },
    };
  }
  if (tag === 'lose-miss') {
    const isLose = /\blose\b|\bloses\b|\blost\b/.test(lower);
    return {
      explanation: isLose
        ? 'LOSE means a physical possession slipped out of your inventory.'
        : 'MISS means your path arrived too late to intersect a moving schedule or absent friend.',
      ruExplanation: isLose
        ? 'LOSE — вещь пропала из рук или проигран матч.'
        : 'MISS — разминулись с расписанием поезда/урока или скучаете.',
      vectorFormula: isLose ? '[Pocket] ──✕──▶ [Item: LOSE]' : '[Schedule] ≠ [Arrival: MISS]',
      scene: isLose
        ? {
            sceneId: 'toy-back',
            action: 'searchFor',
            mood: 'curious',
            showToyItem: true,
            accessibleText: 'Cat scanning for misplaced toy.',
            caption: 'LOSE · Vanished possession',
          }
        : {
            sceneId: 'calendar-clock',
            action: 'waitBeside',
            mood: 'surprised',
            timeDisplay: { kind: 'clock', label: '8:02' },
            accessibleText: 'Cat standing beside late 8:02 clock.',
            caption: 'MISS · Past schedule window',
          },
    };
  }
  if (tag === 'remember-remind') {
    const isRemind = /\bremind\b|\breminds\b|\breminded\b/.test(lower);
    return {
      explanation: isRemind
        ? 'REMIND fires an external ping from a clock, clue, or friend onto a listener.'
        : 'REMEMBER sparks internal recall inside one mind without an outside alarm.',
      ruExplanation: isRemind
        ? 'REMIND — внешний импульс от часов или друга будит память.'
        : 'REMEMBER — внутреннее воспоминание без внешнего сигнала.',
      vectorFormula: isRemind ? '[Trigger] ──(REMIND)──▶ [Target]' : '[Mind] ↺ (REMEMBER)',
      scene: isRemind
        ? {
            sceneId: 'calendar-clock',
            action: 'remindTrigger',
            mood: 'surprised',
            timeDisplay: { kind: 'clock', label: '8:00' },
            accessibleText: 'Clock triggering alert hop.',
            caption: 'REMIND · External ping',
          }
        : {
            sceneId: 'doorway',
            action: 'waitBeside',
            mood: 'curious',
            accessibleText: 'Cat recalling check beside doorway solo.',
            caption: 'REMEMBER · Solo recall',
          },
    };
  }
  if (tag === 'rise-raise') {
    const isRaise = /\braise\b|\braises\b|\braised\b/.test(lower);
    return {
      explanation: isRaise
        ? 'RAISE applies external paw force lifting a target object upward.'
        : 'RISE lifts the subject itself upward on its own buoyancy with zero target.',
      ruExplanation: isRaise
        ? 'RAISE прикладывает силу лапы к предмету, поднимая его вверх.'
        : 'RISE — самостоятельный подъём вверх без объекта.',
      vectorFormula: isRaise ? '[Paw] ──(↑ RAISE)──▶ [Target]' : '[Self ↑ RISE]',
      scene: {
        sceneId: 'studio-neutral',
        action: isRaise ? 'raiseObject' : 'riseSelf',
        mood: isRaise ? 'happy' : 'curious',
        showToyItem: isRaise,
        accessibleText: isRaise
          ? 'Cat raising coral toy fish with its paw.'
          : 'Cat ascending smoothly on its own.',
        caption: isRaise ? 'RAISE · Lift target upward' : 'RISE · Self-ascent',
      },
    };
  }

  // 10. SVO Domino Chain flips
  if (lower.includes('fish eats the cat')) {
    return {
      explanation:
        'Swapping Actor and Target flips the force vector completely — now the fish attacks the cat!',
      ruExplanation:
        'Перестановка меняет направление удара: теперь рыба атакует кота!',
      vectorFormula: '✕ Fish (Actor?) → eats → The cat (Target?)',
      scene: {
        sceneId: 'fish-meal',
        action: 'lookHungry',
        mood: 'surprised',
        showToyItem: true,
        accessibleText: 'Surprised cat backing away from the bowl when Actor and Target flip.',
        caption: 'Flipped Domino Chain: Fish → Cat (!)',
      },
    };
  }
  if (lower.includes('the cat eats fish') || lower.includes('the cat drinks milk')) {
    return {
      explanation:
        'Clean left-to-right Domino Chain: Actor Anchor fires the Action Vector straight into the Target.',
      ruExplanation: 'Прямая цепь домино: Актёр передаёт импульс Вектором в Цель.',
      vectorFormula: 'Actor (The cat) → Action Vector → Target',
      scene: {
        sceneId: 'fish-meal',
        action: 'eatFish',
        mood: 'happy',
        showToyItem: true,
        accessibleText: 'The cat leaning over its bowl eating fish.',
        caption: 'Actor → Action Vector → Target',
      },
    };
  }

  if (
    (tag.includes('too-vs-enough') || baseScene.propItem === 'cup') &&
    /\b(too hot|hot enough|enough hot)\b/.test(lower)
  ) {
    const isTooHot = lower.includes('too hot');
    return {
      explanation: isTooHot
        ? 'TOO HOT means heat crosses above the comfortable drinking limit — too hot to sip!'
        : lower.includes('enough hot')
          ? 'Word-order flip! "Enough" goes AFTER the adjective: "hot enough", not *"enough hot".'
          : 'HOT ENOUGH means the tea temperature sits right inside a pleasant drinking comfort zone.',
      ruExplanation: isTooHot
        ? 'TOO HOT — температура выше безопасного предела (пить нельзя).'
        : 'HOT ENOUGH — приятное тепло в самый раз (enough ставится ПОСЛЕ прилагательного).',
      vectorFormula: isTooHot ? '[Heat ↑↑] > Limit (TOO HOT)' : '[Heat ✓] = Comfort Zone (HOT ENOUGH)',
      scene: {
        sceneId: 'table-counter',
        action: isTooHot ? 'waitBeside' : 'smileHappy',
        mood: isTooHot ? 'surprised' : 'happy',
        propItem: 'cup',
        accessibleText: isTooHot
          ? 'Surprised cat waiting beside a steaming cup of boiling hot tea.'
          : 'Happy cat beside a comfortably warm teacup.',
        caption: isTooHot ? 'TOO HOT · Steaming boiling tea' : 'HOT ENOUGH · Comfortable sipping warmth',
      },
    };
  }

  // Fallback distinct contrasting scene
  if (isCorrect) {
    return {
      explanation: exercise.explanation,
      ruExplanation: exercise.ruExplanation,
      vectorFormula: exercise.vectorFormula,
      scene: baseScene,
    };
  }

  const contrastFallbackScene: SceneSpec =
    baseScene.action === 'eatFish'
      ? {
          sceneId: 'studio-neutral',
          action: 'lookHungry',
          mood: 'surprised',
          accessibleText: 'Cat hesitating when sentence order or form breaks.',
          caption: 'Mismatched chain / cue',
        }
      : baseScene.sceneId === 'box-place' && baseScene.action === 'sitInside'
        ? {
            sceneId: 'table-counter',
            action: 'sitOn',
            mood: 'curious',
            accessibleText: 'Cat resting on top of the flat table instead of inside.',
            caption: 'Contrast: ON flat plane instead of IN volume',
          }
        : baseScene.sceneId === 'tiny-vs-fit-box' && baseScene.boxSize === 'tiny'
          ? {
              sceneId: 'tiny-vs-fit-box',
              action: 'fitComfortably',
              mood: 'happy',
              boxSize: 'adequate',
              accessibleText: 'Cat sitting with clear room inside an adequate box.',
              caption: 'Contrast: roomy clearance (big enough)',
            }
          : baseScene.sceneId === 'tiny-vs-fit-box'
            ? {
                sceneId: 'tiny-vs-fit-box',
                action: 'squeezeFail',
                mood: 'curious',
                boxSize: 'tiny',
                accessibleText: 'Tiny box blocking entry.',
                caption: 'Contrast: wall collision (too small)',
              }
            : {
                ...baseScene,
                action:
                  baseScene.sceneId === 'table-counter'
                    ? baseScene.action === 'waitBeside'
                      ? 'sitOn'
                      : 'waitBeside'
                    : baseScene.action === 'smileHappy'
                      ? 'waitBeside'
                      : 'lookHungry',
                mood: 'surprised',
                caption: `Contrast choice: ${choiceText}`,
              };

  return {
    explanation:
      exercise.contrastFeedback?.[choiceText] ??
      `Choosing "${choiceText}" shifts the physical role or trajectory away from the target scene.`,
    ruExplanation: undefined,
    scene: contrastFallbackScene,
  };
}

export function resolveExerciseContrastPair(
  exercise: ExerciseItem,
  submittedAnswer: string,
  feedback: 'correct' | 'wrong'
): ResolvedContrastPair | null {
  // 1. Direct scene-based interactive exercises already carry exact SceneSpec objects
  if (exercise.type === 'choose-scene' && exercise.sceneChoices?.length) {
    const correctChoice = exercise.sceneChoices.find((c) => c.id === exercise.correctAnswer);
    const otherChoice =
      (feedback === 'wrong'
        ? exercise.sceneChoices.find((c) => c.id === submittedAnswer)
        : undefined) ??
      exercise.sceneChoices.find((c) => c.id !== exercise.correctAnswer);

    if (correctChoice && otherChoice) {
      return {
        correctSide: {
          label: correctChoice.label,
          badge: 'Correct 3D Scene',
          explanation: exercise.explanation,
          ruExplanation: exercise.ruExplanation,
          vectorFormula: exercise.vectorFormula,
          scene: correctChoice.scene,
        },
        incorrectSide: {
          label: otherChoice.label,
          badge: feedback === 'wrong' ? 'Your Pick in 3D' : 'Contrast Scene',
          explanation:
            exercise.contrastFeedback?.[otherChoice.id] ??
            `Notice how "${otherChoice.label}" changes the physical position or vector in 3D space.`,
          scene: otherChoice.scene,
        },
      };
    }
  }

  if (exercise.type === 'drag-position' && exercise.positionTargets?.length) {
    const correctTarget = exercise.positionTargets.find((t) => t.id === exercise.correctAnswer);
    const otherTarget =
      (feedback === 'wrong'
        ? exercise.positionTargets.find((t) => t.id === submittedAnswer)
        : undefined) ??
      exercise.positionTargets.find((t) => t.id !== exercise.correctAnswer);

    if (correctTarget && otherTarget) {
      return {
        correctSide: {
          label: correctTarget.label,
          badge: 'Correct 3D Spot',
          explanation: exercise.explanation,
          ruExplanation: exercise.ruExplanation,
          vectorFormula: exercise.vectorFormula,
          scene: correctTarget.scene,
        },
        incorrectSide: {
          label: otherTarget.label,
          badge: feedback === 'wrong' ? 'Your Pick in 3D' : 'Contrast Spot',
          explanation:
            exercise.contrastFeedback?.[otherTarget.id] ??
            `Placing the cat "${otherTarget.label}" puts it in a different spatial zone.`,
          scene: otherTarget.scene,
        },
      };
    }
  }

  if (exercise.type === 'switch-compare' && exercise.compareOptions?.length) {
    const correctOpt = exercise.compareOptions.find((o) => o.id === exercise.correctAnswer);
    const otherOpt =
      (feedback === 'wrong'
        ? exercise.compareOptions.find((o) => o.id === submittedAnswer)
        : undefined) ??
      exercise.compareOptions.find((o) => o.id !== exercise.correctAnswer);

    if (correctOpt && otherOpt) {
      return {
        correctSide: {
          label: correctOpt.label,
          badge: 'Correct Vector / View',
          explanation: correctOpt.explanation,
          ruExplanation: correctOpt.ruExplanation,
          vectorFormula: correctOpt.vectorFormula ?? exercise.vectorFormula,
          scene: correctOpt.scene,
        },
        incorrectSide: {
          label: otherOpt.label,
          badge: feedback === 'wrong' ? 'Your Pick in 3D' : 'Contrast View',
          explanation: otherOpt.explanation,
          ruExplanation: otherOpt.ruExplanation,
          vectorFormula: otherOpt.vectorFormula,
          scene: otherOpt.scene,
        },
      };
    }
  }

  // 2. Text/choice/gap/error/builder/typed exercises
  const incorrectLabel = pickContrastingOption(exercise, submittedAnswer, feedback);
  const correctResolved = inferSpatialDescriptor(
    exercise.correctAnswer,
    exercise.scene,
    exercise,
    true
  );
  const incorrectResolved = inferSpatialDescriptor(
    incorrectLabel,
    exercise.scene,
    exercise,
    false
  );

  // Guarantee both contrast scenes are visibly distinguishable on CatStage
  let finalIncorrectScene = incorrectResolved.scene;
  if (scenesAreEquivalent(correctResolved.scene, finalIncorrectScene)) {
    finalIncorrectScene =
      correctResolved.scene.sceneId === 'box-place'
        ? {
            sceneId: 'table-counter',
            action: 'sitOn',
            mood: 'curious',
            accessibleText: 'Cat sitting on an open counter surface instead.',
            caption: `Contrast: ${incorrectLabel}`,
          }
        : {
            ...correctResolved.scene,
            action: correctResolved.scene.action === 'waitBeside' ? 'lookHungry' : 'waitBeside',
            mood: 'surprised',
            caption: `Contrast: ${incorrectLabel}`,
          };
  }

  return {
    correctSide: {
      label: exercise.correctAnswer,
      badge: 'Correct Physics / Space',
      explanation: correctResolved.explanation,
      ruExplanation: correctResolved.ruExplanation,
      vectorFormula: correctResolved.vectorFormula ?? exercise.vectorFormula,
      scene: correctResolved.scene,
    },
    incorrectSide: {
      label: incorrectLabel,
      badge: feedback === 'wrong' ? 'Your Incorrect Choice' : 'Contrasting Choice',
      explanation: incorrectResolved.explanation,
      ruExplanation: incorrectResolved.ruExplanation,
      vectorFormula: incorrectResolved.vectorFormula,
      scene: finalIncorrectScene,
    },
  };
}
