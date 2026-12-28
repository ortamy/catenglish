export interface KidsExploreOverride {
  label: string;
  explanation: string;
  ruExplanation?: string;
}

export interface KidsExerciseOverride {
  prompt?: string;
  hint?: string;
  ruHint?: string;
  ruPromptHint?: string;
  explanation?: string;
  ruExplanation?: string;
  sceneChoiceLabels?: Record<string, string>;
}

export interface KidsLessonOverride {
  title?: string;
  subtitle: string;
  exploreHeading?: string;
  explore: Record<string, KidsExploreOverride>;
  exercises: Record<string, KidsExerciseOverride>;
}

/**
 * Curated kid-friendly, jargon-free overrides for the first 6 A1 lessons.
 * Keeps target English sentences strictly in English while replacing
 * physics/grammar jargon (Domino Chain, Vector, Anchor, Boundary, Occlusion)
 * with short, playful, visual instructions.
 */
export const KIDS_LESSON_OVERRIDES: Record<string, KidsLessonOverride> = {
  'build-a-sentence': {
    subtitle: 'Who + Action',
    exploreHeading: 'Tap to see the cat!',
    explore: {
      'eat-fish': {
        label: 'Eats fish',
        explanation: 'Who? Cat. What? Eats fish!',
        ruExplanation: 'Кто? Кот. Что делает? Ест рыбу!',
      },
      'cat-sleeps': {
        label: 'Sleeps',
        explanation: 'Shh! The cat sleeps.',
        ruExplanation: 'Тсс! Кот спит.',
      },
      'brush-shift': {
        label: 'Brush',
        explanation: 'A brush. Brush the cat!',
        ruExplanation: 'Щётка. Расчеши кота!',
      },
      'cat-jumps': {
        label: 'Jumps',
        explanation: 'Hop! The cat jumps up!',
        ruExplanation: 'Прыг! Кот прыгает вверх!',
      },
    },
    exercises: {
      'bs-choose-1': {
        prompt: 'What is the cat doing?',
        hint: 'Look at the bowl!',
        ruHint: 'Посмотри на миску!',
        ruPromptHint: 'Что делает кот?',
        explanation: 'The cat eats fish!',
        ruExplanation: 'Кот ест рыбу!',
      },
      'bs-choose-brush': {
        prompt: 'Pick the word for the brush on the table:',
        hint: 'One thing = a.',
        ruHint: 'Один предмет = a.',
        explanation: 'A brush!',
        ruExplanation: 'Щётка — a brush!',
      },
      'bs-choose-2': {
        prompt: 'Find the sleepy cat!',
        hint: 'Eyes closed!',
        ruHint: 'Глазки закрыты!',
        explanation: 'The cat sleeps!',
        ruExplanation: 'Кот спит!',
        sceneChoiceLabels: {
          'scene-sleep': 'Sleeps',
          'scene-eat': 'Eats fish',
        },
      },
      'bs-build-1': {
        prompt: 'Put the words in order:',
        hint: 'Start with "The cat".',
        ruHint: 'Начни с «The cat».',
        explanation: 'The cat eats fish!',
        ruExplanation: 'Отлично: The cat eats fish!',
      },
      'bs-apply-transfer': {
        prompt: 'Pick the action word:',
        hint: 'What makes music?',
        ruHint: 'Что звучит как музыка?',
        explanation: 'The bird sings!',
        ruExplanation: 'Птичка поёт!',
      },
    },
  },
  'subject-pronouns': {
    subtitle: 'I, You, He, She, It, We, They',
    exploreHeading: 'Tap to meet the cats!',
    explore: {
      'pron-i': {
        label: 'I',
        explanation: 'I = me!',
        ruExplanation: 'I = я!',
      },
      'pron-you': {
        label: 'You',
        explanation: 'You = my friend!',
        ruExplanation: 'You = ты / вы!',
      },
      'pron-he-she': {
        label: 'He / She',
        explanation: 'He = boy. She = girl.',
        ruExplanation: 'He = он. She = она.',
      },
      'pron-it': {
        label: 'It',
        explanation: 'It = a toy or thing.',
        ruExplanation: 'It = игрушка или предмет.',
      },
      'pron-we': {
        label: 'We',
        explanation: 'We = you and me!',
        ruExplanation: 'We = мы (вместе со мной)!',
      },
      'pron-they': {
        label: 'They',
        explanation: 'They = those cats over there.',
        ruExplanation: 'They = они (там вдали).',
      },
    },
    exercises: {
      'sp-choose-1': {
        prompt: 'Pick the sentence for the toy fish:',
        hint: 'A toy is "it".',
        ruHint: 'Игрушка — это «it».',
        explanation: 'It is soft and green!',
        ruExplanation: 'Она мягкая и зелёная (it)!',
      },
      'sp-choose-2': {
        prompt: 'Which scene shows "We"?',
        hint: 'We = together with you!',
        ruHint: 'We = мы вместе!',
        explanation: 'We are friends!',
        ruExplanation: 'Мы друзья!',
      },
      'sp-build-1': {
        prompt: 'Put the words in order:',
        hint: 'Start with "They".',
        ruHint: 'Начни с «They».',
        explanation: 'They play in the yard!',
        ruExplanation: 'Они играют во дворе!',
      },
      'sp-apply-switch': {
        prompt: 'Pick the word for YOU and your friend:',
        hint: 'Together = We!',
        ruHint: 'Вместе с тобой = We!',
        explanation: 'We!',
        ruExplanation: 'Мы — We!',
      },
      'sp-apply-transfer': {
        prompt: 'Talking to 3 friends. Which word?',
        hint: 'Speaking to them = You.',
        ruHint: 'Обращаешься к друзьям = You.',
        explanation: 'You!',
        ruExplanation: 'Вы — You!',
      },
    },
  },
  'am-is-are': {
    subtitle: 'I am · He is · They are',
    exploreHeading: 'Tap to see each cat!',
    explore: {
      'be-am': {
        label: 'I am',
        explanation: 'Always say: I am!',
        ruExplanation: 'С «I» всегда «am»!',
      },
      'be-is': {
        label: 'He / Cat is',
        explanation: 'One cat = is!',
        ruExplanation: 'Один кот = is!',
      },
      'be-are': {
        label: 'They are',
        explanation: 'Two or more = are!',
        ruExplanation: 'Двое или больше = are!',
      },
    },
    exercises: {
      'be-choose-1': {
        prompt: 'Two cats together! Pick the sentence:',
        hint: 'Two cats = are.',
        ruHint: 'Два кота = are.',
        explanation: 'They are friends!',
        ruExplanation: 'Они друзья!',
      },
      'be-gap-1': {
        prompt: 'One hungry cat! Pick the word:',
        hint: 'One cat = is.',
        ruHint: 'Один кот = is.',
        explanation: 'The cat is hungry!',
        ruExplanation: 'Кот голодный!',
      },
      'be-build-1': {
        prompt: 'Build the sentence:',
        hint: 'I goes with am!',
        ruHint: 'С «I» всегда идёт «am»!',
        explanation: 'I am happy!',
        ruExplanation: 'Я счастлив!',
      },
      'be-apply-transfer': {
        prompt: 'One new bag! Pick the word:',
        hint: 'One bag = is.',
        ruHint: 'Одна сумка = is.',
        explanation: 'The bag is new!',
        ruExplanation: 'Сумка новая!',
      },
    },
  },
  'in-on-at': {
    subtitle: 'In · On · At',
    exploreHeading: 'Tap a spot!',
    explore: {
      'place-in': {
        label: 'in (box)',
        explanation: 'Inside the box!',
        ruExplanation: 'Внутри коробки!',
      },
      'place-on': {
        label: 'on (table)',
        explanation: 'On top of the table!',
        ruExplanation: 'Сверху на столе!',
      },
      'place-at': {
        label: 'at (door)',
        explanation: 'Right by the door!',
        ruExplanation: 'Прямо у двери!',
      },
      'time-in': {
        label: 'in June',
        explanation: 'Use "in" for months!',
        ruExplanation: 'Для месяцев — «in»!',
      },
      'time-on': {
        label: 'on Monday',
        explanation: 'Use "on" for days!',
        ruExplanation: 'Для дней недели — «on»!',
      },
      'time-at': {
        label: 'at 8:00',
        explanation: 'Use "at" for clock time!',
        ruExplanation: 'Для времени — «at»!',
      },
    },
    exercises: {
      'ioa-choose-1': {
        prompt: 'Where is the cat?',
        hint: 'Look at the door!',
        ruHint: 'Посмотри на дверь!',
        ruPromptHint: 'Где сейчас кот?',
        explanation: 'At the door!',
        ruExplanation: 'У двери — at the door!',
      },
      'ioa-drag-1': {
        prompt: 'Put the cat on the table!',
        hint: 'On top of it!',
        ruHint: 'Сверху на столе!',
        explanation: 'On the table!',
        ruExplanation: 'На столе — on the table!',
      },
      'ioa-build-1': {
        prompt: 'Build the clock sentence:',
        hint: 'Clock time uses "at".',
        ruHint: 'Перед временем ставим «at».',
        explanation: 'Class starts at eight o’clock!',
        ruExplanation: 'Урок в восемь часов!',
      },
      'ioa-apply-gap': {
        prompt: 'Pick the month and day words:',
        hint: 'Month = in, day = on!',
        ruHint: 'Месяц = in, день = on!',
        explanation: 'In a month, on a day!',
        ruExplanation: 'В месяце — in, в день — on!',
      },
    },
  },
  'position-and-movement': {
    subtitle: 'Where does the cat go?',
    exploreHeading: 'Watch the cat move!',
    explore: {
      'pm-in': {
        label: 'in',
        explanation: 'Inside the box!',
        ruExplanation: 'Внутри коробки!',
      },
      'pm-into': {
        label: 'into',
        explanation: 'Jumps inside!',
        ruExplanation: 'Прыгает внутрь!',
      },
      'pm-through': {
        label: 'through',
        explanation: 'Runs through the tunnel!',
        ruExplanation: 'Бежит сквозь туннель!',
      },
      'pm-out-of': {
        label: 'out of',
        explanation: 'Jumps outside!',
        ruExplanation: 'Выпрыгивает наружу!',
      },
      'pm-on': {
        label: 'on',
        explanation: 'Sits on top!',
        ruExplanation: 'Сидит сверху!',
      },
      'pm-off': {
        label: 'off',
        explanation: 'Jumps down off it!',
        ruExplanation: 'Спрыгивает вниз!',
      },
      'pm-up': {
        label: 'up',
        explanation: 'Goes up!',
        ruExplanation: 'Лезет вверх!',
      },
      'pm-down': {
        label: 'down',
        explanation: 'Goes down!',
        ruExplanation: 'Спускается вниз!',
      },
      'pm-over': {
        label: 'over',
        explanation: 'Jumps over!',
        ruExplanation: 'Перепрыгивает сверху!',
      },
      'pm-under': {
        label: 'under',
        explanation: 'Hides below!',
        ruExplanation: 'Прячется под!',
      },
      'pm-across': {
        label: 'across',
        explanation: 'Side to side!',
        ruExplanation: 'Поперёк коврика!',
      },
      'pm-past': {
        label: 'past',
        explanation: 'Runs right by!',
        ruExplanation: 'Бежит мимо!',
      },
    },
    exercises: {
      'pm-choose-1': {
        prompt: 'Where does the cat run?',
        hint: 'Inside the tunnel!',
        ruHint: 'Внутри туннеля!',
        explanation: 'Through the tunnel!',
        ruExplanation: 'Сквозь туннель — through!',
      },
      'pm-choose-2': {
        prompt: 'Find the cat running past the chair!',
        hint: 'Runs right by it.',
        ruHint: 'Пробегает мимо.',
        explanation: 'Past the chair!',
        ruExplanation: 'Мимо стула — past!',
      },
      'pm-build-1': {
        prompt: 'Build the fence jump:',
        hint: 'Start with "The cat".',
        ruHint: 'Начни с «The cat».',
        explanation: 'The cat jumps over the fence!',
        ruExplanation: 'Кот прыгает через забор!',
      },
      'pm-apply-drag': {
        prompt: 'Make the cat go up the stairs!',
        hint: 'Going higher = up.',
        ruHint: 'Выше = up.',
        explanation: 'Up the stairs!',
        ruExplanation: 'Вверх по лестнице!',
      },
      'pm-apply-transfer': {
        prompt: 'Swim from one side to the other:',
        hint: 'Side to side = across.',
        ruHint: 'От берега к берегу = across.',
        explanation: 'Across the river!',
        ruExplanation: 'Через реку — across!',
      },
    },
  },
  'in-front-behind-between': {
    subtitle: 'In front · Behind · Between',
    exploreHeading: 'Where is the cat hiding?',
    explore: {
      'ifbb-front': {
        label: 'In front of',
        explanation: 'Right before the box!',
        ruExplanation: 'Прямо перед коробкой!',
      },
      'ifbb-behind': {
        label: 'Behind',
        explanation: 'Peeking from the back!',
        ruExplanation: 'Прячется за коробкой!',
      },
      'ifbb-between': {
        label: 'Between',
        explanation: 'Right in the middle!',
        ruExplanation: 'Прямо посередине!',
      },
    },
    exercises: {
      'ifbb-ex-1': {
        prompt: 'Find the cat BEHIND the box!',
        hint: 'Look behind the box.',
        ruHint: 'Посмотри за коробку.',
        explanation: 'Behind the box!',
        ruExplanation: 'За коробкой!',
        sceneChoiceLabels: {
          'behind-box': 'Behind',
          'front-box': 'In front',
        },
      },
      'ifbb-ex-2': {
        prompt: 'Where is the white cat?',
        hint: 'In the middle of two!',
        ruHint: 'Посередине между двумя!',
        explanation: 'Between two friends!',
        ruExplanation: 'Между двумя друзьями!',
      },
      'ifbb-ex-3': {
        prompt: 'Build the sentence:',
        hint: 'Keep "in front of" together.',
        ruHint: 'Собери «in front of» вместе.',
        explanation: 'In front of the box!',
        ruExplanation: 'Перед коробкой!',
      },
    },
  },
};
