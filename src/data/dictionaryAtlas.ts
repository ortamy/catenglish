import type {
  DictionaryEntry,
  LocalizedCopy,
  MorphBlock,
  MorphKind,
  RootFamilySpec,
} from '../types/dictionary';
import { BASE_POS_SHIFTS_PATCH, WAVE2_ROOT_FAMILIES } from './dictionaryAtlasWave2Helper';
import { DICTIONARY_ENTRIES_WAVE2_A } from './dictionaryAtlasWave2A';
import { DICTIONARY_ENTRIES_WAVE2_B } from './dictionaryAtlasWave2B';
import { DICTIONARY_ENTRIES_WAVE2_C } from './dictionaryAtlasWave2C';
import { DICTIONARY_ENTRIES_WAVE2_D } from './dictionaryAtlasWave2D';

function m(
  id: string,
  text: string,
  kind: MorphKind,
  morphKey: string,
  literalMeaning: LocalizedCopy,
  functionNote: LocalizedCopy
): MorphBlock {
  return {
    id,
    text,
    kind,
    morphKey,
    literalMeaning,
    functionNote,
  };
}

export const DICTIONARY_ROOT_FAMILIES: RootFamilySpec[] = [
  {
    id: 'spect',
    rootLabel: 'spect / spec',
    origin: 'Latin',
    visualMotif: 'lens-beam',
    coreMetaphor: {
      en: 'To cast a gaze, aim attention, or examine through a lens',
      ru: 'Бросать взгляд, наводить фокус или внимательно рассматривать',
      es: 'Dirigir la mirada, enfocar la atención o examinar con lupa',
    },
    etymologyStory: {
      en: 'From Latin specere ("to look at"). Adding direction prefixes tilts the gaze inward (inspect), backward (retrospect), or straight through a window (perspective).',
      ru: 'От латинского specere («смотреть»). Приставки меняют направление взгляда: внутрь (inspect), назад во времени (retrospect) или сквозь призму (perspective).',
      es: 'Del latín specere («mirar»). Los prefijos inclinan la mirada hacia dentro (inspect), hacia atrás (retrospect) o a través de un cristal (perspective).',
    },
  },
  {
    id: 'dict',
    rootLabel: 'dict',
    origin: 'Latin',
    visualMotif: 'speech-wave',
    coreMetaphor: {
      en: 'To speak out, point with words, or declare a call',
      ru: 'Произносить, указывать словом или выносить вердикт',
      es: 'Decir en voz alta, señalar con palabras o dictar',
    },
    etymologyStory: {
      en: 'From Latin dicere ("to say, show"). Notice how pre- aims speech ahead of time (predict), contra- speaks against (contradict), and ver- binds speech to truth (verdict).',
      ru: 'От латинского dicere («говорить, показывать»). Приставка pre- переносит слово вперёд во времени (predict), contra- бьёт навстречу (contradict), а ver- связывает речь с правдой (verdict).',
      es: 'Del latín dicere («decir, señalar»). Pre- proyecta el habla hacia adelante (predict), contra- habla en sentido opuesto (contradict) y ver- une la voz a la verdad (verdict).',
    },
  },
  {
    id: 'mit',
    rootLabel: 'mit / miss',
    origin: 'Latin',
    visualMotif: 'send-arc',
    coreMetaphor: {
      en: 'To send, release, or launch something across a gap',
      ru: 'Отправлять, отпускать или запускать импульс через границу',
      es: 'Enviar, soltar o lanzar algo hacia un destino',
    },
    etymologyStory: {
      en: 'From Latin mittere ("to send, let go"). The root switches between mit (verb) and miss (parcel/noun) while prefixes steer whether something is let in (admit), sent away (dismiss), or sent together (compromise).',
      ru: 'От латинского mittere («посылать, отпускать»). Корень чередуется между mit (действие) и miss (послание), а приставки решают: пустить внутрь (admit), отпустить прочь (dismiss) или свести стороны вместе (compromise).',
      es: 'Del latín mittere («enviar, soltar»). La raíz alterna entre mit y miss mientras los prefijos deciden si algo entra (admit), se despide (dismiss) o se acuerda en común (compromise).',
    },
  },
  {
    id: 'port',
    rootLabel: 'port',
    origin: 'Latin',
    visualMotif: 'carry-bridge',
    coreMetaphor: {
      en: 'To carry cargo smoothly across a harbor or doorway',
      ru: 'Переносить груз через порог, границу или гавань',
      es: 'Transportar o llevar carga a través de un puerto o umbral',
    },
    etymologyStory: {
      en: 'From Latin portare ("to carry") and portus ("harbor gate"). Carrying from underneath holds weight up (support); carrying out crosses borders (export); carrying easily fits in a pocket (portable).',
      ru: 'От латинского portare («нести») и portus («гавань»). Поддержка снизу — support, вывоз наружу — export, а всё, что легко унести, — portable.',
      es: 'Del latín portare («llevar») y portus («puerto»). Cargar desde abajo sostiene (support), llevar hacia fuera cruza fronteras (export) y lo ligero de llevar es portable.',
    },
  },
  {
    id: 'cede',
    rootLabel: 'cede / cess',
    origin: 'Latin',
    visualMotif: 'step-yield',
    coreMetaphor: {
      en: 'To step forward, walk past, or yield ground deliberately',
      ru: 'Шагнуть вперёд, пройти сквозь проход или осознанно уступить место',
      es: 'Dar un paso, avanzar o ceder terreno de forma deliberada',
    },
    etymologyStory: {
      en: 'From Latin cedere ("to go, step, yield"). Step under and rise up to win (succeed), step up to a doorway (access), step ahead in time (precedent), or yield ground together (concede).',
      ru: 'От латинского cedere («идти, шагать, уступать»). Взбираться снизу вверх — succeed, подойти к входу — access, шагнуть раньше всех — precedent, а уступить точку в споре — concede.',
      es: 'Del latín cedere («ir, avanzar, ceder»). Subir desde abajo es succeed, llegar hasta la puerta es access, ir delante en el tiempo es precedent y ceder un punto es concede.',
    },
  },
  {
    id: 'struct',
    rootLabel: 'struct',
    origin: 'Latin',
    visualMotif: 'arch-build',
    coreMetaphor: {
      en: 'To stack, layer, and build an architectural frame',
      ru: 'Складывать слоями и возводить прочный каркас',
      es: 'Apilar por capas y levantar una estructura sólida',
    },
    etymologyStory: {
      en: 'From Latin struere ("to pile up, arrange"). Building knowledge inside a learner gives instruct; building back from fragments gives reconstruct; piling a wall in someone’s path gives obstruct.',
      ru: 'От латинского struere («складывать, выстраивать»). Складывать знания внутри — instruct, собирать заново из обломков — reconstruct, а заваливать путь стеной — obstruct.',
      es: 'Del latín struere («apilar, construir»). Construir saber dentro de alguien es instruct; volver a armar piezas es reconstruct; levantar un muro en el camino es obstruct.',
    },
  },
  {
    id: 'spatial-vector',
    rootLabel: 'spatial & phrasal vectors',
    origin: 'Phrasal Vector',
    visualMotif: 'vector-path',
    coreMetaphor: {
      en: 'Physical space trajectories that map onto everyday actions & feelings',
      ru: 'Физические траектории в пространстве, переходящие в действия и чувства',
      es: 'Trayectorias físicas en el espacio que se convierten en acciones y emociones',
    },
    etymologyStory: {
      en: 'English prepositions and phrasal verbs behave like 3D arrows: beside parks outside an edge, through pierces a tube, and get over arcs cleanly above a hurdle.',
      ru: 'Английские предлоги и фразовые глаголы ведут себя как 3D-векторы: beside стоит сбоку у края, through пронзает туннель, а get over перелетает через барьер.',
      es: 'Las preposiciones y phrasal verbs actúan como flechas 3D: beside se sitúa al borde exterior, through atraviesa un tubo y get over salta por encima de un obstáculo.',
    },
  },
  {
    id: 'affix-polarity',
    rootLabel: 'un- · re- · mis-',
    origin: 'Old English',
    visualMotif: 'polarity-flip',
    coreMetaphor: {
      en: 'Prefix switches that flip polarity, loop back, or tilt aim off-mark',
      ru: 'Приставки-переключатели: разворот на 180°, повторный цикл или сдвиг мимо цели',
      es: 'Prefijos interruptores: giro de 180°, bucle de repetición o desvío del objetivo',
    },
    etymologyStory: {
      en: 'Old English prefixes behave like mechanical levers: un- flips a switch 180°, re- rewinds an action loop, and mis- aims the arrow slightly off target.',
      ru: 'Эти приставки работают как рычаги: un- переворачивает смысл на 180°, re- перематывает действие на второй круг, а mis- уводит выстрел в сторону от цели.',
      es: 'Estos prefijos funcionan como palancas: un- invierte 180°, re- rebobina la acción y mis- desvía la flecha del blanco.',
    },
  },
  {
    id: 'precision-nuance',
    rootLabel: 'c1–c2 precision & rhetoric',
    origin: 'Latin',
    visualMotif: 'shield-cushion',
    coreMetaphor: {
      en: 'Softening impact, measuring subtext, and calibrating formal tone',
      ru: 'Смягчение удара, считывание подтекста и точная калибровка стиля',
      es: 'Amortiguar el impacto, leer el subtexto y calibrar el registro formal',
    },
    etymologyStory: {
      en: 'High-context English words rarely mean "all or nothing." Words like mitigate cushion blow force, ostensibly flags a glossy outer shell, and pragmatic weighs real-world results.',
      ru: 'Слова уровня C1–C2 почти никогда не означают «всё или ничего». Mitigate гасит силу удара, ostensibly подсвечивает внешнюю витрину, а pragmatic взвешивает реальный результат.',
      es: 'Las palabras C1–C2 casi nunca son absolutas: mitigate amortigua el golpe, ostensibly señala una fachada visible y pragmatic mide el resultado real.',
    },
  },
  {
    id: 'idioms-atlas',
    rootLabel: 'living idioms & metaphors',
    origin: 'Idiom',
    visualMotif: 'idiom-spark',
    coreMetaphor: {
      en: 'Compressed miniature scenes where literal images carry social meaning',
      ru: 'Сжатые мини-сцены, где буквальный образ передаёт точный социальный смысл',
      es: 'Escenas en miniatura donde una imagen literal transmite un matiz social preciso',
    },
    etymologyStory: {
      en: 'Idioms freeze a vivid physical scene—cracking ice for ships, reading hidden ink between lines, or moving goalposts mid-match—so one phrase says what takes a whole paragraph.',
      ru: 'Идиомы замораживают яркую физическую сцену — ледокол, чтение между строк или перенос ворот посреди матча — чтобы одной фразой передать целый абзац смысла.',
      es: 'Los modismos congelan una escena física —romper el hielo, leer entre líneas o mover la portería— para decir en tres palabras lo que tomaría un párrafo.',
    },
  },
  {
    id: 'duc',
    rootLabel: 'duc / duct',
    origin: 'Latin',
    visualMotif: 'vector-path',
    coreMetaphor: {
      en: 'To lead, channel, or draw a clear thread forward from clues',
      ru: 'Вести за собой, направлять поток или выводить нить смысла',
      es: 'Guiar, canalizar o extraer una línea clara de razonamiento',
    },
    etymologyStory: {
      en: 'From Latin ducere ("to lead, draw along"). Lead a guest inside a group (introduce), lead real output forward (productive), or draw a hidden truth down from evidence (deduce).',
      ru: 'От латинского ducere («вести, направлять»). Ввести внутрь круга — introduce, вывести результат вперёд — productive, а вытянуть вывод из улик — deduce.',
      es: 'Del latín ducere («guiar, conducir»). Introducir a alguien en un grupo (introduce), sacar fruto hacia adelante (productive) o deducir una pista (deduce).',
    },
  },
  ...WAVE2_ROOT_FAMILIES,
];

const BASE_DICTIONARY_ENTRIES: DictionaryEntry[] = [
  // =========================================================================
  // FAMILY 1: spect / spec ("to look, watch")
  // =========================================================================
  {
    id: 'dict-inspect',
    word: 'inspect',
    lemma: 'inspect',
    phonetic: '/ɪnˈspekt/',
    partOfSpeech: 'verb',
    cefr: 'A2',
    register: 'neutral',
    familyId: 'spect',
    morphemes: [
      m(
        'in',
        'in-',
        'prefix',
        'in-',
        { en: 'into, inside', ru: 'внутрь, вглубь', es: 'hacia dentro' },
        { en: 'aims the gaze inside a box or case', ru: 'направляет взгляд внутрь предмета', es: 'dirige la mirada hacia el interior' }
      ),
      m(
        'spect',
        'spect',
        'root',
        'spect',
        { en: 'look, watch closely', ru: 'смотреть, наблюдать', es: 'mirar, observar' },
        { en: 'active beam of visual attention', ru: 'сфокусированный луч внимания', es: 'haz activo de atención visual' }
      ),
    ],
    coreMeaning: 'To look carefully inside or across something to check for clues, quality, or safety.',
    translations: {
      ru: 'осматривать, проверять детально',
      es: 'inspeccionar, examinar con detalle',
    },
    etymologyHook: {
      en: 'Point your gaze (spect) straight inside (in-) an open suitcase or room—just like Sleuthpawy checking paw prints.',
      ru: 'Направь взгляд (spect) прямо внутрь (in-) чемодана или комнаты — прямо как кот-детектив в Sleuthpawy.',
      es: 'Dirige la mirada (spect) hacia dentro (in-) de una maleta o habitación, como el detective en Sleuthpawy.',
    },
    nuanceContrast: {
      compareWord: 'look at',
      literalTrap: {
        en: '"Look at" is a quick everyday glance with no checklist.',
        ru: '«Look at» — это обычный быстрый взгляд без проверки.',
        es: '«Look at» es solo mirar de pasada, sin revisar nada.',
      },
      realUsage: {
        en: '"Inspect" implies deliberate, close checking for flaws, safety, or hidden details.',
        ru: '«Inspect» всегда означает внимательную проверку деталей, качества или улик.',
        es: '«Inspect» implica revisar con calma buscando fallos, pistas o detalles.',
      },
      exampleA: 'Look at the cat on the bench.',
      exampleB: 'Inspect the wooden latch before locking the gate.',
    },
    examples: [
      {
        sentence: 'The detective cat knelt to inspect the dusty footprint beside the doorway.',
        iPlusOneFocus: 'inspect + [target object]',
        contextLabel: { en: 'Sleuthpawy clue scene', ru: 'Сцена улик Sleuthpawy', es: 'Escena de pistas' },
        translations: {
          ru: 'Кот-детектив присел, чтобы внимательно осмотреть пыльный след у двери.',
          es: 'El gato detective se agachó para inspeccionar la huella polvorienta junto a la puerta.',
        },
      },
      {
        sentence: 'Wait a moment—let me inspect the ferry rope before we step aboard.',
        iPlusOneFocus: 'let me inspect + noun',
        contextLabel: { en: 'Harbor safety check', ru: 'Проверка на пристани', es: 'Revisión en el muelle' },
        translations: {
          ru: 'Подожди секунду — дай мне проверить канат парома, прежде чем мы поднимемся на борт.',
          es: 'Espera un momento; déjame inspeccionar la cuerda del ferry antes de subir.',
        },
      },
    ],
    visualCue: {
      motif: 'lens-beam',
      formula: '[in- →] + [spect 👁️] = Look inside for clues',
      caption: {
        en: 'Gaze beam enters an enclosure to scan details.',
        ru: 'Луч взгляда проникает внутрь для проверки деталей.',
        es: 'El haz de mirada entra para escanear cada detalle.',
      },
    },
    posShifts: [
      { word: 'inspect', partOfSpeech: 'verb', meaning: 'check carefully' },
      { word: 'inspection', partOfSpeech: 'noun', meaning: 'a formal checkup' },
      { word: 'inspector', partOfSpeech: 'noun', meaning: 'person who checks clues' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Open Sleuthpawy', ru: 'Открыть Sleuthpawy', es: 'Abrir Sleuthpawy' },
        detail: 'Morphology clue scenes',
        navTab: 'detective',
      },
    ],
    tags: ['root:spect', 'prefix:in-', 'detective', 'observation'],
  },
  {
    id: 'dict-respect',
    word: 'respect',
    lemma: 'respect',
    phonetic: '/rɪˈspekt/',
    partOfSpeech: 'verb / noun',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'spect',
    morphemes: [
      m(
        're',
        're-',
        'prefix',
        're-',
        { en: 'back, again', ru: 'назад, снова', es: 'hacia atrás, de nuevo' },
        { en: 'makes you pause and look back twice', ru: 'заставляет обернуться и посмотреть ещё раз', es: 'hace volver la vista una segunda vez' }
      ),
      m(
        'spect',
        'spect',
        'root',
        'spect',
        { en: 'look, regard', ru: 'смотреть, оценивать', es: 'mirar, considerar' },
        { en: 'seeing value in someone', ru: 'увидеть ценность и достоинство', es: 'reconocer valor en alguien' }
      ),
    ],
    coreMeaning: 'To value someone’s skill, feelings, or boundaries enough to look twice and treat them thoughtfully.',
    translations: {
      ru: 'уважать; уважение; аспект (в выражении in this respect)',
      es: 'respetar; respeto; aspecto',
    },
    etymologyHook: {
      en: 'Literally "look back (re-) at (spect)"—when someone earns a second, admiring glance instead of being brushed past.',
      ru: 'Буквально «оглянуться (re-) и посмотреть (spect)» — когда человек или правило достойны внимательного второго взгляда.',
      es: 'Literalmente «volver a mirar (re- + spect)»: alguien o algo merece una segunda mirada atenta en lugar de pasar de largo.',
    },
    nuanceContrast: {
      compareWord: 'in this respect vs. politely obey',
      literalTrap: {
        en: '"Respect" does NOT only mean bowing to authority; in essays, "in one respect" means "from one angle / detail".',
        ru: '«Respect» — это не только почтение; в конструкциях вроде «in this respect» слово означает «в этом отношении / аспекте».',
        es: '«Respect» no es solo obediencia: en «in this respect» significa «en este sentido / aspecto».',
      },
      realUsage: {
        en: 'Use "respect someone’s privacy/time" for boundaries, and "in this respect" to pivot an argument cleanly.',
        ru: 'Используйте «respect boundaries» для границ, а «in this respect» — для точного уточнения мысли.',
        es: 'Usa «respect boundaries» para límites y «in this respect» para enfocar un argumento.',
      },
      exampleA: 'We respect every quiet hour in the library.',
      exampleB: 'In that respect, the second draft is far clearer.',
    },
    examples: [
      {
        sentence: 'Good teammates respect each other’s thinking time during a tough round.',
        iPlusOneFocus: 'respect + possessive + noun',
        contextLabel: { en: 'Meowhub discussion', ru: 'Обсуждение в Meowhub', es: 'Debate en Meowhub' },
        translations: {
          ru: 'Хорошие напарники уважают время друг друга на обдумывание в сложном раунде.',
          es: 'Los buenos compañeros respetan el tiempo de reflexión de los demás en una ronda difícil.',
        },
      },
      {
        sentence: 'In one respect, slow practice saves more time than rushing ahead.',
        iPlusOneFocus: 'in one respect (discourse marker)',
        contextLabel: { en: 'B1–B2 nuance phrase', ru: 'Связка уровня B1–B2', es: 'Conector B1–B2' },
        translations: {
          ru: 'В одном отношении медленная практика экономит больше времени, чем спешка.',
          es: 'En cierto sentido, practicar despacio ahorra más tiempo que ir con prisas.',
        },
      },
    ],
    visualCue: {
      motif: 'lens-beam',
      formula: '[re- ↺] + [spect 👁️] = Look twice with care',
      caption: {
        en: 'Returning gaze honors boundaries and details.',
        ru: 'Возвратный взгляд замечает ценность и границы.',
        es: 'La mirada que vuelve reconoce el valor y el límite.',
      },
    },
    posShifts: [
      { word: 'respect', partOfSpeech: 'verb / noun', meaning: 'value or aspect' },
      { word: 'respectful', partOfSpeech: 'adjective', meaning: 'showing courtesy' },
      { word: 'respective', partOfSpeech: 'adjective', meaning: 'belonging individually to each' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Meowhub Clubs', ru: 'Клубы Meowhub', es: 'Clubes Meowhub' },
        detail: 'Respectful debate rooms',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:spect', 'prefix:re-', 'social', 'discourse'],
  },
  {
    id: 'dict-perspective',
    word: 'perspective',
    lemma: 'perspective',
    phonetic: '/pərˈspektɪv/',
    partOfSpeech: 'noun',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'spect',
    morphemes: [
      m(
        'per',
        'per-',
        'prefix',
        'per-',
        { en: 'through, across', ru: 'сквозь, через', es: 'a través de' },
        { en: 'aims sight through a clear pane', ru: 'проводит взгляд сквозь призму', es: 'hace pasar la vista por un cristal' }
      ),
      m(
        'spect',
        'spect',
        'root',
        'spect',
        { en: 'look, see', ru: 'смотреть, видеть', es: 'mirar, ver' },
        { en: 'frame of visual focus', ru: 'точка обзора', es: 'marco de visión' }
      ),
      m(
        'ive',
        '-ive',
        'suffix',
        '-ive',
        { en: 'tendency / lens quality', ru: 'свойство, точка отсчёта', es: 'cualidad o modo de ver' },
        { en: 'turns the gaze into a lasting viewpoint', ru: 'превращает взгляд в устойчивую точку зрения', es: 'convierte la mirada en un punto de vista' }
      ),
    ],
    coreMeaning: 'A particular mental angle or vantage point through which you interpret a situation.',
    translations: {
      ru: 'точка зрения, ракурс, перспектива (объективная картина)',
      es: 'perspectiva, punto de vista, enfoque',
    },
    etymologyHook: {
      en: 'Looking through (per-) a glass lens (spect)—change where your camera sits in 3D space and the whole scene reshapes.',
      ru: 'Взгляд сквозь (per-) оптическую линзу (spect): сдвиньте камеру в 3D-сцене — и картина изменится.',
      es: 'Mirar a través (per-) de una lente (spect): si mueves la cámara en 3D, cambia toda la escena.',
    },
    nuanceContrast: {
      compareWord: 'perspective vs. future plans ("prospects")',
      literalTrap: {
        en: 'Watch out for false-friend interference! In Russian/Spanish, "perspectives" often gets misused for "job opportunities" (= prospects).',
        ru: 'Ловушка ложного друга! Для «карьерных перспектив / возможностей» в английском говорят «prospects», а не «perspectives».',
        es: '¡Cuidado con el falso amigo! Para «oportunidades de futuro» se usa «prospects», mientras «perspective» es el ángulo desde el que miras.',
      },
      realUsage: {
        en: '"Perspective" = angle of view ("put things in perspective"). "Prospect" = future likelihood ("career prospects").',
        ru: '«Perspective» — ракурс и взгляд на вещи («put in perspective»). Будущие шансы — «prospects».',
        es: '«Perspective» es el ángulo mental («put things in perspective»); «prospect» es la expectativa futura.',
      },
      exampleA: 'Talking with a friend gave me a calmer perspective.',
      exampleB: 'The harbor town has bright economic prospects this summer.',
    },
    examples: [
      {
        sentence: 'Stepping back for an hour helps you put a stressful mistake into perspective.',
        iPlusOneFocus: 'put [something] into perspective',
        contextLabel: { en: 'Collocation', ru: 'Устойчивое сочетание', es: 'Colocación natural' },
        translations: {
          ru: 'Пауза на час помогает взглянуть на неприятную ошибку трезво и в масштабе.',
          es: 'Alejarse una hora ayuda a poner un error estresante en perspectiva.',
        },
      },
      {
        sentence: 'From a cat’s perspective, an empty cardboard box is prime real estate.',
        iPlusOneFocus: 'from [someone’s] perspective',
        contextLabel: { en: 'Light studio humor', ru: 'Юмор студии', es: 'Humor cotidiano' },
        translations: {
          ru: 'С точки зрения кота пустая картонная коробка — элитная недвижимость.',
          es: 'Desde la perspectiva de un gato, una caja de cartón vacía es un piso de lujo.',
        },
      },
    ],
    visualCue: {
      motif: 'lens-beam',
      formula: '[per- (through)] + [spect (gaze)] + [-ive] = Vantage Angle',
      caption: {
        en: 'Camera angle shifts how the same room reads.',
        ru: 'Угол камеры меняет восприятие одной и той же комнаты.',
        es: 'El ángulo de cámara cambia cómo se lee la misma escena.',
      },
    },
    posShifts: [
      { word: 'perspective', partOfSpeech: 'noun', meaning: 'mental viewpoint or 3D depth' },
      { word: 'perspectival', partOfSpeech: 'adjective', meaning: 'related to visual or conceptual angle' },
    ],
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Tinkerdeny Lab', ru: 'Лаборатория Tinkerdeny', es: 'Laboratorio Tinkerdeny' },
        detail: 'Perspective verbs & camera angles',
        navTab: 'lab',
      },
      {
        mode: 'multiplayer',
        label: { en: 'Meowhub Debate', ru: 'Дебаты Meowhub', es: 'Debates Meowhub' },
        detail: 'Compare viewpoints in 3D',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:spect', 'suffix:-ive', 'false-friend', 'nuance'],
  },
  {
    id: 'dict-retrospect',
    word: 'retrospect',
    lemma: 'retrospect',
    phonetic: '/ˈretrəspekt/',
    partOfSpeech: 'noun',
    cefr: 'C1',
    register: 'formal',
    familyId: 'spect',
    morphemes: [
      m(
        'retro',
        'retro-',
        'prefix',
        'retro-',
        { en: 'backward in time', ru: 'назад во времени', es: 'hacia atrás en el tiempo' },
        { en: 'rotates the lens toward yesterday', ru: 'разворачивает объектив в прошлое', es: 'gira la lente hacia el pasado' }
      ),
      m(
        'spect',
        'spect',
        'root',
        'spect',
        { en: 'look, gaze', ru: 'взгляд, осмотр', es: 'mirar, observar' },
        { en: 'reviewing past events', ru: 'обзор минувших событий', es: 'revisión de hechos pasados' }
      ),
    ],
    coreMeaning: 'Looking back over past events with the calm clarity that only time brings (nearly always "in retrospect").',
    translations: {
      ru: 'ретроспектива, оглядка на прошлое («в ретроспективе»)',
      es: 'retrospectiva («en retrospectiva»)',
    },
    etymologyHook: {
      en: 'Retro- (backward) + spect (gaze): standing on today’s pier and shining a clear lantern back at where your boat turned.',
      ru: 'Retro- (назад) + spect (взгляд): стоять на сегодняшнем причале и светить фонарём назад на пройденный маршрут.',
      es: 'Retro- (atrás) + spect (mirar): mirar desde el muelle de hoy el recorrido que hizo tu barco ayer.',
    },
    nuanceContrast: {
      compareWord: 'in retrospect vs. in hindsight',
      literalTrap: {
        en: 'Do not use "retrospect" as an active verb ("*let’s retrospect"). Use the fixed phrase "in retrospect".',
        ru: 'Не используйте «retrospect» как глагол; в живом языке оно почти всегда живёт в связке «in retrospect».',
        es: 'No se usa como verbo activo; funciona casi siempre en la locución «in retrospect».',
      },
      realUsage: {
        en: '"In retrospect" feels calm and reflective; "with hindsight" highlights realizing what you missed earlier.',
        ru: '«In retrospect» звучит спокойно и аналитично; «with hindsight» подчёркивает запоздалое прозрение («задним умом»).',
        es: '«In retrospect» suena sereno y reflexivo; «with hindsight» enfatiza lo que no viste en su momento.',
      },
      exampleA: 'In retrospect, those slow pronunciation drills paid off.',
      exampleB: 'With hindsight, we needn’t have carried two heavy crates.',
    },
    examples: [
      {
        sentence: 'In retrospect, pausing to read the instructions saved us an entire hour.',
        iPlusOneFocus: 'In retrospect, [past reflection]',
        contextLabel: { en: 'C1 essay & reflection', ru: 'Эссе и рефлексия C1', es: 'Ensayo y reflexión C1' },
        translations: {
          ru: 'Оглядываясь назад, та пауза на чтение инструкции сэкономила нам целый час.',
          es: 'En retrospectiva, detenernos a leer las instrucciones nos ahorró una hora entera.',
        },
      },
      {
        sentence: 'The argument looked dramatic then, though in retrospect it was merely a misunderstanding.',
        iPlusOneFocus: 'though in retrospect + clause',
        contextLabel: { en: 'Editorial tone', ru: 'Редакционный стиль', es: 'Tono editorial' },
        translations: {
          ru: 'Тогда спор казался драматичным, хотя в ретроспективе это было всего лишь недоразумение.',
          es: 'La discusión pareció grave entonces, aunque en retrospectiva fue un simple malentendido.',
        },
      },
    ],
    visualCue: {
      motif: 'lens-beam',
      formula: '[retro- ◀] + [spect 👁️] = Look back at the trail',
      caption: {
        en: 'Beam turns backward along the timeline.',
        ru: 'Луч разворачивается назад по линии времени.',
        es: 'El haz se vuelve atrás sobre la línea temporal.',
      },
    },
    posShifts: [
      { word: 'retrospect', partOfSpeech: 'noun', meaning: 'looking back (in retrospect)' },
      { word: 'retrospective', partOfSpeech: 'adj / noun', meaning: 'exhibition or rule looking backward' },
      { word: 'retrospectively', partOfSpeech: 'adverb', meaning: 'applying to the past' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Editorial Salon', ru: 'Редакционный салон', es: 'Salón editorial' },
        detail: 'C1 framing & reflection',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:spect', 'c1-nuance', 'hindsight', 'formal'],
  },

  // =========================================================================
  // FAMILY 2: dict ("to speak, declare")
  // =========================================================================
  {
    id: 'dict-predict',
    word: 'predict',
    lemma: 'predict',
    phonetic: '/prɪˈdɪkt/',
    partOfSpeech: 'verb',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'dict',
    morphemes: [
      m(
        'pre',
        'pre-',
        'prefix',
        'pre-',
        { en: 'before, ahead in time', ru: 'заранее, до события', es: 'antes, por adelantado' },
        { en: 'throws the call forward before it lands', ru: 'бросает прогноз вперёд во времени', es: 'proyecta el aviso antes de que ocurra' }
      ),
      m(
        'dict',
        'dict',
        'root',
        'dict',
        { en: 'say, state, call', ru: 'сказать, заявить', es: 'decir, anunciar' },
        { en: 'verbal call about the outcome', ru: 'словесный вердикт', es: 'anuncio verbal' }
      ),
    ],
    coreMeaning: 'To say what you expect will happen in the future based on patterns, clues, or data.',
    translations: {
      ru: 'предсказывать, прогнозировать',
      es: 'predecir, pronosticar',
    },
    etymologyHook: {
      en: 'Pre- (before) + dict (say): literally "say beforehand." Weather stations predict rain by reading cloud pressure ahead of time.',
      ru: 'Pre- (заранее) + dict (сказать): буквально «сказать наперёд». Синоптики читают давление и предсказывают дождь до того, как он пойдёт.',
      es: 'Pre- (antes) + dict (decir): literalmente «decir por adelantado». Los meteorólogos leen las pistas antes de que llegue la lluvia.',
    },
    nuanceContrast: {
      compareWord: 'predict vs. guess',
      literalTrap: {
        en: '"Guess" can be pure blind luck; "predict" usually signals you noticed clues or a trend first.',
        ru: '«Guess» может быть чистой угадайкой наугад; «predict» обычно опирается на улики, опыт или данные.',
        es: '«Guess» puede ser puro azar; «predict» suele apoyarse en pistas o datos previos.',
      },
      realUsage: {
        en: 'Use "predict" for forecasts, plots, and trends; use "guess" for playful intuition or quick estimates.',
        ru: 'Для прогнозов, сюжета и трендов берите «predict»; для интуитивной догадки — «guess».',
        es: 'Usa «predict» para pronósticos y tendencias; usa «guess» para intuiciones rápidas.',
      },
      exampleA: 'Can you guess what is inside the wrapped gift?',
      exampleB: 'Analysts predict calmer winds by late afternoon.',
    },
    examples: [
      {
        sentence: 'It is hard to predict how a kitten will react to a shiny foil ball.',
        iPlusOneFocus: 'hard to predict how + clause',
        contextLabel: { en: 'Everyday observation', ru: 'Повседневное наблюдение', es: 'Observación diaria' },
        translations: {
          ru: 'Трудно предсказать, как котёнок отреагирует на блестящий шарик из фольги.',
          es: 'Es difícil predecir cómo reaccionará un gatito ante una bola brillante de papel.',
        },
      },
      {
        sentence: 'The observatory chart helps sailors predict sudden coastal fog.',
        iPlusOneFocus: 'help [someone] predict + noun',
        contextLabel: { en: 'Lighthouse Port cue', ru: 'Подсказка маяка', es: 'Pista del puerto' },
        translations: {
          ru: 'Карта обсерватории помогает морякам предсказывать внезапный береговой туман.',
          es: 'La carta del observatorio ayuda a los marineros a predecir la niebla costera repentina.',
        },
      },
    ],
    visualCue: {
      motif: 'speech-wave',
      formula: '[pre- ⏩] + [dict 🗣️] = Call outcome ahead of time',
      caption: {
        en: 'Voice wave projects forward ahead of the timeline.',
        ru: 'Волна речи уходит вперёд по оси времени.',
        es: 'La onda de voz se proyecta hacia el futuro.',
      },
    },
    posShifts: [
      { word: 'predict', partOfSpeech: 'verb', meaning: 'forecast ahead of time' },
      { word: 'prediction', partOfSpeech: 'noun', meaning: 'a stated forecast' },
      { word: 'predictable', partOfSpeech: 'adjective', meaning: 'easy to foresee' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Root Family in Sleuthpawy', ru: 'Семья корня в Sleuthpawy', es: 'Familia en Sleuthpawy' },
        detail: 'Connects to unpredictable',
        navTab: 'detective',
      },
    ],
    tags: ['root:dict', 'prefix:pre-', 'forecast'],
  },
  {
    id: 'dict-unpredictable',
    word: 'unpredictable',
    lemma: 'unpredictable',
    phonetic: '/ˌʌnprɪˈdɪktəbl/',
    partOfSpeech: 'adjective',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'dict',
    morphemes: [
      m(
        'un',
        'un-',
        'prefix',
        'un-',
        { en: 'not, flipped', ru: 'не-, разворот смысла', es: 'no, negación' },
        { en: '180° polarity flip', ru: 'переворачивает смысл на 180°', es: 'invierte la polaridad 180°' }
      ),
      m(
        'pre',
        'pre-',
        'prefix',
        'pre-',
        { en: 'beforehand', ru: 'заранее', es: 'antes' },
        { en: 'ahead in time', ru: 'до события', es: 'con antelación' }
      ),
      m(
        'dict',
        'dict',
        'root',
        'dict',
        { en: 'say, call', ru: 'сказать, назвать', es: 'decir, señalar' },
        { en: 'core statement', ru: 'ядро высказывания', es: 'núcleo verbal' }
      ),
      m(
        'able',
        '-able',
        'suffix',
        '-able',
        { en: 'capable of being', ru: 'поддающийся чему-то', es: 'capaz de ser' },
        { en: 'turns verb into a trait', ru: 'делает признак возможности', es: 'convierte en adjetivo de capacidad' }
      ),
    ],
    coreMeaning: 'Changing so unexpectedly that nobody can accurately say what will happen next.',
    translations: {
      ru: 'непредсказуемый',
      es: 'impredecible, imprevisible',
    },
    etymologyHook: {
      en: 'Snap four bricks together: un- (NOT) + pre- (before) + dict (say) + -able (possible) = "not possible to say before it happens."',
      ru: 'Четыре кирпичика: un- (НЕ) + pre- (заранее) + dict (сказать) + -able (возможно) = «невозможно назвать наперёд».',
      es: 'Cuatro piezas claras: un- (NO) + pre- (antes) + dict (decir) + -able (posible) = «imposible de decir antes».',
    },
    nuanceContrast: {
      compareWord: 'unpredictable vs. unreliable',
      literalTrap: {
        en: 'Do not confuse them: "unpredictable" can be exciting (weather, plot twists); "unreliable" means failing promises or breaking down.',
        ru: 'Не путайте: «unpredictable» часто звучит ярко или нейтрально (погода, поворот сюжета), а «unreliable» означает «ненадёжный, подводит».',
        es: 'No los confundas: «unpredictable» puede ser emocionante (clima, giros); «unreliable» significa que falla o no es de fiar.',
      },
      realUsage: {
        en: 'Spring storms and mystery plots are unpredictable; a clock that stops every Tuesday is unreliable.',
        ru: 'Весенний шторм и детектив — unpredictable; часы, которые постоянно встают, — unreliable.',
        es: 'Las tormentas primaverales son unpredictable; un reloj que se para es unreliable.',
      },
      exampleA: 'April weather on the island is wonderfully unpredictable.',
      exampleB: 'An unreliable ferry timetable makes commuters anxious.',
    },
    examples: [
      {
        sentence: 'The April tide is so unpredictable that we packed a dry coat just in case.',
        iPlusOneFocus: 'so unpredictable that + clause',
        contextLabel: { en: 'Coastal weather', ru: 'Погода у залива', es: 'Clima costero' },
        translations: {
          ru: 'Апрельский прилив настолько непредсказуем, что мы захватили сухой плащ на всякий случай.',
          es: 'La marea de abril es tan impredecible que llevamos un abrigo seco por si acaso.',
        },
      },
      {
        sentence: 'Even veteran chess cats enjoy an unpredictable opening move.',
        iPlusOneFocus: 'unpredictable + noun phrase',
        contextLabel: { en: 'Meowclawy strategy', ru: 'Стратегия Meowclawy', es: 'Estrategia Meowclawy' },
        translations: {
          ru: 'Даже опытные коты-шахматисты любят непредсказуемый первый ход.',
          es: 'Incluso los gatos veteranos disfrutan de una jugada inicial impredecible.',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: '[un- ⟲] + [pre-] + [dict] + [-able] = Swerves off forecast',
      caption: {
        en: 'Sightline cannot lock onto the swerving next path.',
        ru: 'Взгляд не успевает зафиксировать виляющую траекторию.',
        es: 'La vista no logra fijar el siguiente giro inesperado.',
      },
    },
    posShifts: [
      { word: 'unpredictable', partOfSpeech: 'adjective', meaning: 'impossible to forecast reliably' },
      { word: 'unpredictability', partOfSpeech: 'noun', meaning: 'quality of surprising change' },
      { word: 'unpredictably', partOfSpeech: 'adverb', meaning: 'in a sudden, shifting way' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Solve Case in Sleuthpawy', ru: 'Дело в Sleuthpawy', es: 'Caso en Sleuthpawy' },
        detail: 'B2 · 4-block word puzzle',
        navTab: 'detective',
      },
      {
        mode: 'vocab',
        label: { en: 'Syncs with Vocab Deck', ru: 'Связь с Vocab Deck', es: 'Vinculado al Mazo' },
        detail: 'Card: vc-unpredictable',
        navTab: 'vocab',
      },
    ],
    tags: ['root:dict', 'prefix:un-', 'prefix:pre-', 'suffix:-able', 'sleuthpawy'],
    vocabCardId: 'vc-unpredictable',
  },
  {
    id: 'dict-contradict',
    word: 'contradict',
    lemma: 'contradict',
    phonetic: '/ˌkɒntrəˈdɪkt/',
    partOfSpeech: 'verb',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'dict',
    morphemes: [
      m(
        'contra',
        'contra-',
        'prefix',
        'contra-',
        { en: 'against, opposite', ru: 'против, навстречу', es: 'contra, en sentido opuesto' },
        { en: 'collides head-on with a claim', ru: 'сталкивается лоб в лоб с утверждением', es: 'choca de frente contra una afirmación' }
      ),
      m(
        'dict',
        'dict',
        'root',
        'dict',
        { en: 'speak, state', ru: 'говорить, утверждать', es: 'decir, afirmar' },
        { en: 'spoken claim', ru: 'словесное заявление', es: 'declaración verbal' }
      ),
    ],
    coreMeaning: 'To say the opposite of another statement, or for two facts to clash so both cannot be true at once.',
    translations: {
      ru: 'противоречить, опровергать',
      es: 'contradecir, refutar',
    },
    etymologyHook: {
      en: 'Contra- (head-on against) + dict (speak): two speech vectors colliding in opposite directions.',
      ru: 'Contra- (наперекор) + dict (говорить): два речевых вектора, бьющих друг другу навстречу.',
      es: 'Contra- (en contra) + dict (decir): dos afirmaciones chocando en direcciones opuestas.',
    },
    nuanceContrast: {
      compareWord: 'contradict vs. disagree with',
      literalTrap: {
        en: 'Remember grammar: "contradict" takes NO preposition ("contradict the report", NOT "*contradict to/with the report").',
        ru: 'Ловушка предлога: после «contradict» предлог НЕ нужен («contradict the data», без «to» или «with»!).',
        es: 'Cuidado con la preposición: «contradict» es transitivo directo («contradict the report», sin «with» ni «to»).',
      },
      realUsage: {
        en: '"Disagree" is a difference of opinion; "contradict" means a direct logical clash or rebuttal.',
        ru: '«Disagree» — разойтись во мнении; «contradict» — прямо противоречить факту или словам.',
        es: '«Disagree» es opinar distinto; «contradict» es chocar lógicamente o desmentir.',
      },
      exampleA: 'I politely disagree with your conclusion.',
      exampleB: 'The footprints directly contradict the suspect’s alibi.',
    },
    examples: [
      {
        sentence: 'The new lab readings contradict what our early model predicted.',
        iPlusOneFocus: 'directly contradict + noun clause',
        contextLabel: { en: 'Evidence clash', ru: 'Конфликт фактов', es: 'Choque de pruebas' },
        translations: {
          ru: 'Новые замеры лаборатории противоречат тому, что предсказывала ранняя модель.',
          es: 'Las nuevas lecturas del laboratorio contradicen lo que predijo nuestro modelo inicial.',
        },
      },
      {
        sentence: 'Try not to contradict your opening premise in the final paragraph.',
        iPlusOneFocus: 'contradict + [premise]',
        contextLabel: { en: 'Academic writing', ru: 'Академическое письмо', es: 'Escritura académica' },
        translations: {
          ru: 'Старайтесь не противоречить своему исходному тезису в последнем абзаце.',
          es: 'Procura no contradecir tu premisa inicial en el párrafo final.',
        },
      },
    ],
    visualCue: {
      motif: 'speech-wave',
      formula: '[contra- ⚔️] + [dict 🗣️] = Head-on verbal clash',
      caption: {
        en: 'Two statements collide along opposing vectors.',
        ru: 'Два тезиса сталкиваются на встречных векторах.',
        es: 'Dos afirmaciones colisionan en vectores opuestos.',
      },
    },
    posShifts: [
      { word: 'contradict', partOfSpeech: 'verb', meaning: 'assert the opposite' },
      { word: 'contradiction', partOfSpeech: 'noun', meaning: 'logical incompatibility' },
      { word: 'contradictory', partOfSpeech: 'adjective', meaning: 'mutually opposed' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Velvet Debate', ru: 'Амфитеатр дебатов', es: 'Anfiteatro de debate' },
        detail: 'C2 argumentation drills',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:dict', 'grammar-trap', 'debate', 'b2'],
  },
  {
    id: 'dict-verdict',
    word: 'verdict',
    lemma: 'verdict',
    phonetic: '/ˈvɜːrdɪkt/',
    partOfSpeech: 'noun',
    cefr: 'C1',
    register: 'formal',
    familyId: 'dict',
    morphemes: [
      m(
        'ver',
        'ver-',
        'prefix',
        'ver-',
        { en: 'true, verified', ru: 'истинный, верный', es: 'verdadero, cierto' },
        { en: 'anchors the call in tested truth (like verify)', ru: 'опирается на проверенный факт (как verify)', es: 'ancla el juicio en la verdad probada (como verify)' }
      ),
      m(
        'dict',
        'dict',
        'root',
        'dict',
        { en: 'spoken ruling', ru: 'слово, решение', es: 'dicho, fallo' },
        { en: 'final declaration', ru: 'итоговое решение', es: 'declaración final' }
      ),
    ],
    coreMeaning: 'A final formal judgment or well-weighed conclusion reached after examining all evidence.',
    translations: {
      ru: 'вердикт, итоговое решение, оценка',
      es: 'veredicto, fallo, conclusión final',
    },
    etymologyHook: {
      en: 'Ver- (true, same family as "verify") + dict (speech): literally "truth-speaking" once the jury or editor finishes weighing evidence.',
      ru: 'Ver- (истина, как в «verify») + dict (речь): буквально «правдивое слово» после взвешивания всех фактов.',
      es: 'Ver- (verdad, igual que «verify») + dict (decir): literalmente «decir la verdad» tras sopesar todas las pruebas.',
    },
    nuanceContrast: {
      compareWord: 'verdict vs. opinion',
      literalTrap: {
        en: 'An opinion can be instant; a "verdict" implies waiting until facts, tests, or tastings are complete.',
        ru: 'Мнение можно бросить с ходу; «verdict» подразумевает итоговый вывод после проверки или пробы.',
        es: 'Una opinión puede ser impulsiva; «verdict» implica una valoración final tras probar o evaluar algo.',
      },
      realUsage: {
        en: 'Used both in courtrooms ("reach a verdict") and everyday reviews ("What’s your verdict on the new café?").',
        ru: 'Работает и в суде («reach a verdict»), и в живых отзывах («What’s your verdict on this pastry?»).',
        es: 'Se usa tanto en juicios («reach a verdict») como en reseñas cotidianas («What’s your verdict?»).',
      },
      exampleA: 'My first impression is that the room feels cozy.',
      exampleB: 'After trying all three blends, the cat’s verdict is clear: mint tea wins.',
    },
    examples: [
      {
        sentence: 'Before delivering a verdict, the editorial board double-checked every footnote.',
        iPlusOneFocus: 'deliver a verdict + after [process]',
        contextLabel: { en: 'Midnight Press Salon', ru: 'Редакционный салон', es: 'Salón de prensa' },
        translations: {
          ru: 'Прежде чем вынести вердикт, редакция перепроверила каждую сноску.',
          es: 'Antes de emitir un veredicto, el consejo editorial revisó cada nota al pie.',
        },
      },
      {
        sentence: 'So, what is the final verdict on the slow-motion physics test?',
        iPlusOneFocus: 'final verdict on [topic]',
        contextLabel: { en: 'Conversational C1', ru: 'Разговорный C1', es: 'C1 conversacional' },
        translations: {
          ru: 'Итак, каков итоговый вердикт по тесту физики в замедленном режиме?',
          es: 'Entonces, ¿cuál es el veredicto final sobre la prueba de física a cámara lenta?',
        },
      },
    ],
    visualCue: {
      motif: 'speech-wave',
      formula: '[ver- ✓] + [dict 🗣️] = Tested final call',
      caption: {
        en: 'Truth-stamp seals the final statement.',
        ru: 'Печать истины закрепляет итоговый вывод.',
        es: 'El sello de verdad cierra la declaración final.',
      },
    },
    posShifts: [
      { word: 'verdict', partOfSpeech: 'noun', meaning: 'final weighed decision' },
      { word: 'dictate', partOfSpeech: 'verb', meaning: 'speak aloud for writing or command' },
      { word: 'contradiction', partOfSpeech: 'noun', meaning: 'direct clash of two statements' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Midnight Press Salon', ru: 'Салон Midnight Press', es: 'Salón Midnight Press' },
        detail: 'Editorial nuance & framing',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:dict', 'c1', 'editorial', 'formal'],
  },

  // =========================================================================
  // FAMILY 3: mit / miss ("to send, release")
  // =========================================================================
  {
    id: 'dict-message',
    word: 'message',
    lemma: 'message',
    phonetic: '/ˈmesɪdʒ/',
    partOfSpeech: 'noun',
    cefr: 'A2',
    register: 'everyday',
    familyId: 'mit',
    morphemes: [
      m(
        'miss',
        'mess-',
        'root',
        'mit',
        { en: 'sent parcel', ru: 'отправленное послание', es: 'lo enviado' },
        { en: 'from Latin missus ("sent")', ru: 'от латинского missus («посланный»)', es: 'del latín missus («enviado»)' }
      ),
      m(
        'age',
        '-age',
        'suffix',
        '-age',
        { en: 'packaged bundle', ru: 'упаковка, единица', es: 'paquete o resultado' },
        { en: 'turns an action into a carried item', ru: 'делает действие готовым предметом', es: 'convierte la acción en un objeto enviado' }
      ),
    ],
    coreMeaning: 'A written, spoken, or visual note sent from one person to another—or the central idea behind a story.',
    translations: {
      ru: 'сообщение, послание; главная идея',
      es: 'mensaje; idea principal',
    },
    etymologyHook: {
      en: 'Shares the exact same "send" root as "transmit" and "mission"—a message is literally a tiny word-parcel sent across distance.',
      ru: 'Тот же корень отправки, что и в «transmit» и «mission»: message — это маленькая посылка из слов, отправленная через расстояние.',
      es: 'Comparte la raíz de envío con «transmit» y «mission»: un mensaje es un paquete de palabras enviado a distancia.',
    },
    nuanceContrast: {
      compareWord: 'message vs. massage',
      literalTrap: {
        en: 'One vowel changes everything! "Message" (e) = text/note sent; "massage" (a) = relaxing muscles.',
        ru: 'Одна буква меняет всё! «Message» (через e) — сообщение; «massage» (через a) — массаж.',
        es: '¡Una vocal lo cambia todo! «Message» (con e) = mensaje; «massage» (con a) = masaje.',
      },
      realUsage: {
        en: 'We send/leave a message (e); we give/book a massage (a).',
        ru: 'Отправляем «a message», а делаем спине «a massage».',
        es: 'Enviamos «a message» y damos «a massage».',
      },
      exampleA: 'Leave a friendly message on the wooden sign.',
      exampleB: 'The cat loves a gentle chin massage after naps.',
    },
    examples: [
      {
        sentence: 'Mochi left a short message beside the café teapot before boarding the ferry.',
        iPlusOneFocus: 'leave a message + place phrase',
        contextLabel: { en: 'Meowland note', ru: 'Записка в Meowland', es: 'Nota en Meowland' },
        translations: {
          ru: 'Моти оставила короткое сообщение рядом с чайником в кафе перед посадкой на паром.',
          es: 'Mochi dejó un mensaje breve junto a la tetera del café antes de subir al ferry.',
        },
      },
      {
        sentence: 'What is the hidden message behind that detective riddle?',
        iPlusOneFocus: 'hidden message behind [noun]',
        contextLabel: { en: 'Extended sense', ru: 'Переносный смысл', es: 'Sentido figurado' },
        translations: {
          ru: 'Какой скрытый смысл заложен в этой детективной загадке?',
          es: '¿Cuál es el mensaje oculto detrás de ese acertijo detectivesco?',
        },
      },
    ],
    visualCue: {
      motif: 'send-arc',
      formula: '[miss (sent)] + [-age 📦] = Word parcel across a gap',
      caption: {
        en: 'Sealed note arcs smoothly from sender to receiver.',
        ru: 'Запечатанная записка летит от отправителя к получателю.',
        es: 'La nota vuela en arco del emisor al receptor.',
      },
    },
    worldConnections: [
      {
        mode: 'town',
        label: { en: 'Meowland Signs', ru: 'Таблички Meowland', es: 'Carteles en Meowland' },
        detail: 'Place custom message signs',
        navTab: 'town',
      },
    ],
    tags: ['root:mit', 'spelling-trap', 'a2', 'everyday'],
  },
  {
    id: 'dict-admit',
    word: 'admit',
    lemma: 'admit',
    phonetic: '/ədˈmɪt/',
    partOfSpeech: 'verb',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'mit',
    morphemes: [
      m(
        'ad',
        'ad-',
        'prefix',
        'ad-',
        { en: 'toward, into', ru: 'к, внутрь', es: 'hacia, adentro' },
        { en: 'opens the door inward', ru: 'открывает дверь внутрь', es: 'abre el paso hacia dentro' }
      ),
      m(
        'mit',
        'mit',
        'root',
        'mit',
        { en: 'send, let go', ru: 'пускать, направлять', es: 'enviar, dejar pasar' },
        { en: 'allows entry of a guest or truth', ru: 'впускает гостя или правду', es: 'permite entrar a alguien o a una verdad' }
      ),
    ],
    coreMeaning: 'To let a reluctant truth (or a guest) cross the doorway and be accepted openly.',
    translations: {
      ru: 'признавать (правду); впускать',
      es: 'admitir, reconocer; dejar entrar',
    },
    etymologyHook: {
      en: 'Ad- (inward toward) + mit (let go): unlocking your door to let a person in—or letting an uncomfortable truth walk inside.',
      ru: 'Ad- (внутрь) + mit (впустить): открыть дверь — либо гостю, либо правде, которую раньше не хотелось впускать.',
      es: 'Ad- (hacia dentro) + mit (dejar pasar): abrir la puerta a un visitante o dejar pasar una verdad incómoda.',
    },
    nuanceContrast: {
      compareWord: 'admit vs. confess',
      literalTrap: {
        en: '"Admit" does NOT require guilt or crime; you can admit a simple mistake or even something positive ("I admit it’s cozy").',
        ru: '«Admit» не обязательно про преступление — можно спокойно признать ошибку или даже приятный факт («I admit it’s fun»).',
        es: '«Admit» no implica delito: puedes admitir un despiste o incluso algo bueno («I admit it’s cozy»).',
      },
      realUsage: {
        en: 'Note grammar: "admit + -ing" or "admit that...". Never "*admit to do". ("Admit to + -ing" also works for mistakes.)',
        ru: 'Грамматика: «admit + -ing» или «admit that...» (но не инфинитив!).',
        es: 'Gramática: «admit + -ing» o «admit that...», nunca infinitivo con «to».',
      },
      exampleA: 'I have to admit that the puzzle tricked me at first.',
      exampleB: 'The museum ticket admits two guests to the archive.',
    },
    examples: [
      {
        sentence: 'Even proud cats admit forgetting where they hid the yarn ball.',
        iPlusOneFocus: 'admit + verb-ing',
        contextLabel: { en: 'Pattern spotlight', ru: 'Грамматический фокус', es: 'Patrón gramatical' },
        translations: {
          ru: 'Даже гордые коты признаются, что забывают, куда спрятали клубок.',
          es: 'Incluso los gatos orgullosos admiten haber olvidado dónde escondieron el ovillo.',
        },
      },
      {
        sentence: 'She admitted that her initial hypothesis needed stronger proof.',
        iPlusOneFocus: 'admitted that + clause',
        contextLabel: { en: 'B1–B2 discussion', ru: 'Дискуссия B1–B2', es: 'Debate B1–B2' },
        translations: {
          ru: 'Она признала, что её исходной гипотезе нужны более веские доказательства.',
          es: 'Ella admitió que su hipótesis inicial necesitaba pruebas más sólidas.',
        },
      },
    ],
    visualCue: {
      motif: 'send-arc',
      formula: '[ad- →🚪] + [mit] = Let truth / guest inside',
      caption: {
        en: 'Threshold swings open to accept reality inside.',
        ru: 'Порог открывается, впуская факт внутрь.',
        es: 'El umbral se abre para dejar entrar la realidad.',
      },
    },
    posShifts: [
      { word: 'admit', partOfSpeech: 'verb', meaning: 'acknowledge or grant entry' },
      { word: 'admission', partOfSpeech: 'noun', meaning: 'confession or entry ticket' },
      { word: 'admittedly', partOfSpeech: 'adverb', meaning: 'to be fair, as must be noted' },
    ],
    worldConnections: [
      {
        mode: 'talk',
        label: { en: 'Practice in Purrchat', ru: 'Диалог в Purrchat', es: 'Practicar en Purrchat' },
        detail: 'Natural conversation framing',
        navTab: 'talk',
      },
    ],
    tags: ['root:mit', 'gerund-pattern', 'b1'],
  },
  {
    id: 'dict-dismiss',
    word: 'dismiss',
    lemma: 'dismiss',
    phonetic: '/dɪsˈmɪs/',
    partOfSpeech: 'verb',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'mit',
    morphemes: [
      m(
        'dis',
        'dis-',
        'prefix',
        'dis-',
        { en: 'away, apart', ru: 'прочь, в стороны', es: 'fuera, aparte' },
        { en: 'pushes something out of the room', ru: 'отправляет прочь за порог', es: 'envía fuera del espacio' }
      ),
      m(
        'miss',
        'miss',
        'root',
        'mit',
        { en: 'send, release', ru: 'послать, отпустить', es: 'enviar, soltar' },
        { en: 'letting go from focus', ru: 'вывести из фокуса внимания', es: 'sacar del foco de atención' }
      ),
    ],
    coreMeaning: 'To send someone away politely—or to brush aside an idea or concern without taking it seriously.',
    translations: {
      ru: 'отклонять (идею), отмахиваться; распускать, отпускать',
      es: 'descartar (una idea); despedir, dar por terminado',
    },
    etymologyHook: {
      en: 'Dis- (away) + miss (send): the exact mirror opposite of "admit". Instead of letting an idea inside, you send it right back out the door.',
      ru: 'Dis- (прочь) + miss (послать): зеркальный антипод «admit». Идею не впускают в дом, а разворачивают обратно за порог.',
      es: 'Dis- (fuera) + miss (enviar): el espejo inverso de «admit». En vez de dejar entrar una idea, la mandas de vuelta por la puerta.',
    },
    nuanceContrast: {
      compareWord: 'dismiss vs. refuse',
      literalTrap: {
        en: 'You refuse an offer or request; you "dismiss" a worry, rumor, or warning as unimportant.',
        ru: 'От предложения отказываются («refuse»), а вот тревогу, слух или довод отметают как нестоящие («dismiss»).',
        es: 'Se rechaza una petición («refuse»); en cambio se descarta una duda o rumor como menor («dismiss»).',
      },
      realUsage: {
        en: 'Often paired with "as": "dismiss the warning as exaggeration" or "dismiss a notification".',
        ru: 'Часто идёт с «as»: «dismiss it as a joke» («отмахнуться как от шутки»).',
        es: 'A menudo va con «as»: «dismiss it as a rumor» o para cerrar notificaciones («dismiss»).',
      },
      exampleA: 'Never dismiss a quiet clue before checking the scene.',
      exampleB: 'The speaker politely refused the last-minute schedule change.',
    },
    examples: [
      {
        sentence: 'It is tempting to dismiss small pronunciation slips, yet fixing them early boosts clarity.',
        iPlusOneFocus: 'tempting to dismiss + noun',
        contextLabel: { en: 'Learning insight', ru: 'Учебный фокус', es: 'Clave de estudio' },
        translations: {
          ru: 'Заманчиво отмахнуться от мелких оговорок, но их ранняя правка резко повышает ясность речи.',
          es: 'Es tentador descartar pequeños deslices de pronunciación, aunque corregirlos pronto mejora la claridad.',
        },
      },
      {
        sentence: 'The editor refused to dismiss the reader’s complaint as trivial.',
        iPlusOneFocus: 'dismiss [X] as [Y]',
        contextLabel: { en: 'Editorial Salon', ru: 'Редакционный салон', es: 'Salón editorial' },
        translations: {
          ru: 'Редактор отказался отмахнуться от жалобы читателя как от пустяка.',
          es: 'El editor se negó a descartar la queja del lector como algo trivial.',
        },
      },
    ],
    visualCue: {
      motif: 'send-arc',
      formula: '[dis- ✕→] + [miss] = Send out of focus',
      caption: {
        en: 'Swipes a claim away outside the consideration ring.',
        ru: 'Выводит довод за пределы круга рассмотрения.',
        es: 'Aparta una idea fuera del círculo de consideración.',
      },
    },
    posShifts: [
      { word: 'dismiss', partOfSpeech: 'verb', meaning: 'brush aside or let go' },
      { word: 'dismissal', partOfSpeech: 'noun', meaning: 'rejection or official release' },
      { word: 'dismissive', partOfSpeech: 'adjective', meaning: 'showing cold disregard' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Midnight Press Salon', ru: 'Салон Midnight Press', es: 'Salón Midnight Press' },
        detail: 'Weighing arguments fairly',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:mit', 'prefix:dis-', 'b2', 'argumentation'],
  },
  {
    id: 'dict-compromise',
    word: 'compromise',
    lemma: 'compromise',
    phonetic: '/ˈkɒmprəmaɪz/',
    partOfSpeech: 'noun / verb',
    cefr: 'C1',
    register: 'formal',
    familyId: 'mit',
    morphemes: [
      m(
        'com',
        'com-',
        'prefix',
        'com-',
        { en: 'together, mutual', ru: 'вместе, взаимно', es: 'juntos, mutuo' },
        { en: 'brings both sides to one table', ru: 'сводит обе стороны за один стол', es: 'reúne a ambas partes' }
      ),
      m(
        'pro',
        'pro-',
        'prefix',
        'pro-',
        { en: 'forward', ru: 'вперёд', es: 'adelante' },
        { en: 'puts a pledge on the table', ru: 'выдвигает обещание', es: 'pone una promesa sobre la mesa' }
      ),
      m(
        'mise',
        'mise',
        'root',
        'mit',
        { en: 'send / pledge', ru: 'послать / обязаться', es: 'enviar / prometer' },
        { en: 'shared promise ("promise together")', ru: 'общее обязательство', es: 'promesa compartida' }
      ),
    ],
    coreMeaning: '1) A balanced agreement where each side yields a little. 2) Verb: to weaken safety, trust, or standards by cutting corners.',
    translations: {
      ru: 'компромисс; идти на уступки; ставить под угрозу (стандарты, безопасность)',
      es: 'acuerdo / concesión mutua; comprometer (poner en riesgo)',
    },
    etymologyHook: {
      en: 'Com- (together) + promise (send forward): two rivals sending a mutual pledge onto the center table.',
      ru: 'Com- (вместе) + promise (обещание вперёд): две стороны кладут встречное обещание на середину стола.',
      es: 'Com- (juntos) + promise (promesa): dos partes ponen una promesa mutua en el centro de la mesa.',
    },
    nuanceContrast: {
      compareWord: 'reach a compromise vs. compromise safety',
      literalTrap: {
        en: 'Watch the second meaning! "Compromise our standards" does NOT mean "agree"—it means "damage or weaken integrity".',
        ru: 'Осторожно со вторым значением! «Compromise safety / standards» — это не «договориться», а «подорвать, поставить под удар»!',
        es: '¡Ojo al segundo sentido! «Compromise standards» no es pactar, sino «debilitar o poner en riesgo la calidad o seguridad».',
      },
      realUsage: {
        en: 'Say "reach a compromise" for negotiation; say "compromise privacy/quality" for weakening protection.',
        ru: 'Для переговоров — «reach a compromise»; для риска — «compromise quality/security».',
        es: 'Usa «reach a compromise» para acuerdos y «compromise security» para vulnerar o arriesgar.',
      },
      exampleA: 'Both teams reached a fair compromise on the deadline.',
      exampleB: 'Skipping verification would compromise the reliability of the data.',
    },
    examples: [
      {
        sentence: 'Good diplomacy finds a workable compromise without compromising core principles.',
        iPlusOneFocus: 'workable compromise vs. compromising principles',
        contextLabel: { en: 'Glass Boardroom C1', ru: 'Переговорная C1', es: 'Sala de juntas C1' },
        translations: {
          ru: 'Хорошая дипломатия находит рабочий компромисс, не поступаясь главными принципами.',
          es: 'La buena diplomacia halla un acuerdo viable sin comprometer los principios esenciales.',
        },
      },
      {
        sentence: 'Rather than stall the voyage, they compromised on an earlier departure time.',
        iPlusOneFocus: 'compromise on [shared point]',
        contextLabel: { en: 'Diplomacy collocation', ru: 'Дипломатическая связка', es: 'Colocación diplomática' },
        translations: {
          ru: 'Чтобы не срывать рейс, они сошлись на компромиссе и выбрали более ранний выход.',
          es: 'En lugar de retrasar la travesía, acordaron adelantar la hora de salida.',
        },
      },
    ],
    visualCue: {
      motif: 'send-arc',
      formula: '[com- 🤝] + [pro-mise] = Mutual pledge OR weakened shield',
      caption: {
        en: 'Two vectors meet in the center—watch whether they reinforce or crack.',
        ru: 'Два вектора сходятся в центре — важно, укрепляют они баланс или ослабляют защиту.',
        es: 'Dos vectores convergen al centro: o equilibran el pacto o agrietan el escudo.',
      },
    },
    posShifts: [
      { word: 'compromise', partOfSpeech: 'noun', meaning: 'mutual middle-ground settlement' },
      { word: 'compromise', partOfSpeech: 'verb', meaning: 'settle halfway or weaken protection' },
      { word: 'uncompromising', partOfSpeech: 'adjective', meaning: 'refusing to bend standards or demands' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Glass Boardroom', ru: 'Переговорная терраса', es: 'Terraza ejecutiva' },
        detail: 'C1 negotiation & diplomacy',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:mit', 'c1', 'diplomacy', 'dual-meaning'],
  },

  // =========================================================================
  // FAMILY 4: port ("to carry")
  // =========================================================================
  {
    id: 'dict-passport',
    word: 'passport',
    lemma: 'passport',
    phonetic: '/ˈpɑːspɔːrt/',
    partOfSpeech: 'noun',
    cefr: 'A1',
    register: 'everyday',
    familyId: 'port',
    morphemes: [
      m(
        'pass',
        'pass',
        'root',
        'pass',
        { en: 'step through', ru: 'пройти, миновать', es: 'pasar, cruzar' },
        { en: 'permission to walk across', ru: 'право на проход', es: 'permiso de paso' }
      ),
      m(
        'port',
        'port',
        'root',
        'port',
        { en: 'harbor gate / carry', ru: 'порт, ворота, провоз', es: 'puerto, puerta, llevar' },
        { en: 'the gate where ships & travelers enter', ru: 'гавань и контрольные ворота', es: 'puerta de entrada al puerto' }
      ),
    ],
    coreMeaning: 'An official pocket booklet that lets you pass through international ports and borders.',
    translations: {
      ru: 'паспорт (загранпаспорт)',
      es: 'pasaporte',
    },
    etymologyHook: {
      en: 'Pass (cross through) + port (harbor gate): originally a harbor pass authorizing travelers to step safely through sea gates.',
      ru: 'Pass (пройти) + port (морские ворота): изначально грамота на проход через гавань и городские ворота.',
      es: 'Pass (cruzar) + port (puerto): originalmente el permiso oficial para cruzar las puertas de un puerto.',
    },
    nuanceContrast: {
      compareWord: 'passport vs. ID card',
      literalTrap: {
        en: 'For international flights, "passport" is required; domestic plastic identity cards are usually called "ID" or "ID card".',
        ru: 'В английском «passport» чаще всего означает именно загранпаспорт; внутреннюю карточку обычно называют «ID card».',
        es: 'Para viajes internacionales se pide «passport»; el documento nacional de bolsillo suele llamarse «ID card».',
      },
      realUsage: {
        en: 'Keep it vivid: "show your passport at the gate" or metaphorically "reading is a passport to new worlds".',
        ru: 'В речи: «show your passport at the gate», а в метафоре — «reading is a passport to the world».',
        es: 'En viajes: «show your passport at the gate»; en metáfora: «a passport to new worlds».',
      },
      exampleA: 'Please keep your passport ready at Sunset Departure Gate.',
      exampleB: 'Show your student ID card at the library desk.',
    },
    examples: [
      {
        sentence: 'The cat checked its passport and boarding pass beside the sunlit gate.',
        iPlusOneFocus: 'passport and boarding pass',
        contextLabel: { en: 'Departure Gate A1–A2', ru: 'Выход на посадку', es: 'Puerta de embarque' },
        translations: {
          ru: 'Кот проверил паспорт и посадочный талон у залитого солнцем выхода.',
          es: 'El gato comprobó su pasaporte y tarjeta de embarque junto a la puerta soleada.',
        },
      },
      {
        sentence: 'Learning root families is like holding a passport to hundreds of English words.',
        iPlusOneFocus: 'a passport to [noun]',
        contextLabel: { en: 'Metaphor bridge', ru: 'Образный перенос', es: 'Metáfora útil' },
        translations: {
          ru: 'Знание семейств корней — как паспорт, открывающий сотни английских слов.',
          es: 'Aprender familias de raíces es como llevar un pasaporte hacia cientos de palabras.',
        },
      },
    ],
    visualCue: {
      motif: 'carry-bridge',
      formula: '[pass 🚶] + [port ⚓] = Gate pass across borders',
      caption: {
        en: 'Booklet unlocks the harbor checkpoint cleanly.',
        ru: 'Книжечка открывает проход через портовые ворота.',
        es: 'El documento abre el paso por la puerta del puerto.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Departure Gate Room', ru: 'Зал вылета', es: 'Puerta de embarque' },
        detail: 'Travel English club',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:port', 'a1', 'travel'],
  },
  {
    id: 'dict-export',
    word: 'export',
    lemma: 'export',
    phonetic: '/ˈekspɔːrt/ (n.) · /ɪkˈspɔːrt/ (v.)',
    partOfSpeech: 'verb / noun',
    cefr: 'A2',
    register: 'neutral',
    familyId: 'port',
    morphemes: [
      m(
        'ex',
        'ex-',
        'prefix',
        'ex-',
        { en: 'out, outward', ru: 'наружу, вовне', es: 'hacia fuera' },
        { en: 'sends cargo out of the gate', ru: 'вывозит груз наружу за границу', es: 'saca la carga hacia el exterior' }
      ),
      m(
        'port',
        'port',
        'root',
        'port',
        { en: 'carry', ru: 'нести, везти', es: 'llevar, transportar' },
        { en: 'cargo transport motion', ru: 'движение груза', es: 'transporte de carga' }
      ),
    ],
    coreMeaning: 'To carry or send goods, ideas, or digital files outward from one place or country to another.',
    translations: {
      ru: 'экспортировать, вывозить; экспорт',
      es: 'exportar; exportación',
    },
    etymologyHook: {
      en: 'Ex- (out) + port (carry): carry goods OUT of the harbor—while its twin im-port carries goods IN.',
      ru: 'Ex- (наружу) + port (нести): выносить груз ИЗ гавани наружу — в паре с im-port (вносить внутрь).',
      es: 'Ex- (fuera) + port (llevar): sacar carga del puerto hacia fuera, justo lo opuesto a im-port (traer adentro).',
    },
    nuanceContrast: {
      compareWord: 'EXport (noun) vs. exPORT (verb)',
      literalTrap: {
        en: 'Watch the spoken stress shift! Noun = EX-port (stress on 1st syllable); Verb = ex-PORT (stress on 2nd syllable).',
        ru: 'Ловушка ударения! Существительное — EX-port (на первый слог), а глагол — ex-PORT (на второй слог)!',
        es: '¡Atención al acento! Sustantivo: EX-port (primera sílaba); verbo: ex-PORT (segunda sílaba).',
      },
      realUsage: {
        en: 'Hear both in context: "Coffee is a major EXport" vs. "They exPORT your cat card as a crisp PNG".',
        ru: 'Сравните: «Coffee is an EXport» и «We exPORT the PNG card».',
        es: 'Escúchalo: «Coffee is a major EXport» frente a «We exPORT your card as PNG».',
      },
      exampleA: 'Tea is a famous export of this coastal harbor.',
      exampleB: 'Tap the button to export your Cat Card as a PNG.',
    },
    examples: [
      {
        sentence: 'Wooden crates wait on the pier before crews export them across the bay.',
        iPlusOneFocus: 'export [object] across [space]',
        contextLabel: { en: 'Harbor Market', ru: 'Портовый рынок', es: 'Mercado del puerto' },
        translations: {
          ru: 'Деревянные ящики ждут на пирсе, прежде чем команда отправит их через залив.',
          es: 'Las cajas de madera esperan en el muelle antes de exportarlas al otro lado de la bahía.',
        },
      },
      {
        sentence: 'You can export your custom study notes in one click.',
        iPlusOneFocus: 'digital export',
        contextLabel: { en: 'Everyday tech', ru: 'Повседневный IT-контекст', es: 'Uso digital' },
        translations: {
          ru: 'Вы можете экспортировать свои заметки одним нажатием.',
          es: 'Puedes exportar tus notas de estudio en un solo clic.',
        },
      },
    ],
    visualCue: {
      motif: 'carry-bridge',
      formula: '[ex- 📤] + [port ⚓] = Carry outward beyond the gate',
      caption: {
        en: 'Cargo vector moves outward past the harbor rim.',
        ru: 'Вектор груза выходит наружу за линию порта.',
        es: 'El vector de carga sale más allá del puerto.',
      },
    },
    posShifts: [
      { word: 'export', partOfSpeech: 'noun (EXport)', meaning: 'goods sent outward' },
      { word: 'export', partOfSpeech: 'verb (exPORT)', meaning: 'to send outward' },
      { word: 'import', partOfSpeech: 'noun / verb', meaning: 'carry inward (ex- ↔ im-)' },
    ],
    worldConnections: [
      {
        mode: 'town',
        label: { en: 'Harbor Market', ru: 'Портовый рынок', es: 'Mercado del puerto' },
        detail: 'Crates & harbor vocabulary',
        navTab: 'town',
      },
    ],
    tags: ['root:port', 'prefix:ex-', 'stress-shift', 'a2'],
  },
  {
    id: 'dict-support',
    word: 'support',
    lemma: 'support',
    phonetic: '/səˈpɔːrt/',
    partOfSpeech: 'verb / noun',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'port',
    morphemes: [
      m(
        'sub',
        'sup-',
        'prefix',
        'sub-',
        { en: 'under, from below', ru: 'снизу, под', es: 'debajo, desde abajo' },
        { en: 'sub- blends into sup- before p', ru: 'sub- превращается в sup- перед p', es: 'sub- cambia a sup- antes de p' }
      ),
      m(
        'port',
        'port',
        'root',
        'port',
        { en: 'carry, hold up', ru: 'держать, нести', es: 'sostener, llevar' },
        { en: 'carries weight steadily', ru: 'удерживает тяжесть', es: 'sostiene el peso con firmeza' }
      ),
    ],
    coreMeaning: 'To hold up weight from underneath—physically bracing an object, backing a friend, or proving an argument with evidence.',
    translations: {
      ru: 'поддерживать, опирать; поддержка, опора',
      es: 'apoyar, sostener; apoyo, respaldo',
    },
    etymologyHook: {
      en: 'Sub- (from underneath) + port (carry): four sturdy table legs carrying a heavy ceramic teapot from below.',
      ru: 'Sub- (снизу) + port (нести): четыре прочные ножки стола, держащие вес сверху — физически, эмоционально или фактами.',
      es: 'Sub- (desde abajo) + port (llevar): cuatro patas firmes sosteniendo el peso desde abajo—en lo físico o en una idea.',
    },
    nuanceContrast: {
      compareWord: 'support vs. bear / endure',
      literalTrap: {
        en: 'Remember spelling & meaning: "sub-" assimilates to "sup-" before "p" (like suppose, supply). Also, "support an argument" means back it with proof.',
        ru: 'Запомните стык: sub- + p даёт двойное «pp» (support, supply). А в эссе «support a claim» означает подкрепить тезис фактами.',
        es: 'Recuerda la doble p: sub- + port = support. En ensayos, «support a claim» significa respaldarlo con pruebas.',
      },
      realUsage: {
        en: 'Use "support" for holding weight, cheering someone on, or backing claims with evidence.',
        ru: 'Работает в трёх слоях: физическая опора, помощь другу и аргументация.',
        es: 'Funciona en tres capas: sostén físico, ánimo personal y respaldo con evidencias.',
      },
      exampleA: 'Thick stone pillars support the lighthouse balcony.',
      exampleB: 'Give one concrete example to support your main point.',
    },
    examples: [
      {
        sentence: 'Four wooden pillars support the pier high above the emerald waves.',
        iPlusOneFocus: 'pillars support + [structure]',
        contextLabel: { en: 'Emerald Cove physics', ru: 'Физика Emerald Cove', es: 'Física de Emerald Cove' },
        translations: {
          ru: 'Четыре деревянных сваи поддерживают пирс высоко над изумрудными волнами.',
          es: 'Cuatro pilares de madera sostienen el muelle sobre las olas esmeralda.',
        },
      },
      {
        sentence: 'Strong speakers support bold claims with calm examples rather than louder volume.',
        iPlusOneFocus: 'support [claim] with [evidence]',
        contextLabel: { en: 'Debate & writing', ru: 'Дебаты и письмо', es: 'Debate y escritura' },
        translations: {
          ru: 'Сильные ораторы подкрепляют смелые тезисы спокойными примерами, а не громкостью голоса.',
          es: 'Los buenos oradores respaldan sus tesis con ejemplos serenos y no alzando la voz.',
        },
      },
    ],
    visualCue: {
      motif: 'carry-bridge',
      formula: '[sup- (under) ⬆️] + [port (carry)] = Brace from below',
      caption: {
        en: 'Upward force pillar holds weight steady above.',
        ru: 'Нижняя опора уверенно держит нагрузку сверху.',
        es: 'El pilar inferior sostiene con firmeza la carga superior.',
      },
    },
    posShifts: [
      { word: 'support', partOfSpeech: 'verb / noun', meaning: 'hold up or back' },
      { word: 'supporter', partOfSpeech: 'noun', meaning: 'ally or backer' },
      { word: 'supportive', partOfSpeech: 'adjective', meaning: 'helpful and encouraging' },
    ],
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Physics Puzzles', ru: 'Физика Tinkerdeny', es: 'Física Tinkerdeny' },
        detail: 'Surface contact & support',
        navTab: 'lab',
      },
    ],
    tags: ['root:port', 'prefix:sub-', 'b1', 'argumentation'],
  },
  {
    id: 'dict-portable',
    word: 'portable',
    lemma: 'portable',
    phonetic: '/ˈpɔːrtəbl/',
    partOfSpeech: 'adjective',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'port',
    morphemes: [
      m(
        'port',
        'port',
        'root',
        'port',
        { en: 'carry', ru: 'нести, переносить', es: 'llevar, cargar' },
        { en: 'easy physical transport', ru: 'лёгкая переноска', es: 'transporte sencillo' }
      ),
      m(
        'able',
        '-able',
        'suffix',
        '-able',
        { en: 'able to be', ru: 'способный быть', es: 'capaz de ser' },
        { en: 'fits the word as a practical trait', ru: 'превращает действие в удобное свойство', es: 'convierte la acción en rasgo práctico' }
      ),
    ],
    coreMeaning: 'Light and compact enough to carry easily from room to room or pack on a trip.',
    translations: {
      ru: 'переносной, портативный, компактный',
      es: 'portátil, fácil de llevar',
    },
    etymologyHook: {
      en: 'Port (carry) + -able (can be): literally "carry-able"! Once you see "port", words like transport, report, and portable snap into one family.',
      ru: 'Port (нести) + -able (можно): буквально «удобный для переноски»! Увидев корень port, вы сразу свяжете transport, report и portable.',
      es: 'Port (llevar) + -able (que se puede): literalmente «llevable». Ver la raíz conecta de inmediato transport, report y portable.',
    },
    nuanceContrast: {
      compareWord: 'portable vs. mobile',
      literalTrap: {
        en: 'A heavy piano on tiny wheels might be "movable", but only something light enough to pick up easily is truly "portable".',
        ru: 'Тяжёлый шкаф на колёсиках можно сдвинуть («movable»), но «portable» — это то, что легко унести с собой.',
        es: 'Un mueble pesado con ruedas es «movable», pero «portable» implica ligereza para llevarlo contigo.',
      },
      realUsage: {
        en: 'Pairs naturally with everyday gear: portable speaker, portable lantern, portable charger.',
        ru: 'Естественно сочетается со снаряжением: portable lantern, portable speaker, portable cushion.',
        es: 'Va de maravilla con equipo diario: portable speaker, portable lantern, portable charger.',
      },
      exampleA: 'Pack a portable paper lantern for the evening cliff walk.',
      exampleB: 'Check whether your mobile signal works on the ferry.',
    },
    examples: [
      {
        sentence: 'The tiny boombox is surprisingly portable—it slips straight into a backpack.',
        iPlusOneFocus: 'surprisingly portable',
        contextLabel: { en: 'Meowland Bag prop', ru: 'Предмет из рюкзака', es: 'Objeto de mochila' },
        translations: {
          ru: 'Этот мини-бумбокс удивительно портативный — он легко помещается прямо в рюкзак.',
          es: 'El pequeño radiocasete es sorprendentemente portátil; cabe directo en la mochila.',
        },
      },
      {
        sentence: 'Flashcards turn long grammar chapters into portable five-minute reviews.',
        iPlusOneFocus: 'portable [metaphor]',
        contextLabel: { en: 'Study habit', ru: 'Учебная привычка', es: 'Hábito de estudio' },
        translations: {
          ru: 'Карточки превращают длинные главы грамматики в компактные пятиминутные повторения.',
          es: 'Las tarjetas convierten capítulos largos de gramática en repasos portátiles de cinco minutos.',
        },
      },
    ],
    visualCue: {
      motif: 'carry-bridge',
      formula: '[port 🎒] + [-able ✓] = Light enough to carry anywhere',
      caption: {
        en: 'Compact parcel travels effortlessly in a paw bag.',
        ru: 'Компактный предмет без усилий переносится в сумке.',
        es: 'Objeto compacto fácil de llevar en la mochila.',
      },
    },
    posShifts: [
      { word: 'portable', partOfSpeech: 'adjective', meaning: 'easy to carry anywhere' },
      { word: 'portability', partOfSpeech: 'noun', meaning: 'ease of moving or packing' },
      { word: 'import', partOfSpeech: 'verb / noun', meaning: 'carry goods inward across a border' },
    ],
    worldConnections: [
      {
        mode: 'town',
        label: { en: 'Meowland Bag', ru: 'Рюкзак Meowland', es: 'Mochila Meowland' },
        detail: 'Carryable props & lanterns',
        navTab: 'town',
      },
    ],
    tags: ['root:port', 'suffix:-able', 'b2'],
  },

  // =========================================================================
  // FAMILY 5: cede / cess ("to step, go, yield")
  // =========================================================================
  {
    id: 'dict-succeed',
    word: 'succeed',
    lemma: 'succeed',
    phonetic: '/səkˈsiːd/',
    partOfSpeech: 'verb',
    cefr: 'A2',
    register: 'neutral',
    familyId: 'cede',
    morphemes: [
      m(
        'suc',
        'suc-',
        'prefix',
        'sub-',
        { en: 'up from under', ru: 'снизу вверх', es: 'de abajo hacia arriba' },
        { en: 'sub- shifts to suc- before c', ru: 'sub- переходит в suc- перед c', es: 'sub- se transforma en suc- ante c' }
      ),
      m(
        'ceed',
        'ceed',
        'root',
        'cede',
        { en: 'step, advance', ru: 'шагать, продвигаться', es: 'avanzar, seguir paso a paso' },
        { en: 'climbing step-by-step to the top', ru: 'подъём шаг за шагом', es: 'ascenso paso a paso hasta la cima' }
      ),
    ],
    coreMeaning: 'To achieve what you worked toward—or to step next in line after someone else.',
    translations: {
      ru: 'преуспеть, добиться успеха; сменить (кого-то) следом',
      es: 'tener éxito, lograrlo; suceder (seguir a alguien)',
    },
    etymologyHook: {
      en: 'Sub- (from below) + ceed (step): stepping up from the bottom stair until you reach the landing—and stepping right after someone in a sequence.',
      ru: 'Sub- (снизу) + ceed (шагать): шаг за шагом подняться снизу на вершину — или шагнуть следом за кем-то в очереди.',
      es: 'Sub- (desde abajo) + ceed (dar un paso): subir desde el primer peldaño hasta la cima, o seguir justo detrás en una sucesión.',
    },
    nuanceContrast: {
      compareWord: 'succeed in + -ing vs. *succeed to',
      literalTrap: {
        en: 'Never say "*I succeed to solve it"! Always pair it with "in + verb-ing" ("succeed in solving it").',
        ru: 'Частая ошибка: нельзя сказать «*succeed to do». После «succeed» нужен предлог «in + -ing» («succeed in solving it»)!',
        es: 'Error clásico: nunca «*succeed to do». Usa siempre «succeed in + -ing» («succeed in solving it»).',
      },
      realUsage: {
        en: 'Use "succeed in + -ing" for goals, and remember the noun is "success" (2 c’s, 2 s’s).',
        ru: '«Succeed in + -ing» — для достижений; в существительном «success» тоже две c и две s.',
        es: 'Usa «succeed in + -ing» para logros; recuerda que el sustantivo «success» lleva doble c y doble s.',
      },
      exampleA: 'After three tries, the cat succeeded in jumping onto the high shelf.',
      exampleB: 'Each steady step helps you succeed at difficult exams.',
    },
    examples: [
      {
        sentence: 'With calm timing, the cat succeeded in leaping cleanly over the fence.',
        iPlusOneFocus: 'succeeded in + -ing',
        contextLabel: { en: 'Physics Puzzles A2–B1', ru: 'Головоломки физики', es: 'Puzles de física' },
        translations: {
          ru: 'Благодаря спокойному расчёту кот сумел чисто перепрыгнуть через забор.',
          es: 'Con buen ritmo, el gato logró saltar limpiamente por encima de la valla.',
        },
      },
      {
        sentence: 'If at first you miss a clue, adjust one detail and try again to succeed.',
        iPlusOneFocus: 'try again to succeed',
        contextLabel: { en: 'Encouragement', ru: 'Поддержка', es: 'Ánimo' },
        translations: {
          ru: 'Если сначала упустили улику, поправьте одну деталь и попробуйте снова, чтобы добиться успеха.',
          es: 'Si al principio pierdes una pista, ajusta un detalle e inténtalo de nuevo hasta lograrlo.',
        },
      },
    ],
    visualCue: {
      motif: 'step-yield',
      formula: '[suc- ⬆️] + [ceed 🪜] = Step upward to the top',
      caption: {
        en: 'Footsteps climb steadily from below to the summit.',
        ru: 'Шаги уверенно поднимаются снизу к вершине.',
        es: 'Los pasos suben con constancia desde abajo hasta la cima.',
      },
    },
    posShifts: [
      { word: 'succeed', partOfSpeech: 'verb', meaning: 'achieve a goal' },
      { word: 'success', partOfSpeech: 'noun', meaning: 'positive outcome' },
      { word: 'successful', partOfSpeech: 'adjective', meaning: 'achieving the aim' },
    ],
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Physics Puzzles', ru: 'Пазлы Tinkerdeny', es: 'Puzles Tinkerdeny' },
        detail: 'Arc & landing mastery',
        navTab: 'lab',
      },
    ],
    tags: ['root:cede', 'grammar-trap', 'a2', 'collocation'],
  },
  {
    id: 'dict-access',
    word: 'access',
    lemma: 'access',
    phonetic: '/ˈækses/',
    partOfSpeech: 'noun / verb',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'cede',
    morphemes: [
      m(
        'ac',
        'ac-',
        'prefix',
        'ad-',
        { en: 'to, toward', ru: 'к, вплотную к', es: 'hacia, hasta' },
        { en: 'ad- blends into ac- before c', ru: 'ad- переходит в ac- перед c', es: 'ad- cambia a ac- ante c' }
      ),
      m(
        'cess',
        'cess',
        'root',
        'cede',
        { en: 'step, approach', ru: 'шаг, проход', es: 'paso, entrada' },
        { en: 'an open approach path', ru: 'открытый подход к точке', es: 'camino abierto hacia el punto' }
      ),
    ],
    coreMeaning: 'The open path or permission to reach, enter, or read a place or system.',
    translations: {
      ru: 'доступ, проход; получить доступ',
      es: 'acceso, entrada; acceder',
    },
    etymologyHook: {
      en: 'Ad- (toward) + cess (walk/step): an unblocked walkway leading straight up to the door of a library or archive.',
      ru: 'Ad- (к цели) + cess (ход): свободная дорожка, по которой можно подойти и войти в библиотеку или архив.',
      es: 'Ad- (hacia) + cess (paso): el camino despejado que te permite acercarte y entrar en una biblioteca o archivo.',
    },
    nuanceContrast: {
      compareWord: 'have access to vs. *access to (verb)',
      literalTrap: {
        en: 'Noun takes "to" ("have access TO the archive"); Verb takes NO "to" ("access the archive directly")!',
        ru: 'Существительное требует «to» («access TO the files»), а глагол — БЕЗ «to» («access the files»)!',
        es: 'Como sustantivo lleva «to» («access TO the archive»); como verbo va directo («access the archive», sin «to»).',
      },
      realUsage: {
        en: 'Keep the two patterns crisp: "gain access to the deck" vs. "access your deck anytime".',
        ru: 'Запомните пару: «gain access to the deck» (сущ.) ↔ «access the deck» (гл.).',
        es: 'Recuerda el par: «gain access to the deck» (sust.) frente a «access the deck» (verbo).',
      },
      exampleA: 'Learners have instant access to audio playback in every card.',
      exampleB: 'You can access your saved words from any device once synced.',
    },
    examples: [
      {
        sentence: 'The narrow stone bridge gives hikers easy access to the misty observatory.',
        iPlusOneFocus: 'give [someone] access to [place]',
        contextLabel: { en: 'Archipelago bridge', ru: 'Мост на архипелаге', es: 'Puente del archipiélago' },
        translations: {
          ru: 'Узкий каменный мост даёт путникам удобный доступ к туманной обсерватории.',
          es: 'El estrecho puente de piedra da fácil acceso al observatorio entre la niebla.',
        },
      },
      {
        sentence: 'Tap the burger menu to access the Word Atlas from anywhere in the app.',
        iPlusOneFocus: 'access + [object] (direct verb)',
        contextLabel: { en: 'Navigation tip', ru: 'Подсказка по меню', es: 'Atajo de navegación' },
        translations: {
          ru: 'Откройте бургер-меню, чтобы перейти в Атлас слов из любого раздела приложения.',
          es: 'Abre el menú principal para acceder al Atlas de palabras desde cualquier vista.',
        },
      },
    ],
    visualCue: {
      motif: 'step-yield',
      formula: '[ac- →] + [cess 🚶] = Open path up to the gate',
      caption: {
        en: 'Clear approach lane connects the user to the vault.',
        ru: 'Свободный проход ведёт прямо к двери архива.',
        es: 'Un sendero despejado conecta al viajero con la puerta.',
      },
    },
    posShifts: [
      { word: 'access', partOfSpeech: 'noun / verb', meaning: 'open path or reach it' },
      { word: 'accessible', partOfSpeech: 'adjective', meaning: 'easy to reach or understand' },
      { word: 'accessibility', partOfSpeech: 'noun', meaning: 'design that welcomes everyone' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Sync', ru: 'Синхронизация с Vocab Deck', es: 'Sincronía con Mazo' },
        detail: 'Instant review access',
        navTab: 'vocab',
      },
    ],
    tags: ['root:cede', 'grammar-trap', 'b1'],
  },
  {
    id: 'dict-precedent',
    word: 'precedent',
    lemma: 'precedent',
    phonetic: '/ˈpresɪdənt/',
    partOfSpeech: 'noun',
    cefr: 'C1',
    register: 'formal',
    familyId: 'cede',
    morphemes: [
      m(
        'pre',
        'pre-',
        'prefix',
        'pre-',
        { en: 'before', ru: 'до, впереди', es: 'antes, delante' },
        { en: 'steps out ahead of later cases', ru: 'шагает впереди будущих случаев', es: 'va delante de casos posteriores' }
      ),
      m(
        'ced',
        'ced',
        'root',
        'cede',
        { en: 'go, step', ru: 'идти, шагать', es: 'ir, caminar' },
        { en: 'trailblazer footprint', ru: 'первый след на тропе', es: 'huella pionera' }
      ),
      m(
        'ent',
        '-ent',
        'suffix',
        '-ent',
        { en: 'thing that does', ru: 'то, что задаёт образец', es: 'lo que establece' },
        { en: 'turns the first step into a benchmark', ru: 'делает первый шаг ориентиром', es: 'vuelve el primer paso referencia' }
      ),
    ],
    coreMeaning: 'An earlier decision or event that sets a rule or standard for similar situations later on.',
    translations: {
      ru: 'прецедент, первый пример-ориентир',
      es: 'precedente, ejemplo anterior que sienta norma',
    },
    etymologyHook: {
      en: 'Pre- (ahead) + ced (walk): the first cat to walk across fresh snow leaves a trail (precedent) that future cats follow.',
      ru: 'Pre- (вперёд) + ced (шагать): первый кот, прошедший по свежему снегу, оставляет след (precedent), по которому пойдут остальные.',
      es: 'Pre- (delante) + ced (caminar): el primer gato que cruza la nieve fresca deja una huella (precedent) que guiará a los demás.',
    },
    nuanceContrast: {
      compareWord: 'precedent vs. president',
      literalTrap: {
        en: 'Two different roots! "PREcedent" (ced = step before) sets an example; "PREsident" (sid = sit at the head) leads an organization.',
        ru: 'Два разных корня! «PREcedent» (шагнувший раньше) — ориентир; «PREsident» (сидящий во главе) — глава.',
        es: '¡Dos raíces distintas! «Precedent» (ir delante) marca un ejemplo; «President» (sentarse al frente) dirige una entidad.',
      },
      realUsage: {
        en: 'Key collocations: "set a precedent", "without precedent", "break with precedent".',
        ru: 'Главные связки: «set a precedent» (создать прецедент), «without precedent» (беспрецедентно).',
        es: 'Colocaciones clave: «set a precedent» (sentar precedente) y «without precedent».',
      },
      exampleA: 'Allowing pets inside the library set a warm new precedent.',
      exampleB: 'The club president opened the evening debate.',
    },
    examples: [
      {
        sentence: 'Sharing open study notes set a generous precedent for the rest of the cohort.',
        iPlusOneFocus: 'set a [adjective] precedent',
        contextLabel: { en: 'Editorial & policy C1', ru: 'Политика и этика C1', es: 'Política y ética C1' },
        translations: {
          ru: 'Публикация открытых конспектов создала щедрый прецедент для всей группы.',
          es: 'Compartir apuntes abiertos sentó un precedente generoso para todo el grupo.',
        },
      },
      {
        sentence: 'There is little precedent for a ferry crossing at midnight in such thick mist.',
        iPlusOneFocus: 'little precedent for [noun]',
        contextLabel: { en: 'Formal register', ru: 'Формальный регистр', es: 'Registro formal' },
        translations: {
          ru: 'Прецедентов ночной переправы в столь густом тумане почти не было.',
          es: 'Hay pocos precedentes de una travesía nocturna con una niebla tan espesa.',
        },
      },
    ],
    visualCue: {
      motif: 'step-yield',
      formula: '[pre- 👣] + [ced] + [-ent] = First track guiding later steps',
      caption: {
        en: 'Lead footprint sets the path marker for followers.',
        ru: 'Первый отпечаток задаёт маршрут для следующих.',
        es: 'La primera huella marca la senda de los demás.',
      },
    },
    posShifts: [
      { word: 'precedent', partOfSpeech: 'noun', meaning: 'benchmark example' },
      { word: 'precede', partOfSpeech: 'verb', meaning: 'come before in time/order' },
      { word: 'unprecedented', partOfSpeech: 'adjective', meaning: 'never seen before' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Velvet Debate', ru: 'Амфитеатр дебатов', es: 'Anfiteatro de debate' },
        detail: 'Policy & ethics discussions',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:cede', 'prefix:pre-', 'c1', 'formal'],
  },
  {
    id: 'dict-concede',
    word: 'concede',
    lemma: 'concede',
    phonetic: '/kənˈsiːd/',
    partOfSpeech: 'verb',
    cefr: 'C2',
    register: 'formal',
    familyId: 'cede',
    morphemes: [
      m(
        'con',
        'con-',
        'prefix',
        'com-',
        { en: 'completely, mutually', ru: 'целиком, навстречу', es: 'por completo, en común' },
        { en: 'signals wholehearted yielding of one point', ru: 'означает честную уступку точки', es: 'marca una cesión deliberada' }
      ),
      m(
        'cede',
        'cede',
        'root',
        'cede',
        { en: 'yield, step back', ru: 'уступить, отойти', es: 'ceder, retirarse' },
        { en: 'granting ground to stronger proof', ru: 'уступить место более сильному доводу', es: 'ceder terreno ante mejor prueba' }
      ),
    ],
    coreMeaning: 'To acknowledge—often reluctantly, yet fairly—that an opponent’s point is true, or to accept defeat gracefully.',
    translations: {
      ru: 'признавать (правоту довода), уступать позицию',
      es: 'conceder (la razón), admitir de mala gana, ceder',
    },
    etymologyHook: {
      en: 'Con- (completely) + cede (step back): stepping cleanly off one square of the debate floor because opposing evidence earned it.',
      ru: 'Con- (полностью) + cede (уступить шаг): осознанно сойти со спорного квадрата на полу дебатов под весом фактов.',
      es: 'Con- (del todo) + cede (ceder el paso): apartarse con elegancia de una postura cuando las pruebas contrarias pesan más.',
    },
    nuanceContrast: {
      compareWord: 'concede vs. surrender',
      literalTrap: {
        en: 'You "surrender" a castle in total defeat; you "concede a point" in an intelligent debate to stay credible and fair.',
        ru: '«Surrender» — полная капитуляция; «concede (a point)» — сильный риторический ход: признать один аргумент оппонента, не теряя лица.',
        es: '«Surrender» es rendición total; «concede a point» es un gesto hábil de rigor en un debate inteligente.',
      },
      realUsage: {
        en: 'Classic C2 move: "While I concede that cost matters, speed is not our sole metric."',
        ru: 'Классический приём C2: «While I concede that..., we must also weigh...».',
        es: 'Jugada clásica C2: «While I concede that..., we also need to weigh...».',
      },
      exampleA: 'The strategist conceded that the short-term risk was higher than expected.',
      exampleB: 'Even without surrendering the main thesis, she conceded his second point.',
    },
    examples: [
      {
        sentence: 'I must concede that your counterexample exposes a subtle gap in my draft.',
        iPlusOneFocus: 'must concede that + clause',
        contextLabel: { en: 'C2 rhetoric', ru: 'Риторика C2', es: 'Retórica C2' },
        translations: {
          ru: 'Должен признать, что ваш контрпример вскрывает тонкий пробел в моём черновике.',
          es: 'Debo conceder que tu contraejemplo deja al descubierto un matiz débil en mi borrador.',
        },
      },
      {
        sentence: 'Conceding a minor point early often makes listeners trust your main argument far more.',
        iPlusOneFocus: 'concede a minor point',
        contextLabel: { en: 'Persuasion strategy', ru: 'Стратегия убеждения', es: 'Estrategia persuasiva' },
        translations: {
          ru: 'Уступка в мелком вопросе в начале часто вызывает гораздо больше доверия к главному тезису.',
          es: 'Conceder un punto menor al principio suele dar mucha más credibilidad a tu tesis principal.',
        },
      },
    ],
    visualCue: {
      motif: 'step-yield',
      formula: '[con- 🤝] + [cede ↩️] = Yield one square cleanly',
      caption: {
        en: 'Debater steps back one square to honor stronger proof.',
        ru: 'Собеседник уступает один квадрат под весом сильного довода.',
        es: 'El orador cede un paso para honrar una prueba sólida.',
      },
    },
    posShifts: [
      { word: 'concede', partOfSpeech: 'verb', meaning: 'grant a point fairly' },
      { word: 'concession', partOfSpeech: 'noun', meaning: 'something yielded in negotiation' },
      { word: 'concessive', partOfSpeech: 'adjective', meaning: 'grammar clause yielding contrast (although/even though)' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-concede',
        navTab: 'vocab',
      },
      {
        mode: 'multiplayer',
        label: { en: 'Velvet Debate', ru: 'Амфитеатр дебатов', es: 'Anfiteatro de debate' },
        detail: 'C2 persuasive balance',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:cede', 'c2', 'persuasion', 'debate'],
    vocabCardId: 'vc-concede',
  },

  // =========================================================================
  // FAMILY 6: struct ("to pile up, build")
  // =========================================================================
  {
    id: 'dict-instruct',
    word: 'instruct',
    lemma: 'instruct',
    phonetic: '/ɪnˈstrʌkt/',
    partOfSpeech: 'verb',
    cefr: 'A2',
    register: 'neutral',
    familyId: 'struct',
    morphemes: [
      m(
        'in',
        'in-',
        'prefix',
        'in-',
        { en: 'into, inside', ru: 'внутрь, в ум', es: 'hacia dentro' },
        { en: 'places knowledge inside a frame', ru: 'вкладывает знание в структуру', es: 'coloca el saber por dentro' }
      ),
      m(
        'struct',
        'struct',
        'root',
        'struct',
        { en: 'build, arrange', ru: 'строить, складывать', es: 'construir, ordenar' },
        { en: 'stacking clear steps cleanly', ru: 'выстраивание шагов по порядку', es: 'ordenar pasos con claridad' }
      ),
    ],
    coreMeaning: 'To teach or give clear step-by-step directions so someone knows how to build or perform a task.',
    translations: {
      ru: 'инструктировать, обучать, давать указания',
      es: 'instruir, enseñar, dar indicaciones',
    },
    etymologyHook: {
      en: 'In- (inside) + struct (build): literally "build knowledge inside" someone’s mind layer by layer.',
      ru: 'In- (внутрь) + struct (строить): буквально «выстроить знания внутри» шаг за шагом.',
      es: 'In- (dentro) + struct (construir): literalmente «construir conocimiento por dentro» paso a paso.',
    },
    nuanceContrast: {
      compareWord: 'instruct vs. teach',
      literalTrap: {
        en: 'Do not use "instruct" for casual hobbies ("*instruct English to friends" sounds stiff). Use it for skills, manuals, or formal directions.',
        ru: '«Instruct» звучит чуть более чётко и процедурно, чем «teach» — идеально для правил, упражнений и руководств.',
        es: '«Instruct» suena más técnico o directivo que «teach»: es ideal para pasos, manuales o consignas.',
      },
      realUsage: {
        en: 'Patterns: "instruct someone to + verb" or "follow the written instructions".',
        ru: 'Модели: «instruct someone to + verb» и «follow the instructions».',
        es: 'Patrones: «instruct someone to + verb» y «follow the instructions».',
      },
      exampleA: 'The coach instructed the cat to wait beside the doorway.',
      exampleB: 'My neighbor teaches evening watercolor classes.',
    },
    examples: [
      {
        sentence: 'The guide will instruct new sailors on how to read the harbor bell signals.',
        iPlusOneFocus: 'instruct [person] on how to [verb]',
        contextLabel: { en: 'Lighthouse Port', ru: 'Порт у маяка', es: 'Puerto del faro' },
        translations: {
          ru: 'Наставник проинструктирует новых моряков, как читать колокольные сигналы гавани.',
          es: 'El guía instruirá a los marineros nuevos sobre cómo leer las señales de la campana del puerto.',
        },
      },
      {
        sentence: 'Clear instructions let learners assemble word blocks without guesswork.',
        iPlusOneFocus: 'clear instructions (noun shift)',
        contextLabel: { en: 'Sleuthpawy cues', ru: 'Подсказки Sleuthpawy', es: 'Pistas Sleuthpawy' },
        translations: {
          ru: 'Чёткие инструкции позволяют ученикам собирать блоки слов без догадок наугад.',
          es: 'Las instrucciones claras permiten unir bloques de palabras sin adivinar a ciegas.',
        },
      },
    ],
    visualCue: {
      motif: 'arch-build',
      formula: '[in- 📥] + [struct 🧱] = Build clear steps inside',
      caption: {
        en: 'Blocks stack cleanly inside the learner’s toolkit.',
        ru: 'Блоки по порядку складываются в рабочий каркас.',
        es: 'Los bloques se ordenan paso a paso dentro de la mente.',
      },
    },
    posShifts: [
      { word: 'instruct', partOfSpeech: 'verb', meaning: 'give step-by-step guidance' },
      { word: 'instruction', partOfSpeech: 'noun', meaning: 'clear direction or manual' },
      { word: 'instructive', partOfSpeech: 'adjective', meaning: 'informative, helpful to learn from' },
    ],
    worldConnections: [
      {
        mode: 'town',
        label: { en: 'Lighthouse Port', ru: 'Порт у маяка', es: 'Puerto del Faro' },
        detail: 'Step-by-step island quests',
        navTab: 'town',
      },
    ],
    tags: ['root:struct', 'prefix:in-', 'a2'],
  },
  {
    id: 'dict-structure',
    word: 'structure',
    lemma: 'structure',
    phonetic: '/ˈstrʌktʃər/',
    partOfSpeech: 'noun / verb',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'struct',
    morphemes: [
      m(
        'struct',
        'struct',
        'root',
        'struct',
        { en: 'build, arrange', ru: 'строить, скреплять', es: 'construir, ensamblar' },
        { en: 'the supporting skeleton', ru: 'опорный каркас', es: 'esqueleto de apoyo' }
      ),
      m(
        'ure',
        '-ure',
        'suffix',
        '-ure',
        { en: 'finished result / system', ru: 'готовая форма, система', es: 'resultado o sistema' },
        { en: 'turns the act of building into the frame itself', ru: 'превращает стройку в готовую конструкцию', es: 'convierte el acto de construir en la obra final' }
      ),
    ],
    coreMeaning: 'The way parts are arranged and held together inside a sentence, building, or plan.',
    translations: {
      ru: 'структура, строение, каркас; структурировать',
      es: 'estructura, armazón; estructurar',
    },
    etymologyHook: {
      en: 'Struct (build) + -ure (finished form): the hidden steel beams under a bridge—or the Subject → Verb → Object spine inside every English clause.',
      ru: 'Struct (строить) + -ure (результат): балки под мостом — или опорный каркас «Субъект → Действие → Цель» внутри фразы.',
      es: 'Struct (construir) + -ure (resultado): las vigas bajo un puente o la columna Sujeto → Verbo → Objeto de cada frase.',
    },
    nuanceContrast: {
      compareWord: 'structure vs. construction',
      literalTrap: {
        en: 'Use "construction" for the messy building site ("under construction"); use "structure" for the finished layout or logical arrangement.',
        ru: '«Construction» — сам процесс стройки («under construction»), а «structure» — внутренняя логика и устройство.',
        es: '«Construction» es la obra en marcha («under construction»); «structure» es el diseño u orden interno.',
      },
      realUsage: {
        en: 'Notice how natural "sentence structure" and "structure your answer" sound at B1–C2.',
        ru: 'Очень полезны сочетания «sentence structure» и глагол «structure your answer».',
        es: 'Muy útil en «sentence structure» o como verbo: «structure your answer».',
      },
      exampleA: 'English sentence structure pushes action left-to-right.',
      exampleB: 'The new observatory pier is still under construction.',
    },
    examples: [
      {
        sentence: 'Once you see the structure of a word family, ten new words click at once.',
        iPlusOneFocus: 'structure of + [noun]',
        contextLabel: { en: 'Word Anatomy', ru: 'Анатомия слова', es: 'Anatomía léxica' },
        translations: {
          ru: 'Как только вы видите структуру семейства слов, сразу проясняются десять новых слов.',
          es: 'En cuanto ves la estructura de una familia léxica, diez palabras nuevas cobran sentido a la vez.',
        },
      },
      {
        sentence: 'Try to structure your reply with one clear claim followed by a concrete example.',
        iPlusOneFocus: 'structure [noun] with [pattern]',
        contextLabel: { en: 'Purrchat coaching', ru: 'Совет Purrchat', es: 'Consejo en Purrchat' },
        translations: {
          ru: 'Постарайтесь выстроить ответ с одним ясным тезисом и конкретным примером.',
          es: 'Procura estructurar tu respuesta con una idea clara seguida de un ejemplo concreto.',
        },
      },
    ],
    visualCue: {
      motif: 'arch-build',
      formula: '[struct 🧱] + [-ure] = Interlocking frame & order',
      caption: {
        en: 'Beams lock together to carry weight and meaning.',
        ru: 'Балки сцепляются в устойчивый каркас.',
        es: 'Las vigas se ensamblan formando un armazón estable.',
      },
    },
    posShifts: [
      { word: 'structure', partOfSpeech: 'noun / verb', meaning: 'arrangement or organize' },
      { word: 'structural', partOfSpeech: 'adjective', meaning: 'part of the deep frame' },
      { word: 'well-structured', partOfSpeech: 'adjective', meaning: 'clearly organized' },
    ],
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Tinkerdeny Lab', ru: 'Лаборатория Tinkerdeny', es: 'Laboratorio Tinkerdeny' },
        detail: 'Domino sentence structure',
        navTab: 'lab',
      },
    ],
    tags: ['root:struct', 'suffix:-ure', 'b1'],
  },
  {
    id: 'dict-reconstruct',
    word: 'reconstruct',
    lemma: 'reconstruct',
    phonetic: '/ˌriːkənˈstrʌkt/',
    partOfSpeech: 'verb',
    cefr: 'B2',
    register: 'formal',
    familyId: 'struct',
    morphemes: [
      m(
        're',
        're-',
        'prefix',
        're-',
        { en: 'again, back', ru: 'заново, назад', es: 'de nuevo' },
        { en: 'rewinds to rebuild missing pieces', ru: 'перематывает процесс для повторной сборки', es: 'vuelve atrás para rehacer' }
      ),
      m(
        'con',
        'con-',
        'prefix',
        'com-',
        { en: 'together', ru: 'вместе', es: 'juntos' },
        { en: 'joins scattered fragments', ru: 'соединяет разрозненные фрагменты', es: 'une piezas dispersas' }
      ),
      m(
        'struct',
        'struct',
        'root',
        'struct',
        { en: 'build', ru: 'строить', es: 'construir' },
        { en: 'reassembles the whole scene', ru: 'восстанавливает цельную картину', es: 'rearma la escena completa' }
      ),
    ],
    coreMeaning: 'To rebuild something damaged—or piece together how an event happened from scattered clues.',
    translations: {
      ru: 'реконструировать, воссоздавать по частям',
      es: 'reconstruir, recomponer a partir de pistas',
    },
    etymologyHook: {
      en: 'Re- (again) + con- (together) + struct (build): gathering scattered shards in the Roman Ruins or detective archive and fitting them back together.',
      ru: 'Re- (заново) + con- (вместе) + struct (строить): собрать разрозненные обломки или улики в единую сцену.',
      es: 'Re- (de nuevo) + con- (juntos) + struct (construir): reunir fragmentos dispersos y devolverles su forma original.',
    },
    nuanceContrast: {
      compareWord: 'reconstruct vs. repair',
      literalTrap: {
        en: 'You "repair" a cracked mug that is mostly intact; you "reconstruct" a shattered timeline, ruin, or argument from fragments.',
        ru: 'Целую вещь с трещиной чинят («repair»), а по обрывкам и обломкам воссоздают заново («reconstruct»).',
        es: 'Se repara («repair») algo casi entero; se reconstruye («reconstruct») algo desde fragmentos o pistas.',
      },
      realUsage: {
        en: 'Powerful detective and academic verb: "reconstruct the sequence of events".',
        ru: 'Сильный глагол для расследований и анализа: «reconstruct the timeline».',
        es: 'Verbo clave en investigación y análisis: «reconstruct the sequence of events».',
      },
      exampleA: 'Historians reconstructed the sunken library arch from three sketches.',
      exampleB: 'We repaired the crooked hinge on the garden gate.',
    },
    examples: [
      {
        sentence: 'Sleuths tried to reconstruct the cat’s route from paw prints across the pier.',
        iPlusOneFocus: 'reconstruct + [path/event] from [clues]',
        contextLabel: { en: 'Sleuthpawy mystery', ru: 'Расследование Sleuthpawy', es: 'Misterio en Sleuthpawy' },
        translations: {
          ru: 'Детективы попытались восстановить маршрут кота по следам лап на пирсе.',
          es: 'Los investigadores trataron de reconstruir la ruta del gato por sus huellas en el muelle.',
        },
      },
      {
        sentence: 'Can you reconstruct that formal sentence using softer hedging language?',
        iPlusOneFocus: 'reconstruct + [sentence]',
        contextLabel: { en: 'Editing & nuance', ru: 'Редактура текста', es: 'Edición y matiz' },
        translations: {
          ru: 'Сможете пересобрать эту жёсткую фразу с более мягкой дипломатичной оговоркой?',
          es: '¿Puedes reconstruir esa frase usando un tono más matizado y diplomático?',
        },
      },
    ],
    visualCue: {
      motif: 'arch-build',
      formula: '[re- ↺] + [con- 🤝] + [struct 🧱] = Rebuild from shards',
      caption: {
        en: 'Scattered pieces snap back into the full arch.',
        ru: 'Разрозненные фрагменты снова сходятся в арку.',
        es: 'Las piezas sueltas vuelven a formar el arco completo.',
      },
    },
    posShifts: [
      { word: 'reconstruct', partOfSpeech: 'verb', meaning: 'rebuild or trace back from pieces' },
      { word: 'reconstruction', partOfSpeech: 'noun', meaning: 'restored model or event timeline' },
      { word: 'constructive', partOfSpeech: 'adjective', meaning: 'helpful and focused on building up' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Sleuthpawy Castle', ru: 'Замок Sleuthpawy', es: 'Castillo Sleuthpawy' },
        detail: 'Piece together word clues',
        navTab: 'detective',
      },
    ],
    tags: ['root:struct', 'prefix:re-', 'b2', 'detective'],
  },
  {
    id: 'dict-obstruct',
    word: 'obstruct',
    lemma: 'obstruct',
    phonetic: '/əbˈstrʌkt/',
    partOfSpeech: 'verb',
    cefr: 'C1',
    register: 'formal',
    familyId: 'struct',
    morphemes: [
      m(
        'ob',
        'ob-',
        'prefix',
        'ob-',
        { en: 'in the way, against', ru: 'на пути, преграждая', es: 'en medio, bloqueando' },
        { en: 'plants a barrier directly ahead', ru: 'ставит преграду прямо на пути', es: 'coloca una barrera justo delante' }
      ),
      m(
        'struct',
        'struct',
        'root',
        'struct',
        { en: 'pile, build', ru: 'нагромождать, строить', es: 'apilar, levantar' },
        { en: 'stacks a wall blocking movement', ru: 'выстраивает стену на дороге', es: 'levanta un muro que corta el paso' }
      ),
    ],
    coreMeaning: 'To block a road, view, or progress by putting a physical or procedural barrier in the way.',
    translations: {
      ru: 'преграждать, блокировать, мешать обзору или ходу дела',
      es: 'obstruir, bloquear el paso o la vista',
    },
    etymologyHook: {
      en: 'Ob- (against/in front of) + struct (pile up): piling wooden crates right in front of a doorway so nobody can pass through.',
      ru: 'Ob- (поперёк пути) + struct (нагромоздить): свалить ящики прямо перед дверью, перекрывая движение.',
      es: 'Ob- (en frente) + struct (apilar): apilar cajas justo delante de la puerta para impedir el paso.',
    },
    nuanceContrast: {
      compareWord: 'obstruct vs. prevent',
      literalTrap: {
        en: '"Prevent" stops something from happening at all; "obstruct" puts a frustrating obstacle or blind spot in its path.',
        ru: '«Prevent» полностью предотвращает событие; «obstruct» ставит физическую или бюрократическую помеху на пути.',
        es: '«Prevent» impide que algo ocurra; «obstruct» interpone un estorbo en el camino o la vista.',
      },
      realUsage: {
        en: 'Common with views, paths, and processes: "obstruct the harbor view", "obstruct an inquiry".',
        ru: 'Часто с обзором и путём: «obstruct the view», «obstruct passage».',
        es: 'Muy común con vistas y pasos: «obstruct the view», «obstruct the path».',
      },
      exampleA: 'Low pine boughs obstructed our view of the lighthouse beam.',
      exampleB: 'The stone wall prevented the ball from rolling down the slope.',
    },
    examples: [
      {
        sentence: 'Stacked delivery crates must never obstruct the emergency exit beside the café.',
        iPlusOneFocus: 'obstruct + [passage/exit]',
        contextLabel: { en: 'Meowland safety', ru: 'Порядок в Meowland', es: 'Seguridad en Meowland' },
        translations: {
          ru: 'Сложенные ящики доставки никогда не должны преграждать запасной выход у кафе.',
          es: 'Las cajas apiladas nunca deben obstruir la salida de emergencia junto al café.',
        },
      },
      {
        sentence: 'Too much technical jargon can obstruct an otherwise brilliant point.',
        iPlusOneFocus: 'obstruct + [clarity/understanding]',
        contextLabel: { en: 'Editorial critique C1', ru: 'Критика текста C1', es: 'Crítica editorial C1' },
        translations: {
          ru: 'Избыток тяжёлого жаргона способен заслонить самую блестящую мысль.',
          es: 'Demasiada jerga técnica puede obstruir una idea por lo demás brillante.',
        },
      },
    ],
    visualCue: {
      motif: 'arch-build',
      formula: '[ob- 🚧] + [struct 🧱] = Wall stacked across the path',
      caption: {
        en: 'Barrier blocks the forward vector and sightline.',
        ru: 'Барьер перекрывает вектор движения и обзор.',
        es: 'Una barrera corta el vector de avance y la vista.',
      },
    },
    posShifts: [
      { word: 'obstruct', partOfSpeech: 'verb', meaning: 'block path or view' },
      { word: 'obstruction', partOfSpeech: 'noun', meaning: 'physical or legal obstacle' },
      { word: 'unobstructed', partOfSpeech: 'adjective', meaning: 'wide-open, clear view' },
    ],
    worldConnections: [
      {
        mode: 'town',
        label: { en: 'Meowland Physics', ru: 'Физика Meowland', es: 'Física Meowland' },
        detail: 'Colliders & sightlines',
        navTab: 'town',
      },
    ],
    tags: ['root:struct', 'prefix:ob-', 'c1', 'formal'],
  },

  // =========================================================================
  // FAMILY 7: Spatial & Phrasal Vectors
  // =========================================================================
  {
    id: 'dict-beside',
    word: 'beside',
    lemma: 'beside',
    phonetic: '/bɪˈsaɪd/',
    partOfSpeech: 'preposition',
    cefr: 'A1',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'be',
        'be-',
        'prefix',
        'be-',
        { en: 'by, near', ru: 'у, около', es: 'junto a, cerca' },
        { en: 'anchors next to an edge', ru: 'фиксирует позицию у края', es: 'sitúa al borde' }
      ),
      m(
        'side',
        'side',
        'root',
        'side',
        { en: 'outer flank', ru: 'бок, сторона', es: 'lado, costado' },
        { en: 'outside the frame, zero overlap', ru: 'снаружи от контура', es: 'por fuera del contorno' }
      ),
    ],
    coreMeaning: 'Resting right next to the outer side of something—neither inside it nor perched on top.',
    translations: {
      ru: 'рядом с, сбоку от (снаружи)',
      es: 'al lado de, junto a',
    },
    etymologyHook: {
      en: 'Literally "by the side" (be- + side): park right outside the cardboard box or bench without crossing inside.',
      ru: 'Буквально «по боку» (be- + side): встать рядом с коробкой или фонтаном, не заходя внутрь и не запрыгивая наверх.',
      es: 'Literalmente «junto al lado» (be- + side): colocarse justo al costado de la caja o fuente, sin entrar ni subirse.',
    },
    nuanceContrast: {
      compareWord: 'beside vs. besides',
      literalTrap: {
        en: 'Watch the final -s! "Beside" = physical place ("beside the fountain"); "besides" = "in addition / anyway" ("Besides, it’s warm").',
        ru: 'Ловушка одной буквы -s! «Beside» — физически рядом с краем; «besides» — вводное слово «кроме того, к тому же»!',
        es: '¡Ojo con la -s final! «Beside» = ubicación física; «besides» = «además / por otro lado».',
      },
      realUsage: {
        en: 'Test it in 3D space: if you can point at the left or right flank of an object, use "beside".',
        ru: 'Простой тест: можно показать пальцем сбоку от предмета — берите «beside».',
        es: 'Prueba visual: si puedes señalar el costado de un objeto, usa «beside».',
      },
      exampleA: 'The lantern rests beside the garden bench.',
      exampleB: 'Besides, we still have twenty minutes before the boat leaves.',
    },
    examples: [
      {
        sentence: 'Wait patiently beside the central fountain while I grab two cups of tea.',
        iPlusOneFocus: 'wait beside + [landmark]',
        contextLabel: { en: 'Meowland Plaza', ru: 'Площадь Meowland', es: 'Plaza Meowland' },
        translations: {
          ru: 'Подожди спокойно рядом с центральным фонтаном, пока я возьму две чашки чая.',
          es: 'Espera tranquilo junto a la fuente central mientras traigo dos tazas de té.',
        },
      },
      {
        sentence: 'Place the cozy cushion beside the window where afternoon sun lands.',
        iPlusOneFocus: 'place [X] beside [Y]',
        contextLabel: { en: 'Everyday home', ru: 'Уютная комната', es: 'Hogar cotidiano' },
        translations: {
          ru: 'Положи уютную подушку сбоку у окна, куда падает дневное солнце.',
          es: 'Coloca el cojín acogedor junto a la ventana donde entra el sol de la tarde.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: '[Object] · 🐱  ← Parked beside outer edge',
      caption: {
        en: 'Actor sits adjacent outside the box—no entry, no top contact.',
        ru: 'Кот сидит снаружи у края — не внутри и не сверху.',
        es: 'El gato descansa junto al borde exterior, sin entrar ni subir.',
      },
    },
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-beside',
        navTab: 'vocab',
      },
      {
        mode: 'town',
        label: { en: 'Meowland Plaza', ru: 'Площадь Meowland', es: 'Plaza Meowland' },
        detail: 'Spatial command practice',
        navTab: 'town',
      },
    ],
    tags: ['spatial', 'a1', 'confusable', 'preposition'],
    vocabCardId: 'vc-beside',
  },
  {
    id: 'dict-through',
    word: 'through',
    lemma: 'through',
    phonetic: '/θruː/',
    partOfSpeech: 'preposition',
    cefr: 'A1',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'through',
        'through',
        'root',
        'through',
        { en: 'in one side, out the other', ru: 'сквозь 3D-объём насквозь', es: 'entrando por un lado y saliendo por otro' },
        { en: '3D enclosed penetration vector', ru: 'вектор сквозного прохода', es: 'vector de cruce interior 3D' }
      ),
    ],
    coreMeaning: 'Moving into one opening of a 3D space (tunnel, forest, doorway) and coming out the far side.',
    translations: {
      ru: 'сквозь, через (внутри объёма или прохода)',
      es: 'a través de, por dentro de',
    },
    etymologyHook: {
      en: 'Think of a hollow mint tunnel: walls surround your whiskers on all sides as you dash in one end and pop out the other.',
      ru: 'Представьте полый мятный туннель: стенки окружают кота со всех сторон, пока он вбегает с одного конца и выбегает с другого.',
      es: 'Piensa en un túnel hueco: las paredes rodean al gato mientras entra por un extremo y sale por el otro.',
    },
    nuanceContrast: {
      compareWord: 'through vs. across',
      literalTrap: {
        en: 'Do not swap them! Flat 2D surface beneath your paws (street, rug, plaza) = "across"; 3D walls/trees/tunnel around you = "through".',
        ru: 'Не путайте геометрию! Плоская поверхность под лапами (площадь, ковёр, мост) — «across»; объём вокруг вас (туннель, лес, окно) — «through».',
        es: 'No los intercambies: superficie plana 2D (plaza, alfombra, calle) = «across»; volumen 3D alrededor (túnel, bosque) = «through».',
      },
      realUsage: {
        en: 'Metaphor follows the same 3D physics: "look through notes" or "get through a tough week" (enclosed stretch).',
        ru: 'В переносном смысле та же 3D-физика: «flip through notes», «get through a busy week».',
        es: 'La metáfora conserva la física 3D: «look through notes» o «get through a busy week».',
      },
      exampleA: 'Sprint straight through the hollow mint tunnel.',
      exampleB: 'Stroll calmly across the open sunlit plaza.',
    },
    examples: [
      {
        sentence: 'The ginger kitten zoomed through the tunnel and landed softly on the grass.',
        iPlusOneFocus: 'zoom through + [3D enclosure]',
        contextLabel: { en: 'Mint Park 3D', ru: 'Мятный парк 3D', es: 'Parque Menta 3D' },
        translations: {
          ru: 'Рыжий котёнок промчался сквозь туннель и мягко приземлился на траву.',
          es: 'El gatito naranja cruzó corriendo por el túnel y aterrizó suavemente en la hierba.',
        },
      },
      {
        sentence: 'Sunlight streamed through the observatory window onto the wooden desk.',
        iPlusOneFocus: 'stream through + [opening]',
        contextLabel: { en: 'Light & space', ru: 'Свет и пространство', es: 'Luz y espacio' },
        translations: {
          ru: 'Солнечный свет лился сквозь окно обсерватории на деревянный стол.',
          es: 'La luz del sol entraba a través de la ventana del observatorio sobre el escritorio.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: 'Entry ──▶ [3D Tunnel] ──▶ Exit',
      caption: {
        en: 'Path slices through enclosed 3D walls from entry to exit.',
        ru: 'Траектория проходит внутри замкнутого 3D-объёма от входа к выходу.',
        es: 'La trayectoria cruza por dentro de un tubo 3D de extremo a extremo.',
      },
    },
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-through',
        navTab: 'vocab',
      },
      {
        mode: 'lab',
        label: { en: 'Verb Lab', ru: 'Лаборатория глаголов', es: 'Laboratorio' },
        detail: 'Through vs. across vectors',
        navTab: 'lab',
      },
    ],
    tags: ['spatial', 'a1', 'preposition', '3d-physics'],
    vocabCardId: 'vc-through',
  },
  {
    id: 'dict-look-for',
    word: 'look for',
    lemma: 'look for',
    phonetic: '/lʊk fɔːr/',
    partOfSpeech: 'phrasal verb',
    cefr: 'A2',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'look',
        'look',
        'root',
        'look',
        { en: 'aim eyes actively', ru: 'направить взгляд', es: 'dirigir la vista' },
        { en: 'active gaze radar', ru: 'активный луч взгляда', es: 'radar visual activo' }
      ),
      m(
        'for',
        'for',
        'particle',
        'for',
        { en: 'targeting missing object', ru: 'нацелено на поиск', es: 'en busca de algo' },
        { en: 'marks the search target ahead', ru: 'задаёт цель поиска', es: 'señala el objetivo buscado' }
      ),
    ],
    coreMeaning: 'To actively search around with your eyes or hands trying to spot something missing.',
    translations: {
      ru: 'искать (процесс поиска)',
      es: 'buscar (acción de búsqueda)',
    },
    etymologyHook: {
      en: 'Look (aim gaze) + for (target): sweeping a searchlight left and right across the room while the toy fish is still hidden.',
      ru: 'Look (смотреть) + for (в поисках): водить лучом прожектора по комнате, пока игрушка ещё не найдена.',
      es: 'Look (mirar) + for (en busca de): barrer la sala con una linterna antes de dar con el objeto perdido.',
    },
    nuanceContrast: {
      compareWord: 'look for vs. find',
      literalTrap: {
        en: 'Never drop "for", and never confuse effort with result! "Look for" = active search; "find" = moment of discovery.',
        ru: 'Не теряйте «for» и не путайте процесс с результатом! «Look for» — сам поиск (можно искать и не найти), «find» — момент находки.',
        es: 'No olvides «for» ni confundas búsqueda con hallazgo: «look for» es buscar; «find» es encontrar.',
      },
      realUsage: {
        en: 'Notice how changing the particle flips the vector: "look for" (search), "look into" (investigate), "look after" (care for).',
        ru: 'Сравните частицы: «look for» (искать), «look into» (изучать глубже), «look after» (присматривать).',
        es: 'Fíjate en las partículas: «look for» (buscar), «look into» (investigar), «look after» (cuidar).',
      },
      exampleA: 'We looked for the lost key behind the cushions for ten minutes.',
      exampleB: 'Finally, we found it gleaming under the table!',
    },
    examples: [
      {
        sentence: 'Mochi is looking for three hidden trinkets along the Emerald Cove pier.',
        iPlusOneFocus: 'look for + [target]',
        contextLabel: { en: 'Scavenger hunt', ru: 'Поиск сокровищ', es: 'Búsqueda de tesoros' },
        translations: {
          ru: 'Моти ищет три спрятанных сувенира вдоль пирса Изумрудной бухты.',
          es: 'Mochi está buscando tres amuletos escondidos a lo largo del muelle de Emerald Cove.',
        },
      },
      {
        sentence: 'When you read an unfamiliar word, look for familiar root blocks inside it first.',
        iPlusOneFocus: 'look for + [pattern]',
        contextLabel: { en: 'Reading strategy', ru: 'Стратегия чтения', es: 'Estrategia lectora' },
        translations: {
          ru: 'Когда встречаете незнакомое слово, сначала ищите внутри знакомые блоки корней.',
          es: 'Cuando leas una palabra nueva, busca primero bloques de raíces conocidas en su interior.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: '[look 🔦] + [for 🎯] = Sweep radar until target locks',
      caption: {
        en: 'Scanning beam searches before the final find snap.',
        ru: 'Луч сканирует пространство до момента находки.',
        es: 'El haz escanea el espacio antes del clic de hallazgo.',
      },
    },
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-look-for-vs-find',
        navTab: 'vocab',
      },
      {
        mode: 'town',
        label: { en: 'Scavenger Hunt', ru: 'Поиск в Meowland', es: 'Búsqueda en Meowland' },
        detail: 'Search 7 biomes',
        navTab: 'town',
      },
    ],
    tags: ['phrasal-verb', 'a2', 'particle:for'],
    vocabCardId: 'vc-look-for-vs-find',
  },
  {
    id: 'dict-get-over',
    word: 'get over',
    lemma: 'get over',
    phonetic: '/ɡet ˈəʊvər/',
    partOfSpeech: 'phrasal verb',
    cefr: 'B1',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'get',
        'get',
        'root',
        'get',
        { en: 'move, transition state', ru: 'перейти в новое состояние', es: 'pasar, cruzar de estado' },
        { en: 'propels the actor across a hurdle', ru: 'переносит героя через преграду', es: 'impulsa al sujeto' }
      ),
      m(
        'over',
        'over',
        'particle',
        'over',
        { en: 'up and past the summit', ru: 'сверху через барьер', es: 'por encima hasta el otro lado' },
        { en: 'clears the obstacle completely', ru: 'полностью оставляет преграду позади', es: 'supera el obstáculo por completo' }
      ),
    ],
    coreMeaning: 'To recover from a cold, fright, disappointment, or hurdle and land calmly on clear ground.',
    translations: {
      ru: 'пережить, справиться, оправиться от чего-то',
      es: 'superar, recuperarse de un susto, resfriado o tropiezo',
    },
    etymologyHook: {
      en: 'Literally arcing OVER a garden wall: the hurdle sits behind you once you touch down safely on the far lawn.',
      ru: 'Буквально перелететь ЧЕРЕЗ забор по дуге: как только вы приземлились на чистой траве, препятствие осталось позади.',
      es: 'Literalmente saltar POR ENCIMA de una valla: una vez que aterrizas al otro lado, el obstáculo queda atrás.',
    },
    nuanceContrast: {
      compareWord: 'get over vs. *get through',
      literalTrap: {
        en: 'You "get through" an ongoing week, tunnel, or exam by enduring inside it; you "get over" a shock, cold, or shyness by rising past it.',
        ru: '«Get through» — пройти сквозь долгий процесс (экзамен, тяжёлую неделю); «get over» — переступить через шок, простуду или обиду.',
        es: '«Get through» es atravesar un proceso largo (un examen); «get over» es recuperarse de un golpe o susto.',
      },
      realUsage: {
        en: 'Also used in the fun expression: "I can’t get over how cozy this observatory is!" (= I’m amazed).',
        ru: 'Живая фраза: «I can’t get over how good this looks!» (= Не могу налюбоваться / не верится!).',
        es: 'Expresión muy viva: «I can’t get over how cozy this place is!» (= No salgo de mi asombro).',
      },
      exampleA: 'It took the kitten five minutes to get over its surprise at the thunder.',
      exampleB: 'Good tea helps you get through a rainy Monday afternoon.',
    },
    examples: [
      {
        sentence: 'Once you get over the first shy minute, speaking in Meowhub feels natural.',
        iPlusOneFocus: 'get over + [emotional hurdle]',
        contextLabel: { en: 'Speaking confidence', ru: 'Уверенность в речи', es: 'Confianza al hablar' },
        translations: {
          ru: 'Как только преодолеете первую неловкую минуту, говорить в Meowhub станет легко и естественно.',
          es: 'En cuanto superas el primer minuto de timidez, hablar en Meowhub resulta muy natural.',
        },
      },
      {
        sentence: 'I still cannot get over how crisp the night stars look from the lighthouse deck.',
        iPlusOneFocus: 'can’t get over how + [amazement]',
        contextLabel: { en: 'Idiomatic amazement', ru: 'Восхищение', es: 'Asombro coloquial' },
        translations: {
          ru: 'До сих пор не могу надивиться, насколько чётко видны звёзды с палубы маяка.',
          es: 'Todavía no me creo lo nítidas que se ven las estrellas desde la cubierta del faro.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: 'Start ╭───▶ Clear Ground  (over [Hurdle])',
      caption: {
        en: 'Parabolic arc clears the barrier onto open lawn.',
        ru: 'Парабола переносит героя через преграду на чистую поляну.',
        es: 'Un arco parabólico supera la barrera hacia terreno despejado.',
      },
    },
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-get-over',
        navTab: 'vocab',
      },
    ],
    tags: ['phrasal-verb', 'b1', 'particle:over'],
    vocabCardId: 'vc-get-over',
  },
  {
    id: 'dict-figure-out',
    word: 'figure out',
    lemma: 'figure out',
    phonetic: '/ˈfɪɡjər aʊt/',
    partOfSpeech: 'phrasal verb',
    cefr: 'B1',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'figure',
        'figure',
        'root',
        'figure',
        { en: 'shape, calculate pattern', ru: 'форма, узор, расчёт', es: 'forma, calcular patrón' },
        { en: 'shaping tangled clues into an outline', ru: 'вырисовывание узора из хаоса', es: 'dar forma a pistas sueltas' }
      ),
      m(
        'out',
        'out',
        'particle',
        'out',
        { en: 'out into clear view', ru: 'наружу, на свет', es: 'hacia fuera, a la luz' },
        { en: 'pulls the answer out of hiding', ru: 'вытягивает ответ на поверхность', es: 'saca la respuesta a la vista' }
      ),
    ],
    coreMeaning: 'To solve a puzzle or understand why something works by thinking through clues step by step.',
    translations: {
      ru: 'разобраться, разгадать, понять суть',
      es: 'descubrir, resolver, descifrar cómo funciona algo',
    },
    etymologyHook: {
      en: 'Figure (trace a shape) + out (into the open): pulling a clear shape OUT of a tangled knot of clues until it clicks.',
      ru: 'Figure (наметить контур) + out (наружу): вытянуть чёткий рисунок НАРУЖУ из запутанного клубка загадок.',
      es: 'Figure (trazar forma) + out (afuera): sacar una forma clara desde un enredo de pistas hasta que encaje.',
    },
    nuanceContrast: {
      compareWord: 'figure out vs. understand',
      literalTrap: {
        en: 'You immediately "understand" simple words, whereas you "figure out" a tricky puzzle, route, or motive after thinking!',
        ru: 'Простую фразу можно сразу «understand», а вот запутанную головоломку, код или причину нужно разгадать — «figure out».',
        es: 'Entiendes («understand») una regla simple al instante; descifras («figure out») un acertijo o motivo pensando.',
      },
      realUsage: {
        en: 'Separable phrasal verb: "figure out the answer" OR "figure it out" (pronouns always sit inside!).',
        ru: 'Разделяемый глагол: с местоимением «it» только внутрь — «figure it out», не «*figure out it»!',
        es: 'Verbo separable: con pronombre va en medio — «figure it out», nunca «*figure out it».',
      },
      exampleA: 'Give me a minute—I’ll figure out why the lantern flickered.',
      exampleB: 'Don’t worry, we’ll figure it out together!',
    },
    examples: [
      {
        sentence: 'It took two tries to figure out why the fountain gate stayed locked.',
        iPlusOneFocus: 'figure out why + clause',
        contextLabel: { en: 'Sleuthpawy riddle', ru: 'Загадка Sleuthpawy', es: 'Acertijo Sleuthpawy' },
        translations: {
          ru: 'Понадобились две попытки, чтобы разобраться, почему ворота у фонтана оставались заперты.',
          es: 'Costó dos intentos descubrir por qué la verja de la fuente seguía cerrada.',
        },
      },
      {
        sentence: 'Once you figure it out, every puzzle in that family feels effortless.',
        iPlusOneFocus: 'figure it out (separable pronoun)',
        contextLabel: { en: 'Word order tip', ru: 'Порядок слов', es: 'Orden natural' },
        translations: {
          ru: 'Как только разберётесь с этим, каждая головоломка в семействе покажется лёгкой.',
          es: 'En cuanto lo descifras, todos los puzles de esa familia resultan sencillos.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: '[figure 🧩] + [out 📤] = Pull hidden pattern into light',
      caption: {
        en: 'Clear answer emerges out from tangled clues.',
        ru: 'Ясный ответ выходит наружу из переплетённых улик.',
        es: 'La solución emerge con claridad de entre las pistas.',
      },
    },
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-figure-out',
        navTab: 'vocab',
      },
    ],
    tags: ['phrasal-verb', 'b1', 'separable', 'particle:out'],
    vocabCardId: 'vc-figure-out',
  },

  // =========================================================================
  // FAMILY 8: un- · re- · mis- (Polarity, Loop & Offset Prefixes)
  // =========================================================================
  {
    id: 'dict-unhappy',
    word: 'unhappy',
    lemma: 'unhappy',
    phonetic: '/ʌnˈhæpi/',
    partOfSpeech: 'adjective',
    cefr: 'A2',
    register: 'everyday',
    familyId: 'affix-polarity',
    morphemes: [
      m(
        'un',
        'un-',
        'prefix',
        'un-',
        { en: '180° reverse / not', ru: 'разворот на 180°, не-', es: 'giro de 180°, no' },
        { en: 'flips the mood switch downward', ru: 'переключает настроение в обратную сторону', es: 'invierte el estado de ánimo' }
      ),
      m(
        'happy',
        'happy',
        'root',
        'happy',
        { en: 'pleased, bright', ru: 'радостный, довольный', es: 'alegre, contento' },
        { en: 'warm baseline state', ru: 'тёплое базовое состояние', es: 'estado base luminoso' }
      ),
    ],
    coreMeaning: 'Feeling sad, disappointed, or dissatisfied with how a situation turned out.',
    translations: {
      ru: 'несчастный, расстроенный, недовольный',
      es: 'triste, infeliz, descontento',
    },
    etymologyHook: {
      en: 'Un- acts like a 180-degree polarity switch bolted onto a real root word (happy → unhappy, lock → unlock).',
      ru: 'Приставка un- работает как тумблер разворота на 180°, прикрученный к настоящему корню (happy → unhappy, lock → unlock).',
      es: 'El prefijo un- actúa como un interruptor de 180° acoplado a una raíz real (happy → unhappy, lock → unlock).',
    },
    nuanceContrast: {
      compareWord: 'un- (prefix) vs. "uncle" / "under" (false prefix!)',
      literalTrap: {
        en: 'False-clue alert! Only peel off "un-" if a real standalone root remains behind it ("un + happy" ✓, "un + cle" ✗).',
        ru: 'Ловушка ложной приставки! Отделяйте «un-» только если после него остаётся живое слово («un + happy» ✓, но в «uncle» и «under» никакой приставки нет ✗)!',
        es: '¡Alerta de falso prefijo! Solo separa «un-» si queda una palabra real detrás («un + happy» ✓, nunca en «uncle» ni «under» ✗).',
      },
      realUsage: {
        en: '"Unhappy with/about" works gently for everyday dissatisfaction too—not only deep sorrow.',
        ru: '«Unhappy about/with» отлично подходит и для лёгкого недовольства («unhappy with the delay»).',
        es: '«Unhappy with/about» expresa también un simple disgusto cotidiano, no solo tristeza profunda.',
      },
      exampleA: 'The cat looked unhappy beside its empty tuna bowl.',
      exampleB: 'My uncle waved hello from the harbor bench.',
    },
    examples: [
      {
        sentence: 'The sleepy cat seemed unhappy about the sudden rainstorm.',
        iPlusOneFocus: 'unhappy about + [situation]',
        contextLabel: { en: 'Sleuthpawy Case 1', ru: 'Дело №1 Sleuthpawy', es: 'Caso 1 Sleuthpawy' },
        translations: {
          ru: 'Сонный кот выглядел недовольным из-за внезапного ливня.',
          es: 'El gato somnoliento parecía descontento con la tormenta repentina.',
        },
      },
      {
        sentence: 'She felt unhappy with her first draft, so she rewrote the opening line.',
        iPlusOneFocus: 'unhappy with + [result]',
        contextLabel: { en: 'Everyday feeling', ru: 'Повседневная оценка', es: 'Sentimiento diario' },
        translations: {
          ru: 'Она осталась недовольна первым черновиком, поэтому переписала первую строчку.',
          es: 'No quedó contenta con su primer borrador, así que reescribió la primera línea.',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: '[un- ⟲ 180°] + [happy 😊] = Flipped downward mood',
      caption: {
        en: 'Polarity switch flips cheerful energy into disappointment.',
        ru: 'Переключатель полярности разворачивает радость в огорчение.',
        es: 'El interruptor invierte la alegría en decepción.',
      },
    },
    posShifts: [
      { word: 'unhappy', partOfSpeech: 'adjective', meaning: 'sad or dissatisfied' },
      { word: 'unhappiness', partOfSpeech: 'noun', meaning: 'state of sadness' },
      { word: 'unhappily', partOfSpeech: 'adverb', meaning: 'unfortunately or sadly' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Solve in Sleuthpawy', ru: 'Решить в Sleuthpawy', es: 'Resolver en Sleuthpawy' },
        detail: 'Case: wd-unhappy',
        navTab: 'detective',
      },
    ],
    tags: ['prefix:un-', 'false-prefix-trap', 'a2', 'sleuthpawy'],
  },
  {
    id: 'dict-reread',
    word: 'reread',
    lemma: 'reread',
    phonetic: '/ˌriːˈriːd/ (present) · /ˌriːˈred/ (past)',
    partOfSpeech: 'verb',
    cefr: 'A2',
    register: 'everyday',
    familyId: 'affix-polarity',
    morphemes: [
      m(
        're',
        're-',
        'prefix',
        're-',
        { en: 'again, rewind loop', ru: 'снова, петля повтора', es: 'de nuevo, rebobinar' },
        { en: 'loops the action back to the start', ru: 'возвращает взгляд на старт строки', es: 'vuelve al inicio del texto' }
      ),
      m(
        'read',
        'read',
        'root',
        'read',
        { en: 'scan & decode text', ru: 'читать, считывать', es: 'leer, descifrar' },
        { en: 'reading pass', ru: 'проход по тексту', es: 'lectura' }
      ),
    ],
    coreMeaning: 'To read a passage, note, or label a second time carefully to catch missed clues.',
    translations: {
      ru: 'перечитывать (заново)',
      es: 'releer, volver a leer',
    },
    etymologyHook: {
      en: 'Re- bends the reading sightline into a circular rewind arrow, bringing your eyes right back to line one.',
      ru: 'Приставка re- загибает взгляд в петлю перемотки назад — прямо к первой строчке этикетки.',
      es: 'El prefijo re- curva la mirada como una flecha de rebobinado para volver a la primera línea.',
    },
    nuanceContrast: {
      compareWord: 're- (loop) vs. "ready" / "real"',
      literalTrap: {
        en: 'Watch pronunciation AND false prefixes! Past tense sounds like "re-RED" (/ˌriːˈred/), and "ready" is NOT re- + ady.',
        ru: 'Две ловушки: прошедшее время читается как «ри-РЕД» (/ˌriːˈred/), а в «ready» приставки «re-» нет!',
        es: 'Doble aviso: el pasado suena «ri-RED» (/ˌriːˈred/), y en «ready» no existe el prefijo «re-».',
      },
      realUsage: {
        en: 'Works seamlessly on action verbs: reread, replay, rebuild, recheck.',
        ru: 'Легко клеится к глаголам действия: reread, replay, rebuild, recheck.',
        es: 'Se combina directo con verbos de acción: reread, replay, rebuild, recheck.',
      },
      exampleA: 'Please reread the label before mixing the sauce.',
      exampleB: 'I reread that paragraph yesterday and caught the joke.',
    },
    examples: [
      {
        sentence: 'Reread the riddle twice when a sneaky prefix hides inside a word.',
        iPlusOneFocus: 'reread + [object] twice',
        contextLabel: { en: 'Sleuthpawy Case 2', ru: 'Дело №2 Sleuthpawy', es: 'Caso 2 Sleuthpawy' },
        translations: {
          ru: 'Перечитай загадку дважды, когда внутри слова прячется хитрая приставка.',
          es: 'Relee el acertijo dos veces cuando un prefijo travieso se esconda en una palabra.',
        },
      },
      {
        sentence: 'Even strong writers reread their drafts aloud to test the rhythm.',
        iPlusOneFocus: 'reread [noun] aloud',
        contextLabel: { en: 'Writing craft', ru: 'Навык письма', es: 'Oficio de escritura' },
        translations: {
          ru: 'Даже опытные авторы перечитывают черновики вслух, чтобы проверить ритм.',
          es: 'Incluso los buenos escritores releen sus borradores en voz alta para probar el ritmo.',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: '[re- 🔁] + [read 📖] = Rewind eyes back to line 1',
      caption: {
        en: 'Circular loop sends sightline back over the sentence.',
        ru: 'Круговая петля возвращает взгляд в начало фразы.',
        es: 'Un bucle circular devuelve la vista al comienzo de la frase.',
      },
    },
    posShifts: [
      { word: 'reread', partOfSpeech: 'verb', meaning: 'read again for missed nuance' },
      { word: 'readable', partOfSpeech: 'adjective', meaning: 'clear and pleasant to read' },
      { word: 'reader', partOfSpeech: 'noun', meaning: 'person decoding written lines' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Solve in Sleuthpawy', ru: 'Решить в Sleuthpawy', es: 'Resolver en Sleuthpawy' },
        detail: 'Case: wd-reread',
        navTab: 'detective',
      },
    ],
    tags: ['prefix:re-', 'false-prefix-trap', 'a2', 'sleuthpawy'],
  },
  {
    id: 'dict-misjudge',
    word: 'misjudge',
    lemma: 'misjudge',
    phonetic: '/ˌmɪsˈdʒʌdʒ/',
    partOfSpeech: 'verb',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'affix-polarity',
    morphemes: [
      m(
        'mis',
        'mis-',
        'prefix',
        'mis-',
        { en: 'wrongly, off-target', ru: 'мимо цели, ошибочно', es: 'mal, fuera del blanco' },
        { en: 'tilts aim slightly wide of the bullseye', ru: 'сбивает прицел в сторону от цели', es: 'desvía el cálculo del centro' }
      ),
      m(
        'judge',
        'judge',
        'root',
        'judge',
        { en: 'weigh, estimate', ru: 'оценивать, судить', es: 'juzgar, calcular' },
        { en: 'measuring distance or character', ru: 'оценка расстояния или характера', es: 'medir una distancia o persona' }
      ),
    ],
    coreMeaning: 'To form a wrong estimate of distance, timing, or someone’s character because your aim landed off-mark.',
    translations: {
      ru: 'неверно оценить, ошибиться в расчёте или человеке',
      es: 'juzgar mal, calcular mal (distancia o persona)',
    },
    etymologyHook: {
      en: 'Mis- (off-mark) + judge (measure): like aiming a leap at a windowsill and landing two inches short.',
      ru: 'Mis- (мимо) + judge (оценить): как кот, который прицелился на подоконник, но промахнулся на пару сантиметров.',
      es: 'Mis- (desviado) + judge (medir): como calcular un salto hacia el alféizar y quedarse dos centímetros corto.',
    },
    nuanceContrast: {
      compareWord: 'misjudge vs. misunderstand',
      literalTrap: {
        en: 'Do not confuse them: "misunderstand" = misread words/meaning; "misjudge" = miscalculate distance, speed, or character.',
        ru: 'Разница: «misunderstand» — неверно понять слова; «misjudge» — неверно рассчитать дистанцию, время или характер человека.',
        es: 'Diferencia clave: «misunderstand» = entender mal palabras; «misjudge» = calcular mal distancias, tiempos o personas.',
      },
      realUsage: {
        en: 'Great for physical spacing ("misjudge the gap") AND social judgment ("I completely misjudged him").',
        ru: 'Отлично работает и для 3D-прыжков («misjudge the distance»), и для людей («misjudge someone»).',
        es: 'Sirve tanto para saltos físicos («misjudge the jump») como para personas («misjudge someone»).',
      },
      exampleA: 'The kitten misjudged the distance and slid softly into the box.',
      exampleB: 'Sorry, I misunderstood your question—could you repeat it?',
    },
    examples: [
      {
        sentence: 'Wait—did the playful cat misjudge the gap between the sofa and the rug?',
        iPlusOneFocus: 'misjudge the gap / distance',
        contextLabel: { en: '3D trajectory miss', ru: 'Промах траектории', es: 'Error de cálculo' },
        translations: {
          ru: 'Постой — неужели игривый кот неверно оценил расстояние между диваном и ковром?',
          es: 'Espera, ¿calculó mal el gato la distancia entre el sofá y la alfombra?',
        },
      },
      {
        sentence: 'I admit I misjudged the new neighbor; behind his quiet tone lies sharp humor.',
        iPlusOneFocus: 'admit I misjudged + [person]',
        contextLabel: { en: 'Character judgment', ru: 'Оценка человека', es: 'Juicio personal' },
        translations: {
          ru: 'Признаю, я ошибся насчёт нового соседа: за его тихим тоном скрывается острый юмор.',
          es: 'Admito que juzgué mal al vecino nuevo; tras su tono callado hay un humor muy fino.',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: '[mis- ↗️✕] + [judge 🎯] = Aim lands wide of target',
      caption: {
        en: 'Estimate vector misses the landing bullseye.',
        ru: 'Расчётный вектор уходит чуть мимо мишени.',
        es: 'El vector de cálculo cae desviado de la diana.',
      },
    },
    posShifts: [
      { word: 'misjudge', partOfSpeech: 'verb', meaning: 'estimate wrongly' },
      { word: 'misjudgment', partOfSpeech: 'noun', meaning: 'an error of estimation' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-misjudge',
        navTab: 'vocab',
      },
    ],
    tags: ['prefix:mis-', 'b1', 'sleuthpawy'],
    vocabCardId: 'vc-misjudge',
  },
  {
    id: 'dict-misleading',
    word: 'misleading',
    lemma: 'misleading',
    phonetic: '/ˌmɪsˈliːdɪŋ/',
    partOfSpeech: 'adjective',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'affix-polarity',
    morphemes: [
      m(
        'mis',
        'mis-',
        'prefix',
        'mis-',
        { en: 'astray, wrong way', ru: 'в сторону, по ложному следу', es: 'por mal camino' },
        { en: 'points the signpost down a false path', ru: 'разворачивает указатель не туда', es: 'desvía la señal de ruta' }
      ),
      m(
        'lead',
        'lead',
        'root',
        'lead',
        { en: 'guide, steer', ru: 'вести за собой', es: 'guiar, conducir' },
        { en: 'guiding a reader’s attention', ru: 'ведение внимания читателя', es: 'guiar la atención del lector' }
      ),
      m(
        'ing',
        '-ing',
        'suffix',
        '-ing',
        { en: 'active emitter', ru: 'активное воздействие', es: 'efecto activo' },
        { en: 'radiating a false impression', ru: 'создаёт обманчивое впечатление', es: 'genera una falsa impresión' }
      ),
    ],
    coreMeaning: 'Giving the wrong idea or impression, even if every surface detail looks technically true.',
    translations: {
      ru: 'вводящий в заблуждение, обманчивый',
      es: 'engañoso, que induce a error',
    },
    etymologyHook: {
      en: 'Mis- (wrong direction) + lead (guide) + -ing (active emitter): a crooked signpost leading travelers onto the wrong harbor trail.',
      ru: 'Mis- (не туда) + lead (вести) + -ing (действие): кривой указатель, который уводит путника на ложную тропу.',
      es: 'Mis- (mal camino) + lead (guiar) + -ing (emisor): una señal torcida que conduce al viajero hacia otra ruta.',
    },
    nuanceContrast: {
      compareWord: 'misleading vs. false / fake',
      literalTrap: {
        en: 'Something "false" is simply untrue; something "misleading" cherry-picks true facts to point your conclusion in the wrong direction.',
        ru: '«False» — прямая ложь; «misleading» — тоньше: факты могут быть верными, но поданы так, чтобы увести вывод не туда.',
        es: '«False» es directamente falso; «misleading» selecciona datos ciertos para dirigirte a una conclusión equivocada.',
      },
      realUsage: {
        en: 'Classic media literacy word: "a misleading headline", "misleading statistics".',
        ru: 'Ключевое слово медиаграмотности: «a misleading headline», «misleading stats».',
        es: 'Clave en prensa y análisis: «a misleading headline», «misleading statistics».',
      },
      exampleA: 'That cropped chart is misleading because the baseline starts at 90%.',
      exampleB: 'The rumor about the bridge closing turned out to be completely false.',
    },
    examples: [
      {
        sentence: 'A headline can be technically accurate yet deeply misleading without context.',
        iPlusOneFocus: 'technically accurate yet misleading',
        contextLabel: { en: 'Midnight Press C1', ru: 'Редакционный салон', es: 'Salón de prensa' },
        translations: {
          ru: 'Заголовок может быть формально точным, но без контекста сильно вводить в заблуждение.',
          es: 'Un titular puede ser técnicamente exacto y aun así muy engañoso sin contexto.',
        },
      },
      {
        sentence: 'Watch out for misleading prefixes like the "un-" inside "uncle".',
        iPlusOneFocus: 'misleading + [clue]',
        contextLabel: { en: 'Word Detective link', ru: 'Связь с детективом', es: 'Enlace detective' },
        translations: {
          ru: 'Остерегайтесь обманчивых «приставок» вроде «un-» внутри слова «uncle».',
          es: 'Ten cuidado con pistas engañosas como el falso «un-» dentro de «uncle».',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: '[mis- ↪️] + [lead 🧭] + [-ing] = Signpost steers off-course',
      caption: {
        en: 'Compass arrow nudges attention away from the true axis.',
        ru: 'Стрелка указателя уводит внимание в сторону от истинной оси.',
        es: 'La flecha desvía la atención del eje verdadero.',
      },
    },
    posShifts: [
      { word: 'mislead', partOfSpeech: 'verb', meaning: 'guide toward a wrong belief' },
      { word: 'misleading', partOfSpeech: 'adjective', meaning: 'causing a false impression' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Midnight Press Salon', ru: 'Салон Midnight Press', es: 'Salón Midnight Press' },
        detail: 'Framing & media nuance',
        navTab: 'multiplayer',
      },
    ],
    tags: ['prefix:mis-', 'suffix:-ing', 'b2', 'media'],
  },

  // =========================================================================
  // FAMILY 9: C1–C2 Precision, Hedging & Rhetoric
  // =========================================================================
  {
    id: 'dict-mitigate',
    word: 'mitigate',
    lemma: 'mitigate',
    phonetic: '/ˈmɪtɪɡeɪt/',
    partOfSpeech: 'verb',
    cefr: 'C1',
    register: 'formal',
    familyId: 'precision-nuance',
    morphemes: [
      m(
        'mitig',
        'mitig',
        'root',
        'mitig',
        { en: 'soft, mild, gentle', ru: 'мягкий, утихающий', es: 'suave, blando' },
        { en: 'cushion padding that softens force', ru: 'амортизирующая подушка, гасящая удар', es: 'almohadilla que suaviza el impacto' }
      ),
      m(
        'ate',
        '-ate',
        'suffix',
        '-ate',
        { en: 'cause to become', ru: 'делать таким', es: 'hacer, volver' },
        { en: 'turns the trait into an active process', ru: 'делает признак активным действием', es: 'convierte en verbo de acción' }
      ),
    ],
    coreMeaning: 'To make something harmful, harsh, or stressful noticeably less severe—without erasing it completely.',
    translations: {
      ru: 'смягчать, ослаблять силу (риска, удара, ущерба)',
      es: 'mitigar, atenuar, reducir la gravedad de algo',
    },
    etymologyHook: {
      en: 'From Latin mitis ("mild, soft"): sliding felt cushions beneath a falling crate so the shockwave drops without vanishing to zero.',
      ru: 'От латинского mitis («мягкий»): подложить войлочную подушку под падающий ящик, чтобы смягчить удар, не обнуляя причину.',
      es: 'Del latín mitis («suave»): colocar un amortiguador bajo una caída para reducir el impacto sin eliminarlo del todo.',
    },
    nuanceContrast: {
      compareWord: 'mitigate vs. eliminate',
      literalTrap: {
        en: 'Do NOT use "mitigate" when a risk disappears 100%! You "mitigate" damage/risk (reduce its sting), and "eliminate" it (erase to zero).',
        ru: 'Не путайте с «eliminate»! «Mitigate» снижает тяжесть, но не обнуляет проблему до нуля.',
        es: 'No equivale a «eliminate»: «mitigate» reduce la dureza del daño; «eliminate» lo borra por completo.',
      },
      realUsage: {
        en: 'Notice common partners: "mitigate risk", "mitigate the impact", "mitigating circumstances".',
        ru: 'Сильные связки: «mitigate risk», «mitigate the impact», «mitigating factors».',
        es: 'Colocaciones exactas: «mitigate risk», «mitigate the impact», «mitigating circumstances».',
      },
      exampleA: 'Warm lighting and tea helped mitigate the chill of the harbor wind.',
      exampleB: 'Installing safety nets completely eliminated the risk of falling crates.',
    },
    examples: [
      {
        sentence: 'Clear daily checklists help mitigate the stress of launching a complex project.',
        iPlusOneFocus: 'mitigate the [stress/impact] of',
        contextLabel: { en: 'Glass Boardroom C1', ru: 'Деловой стиль C1', es: 'Estilo ejecutivo C1' },
        translations: {
          ru: 'Чёткие ежедневные чеклисты помогают смягчить стресс при запуске сложного проекта.',
          es: 'Las listas diarias claras ayudan a mitigar el estrés de lanzar un proyecto complejo.',
        },
      },
      {
        sentence: 'Planting coastal pines helped mitigate erosion along the sandy slope.',
        iPlusOneFocus: 'mitigate + [environmental risk]',
        contextLabel: { en: 'Pine Peaks ecology', ru: 'Экология Pine Peaks', es: 'Ecología Pine Peaks' },
        translations: {
          ru: 'Высадка прибрежных сосен помогла смягчить эрозию песчаного склона.',
          es: 'Plantar pinos costeros ayudó a mitigar la erosión en la ladera arenosa.',
        },
      },
    ],
    visualCue: {
      motif: 'shield-cushion',
      formula: '[mitig 🪶] + [-ate] = Cushion shockwave (100% → 30%)',
      caption: {
        en: 'Felt padding dampens impact wave without deleting the source.',
        ru: 'Мягкая прокладка гасит волну удара, снижая урон.',
        es: 'El amortiguador reduce la onda de choque sin anular la fuente.',
      },
    },
    posShifts: [
      { word: 'mitigate', partOfSpeech: 'verb', meaning: 'make less severe' },
      { word: 'mitigation', partOfSpeech: 'noun', meaning: 'action reducing harm' },
      { word: 'unmitigated', partOfSpeech: 'adjective', meaning: 'total, unsoftened (often "unmitigated disaster")' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-mitigate',
        navTab: 'vocab',
      },
      {
        mode: 'detective',
        label: { en: 'Sleuthpawy C1', ru: 'Sleuthpawy C1', es: 'Sleuthpawy C1' },
        detail: 'Case: wd-mitigate',
        navTab: 'detective',
      },
    ],
    tags: ['c1', 'formal', 'nuance', 'sleuthpawy'],
    vocabCardId: 'vc-mitigate',
  },
  {
    id: 'dict-ostensibly',
    word: 'ostensibly',
    lemma: 'ostensibly',
    phonetic: '/ɒˈstensəbli/',
    partOfSpeech: 'adverb',
    cefr: 'C1',
    register: 'formal',
    familyId: 'precision-nuance',
    morphemes: [
      m(
        'os',
        'os-',
        'prefix',
        'ob-',
        { en: 'toward display, in front', ru: 'наружу, на показ', es: 'hacia delante, a la vista' },
        { en: 'ob- shifts to os- before t', ru: 'вариант ob- перед t', es: 'variante de ob- ante t' }
      ),
      m(
        'tens',
        'tens',
        'root',
        'tend',
        { en: 'stretch out', ru: 'вытягивать на витрину', es: 'extender, exhibir' },
        { en: 'stretched out on display—hiding another motive', ru: 'выставлено напоказ, скрывая другой мотив', es: 'exhibido fuera mientras oculta otro motivo' }
      ),
      m(
        'ibly',
        '-ibly',
        'suffix',
        '-ly',
        { en: 'in that apparent manner', ru: 'по внешнему виду', es: 'en apariencia' },
        { en: 'flags polite skepticism', ru: 'сигнализирует тонкий скепсис', es: 'marca un escepticismo sutil' }
      ),
    ],
    coreMeaning: 'On the surface or according to the stated reason—while quietly hinting that a deeper motive may exist.',
    translations: {
      ru: 'якобы, по официальной видимости (с тонкой оговоркой)',
      es: 'aparentemente, supuestamente (con matiz de duda)',
    },
    etymologyHook: {
      en: 'Literally "stretched out in front for display": a glossy shopfront sign that makes a careful listener wonder what sits behind the curtain.',
      ru: 'Буквально «вытянуто на переднюю витрину»: аккуратная вывеска, глядя на которую умный слушатель спрашивает, что же за шторкой.',
      es: 'Literalmente «extendido al escaparate»: un cartel vistoso que hace sospechar qué hay detrás de la cortina.',
    },
    nuanceContrast: {
      compareWord: 'ostensibly vs. obviously',
      literalTrap: {
        en: 'They mean almost the opposite in tone! "Obviously" = clearly true; "ostensibly" = "that’s the stated cover story, though maybe not the whole truth".',
        ru: 'Почти антонимы по тону! «Obviously» — точно очевидно; «ostensibly» — «официально это подаётся так, но реальный мотив может быть иным».',
        es: 'Casi opuestos en tono: «obviously» = sin duda cierto; «ostensibly» = «esa es la versión oficial, aunque quizá haya otra razón».',
      },
      realUsage: {
        en: 'Use "ostensibly" in journalism, book reviews, and diplomatic critique instead of blunt accusations.',
        ru: 'Незаменимо в журналистике, рецензиях и дипломатии вместо грубого обвинения.',
        es: 'Ideal en periodismo, crítica literaria y diplomacia para sugerir subtexto con elegancia.',
      },
      exampleA: 'She walked over ostensibly to borrow a pen, though she really wanted to see the sketch.',
      exampleB: 'Obviously, the cat followed the scent of warm fish.',
    },
    examples: [
      {
        sentence: 'The summit was ostensibly about harbor tariffs, yet most conversations centered on trust.',
        iPlusOneFocus: 'ostensibly about [X], yet [real focus]',
        contextLabel: { en: 'Midnight Press C1', ru: 'Редакционный стиль C1', es: 'Prensa C1' },
        translations: {
          ru: 'Саммит якобы был посвящён портовым тарифам, однако главные беседы шли о доверии.',
          es: 'La cumbre trataba aparentemente sobre tarifas portuarias, pero casi todo giró en torno a la confianza.',
        },
      },
      {
        sentence: 'He opened the archive drawer ostensibly to check the date, lingering over the letter.',
        iPlusOneFocus: 'ostensibly to + [cover action]',
        contextLabel: { en: 'Sunken Archive nuance', ru: 'Подтекст в архиве', es: 'Subtexto narrativo' },
        translations: {
          ru: 'Он открыл ящик архива якобы проверить дату, но задержал взгляд на письме.',
          es: 'Abrió el cajón del archivo supuestamente para mirar la fecha, deteniéndose en la carta.',
        },
      },
    ],
    visualCue: {
      motif: 'shield-cushion',
      formula: '[os- (front)] + [tens (display)] = Glossy shell over hidden engine',
      caption: {
        en: 'Visible curtain label contrasts with quiet gears underneath.',
        ru: 'Внешняя вывеска отличается от скрытого механизма за ней.',
        es: 'La fachada visible contrasta con los engranajes ocultos detrás.',
      },
    },
    posShifts: [
      { word: 'ostensible', partOfSpeech: 'adjective', meaning: 'stated as the outward reason' },
      { word: 'ostensibly', partOfSpeech: 'adverb', meaning: 'on the surface, apparently' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-ostensibly',
        navTab: 'vocab',
      },
      {
        mode: 'multiplayer',
        label: { en: 'Midnight Press Salon', ru: 'Салон Midnight Press', es: 'Salón Midnight Press' },
        detail: 'Media framing & subtext',
        navTab: 'multiplayer',
      },
    ],
    tags: ['c1', 'hedging', 'subtext', 'sleuthpawy'],
    vocabCardId: 'vc-ostensibly',
  },
  {
    id: 'dict-nuance',
    word: 'nuance',
    lemma: 'nuance',
    phonetic: '/ˈnjuːɑːns/',
    partOfSpeech: 'noun',
    cefr: 'C1',
    register: 'formal',
    familyId: 'precision-nuance',
    morphemes: [
      m(
        'nua',
        'nua-',
        'root',
        'nuance',
        { en: 'cloud-tint, soft shade', ru: 'оттенок облака, полутон', es: 'matiz de nube, tono sutil' },
        { en: 'from French nuer ("to shade colors gently")', ru: 'от фр. nuer («добавлять лёгкий оттенок цвета»)', es: 'del francés nuer («matizar colores»)' }
      ),
      m(
        'nce',
        '-nce',
        'suffix',
        '-nce',
        { en: 'delicate quality', ru: 'тонкое качество', es: 'cualidad delicada' },
        { en: 'fine distinction in tone or meaning', ru: 'тонкое различие оттенков', es: 'distinción fina de tono' }
      ),
    ],
    coreMeaning: 'A subtle shade of difference in meaning, feeling, or tone that separates "good" from "exact".',
    translations: {
      ru: 'нюанс, тонкий оттенок смысла или тона',
      es: 'matiz, sutileza de significado o tono',
    },
    etymologyHook: {
      en: 'Born in French painting from "cloud" (nue): shifting a sky tint by 2% so sunset turns from harsh orange into velvet peach.',
      ru: 'Пришло из французской живописи от «облака» (nue): сдвинуть оттенок неба на два процента, чтобы закат заиграл живым полутоном.',
      es: 'Nacida en la pintura francesa de «nube» (nue): variar un tono apenas un 2% para transformar un color plano en algo vivo.',
    },
    nuanceContrast: {
      compareWord: 'nuance vs. minor detail',
      literalTrap: {
        en: 'A "detail" is a small factual piece (like a zip code); a "nuance" changes how a phrase feels, persuades, or lands emotionally.',
        ru: '«Detail» — это просто мелкий факт (номер дома); «nuance» — оттенок интонации и смысла, меняющий восприятие.',
        es: 'Un «detail» es un dato pequeño; un «nuance» cambia cómo suena, persuade o se siente una frase.',
      },
      realUsage: {
        en: 'Common phrases: "grasp the nuance", "miss the nuance", "rich with nuance".',
        ru: 'Частые фразы: «grasp the nuance», «miss the nuance», «full of nuance».',
        es: 'Frases habituales: «grasp the nuance», «miss the nuance», «rich in nuance».',
      },
      exampleA: 'Translation tools often miss the dry humor and nuance of an idiom.',
      exampleB: 'Please check every address detail on the parcel label.',
    },
    examples: [
      {
        sentence: 'Listening at 0.78× speed helps you hear the subtle nuance in stressed syllables.',
        iPlusOneFocus: 'subtle nuance in [noun]',
        contextLabel: { en: 'Pronunciation tip', ru: 'Совет по аудированию', es: 'Consejo de escucha' },
        translations: {
          ru: 'Прослушивание на скорости 0.78× помогает расслышать тонкие нюансы ударения и интонации.',
          es: 'Escuchar a velocidad 0.78× ayuda a captar el matiz sutil de las sílabas acentuadas.',
        },
      },
      {
        sentence: 'The debate lacked nuance until both speakers acknowledged the gray areas.',
        iPlusOneFocus: 'lack nuance / gray areas',
        contextLabel: { en: 'Velvet Debate C1–C2', ru: 'Дебаты C1–C2', es: 'Debate C1–C2' },
        translations: {
          ru: 'Спору не хватало нюансов, пока оба участника не признали полутона и серые зоны.',
          es: 'Al debate le faltaba matiz hasta que ambos oradores reconocieron las zonas grises.',
        },
      },
    ],
    visualCue: {
      motif: 'shield-cushion',
      formula: 'Flat Color ◻️  →  [nua- 🎨 + -nce] = Subtle gradient shade',
      caption: {
        en: 'Fine tonal gradient separates two close meanings.',
        ru: 'Тонкая градация разделяет два близких значения.',
        es: 'Un degradado fino separa dos significados cercanos.',
      },
    },
    posShifts: [
      { word: 'nuance', partOfSpeech: 'noun', meaning: 'subtle shade of meaning' },
      { word: 'nuanced', partOfSpeech: 'adjective', meaning: 'showing careful shades of judgment' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Sunken Archive C2', ru: 'Архив С2 в Meowhub', es: 'Archivo C2 Meowhub' },
        detail: 'Idioms & subtext',
        navTab: 'multiplayer',
      },
    ],
    tags: ['c1', 'rhetoric', 'subtext'],
  },
  {
    id: 'dict-pragmatic',
    word: 'pragmatic',
    lemma: 'pragmatic',
    phonetic: '/præɡˈmætɪk/',
    partOfSpeech: 'adjective',
    cefr: 'C2',
    register: 'formal',
    familyId: 'precision-nuance',
    morphemes: [
      m(
        'pragma',
        'pragma',
        'root',
        'pragma',
        { en: 'deed, practical action', ru: 'дело, реальный шаг', es: 'hecho, acción real' },
        { en: 'from Greek pragma ("what actually works")', ru: 'от греч. pragma («дело, практика»)', es: 'del griego pragma («hecho práctico»)' }
      ),
      m(
        'tic',
        '-tic',
        'suffix',
        '-ic',
        { en: 'characterized by', ru: 'свойственный', es: 'propio de' },
        { en: 'focused on real outcomes', ru: 'ориентированный на результат', es: 'orientado a resultados reales' }
      ),
    ],
    coreMeaning: 'Guided calmly by what works in real life rather than rigid theory or wishful thinking.',
    translations: {
      ru: 'прагматичный, ориентированный на реальный результат',
      es: 'pragmático, guiado por lo que funciona en la práctica',
    },
    etymologyHook: {
      en: 'From Greek pragma ("deed/fact", same family as "practice"): weighing an idea on the scales of real-world results rather than pretty slogans.',
      ru: 'От греческого pragma («дело, практика»): взвешивать идею на весах реальной пользы, а не красивых лозунгов.',
      es: 'Del griego pragma («hecho práctico», misma raíz que «practice»): medir una idea por lo que logra en la realidad.',
    },
    nuanceContrast: {
      compareWord: 'pragmatic vs. cynical / cold',
      literalTrap: {
        en: 'In English, "pragmatic" is usually positive or respectful (level-headed, realistic), NOT cold or selfish ("cynical").',
        ru: 'В английском «pragmatic» обычно звучит уважительно (трезвомыслящий, реалистичный), а не циничный («cynical»).',
        es: 'En inglés «pragmatic» suele tener matiz positivo (realista, sensato), no frío ni egoísta («cynical»).',
      },
      realUsage: {
        en: 'Pair it with nouns like "pragmatic approach", "pragmatic compromise", "pragmatic choice".',
        ru: 'Идеальные пары: «a pragmatic approach», «a pragmatic compromise».',
        es: 'Pares muy naturales: «a pragmatic approach», «a pragmatic compromise».',
      },
      exampleA: 'Taking a 3-minute quick session on busy days is a pragmatic habit.',
      exampleB: 'Cynical comments rarely help a team solve a breakdown.',
    },
    examples: [
      {
        sentence: 'Tessa offered a pragmatic compromise that kept the harbor ferry running on time.',
        iPlusOneFocus: 'pragmatic compromise / solution',
        contextLabel: { en: 'Velvet Debate C2', ru: 'Дебаты C2', es: 'Debate C2' },
        translations: {
          ru: 'Тесса предложила прагматичный компромисс, который позволил парому ходить по расписанию.',
          es: 'Tessa propuso un acuerdo pragmático que mantuvo el ferry navegando a tiempo.',
        },
      },
      {
        sentence: 'Rather than chasing perfection on day one, adopt a pragmatic daily routine.',
        iPlusOneFocus: 'adopt a pragmatic [routine]',
        contextLabel: { en: 'Learning philosophy', ru: 'Философия обучения', es: 'Filosofía de estudio' },
        translations: {
          ru: 'Вместо погони за идеалом с первого дня выберите прагматичный ежедневный ритм.',
          es: 'En lugar de buscar la perfección el primer día, adopta una rutina diaria pragmática.',
        },
      },
    ],
    visualCue: {
      motif: 'shield-cushion',
      formula: '[pragma ⚙️] + [-tic] = Weigh real-world traction',
      caption: {
        en: 'Theory tested directly on the real harbor track.',
        ru: 'Теория проверяется сцеплением с реальной практикой.',
        es: 'La teoría se pone a prueba sobre terreno real.',
      },
    },
    posShifts: [
      { word: 'pragmatic', partOfSpeech: 'adjective', meaning: 'practical and results-minded' },
      { word: 'pragmatism', partOfSpeech: 'noun', meaning: 'practical philosophy' },
      { word: 'pragmatically', partOfSpeech: 'adverb', meaning: 'in a realistic way' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Velvet Debate', ru: 'Амфитеатр дебатов', es: 'Anfiteatro de debate' },
        detail: 'Soren vs. Tessa ethics',
        navTab: 'multiplayer',
      },
    ],
    tags: ['c2', 'greek-root', 'formal', 'debate'],
  },
  {
    id: 'dict-equivocal',
    word: 'equivocal',
    lemma: 'equivocal',
    phonetic: '/ɪˈkwɪvəkəl/',
    partOfSpeech: 'adjective',
    cefr: 'C2',
    register: 'formal',
    familyId: 'precision-nuance',
    morphemes: [
      m(
        'equi',
        'equi-',
        'prefix',
        'equi-',
        { en: 'equal, balanced', ru: 'равный, одинаковый', es: 'igual, equilibrado' },
        { en: 'gives two opposing sides equal weight', ru: 'уравновешивает два разных толкования', es: 'da igual peso a dos lecturas' }
      ),
      m(
        'voc',
        'voc',
        'root',
        'voc',
        { en: 'voice, call', ru: 'голос, слово', es: 'voz, palabra' },
        { en: 'same family as vocal and vocabulary', ru: 'один корень с vocal и vocabulary', es: 'misma familia que vocal y vocabulary' }
      ),
      m(
        'al',
        '-al',
        'suffix',
        '-al',
        { en: 'having the quality of', ru: 'обладающий свойством', es: 'relativo a' },
        { en: 'adjectival finish', ru: 'признак качества', es: 'cierre adjetivo' }
      ),
    ],
    coreMeaning: 'Open to two opposite interpretations—often deliberately phrased so the speaker avoids committing.',
    translations: {
      ru: 'двусмысленный, уклончивый (нарочито неясный)',
      es: 'equívoco, ambiguo a propósito',
    },
    etymologyHook: {
      en: 'Equi- (equal) + voc (voice): literally "calling two equal voices at once"—so you cannot tell whether the speaker means yes or no!',
      ru: 'Equi- (равный) + voc (голос): буквально «звучащий двумя равными голосами сразу» — и оба ответа звучат возможно!',
      es: 'Equi- (igual) + voc (voz): literalmente «dos voces con igual fuerza», dejando abierto tanto el sí como el no.',
    },
    nuanceContrast: {
      compareWord: 'equivocal vs. ambiguous',
      literalTrap: {
        en: 'Accidental confusion (like a blurry map) is "ambiguous"; dodging a direct yes/no with slippery wording is "equivocal".',
        ru: 'Случайная неясность (размытая карта) — «ambiguous»; уклончивая фраза, чтобы не дать прямого «да» или «нет», — «equivocal».',
        es: 'La confusión involuntaria es «ambiguous»; esquivar una respuesta directa con doble lectura es «equivocal».',
      },
      realUsage: {
        en: 'Remember the vivid opposite: "unequivocal" (= crystal clear, leaving zero doubt!).',
        ru: 'Запомните мощный антоним: «unequivocal» — абсолютно однозначный и недвусмысленный.',
        es: 'Recuerda su antónimo brillante: «unequivocal» (rotundo, sin sombra de duda).',
      },
      exampleA: 'His equivocal reply left both sides thinking he agreed with them.',
      exampleB: 'The judge gave an unequivocal "no" to delaying the hearing.',
    },
    examples: [
      {
        sentence: 'Diplomatic statements often stay equivocal until every partner signs the draft.',
        iPlusOneFocus: 'stay equivocal until + [condition]',
        contextLabel: { en: 'Glass Boardroom C2', ru: 'Дипломатия C2', es: 'Diplomacia C2' },
        translations: {
          ru: 'Дипломатические заявления часто остаются уклончивыми, пока все стороны не подпишут проект.',
          es: 'Las declaraciones diplomáticas suelen mantenerse equívocas hasta que cada socio firma el borrador.',
        },
      },
      {
        sentence: 'After weeks of equivocal hints, the editorial took an unequivocal stance.',
        iPlusOneFocus: 'equivocal vs. unequivocal',
        contextLabel: { en: 'Contrast pair', ru: 'Контраст пары', es: 'Par de contraste' },
        translations: {
          ru: 'После недель уклончивых намёков редакция заняла однозначную позицию.',
          es: 'Tras semanas de insinuaciones equívocas, el editorial adoptó una postura inequívoca.',
        },
      },
    ],
    visualCue: {
      motif: 'shield-cushion',
      formula: '[equi- ⚖️] + [voc 🗣️] + [-al] = Two equal voices ("yes & no")',
      caption: {
        en: 'Scale balances two rival meanings without tipping.',
        ru: 'Весы удерживают два противоположных смысла в равновесии.',
        es: 'La balanza sostiene dos lecturas opuestas sin inclinarse.',
      },
    },
    posShifts: [
      { word: 'equivocal', partOfSpeech: 'adjective', meaning: 'deliberately two-sided' },
      { word: 'unequivocal', partOfSpeech: 'adjective', meaning: 'clear beyond doubt' },
      { word: 'equivocate', partOfSpeech: 'verb', meaning: 'hedge to avoid committing' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Glass Boardroom', ru: 'Переговорная терраса', es: 'Terraza ejecutiva' },
        detail: 'Diplomacy & hedging',
        navTab: 'multiplayer',
      },
    ],
    tags: ['c2', 'prefix:equi-', 'diplomacy', 'formal'],
  },

  // =========================================================================
  // FAMILY 10: Living Idioms & Metaphors (A2–C2)
  // =========================================================================
  {
    id: 'dict-break-the-ice',
    word: 'break the ice',
    lemma: 'break the ice',
    phonetic: '/breɪk ði aɪs/',
    partOfSpeech: 'idiom',
    cefr: 'A2',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'break',
        'break',
        'root',
        'break',
        { en: 'crack open a barrier', ru: 'сломать корку, пробить', es: 'romper una barrera' },
        { en: 'clears the first stiff silence', ru: 'разбивает первую неловкую тишину', es: 'rompe el silencio inicial' }
      ),
      m(
        'ice',
        'the ice',
        'particle',
        'ice',
        { en: 'frozen harbor crust', ru: 'холодная корка льда', es: 'capa fría inicial' },
        { en: 'early awkward tension between strangers', ru: 'первое напряжение между незнакомцами', es: 'tensión fría entre desconocidos' }
      ),
    ],
    coreMeaning: 'To say or do something warm and friendly to ease awkward silence when people first meet.',
    translations: {
      ru: 'растопить лёд, снять первую неловкость при знакомстве',
      es: 'romper el hielo, aliviar la timidez inicial',
    },
    etymologyHook: {
      en: 'Old harbor ships literally had "icebreaker" boats crack frozen harbor water ahead so smaller trade boats could glide forward smoothly.',
      ru: 'Исторически ледоколы буквально кололи лёд в замёрзшей гавани, чтобы другие суда могли спокойно пойти следом.',
      es: 'Antiguamente los barcos rompehielos abrían paso en puertos helados para que el resto pudiera navegar con fluidez.',
    },
    nuanceContrast: {
      compareWord: 'break the ice vs. *melt the ice',
      literalTrap: {
        en: 'In English, you "break" the ice—NOT "*melt the ice"! Even though Russian says «растопить», English keeps the crisp harbor image "break".',
        ru: 'Ловушка дословного перевода! По-русски мы «топим» лёд, но по-английски строго «BREAK the ice» (а не «*melt»)!',
        es: '¡Ojo al verbo exacto! Siempre es «BREAK the ice» (nunca «*melt the ice»).',
      },
      realUsage: {
        en: 'Also turns into the handy noun "icebreaker" for a warm-up game or first question.',
        ru: 'Отсюда же слово «icebreaker» — лёгкий первый вопрос для разогрева беседы.',
        es: 'De aquí nace «icebreaker» para cualquier pregunta o juego inicial que rompe la tensión.',
      },
      exampleA: 'Offering tea broke the ice within thirty seconds.',
      exampleB: 'Let’s try a quick two-truths icebreaker before the main round.',
    },
    examples: [
      {
        sentence: 'A small wave emote helped break the ice in our new Meowhub room.',
        iPlusOneFocus: 'help break the ice',
        contextLabel: { en: 'Social warm-up', ru: 'Знакомство в чате', es: 'Primer saludo' },
        translations: {
          ru: 'Короткий жест приветствия помог сразу растопить лёд в новой комнате Meowhub.',
          es: 'Un saludo amistoso ayudó a romper el hielo en nuestra nueva sala de Meowhub.',
        },
      },
      {
        sentence: 'She told a brief story about her sleepy cat to break the ice before the talk.',
        iPlusOneFocus: 'to break the ice',
        contextLabel: { en: 'Everyday idiom', ru: 'Живая идиома', es: 'Modismo cotidiano' },
        translations: {
          ru: 'Она рассказала короткую историю о своём сонном коте, чтобы разрядить обстановку перед выступлением.',
          es: 'Contó una breve anécdota sobre su gato dormilón para romper el hielo antes de la charla.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Frozen Silence 🧊  →  [break the ice ✨] = Warm flow',
      caption: {
        en: 'Harbor ice cracks so conversation boats glide freely.',
        ru: 'Лёд трескается, открывая путь живому разговору.',
        es: 'El hielo del puerto se abre para que fluya la conversación.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Meowhub Lobby', ru: 'Лобби Meowhub', es: 'Lobby Meowhub' },
        detail: 'Starter icebreakers',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'a2', 'collocation-trap', 'speaking'],
  },
  {
    id: 'dict-read-between-the-lines',
    word: 'read between the lines',
    lemma: 'read between the lines',
    phonetic: '/riːd bɪˈtwiːn ðə laɪnz/',
    partOfSpeech: 'idiom',
    cefr: 'B2',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'read',
        'read',
        'root',
        'read',
        { en: 'decode signals', ru: 'считывать смысл', es: 'descifrar señales' },
        { en: 'noticing unspoken clues', ru: 'замечать несказанное', es: 'captar lo no dicho' }
      ),
      m(
        'between',
        'between the lines',
        'particle',
        'between',
        { en: 'in the white space', ru: 'в белых зазорах строк', es: 'en el espacio entre líneas' },
        { en: 'hidden meaning tucked beneath polite phrasing', ru: 'скрытый подтекст', es: 'subtexto bajo palabras amables' }
      ),
    ],
    coreMeaning: 'To notice what a writer or speaker truly feels or implies, even when they never state it directly.',
    translations: {
      ru: 'читать между строк, улавливать скрытый подтекст',
      es: 'leer entre líneas, captar el subtexto',
    },
    etymologyHook: {
      en: 'In old coded letters, spies literally wrote hidden messages in lemon juice in the blank white gaps between regular ink lines.',
      ru: 'В старых зашифрованных письмах невидимые строки писали лимонным соком в белых промежутках между обычными строчками текста.',
      es: 'En cartas antiguas, los mensajes secretos se escribían con tinta invisible justo en los espacios blancos entre líneas.',
    },
    nuanceContrast: {
      compareWord: 'read between the lines vs. guess wildly',
      literalTrap: {
        en: 'Always uses "the" ("between THE lines"). Also, it relies on real tone/context clues—not inventing fantasies!',
        ru: 'Артикль «the» обязателен («between THE lines»). И это опора на тонкие подсказки тона, а не выдумка на пустом месте.',
        es: 'Lleva siempre «the» («between THE lines») y se apoya en pistas reales del tono o contexto.',
      },
      realUsage: {
        en: 'Pairs well with hedging words like "ostensibly" and "nuance" in C1–C2 reading.',
        ru: 'Отлично сочетается со словами вроде «ostensibly» и «nuance» в чтении C1–C2.',
        es: 'Combina muy bien con «ostensibly» y «nuance» en lectura C1–C2.',
      },
      exampleA: 'If you read between the lines, her "fine" sounded exhausted.',
      exampleB: 'Read the safety notice line by line before climbing.',
    },
    examples: [
      {
        sentence: 'Reading between the lines of the captain’s log, we noticed the tide had shifted early.',
        iPlusOneFocus: 'reading between the lines of + [text]',
        contextLabel: { en: 'Sunken Archive B2–C1', ru: 'Архив С2 / детектив', es: 'Archivo y misterio' },
        translations: {
          ru: 'Читая между строк судового журнала капитана, мы заметили, что прилив сдвинулся раньше времени.',
          es: 'Al leer entre líneas el diario del capitán, notamos que la marea había cambiado antes.',
        },
      },
      {
        sentence: 'In high-context diplomacy, you often have to read between the lines.',
        iPlusOneFocus: 'have to read between the lines',
        contextLabel: { en: 'High-context English', ru: 'Высококонтекстная речь', es: 'Alto contexto' },
        translations: {
          ru: 'В высококонтекстной дипломатии часто приходится читать между строк.',
          es: 'En la diplomacia de alto contexto, a menudo hay que leer entre líneas.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Line 1 ━━━  [hidden clue ✨]  Line 2 ━━━',
      caption: {
        en: 'Magnifier illuminates unspoken meaning in the white gap.',
        ru: 'Лупа подсвечивает несказанный смысл в зазоре между строк.',
        es: 'La lupa ilumina el sentido implícito en el espacio blanco.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Sunken Archive Vault', ru: 'Тайный архив С2', es: 'Bóveda del Archivo' },
        detail: 'Idioms & etymology salon',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'b2', 'subtext'],
  },
  {
    id: 'dict-move-the-goalposts',
    word: 'move the goalposts',
    lemma: 'move the goalposts',
    phonetic: '/muːv ðə ˈɡəʊlpəʊsts/',
    partOfSpeech: 'idiom',
    cefr: 'C1',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'move',
        'move',
        'root',
        'move',
        { en: 'shift position', ru: 'сдвинуть с места', es: 'cambiar de sitio' },
        { en: 'unfair mid-game rule change', ru: 'несправедливая смена правил посреди игры', es: 'cambio injusto a mitad del juego' }
      ),
      m(
        'goalposts',
        'the goalposts',
        'particle',
        'goalposts',
        { en: 'target frame on a pitch', ru: 'ворота на поле', es: 'portería del campo' },
        { en: 'the finish line or grading standard', ru: 'критерий оценки или финиш', es: 'el criterio o meta pactada' }
      ),
    ],
    coreMeaning: 'To unfairly change the rules, target, or success criteria right as someone is about to meet them.',
    translations: {
      ru: 'менять правила игры на ходу, сдвигать планку цели',
      es: 'cambiar las reglas a mitad de partido, mover la meta',
    },
    etymologyHook: {
      en: 'Imagine lining up a clean shot toward the goal—and just before your paw strikes the ball, someone drags the goalposts ten meters left.',
      ru: 'Представьте точный удар по воротам — и за секунду до касания кто-то перетаскивает сами ворота на десять метров в сторону.',
      es: 'Imagina preparar un tiro limpio a puerta y que, justo antes de patear, alguien arrastre los postes diez metros hacia un lado.',
    },
    nuanceContrast: {
      compareWord: 'move the goalposts vs. raise the bar',
      literalTrap: {
        en: '"Raise the bar" can be inspiring (setting higher standards beforehand); "move the goalposts" is always a sharp complaint about unfair mid-way rule changes.',
        ru: '«Raise the bar» («поднять планку») бывает позитивным вызовом заранее; «move the goalposts» — всегда упрёк в нечестной смене условий посреди пути.',
        es: '«Raise the bar» (subir el listón) puede ser positivo antes de empezar; «move the goalposts» critica un cambio injusto sobre la marcha.',
      },
      realUsage: {
        en: 'Always plural ("goalposts") with "the". Sharp C1–C2 critique in debates, work, and editorials.',
        ru: 'Всегда множественное число с «the» («the goalposts»). Отлично для дебатов и деловых споров C1–C2.',
        es: 'Siempre en plural con «the» («the goalposts»). Muy incisivo en debates y reseñas C1–C2.',
      },
      exampleA: 'We passed every initial check, yet management kept moving the goalposts.',
      exampleB: 'Each season, the tournament raises the bar for creative wordplay.',
    },
    examples: [
      {
        sentence: 'It feels unfair to move the goalposts after the team already met the original brief.',
        iPlusOneFocus: 'move the goalposts after [milestone]',
        contextLabel: { en: 'Glass Boardroom C1', ru: 'Переговорная C1', es: 'Sala de juntas C1' },
        translations: {
          ru: 'Нечестно менять правила на ходу после того, как команда уже выполнила исходное задание.',
          es: 'Resulta injusto cambiar las reglas sobre la marcha cuando el equipo ya cumplió el encargo inicial.',
        },
      },
      {
        sentence: 'Columnists accused the committee of moving the goalposts mid-debate.',
        iPlusOneFocus: 'accuse [someone] of moving the goalposts',
        contextLabel: { en: 'Midnight Press C1', ru: 'Редакционный салон', es: 'Prensa C1' },
        translations: {
          ru: 'Колумнисты обвинили комитет в том, что он сдвинул критерии прямо посреди дебатов.',
          es: 'Los columnistas acusaron al comité de mover la portería en mitad del debate.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Ball ⚽ → [🥅 slides away 10m!] = Mid-game target shift',
      caption: {
        en: 'Target frame slides laterally right before the shot lands.',
        ru: 'Ворота отъезжают в сторону прямо перед точным ударом.',
        es: 'La portería se desliza hacia un lado justo antes del remate.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Midnight Press & Boardroom', ru: 'Салон и переговорная', es: 'Salón y sala C1' },
        detail: 'C1–C2 persuasion & critique',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'c1', 'ironic', 'debate'],
  },
  {
    id: 'dict-pyrrhic-victory',
    word: 'a Pyrrhic victory',
    lemma: 'pyrrhic victory',
    phonetic: '/ə ˈpɪrɪk ˈvɪktəri/',
    partOfSpeech: 'idiom (noun)',
    cefr: 'C2',
    register: 'formal',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'pyrrhic',
        'Pyrrhic',
        'root',
        'pyrrhic',
        { en: 'of King Pyrrhus', ru: 'царя Пирра', es: 'del rey Pirro' },
        { en: 'classical allusion (279 BC)', ru: 'историческая отсылка (279 г. до н. э.)', es: 'alusión histórica (279 a. C.)' }
      ),
      m(
        'victory',
        'victory',
        'root',
        'victory',
        { en: 'winning a contest', ru: 'победа', es: 'victoria' },
        { en: 'a win whose cost ruins the winner', ru: 'победа ценой полного истощения', es: 'triunfo cuyo coste arruina al ganador' }
      ),
    ],
    coreMeaning: 'A victory won at such a heavy personal, financial, or trust cost that it feels practically like a defeat.',
    translations: {
      ru: 'пиррова победа (победа слишком дорогой ценой)',
      es: 'una victoria pírrica (triunfo a un coste ruin)',
    },
    etymologyHook: {
      en: 'After King Pyrrhus defeated the Romans yet lost his finest commanders, he famously sighed: "One more such victory and I am undone."',
      ru: 'После победы над римлянами ценой лучших войск царь Пирр вздохнул: «Ещё одна такая победа — и я погиб».',
      es: 'Tras vencer perdiendo a sus mejores tropas, el rey Pirro suspiró: «Otra victoria así y estoy perdido».',
    },
    nuanceContrast: {
      compareWord: 'Pyrrhic victory vs. hollow victory',
      literalTrap: {
        en: 'Always capitalize "Pyrrhic" (/ˈpɪrɪk/, rhymes with "lyric")! "Hollow victory" feels empty emotionally; "Pyrrhic victory" emphasizes ruinous cost.',
        ru: 'Всегда пишется с заглавной P («Pyrrhic», рифмуется с «lyric»)! «Hollow victory» — просто пустая победа; «Pyrrhic» — победа, разорившая победителя.',
        es: 'Siempre con P mayúscula («Pyrrhic», rima con «lyric»). «Hollow» sabe vacía; «Pyrrhic» destaca un coste devastador.',
      },
      realUsage: {
        en: 'Used in high-level essays, business post-mortems, and debates over short-term wins.',
        ru: 'Звучит в эссе C2, разборах сделок и спорах о цене краткосрочного выигрыша.',
        es: 'Brilla en ensayos C2, análisis de estrategia y debates sobre costes ocultos.',
      },
      exampleA: 'Winning the price war while burning out the whole crew was a Pyrrhic victory.',
      exampleB: 'Winning without real opponents felt like a hollow victory.',
    },
    examples: [
      {
        sentence: 'Cutting quality to hit Friday’s quota proved a Pyrrhic victory by Monday morning.',
        iPlusOneFocus: 'prove a Pyrrhic victory',
        contextLabel: { en: 'Glass Boardroom C2', ru: 'Стратегия C2', es: 'Estrategia C2' },
        translations: {
          ru: 'Снижение качества ради пятничного плана уже к утру понедельника обернулось пирровой победой.',
          es: 'Recortar calidad para cumplir la cuota del viernes resultó ser una victoria pírrica el lunes.',
        },
      },
      {
        sentence: 'In a debate, winning one point while alienating the entire jury is a textbook Pyrrhic victory.',
        iPlusOneFocus: 'textbook Pyrrhic victory',
        contextLabel: { en: 'Velvet Debate', ru: 'Амфитеатр дебатов', es: 'Anfiteatro de debate' },
        translations: {
          ru: 'В споре выиграть один тезис, оттолкнув всё жюри, — классическая пиррова победа.',
          es: 'En un debate, ganar un punto perdiendo al jurado entero es una victoria pírrica de manual.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Trophy 🏆 (+1)  −  Resources/Trust (-99) = Net Loss',
      caption: {
        en: 'Small crown sits atop a cracked, drained foundation.',
        ru: 'Крошечный трофей стоит на истощённом, треснувшем фундаменте.',
        es: 'Un pequeño trofeo corona una base agotada y agrietada.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Sunken Archive C2', ru: 'Архив С2', es: 'Archivo C2' },
        detail: 'Etymology & classical idioms',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'c2', 'etymology', 'formal'],
  },
  {
    id: 'dict-elephant-in-the-room',
    word: 'the elephant in the room',
    lemma: 'elephant in the room',
    phonetic: '/ði ˈelɪfənt ɪn ðə ruːm/',
    partOfSpeech: 'idiom (noun)',
    cefr: 'C2',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'elephant',
        'the elephant',
        'root',
        'elephant',
        { en: 'giant unmistakable issue', ru: 'огромная очевидная тема', es: 'problema gigante evidente' },
        { en: 'impossible to miss visually', ru: 'невозможно не заметить', es: 'imposible de ignorar' }
      ),
      m(
        'room',
        'in the room',
        'particle',
        'in',
        { en: 'shared conversation space', ru: 'общее пространство беседы', es: 'en medio de la sala' },
        { en: 'everyone sees it yet politely steps around it', ru: 'все видят, но вежливо обходят молчанием', es: 'todos lo ven pero nadie lo nombra' }
      ),
    ],
    coreMeaning: 'An obvious, awkward problem or truth sitting right in front of everyone that people politely avoid mentioning.',
    translations: {
      ru: '«слон в комнате» — очевидная неудобная проблема, которую все замалчивают',
      es: '«el elefante en la habitación» — verdad obvia e incómoda que todos evitan nombrar',
    },
    etymologyHook: {
      en: 'Picture five polite cats sipping espresso around a tiny café table while a giant elephant stands on the rug—and nobody says a word about it.',
      ru: 'Представьте пятерых вежливых котов с эспрессо за маленьким столиком, когда посреди ковра стоит огромный слон — и все обсуждают погоду.',
      es: 'Imagina a cinco gatos educados tomando café en una sala minúscula con un elefante gigante sobre la alfombra mientras todos hablan del tiempo.',
    },
    nuanceContrast: {
      compareWord: 'elephant in the room vs. blind spot',
      literalTrap: {
        en: 'A "blind spot" means people genuinely fail to notice something; "the elephant in the room" means EVERYONE sees it—they just hesitate to say it aloud.',
        ru: '«Blind spot» («слепое пятно») — когда проблему реально не замечают; «elephant in the room» — когда её видят ВСЕ, но боятся назвать вслух.',
        es: '«Blind spot» es algo que nadie percibe; «the elephant in the room» lo ven TODOS, pero nadie se atreve a mencionarlo.',
      },
      realUsage: {
        en: 'Common opener: "Let’s address the elephant in the room..." before naming the real issue calmly.',
        ru: 'Частая вводка: «Let’s address the elephant in the room...» — «Давайте наконец назовём главную тему».',
        es: 'Frase clásica: «Let’s address the elephant in the room...» antes de ir al grano.',
      },
      exampleA: 'Let’s address the elephant in the room: our deadline was unrealistic from day one.',
      exampleB: 'Every writer has a blind spot for typos in their own favorite paragraph.',
    },
    examples: [
      {
        sentence: 'Before polishing minor wording, let us address the elephant in the room: the main premise is shaky.',
        iPlusOneFocus: 'address the elephant in the room',
        contextLabel: { en: 'C2 meeting opener', ru: 'Вводка на встрече C2', es: 'Apertura C2' },
        translations: {
          ru: 'Прежде чем шлифовать мелкие формулировки, давайте назовём слона в комнате: главный тезис шаткий.',
          es: 'Antes de pulir palabras sueltas, abordemos el elefante en la habitación: la premisa central es débil.',
        },
      },
      {
        sentence: 'Silence around the missing budget became the elephant in the room.',
        iPlusOneFocus: 'become the elephant in the room',
        contextLabel: { en: 'Editorial narrative', ru: 'Редакционный обзор', es: 'Narrativa editorial' },
        translations: {
          ru: 'Замалчивание нехватки бюджета превратилось в главного «слона в комнате».',
          es: 'El silencio sobre el presupuesto ausente se convirtió en el elefante en la habitación.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: '[🐘 Giant Obvious Truth] + [🤫 Polite Silence] = Elephant in the room',
      caption: {
        en: 'Everyone glances sideways around the giant unmentioned guest.',
        ru: 'Все косятся в сторону, обходя молчанием огромного гостя.',
        es: 'Todos miran de reojo evitando nombrar al gigante presente.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Velvet Debate & Salon', ru: 'Дебаты и салон', es: 'Debate y salón' },
        detail: 'High-context idioms',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'c2', 'high-context', 'speaking'],
  },

  // =========================================================================
  // ADDITIONAL A1–C1 ENTRIES (Rounding out A1/A2/B1/B2/C1 depth)
  // =========================================================================
  {
    id: 'dict-borrow',
    word: 'borrow',
    lemma: 'borrow',
    phonetic: '/ˈbɒrəʊ/',
    partOfSpeech: 'verb',
    cefr: 'A1',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'borrow',
        'borrow',
        'root',
        'borrow',
        { en: 'take temporarily inward', ru: 'взять на время к себе', es: 'tomar prestado hacia ti' },
        { en: 'inward arrow ← from a friend', ru: 'вектор к себе от друга', es: 'flecha hacia ti desde alguien' }
      ),
    ],
    coreMeaning: 'To take and use something that belongs to someone else for a short time, planning to give it back.',
    translations: {
      ru: 'брать взаймы, одалживать (на время себе)',
      es: 'pedir prestado (recibir temporalmente)',
    },
    etymologyHook: {
      en: 'Imagine a directional arrow pointing INWARD toward your paws: you borrow an umbrella ← FROM a friend.',
      ru: 'Представьте стрелку, направленную К СЕБЕ: вы берёте зонтик (borrow ← FROM) у друга.',
      es: 'Imagina una flecha hacia tus patas: tomas algo prestado (borrow ← FROM) de un amigo.',
    },
    nuanceContrast: {
      compareWord: 'borrow (← from) vs. lend (→ to)',
      literalTrap: {
        en: 'Never say "*borrow me your pen"! If YOU give it away temporarily, say "lend me"; if you take it, say "Can I borrow your pen?"',
        ru: 'Самая частая ошибка! Нельзя сказать «*borrow me a pen»! К себе — «Can I borrow your pen?»; от себя — «Can you lend me your pen?»',
        es: '¡Error típico! Nunca «*borrow me»: hacia ti es «Can I borrow your pen?» y hacia fuera es «Can you lend me your pen?»',
      },
      realUsage: {
        en: 'Remember the vector direction: "borrow ← from", "lend → to".',
        ru: 'Запомните стрелки: «borrow ← from», «lend → to».',
        es: 'Recuerda las flechas: «borrow ← from», «lend → to».',
      },
      exampleA: 'May I borrow a pencil from your desk for a minute?',
      exampleB: 'Sure, I’ll gladly lend my extra pencil to you!',
    },
    examples: [
      {
        sentence: 'Can I borrow your green umbrella while the rainstorm passes?',
        iPlusOneFocus: 'borrow + [item]',
        contextLabel: { en: 'Perspective verbs A1–A2', ru: 'Глаголы направления', es: 'Verbos de dirección' },
        translations: {
          ru: 'Можно одолжить твой зелёный зонт, пока не пройдёт ливень?',
          es: '¿Puedo pedirte prestado tu paraguas verde mientras pasa la tormenta?',
        },
      },
      {
        sentence: 'Many English science words borrow roots directly from Greek and Latin.',
        iPlusOneFocus: 'borrow [roots] from [language]',
        contextLabel: { en: 'Etymology bridge', ru: 'Мост этимологии', es: 'Puente etimológico' },
        translations: {
          ru: 'Многие научные слова в английском заимствуют корни напрямую из греческого и латыни.',
          es: 'Muchas palabras científicas del inglés toman sus raíces prestadas del griego y el latín.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: 'Friend ☂️ ──(borrow ← from)──▶ 🐱 You',
      caption: {
        en: 'Temporary item travels inward toward the speaker.',
        ru: 'Временный предмет движется по вектору к говорящему.',
        es: 'El objeto temporal viaja hacia quien lo pide.',
      },
    },
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Verb Lab', ru: 'Лаборатория глаголов', es: 'Laboratorio' },
        detail: 'Borrow vs. Lend arrows',
        navTab: 'lab',
      },
    ],
    tags: ['spatial', 'a1', 'perspective-verb', 'grammar-trap'],
    vocabCardId: 'vc-borrow-vs-lend',
  },
  {
    id: 'dict-bored',
    word: 'bored',
    lemma: 'bored',
    phonetic: '/bɔːrd/',
    partOfSpeech: 'adjective',
    cefr: 'A2',
    register: 'everyday',
    familyId: 'affix-polarity',
    morphemes: [
      m(
        'bor',
        'bor(e)',
        'root',
        'bore',
        { en: 'dull, tire attention', ru: 'утомлять однообразием', es: 'aburrir, cansar' },
        { en: 'energy drains flat', ru: 'энергия падает в ноль', es: 'la atención decae' }
      ),
      m(
        'ed',
        '-ed',
        'suffix',
        '-ed',
        { en: 'receiver feeling', ru: 'внутреннее чувство (кто испытывает)', es: 'estado que sientes dentro' },
        { en: 'the cat receiving the mood', ru: 'существо, испытывающее скуку', es: 'quien recibe la sensación' }
      ),
    ],
    coreMeaning: 'Feeling tired and restless inside because nothing interesting is happening.',
    translations: {
      ru: 'скучающий, заскучавший (о состоянии)',
      es: 'aburrido (sentirse aburrido por dentro)',
    },
    etymologyHook: {
      en: 'Suffix -ed marks the RECEIVER feeling it inside ("The cat is bored"); -ing marks the EMITTER causing it ("The lecture is boring").',
      ru: 'Окончание -ed показывает ПОЛУЧАТЕЛЯ эмоции («Кот заскучал — bored»), а -ing — ИСТОЧНИК скуки («Лекция скучная — boring»).',
      es: 'El sufijo -ed marca al RECEPTOR («el gato está bored»); -ing marca al EMISOR («la charla es boring»).',
    },
    nuanceContrast: {
      compareWord: 'bored (-ed) vs. boring (-ing)',
      literalTrap: {
        en: 'Big social trap! Saying "I am boring" means "People find ME dull to talk to"—you almost always mean "I am bored"!',
        ru: 'Коварная ошибка! «I am boring» означает «я сам нудный человек»; про собственную скуку говорите «I am bored»!',
        es: '¡Gran trampa social! Decir «I am boring» significa «soy una persona pesada»; para tu estado di «I am bored»!',
      },
      realUsage: {
        en: 'Works identically across pairs: interested/interesting, excited/exciting, tired/tiring.',
        ru: 'Точно так же работают пары interested/interesting, excited/exciting, tired/tiring.',
        es: 'La misma regla vale para interested/interesting, excited/exciting y tired/tiring.',
      },
      exampleA: 'The cat looks bored waiting by the empty window.',
      exampleB: 'Even a long rainy afternoon isn’t boring with a good mystery puzzle.',
    },
    examples: [
      {
        sentence: 'Playful kittens rarely stay bored when a rolling yarn ball crosses the rug.',
        iPlusOneFocus: 'stay bored + when [clause]',
        contextLabel: { en: 'Studio emotion scene', ru: 'Сцена в студии', es: 'Escena en estudio' },
        translations: {
          ru: 'Игривые котята редко скучают, когда по ковру катится клубок пряжи.',
          es: 'Los gatitos juguetones rara vez se aburren cuando un ovillo rueda por la alfombra.',
        },
      },
      {
        sentence: 'Are you bored with memorizing word lists? Try breaking roots apart instead.',
        iPlusOneFocus: 'bored with + -ing',
        contextLabel: { en: 'Preposition with bored', ru: 'Предлог с bored', es: 'Preposición con bored' },
        translations: {
          ru: 'Наскучило зазубривать списки слов? Попробуйте разбирать их на корни.',
          es: '¿Estás aburrido de memorizar listas? Prueba a desmontar las raíces en bloques.',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: 'Emitter [-ing 📡] ──▶ Receiver [-ed 😿 bored]',
      caption: {
        en: '-ed marks the receiver absorbing low-energy stillness.',
        ru: '-ed обозначает состояние того, кто испытывает чувство внутри.',
        es: '-ed señala a quien recibe y siente la emoción por dentro.',
      },
    },
    posShifts: [
      { word: 'bored', partOfSpeech: 'adjective', meaning: 'feeling uninterested' },
      { word: 'boring', partOfSpeech: 'adjective', meaning: 'causing boredom' },
      { word: 'boredom', partOfSpeech: 'noun', meaning: 'state of having nothing engaging' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-bored-vs-boring',
        navTab: 'vocab',
      },
    ],
    tags: ['suffix:-ed', 'a2', 'confusable'],
    vocabCardId: 'vc-bored-vs-boring',
  },
  {
    id: 'dict-transport',
    word: 'transport',
    lemma: 'transport',
    phonetic: '/ˈtrænspɔːrt/ (n.) · /trænˈspɔːrt/ (v.)',
    partOfSpeech: 'verb / noun',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'port',
    morphemes: [
      m(
        'trans',
        'trans-',
        'prefix',
        'trans-',
        { en: 'across, over to the far side', ru: 'через, на ту сторону', es: 'al otro lado, a través' },
        { en: 'bridges a distance from shore A to shore B', ru: 'перебрасывает путь с одного берега на другой', es: 'cruza de una orilla a otra' }
      ),
      m(
        'port',
        'port',
        'root',
        'port',
        { en: 'carry', ru: 'нести, везти', es: 'llevar, cargar' },
        { en: 'physical moving of goods or riders', ru: 'перевозка груза или пассажиров', es: 'traslado de carga o viajeros' }
      ),
    ],
    coreMeaning: 'To carry passengers or parcels across a distance from one hub to another—or the vehicles that do it.',
    translations: {
      ru: 'перевозить, транспортировать; транспорт',
      es: 'transportar, trasladar; transporte',
    },
    etymologyHook: {
      en: 'Trans- (across) + port (carry): carrying crates cleanly ACROSS the bay from Lighthouse Port to Emerald Cove.',
      ru: 'Trans- (через) + port (нести): перенести ящики ЧЕРЕЗ залив от маяка до гавани.',
      es: 'Trans- (al otro lado) + port (llevar): llevar carga de una orilla a otra cruzando la bahía.',
    },
    nuanceContrast: {
      compareWord: 'TRANSport (n.) vs. transPORT (v.)',
      literalTrap: {
        en: 'Like export/import, stress flips: "public TRANSport" (1st syllable) vs. "to transPORT crates" (2nd syllable).',
        ru: 'Снова сдвиг ударения: «public TRANSport» (сущ., 1-й слог) ↔ «transPORT cargo» (гл., 2-й слог).',
        es: 'Mismo cambio de acento: «public TRANSport» (sustantivo) frente a «transPORT goods» (verbo).',
      },
      realUsage: {
        en: 'Also works emotionally: "a great story transports you to another world".',
        ru: 'Красивый перенос: «good cinema transports you into the scene».',
        es: 'Uso figurado: «a great story transports you to another era».',
      },
      exampleA: 'The harbor ferry is the calmest transport between the islands.',
      exampleB: 'Small boats transport fresh baskets across the bay every dawn.',
    },
    examples: [
      {
        sentence: 'Crews use covered barges to transport rare books safely across the bay.',
        iPlusOneFocus: 'transport [goods] across [water]',
        contextLabel: { en: 'Harbor Ferry Deck', ru: 'Паромная палуба', es: 'Cubierta del ferry' },
        translations: {
          ru: 'Команда перевозит редкие книги на крытых баржах через залив.',
          es: 'La tripulación usa barcazas cubiertas para transportar libros raros por la bahía.',
        },
      },
      {
        sentence: 'Clean public transport keeps the sunlit plaza quiet for pedestrians.',
        iPlusOneFocus: 'public transport (noun)',
        contextLabel: { en: 'City life', ru: 'Городская среда', es: 'Vida urbana' },
        translations: {
          ru: 'Экологичный общественный транспорт сохраняет тишину на солнечной площади для пешеходов.',
          es: 'El transporte público limpio mantiene tranquila la plaza para los peatones.',
        },
      },
    ],
    visualCue: {
      motif: 'carry-bridge',
      formula: '[trans- 🌉] + [port ⚓] = Carry across from shore A to B',
      caption: {
        en: 'Ferry carries cargo smoothly across the channel.',
        ru: 'Паром переносит груз через пролив с одного берега на другой.',
        es: 'El ferry lleva carga de una orilla a la otra sin sobresaltos.',
      },
    },
    posShifts: [
      { word: 'transport', partOfSpeech: 'noun / verb', meaning: 'transit or carry across' },
      { word: 'transportation', partOfSpeech: 'noun', meaning: 'system of moving people/goods' },
      { word: 'transporter', partOfSpeech: 'noun', meaning: 'carrier or vehicle' },
    ],
    worldConnections: [
      {
        mode: 'town',
        label: { en: 'Archipelago Ferry', ru: 'Паром архипелага', es: 'Ferry del archipiélago' },
        detail: 'Sail between islands',
        navTab: 'town',
      },
    ],
    tags: ['root:port', 'prefix:trans-', 'stress-shift', 'b1'],
  },
  {
    id: 'dict-hindsight',
    word: 'hindsight',
    lemma: 'hindsight',
    phonetic: '/ˈhaɪndsaɪt/',
    partOfSpeech: 'noun',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'spect',
    morphemes: [
      m(
        'hind',
        'hind',
        'prefix',
        'retro-',
        { en: 'behind, rear', ru: 'позади, задний', es: 'atrás, posterior' },
        { en: 'looks backward over your shoulder', ru: 'смотрит назад через плечо', es: 'mira atrás por encima del hombro' }
      ),
      m(
        'sight',
        'sight',
        'root',
        'spect',
        { en: 'vision, seeing', ru: 'зрение, взгляд', es: 'vista, visión' },
        { en: 'Germanic twin of Latin spect', ru: 'германский близнец корня spect', es: 'equivalente germánico de spect' }
      ),
    ],
    coreMeaning: 'Understanding what should have been done only after the situation has already happened.',
    translations: {
      ru: 'понимание задним числом, запоздалая мудрость',
      es: 'visión en retrospectiva, lucidez a posteriori',
    },
    etymologyHook: {
      en: 'Notice the bilingual mirror! Germanic "hind + sight" equals Latin "retro + spect"—two roots from different eras painting the exact same backward glance.',
      ru: 'Красивое зеркало языков! Германское «hind + sight» равно латинскому «retro + spect» — оба слова означают «взгляд назад».',
      es: '¡Un espejo perfecto! El germánico «hind + sight» equivale exactamente al latín «retro + spect»: mirar atrás tras los hechos.',
    },
    nuanceContrast: {
      compareWord: 'hindsight vs. foresight',
      literalTrap: {
        en: 'Always singular ("with hindsight", NEVER "*hindsights"). And remember the witty idiom: "Hindsight is 20/20" (perfect vision backward!).',
        ru: 'Всегда в единственном числе («with hindsight» / «in hindsight»). И популярная фраза: «Hindsight is 20/20» («задним умом все зрячие»).',
        es: 'Siempre en singular («with hindsight»). Y recuerda el dicho: «Hindsight is 20/20» (a toro pasado todo se ve claro).',
      },
      realUsage: {
        en: 'Opposite is "foresight" (seeing trouble or needs ahead before they arrive).',
        ru: 'Антоним — «foresight» (дальновидность наперёд).',
        es: 'Su opuesto exacto es «foresight» (previsión hacia adelante).',
      },
      exampleA: 'With hindsight, bringing an extra lantern was obviously smart.',
      exampleB: 'Packing warm socks showed genuine foresight before the mountain climb.',
    },
    examples: [
      {
        sentence: 'In hindsight, we needn’t have worried so much about the speaking club timer.',
        iPlusOneFocus: 'In hindsight, needn’t have [past participle]',
        contextLabel: { en: 'B2 modal perfects', ru: 'Модальные перфекты B2', es: 'Modales perfectos B2' },
        translations: {
          ru: 'Задним числом понимаешь, что нам не стоило так волноваться из-за таймера в клубе.',
          es: 'A posteriori, no hacía falta preocuparse tanto por el reloj del club oral.',
        },
      },
      {
        sentence: 'Hindsight is clear, yet every real sailor learns by adjusting the sails mid-voyage.',
        iPlusOneFocus: 'Hindsight is clear / 20-20',
        contextLabel: { en: 'Proverbial nuance', ru: 'Образное выражение', es: 'Matiz proverbial' },
        translations: {
          ru: 'Задним числом всё ясно, но настоящий моряк учится, поправляя паруса прямо в плавании.',
          es: 'A toro pasado todo se ve nítido, pero el buen marinero aprende ajustando las velas en marcha.',
        },
      },
    ],
    visualCue: {
      motif: 'lens-beam',
      formula: '[hind ◀] + [sight 👁️] = 20/20 Backward Vision',
      caption: {
        en: 'Clear lantern illuminates past choices from today’s deck.',
        ru: 'Ясный фонарь освещает прошлые решения с сегодняшней палубы.',
        es: 'Un farol nítido ilumina las decisiones pasadas desde la cubierta actual.',
      },
    },
    posShifts: [
      { word: 'hindsight', partOfSpeech: 'noun', meaning: 'clear understanding after events pass' },
      { word: 'foresight', partOfSpeech: 'noun', meaning: 'wise planning ahead of events' },
      { word: 'insight', partOfSpeech: 'noun', meaning: 'deep sudden grasp inside a problem' },
    ],
    worldConnections: [
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-hindsight',
        navTab: 'vocab',
      },
    ],
    tags: ['root:spect', 'b2', 'modal-perfects', 'contrast'],
    vocabCardId: 'vc-hindsight',
  },
  {
    id: 'dict-subscribe',
    word: 'subscribe',
    lemma: 'subscribe',
    phonetic: '/səbˈskraɪb/',
    partOfSpeech: 'verb',
    cefr: 'B1',
    register: 'everyday',
    familyId: 'struct',
    morphemes: [
      m(
        'sub',
        'sub-',
        'prefix',
        'sub-',
        { en: 'underneath', ru: 'под, внизу', es: 'debajo' },
        { en: 'signs below the line', ru: 'ставит подпись под строкой', es: 'firma debajo de la línea' }
      ),
      m(
        'scrib',
        'scribe',
        'root',
        'scrib',
        { en: 'write, carve', ru: 'писать, чертить', es: 'escribir, trazar' },
        { en: 'same root as describe and script', ru: 'один корень с describe и script', es: 'misma raíz que describe y script' }
      ),
    ],
    coreMeaning: '1) To sign up to receive regular issues, channels, or updates. 2) Formal: to agree with or endorse a principle.',
    translations: {
      ru: 'подписываться (на канал, рассылку); разделять взгляды',
      es: 'suscribirse; suscribir o compartir una idea',
    },
    etymologyHook: {
      en: 'Sub- (underneath) + scribe (write): centuries ago, supporters literally wrote their name UNDER a letter or newsletter list to receive copies.',
      ru: 'Sub- (под) + scribe (писать): когда-то люди буквально вписывали своё имя ПОД текстом соглашения или списком подписчиков.',
      es: 'Sub- (debajo) + scribe (escribir): literalmente «escribir tu nombre debajo» de un contrato o lista para recibir entregas.',
    },
    nuanceContrast: {
      compareWord: 'subscribe to vs. follow',
      literalTrap: {
        en: 'Always pair with "to" ("subscribe TO a channel", never "*subscribe on/at"). On social apps, use "follow" for people and "subscribe to" for shows/newsletters.',
        ru: 'Предлог строго «to» («subscribe TO a newsletter», не «*on»!). На людей подписываются «follow», на рассылки и каналы — «subscribe to».',
        es: 'Preposición fija «to» («subscribe TO a newsletter»). En redes sigues («follow») a personas y te suscribes («subscribe to») a canales.',
      },
      realUsage: {
        en: 'Formal C1 twist: "I don’t subscribe to that view" = "I don’t agree with that philosophy".',
        ru: 'Книжный поворот C1: «I don’t subscribe to that theory» = «я не разделяю эту теорию».',
        es: 'Giro formal C1: «I don’t subscribe to that theory» = «no comparto esa postura».',
      },
      exampleA: 'Subscribe to our weekly root-family notes in the library.',
      exampleB: 'Follow @Catenglish on X to spot new mystery outfits.',
    },
    examples: [
      {
        sentence: 'Thousands of readers subscribe to the Midnight Press weekend letter.',
        iPlusOneFocus: 'subscribe to + [publication]',
        contextLabel: { en: 'Daily & media', ru: 'Медиа и рассылки', es: 'Prensa y boletines' },
        translations: {
          ru: 'Тысячи читателей подписаны на воскресную рассылку Midnight Press.',
          es: 'Miles de lectores están suscritos al boletín dominical de Midnight Press.',
        },
      },
      {
        sentence: 'Few seasoned coaches subscribe to the myth that grammar is just dry memorization.',
        iPlusOneFocus: 'subscribe to [a belief/myth]',
        contextLabel: { en: 'Formal B2–C1 sense', ru: 'Книжное значение B2–C1', es: 'Sentido formal B2–C1' },
        translations: {
          ru: 'Немногие опытные наставники разделяют миф о том, что грамматика — это сухая зубрёжка.',
          es: 'Pocos tutores experimentados suscriben el mito de que la gramática es solo memoria árida.',
        },
      },
    ],
    visualCue: {
      motif: 'arch-build',
      formula: '[sub- ⬇️] + [scribe ✍️] = Sign underneath the line',
      caption: {
        en: 'Signature inked beneath the pledge unlocks regular dispatches.',
        ru: 'Подпись под строкой открывает регулярные выпуски.',
        es: 'La firma bajo la línea activa entregas periódicas.',
      },
    },
    posShifts: [
      { word: 'subscribe', partOfSpeech: 'verb', meaning: 'sign up or endorse' },
      { word: 'subscription', partOfSpeech: 'noun', meaning: 'recurring membership' },
      { word: 'describe', partOfSpeech: 'verb', meaning: 'write down features (de- + scribe)' },
    ],
    worldConnections: [
      {
        mode: 'cinema',
        label: { en: 'Meowscreeny Series', ru: 'Сериалы Meowscreeny', es: 'Series Meowscreeny' },
        detail: 'Follow episodic stories',
        navTab: 'cinema',
      },
    ],
    tags: ['prefix:sub-', 'root:scrib', 'b1', 'preposition-trap'],
  },

  // =========================================================================
  // NEW ADDITIONS: Core Vocabulary, Root Family duc/duct, & Living Idioms
  // =========================================================================
  {
    id: 'dict-bring',
    word: 'bring',
    lemma: 'bring',
    phonetic: '/brɪŋ/',
    partOfSpeech: 'verb',
    cefr: 'A1',
    register: 'everyday',
    familyId: 'spatial-vector',
    morphemes: [
      m(
        'bring',
        'bring',
        'root',
        'bring',
        { en: 'carry toward speaker/here', ru: 'принести сюда, к говорящему', es: 'traer hacia aquí' },
        { en: 'inward vector toward the home anchor', ru: 'вектор к точке, где мы находимся', es: 'vector hacia el punto de encuentro' }
      ),
    ],
    coreMeaning: 'To carry someone or something along with you TOWARD the place where the speaker or listener is.',
    translations: {
      ru: 'приносить, приводить (сюда, к нам)',
      es: 'traer (hacia el lugar donde estamos)',
    },
    etymologyHook: {
      en: 'Picture a glowing beacon at YOUR spot in Meowland: "bring" pulls objects inward toward here, while "take" carries them outward away from here.',
      ru: 'Представьте маяк на ВАШЕЙ точке в Meowland: «bring» тянет предмет внутрь сюда к вам, а «take» уносит наружу отсюда.',
      es: 'Imagina un faro en TU punto: «bring» acerca objetos hacia aquí, mientras «take» los aleja hacia otro lugar.',
    },
    nuanceContrast: {
      compareWord: 'bring (→ here) vs. take (→ away)',
      literalTrap: {
        en: 'Direction matters! When calling a friend coming to YOUR house, say "Bring snacks!"; when sending them out, say "Take an umbrella!"',
        ru: 'Решает вектор! Когда друг идёт К ВАМ — «Bring snacks»; когда уходит ОТ ВАС — «Take an umbrella»!',
        es: '¡Manda la dirección! Si vienen hacia ti: «Bring snacks»; si salen de tu punto: «Take an umbrella».',
      },
      realUsage: {
        en: 'Irregular past is "brought" (/brɔːt/): "She brought warm cocoa to the observatory."',
        ru: 'Прошедшая форма — «brought» (/brɔːt/): «She brought warm tea to the pier».',
        es: 'Pasado irregular «brought» (/brɔːt/): «She brought warm tea to the pier».',
      },
      exampleA: 'Please bring your notebook when you come to my desk.',
      exampleB: 'Remember to take your umbrella when you leave the café.',
    },
    examples: [
      {
        sentence: 'Can you bring two warm mugs over to the sofa beside the window?',
        iPlusOneFocus: 'bring + [object] + toward listener',
        contextLabel: { en: 'Perspective verbs A1', ru: 'Глаголы направления A1', es: 'Verbos de dirección A1' },
        translations: {
          ru: 'Можешь принести две тёплые кружки сюда, к дивану у окна?',
          es: '¿Puedes traer dos tazas calientes al sofá junto a la ventana?',
        },
      },
      {
        sentence: 'Wait until you see what Mochi brought back from the night market.',
        iPlusOneFocus: 'brought back from [place]',
        contextLabel: { en: 'Past form brought', ru: 'Форма brought', es: 'Pasado brought' },
        translations: {
          ru: 'Подожди, посмотри, что Моти принесла с ночного рынка.',
          es: 'Espera a ver lo que trajo Mochi del mercado nocturno.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: 'Item ☕ ──(bring → HERE)──▶ 📍 Speaker Anchor',
      caption: {
        en: 'Motion arrow arrives inward at the speaker’s location.',
        ru: 'Стрелка движения приходит точно к точке говорящего.',
        es: 'La flecha de movimiento llega hasta el punto del hablante.',
      },
    },
    posShifts: [
      { word: 'bring', partOfSpeech: 'verb', meaning: 'carry toward here (past: brought)' },
      { word: 'bring back', partOfSpeech: 'phrasal verb', meaning: 'return or spark a memory' },
      { word: 'bring up', partOfSpeech: 'phrasal verb', meaning: 'raise a topic in conversation' },
    ],
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Perspective Verb Lab', ru: 'Лаборатория глаголов', es: 'Laboratorio de verbos' },
        detail: 'Card: vc-bring-vs-take',
        navTab: 'lab',
      },
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Sync Bring vs. Take',
        navTab: 'vocab',
      },
    ],
    tags: ['spatial', 'a1', 'perspective-verb', 'irregular'],
    vocabCardId: 'vc-bring-vs-take',
  },
  {
    id: 'dict-introduce',
    word: 'introduce',
    lemma: 'introduce',
    phonetic: '/ˌɪntrəˈdjuːs/',
    partOfSpeech: 'verb',
    cefr: 'A2',
    register: 'neutral',
    familyId: 'duc',
    morphemes: [
      m(
        'intro',
        'intro-',
        'prefix',
        'in-',
        { en: 'inward, inside', ru: 'внутрь, в круг', es: 'hacia dentro' },
        { en: 'leads a newcomer inside the room', ru: 'вводит новичка внутрь круга', es: 'conduce al interior del círculo' }
      ),
      m(
        'duce',
        'duce',
        'root',
        'duc',
        { en: 'lead, guide', ru: 'вести, направлять', es: 'guiar, conducir' },
        { en: 'welcoming someone across the threshold', ru: 'мягко провести через порог', es: 'guiar al otro lado del umbral' }
      ),
    ],
    coreMeaning: 'To tell people each other’s names when they meet—or to bring a new idea, tool, or rule into use for the first time.',
    translations: {
      ru: 'представлять (знакомить), вводить (правило, тему)',
      es: 'presentar (a alguien); introducir (una idea o norma)',
    },
    etymologyHook: {
      en: 'Intro- (inward) + duce (lead): gently leading a new friend or fresh idea INSIDE the conversation circle.',
      ru: 'Intro- (внутрь) + duce (вести): бережно ВВЕСТИ нового друга или свежую идею в круг беседы.',
      es: 'Intro- (dentro) + duce (guiar): guiar con amabilidad a un amigo nuevo o una idea al centro de la conversación.',
    },
    nuanceContrast: {
      compareWord: 'introduce vs. present',
      literalTrap: {
        en: 'For people meeting, ALWAYS say "Let me introduce my friend Leo"—NOT "*present my friend" (which sounds overly ceremonial) and NOT "*acquaint me".',
        ru: 'При знакомстве людей говорите «Let me introduce my friend», а не «*introduce to you my friend» или «*present»!',
        es: 'Al presentar personas usa «introduce my friend to you» (y cuidado: en inglés no se usa «*present a friend» en trato cotidiano).',
      },
      realUsage: {
        en: 'Pattern: "introduce [A] to [B]" — "Allow me to introduce Maya to the café crew."',
        ru: 'Схема: «introduce [кого] to [кому]» — «May I introduce Ginger to you?»',
        es: 'Patrón: «introduce [A] to [B]» — «Let me introduce Ginger to the team».',
      },
      exampleA: 'Let me introduce myself before we start the speaking timer.',
      exampleB: 'The presenter showed three slides on coastal ecosystems.',
    },
    examples: [
      {
        sentence: 'At the start of Meowhub, each cat takes ten seconds to introduce themselves.',
        iPlusOneFocus: 'introduce oneself',
        contextLabel: { en: 'Speaking club opener', ru: 'Начало встречи в клубе', es: 'Inicio del club oral' },
        translations: {
          ru: 'В начале встречи в Meowhub каждый кот за десять секунд представляет себя.',
          es: 'Al comenzar en Meowhub, cada gato se toma diez segundos para presentarse.',
        },
      },
      {
        sentence: 'The new update will introduce lantern checkpoints on every cliff path.',
        iPlusOneFocus: 'introduce + [new feature]',
        contextLabel: { en: 'Feature launch sense', ru: 'Значение «вводить новое»', es: 'Sentido de novedad' },
        translations: {
          ru: 'Новое обновление введёт контрольные фонари на каждой горной тропе.',
          es: 'La nueva actualización introducirá faroles de control en cada sendero del acantilado.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: '[intro- →🚪] + [duce 🧭] = Lead into the circle',
      caption: {
        en: 'Guiding line brings a newcomer smoothly inside the group.',
        ru: 'Направляющая линия плавно вводит нового участника в круг.',
        es: 'La guía conduce con naturalidad al recién llegado dentro del grupo.',
      },
    },
    posShifts: [
      { word: 'introduce', partOfSpeech: 'verb', meaning: 'make known or bring into use' },
      { word: 'introduction', partOfSpeech: 'noun', meaning: 'opening section or first greeting' },
      { word: 'introductory', partOfSpeech: 'adjective', meaning: 'serving as an entry step' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Meowhub Warm-Up', ru: 'Разогрев в Meowhub', es: 'Bienvenida en Meowhub' },
        detail: 'Natural A2 introductions',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:duc', 'prefix:intro-', 'a2', 'speaking'],
  },
  {
    id: 'dict-productive',
    word: 'productive',
    lemma: 'productive',
    phonetic: '/prəˈdʌktɪv/',
    partOfSpeech: 'adjective',
    cefr: 'B1',
    register: 'neutral',
    familyId: 'duc',
    morphemes: [
      m(
        'pro',
        'pro-',
        'prefix',
        'pro-',
        { en: 'forward, out', ru: 'вперёд, наружу', es: 'adelante, hacia fuera' },
        { en: 'pushes effort into visible fruit', ru: 'выводит усилия в видимый результат', es: 'impulsa el esfuerzo hacia resultados' }
      ),
      m(
        'duct',
        'duct',
        'root',
        'duc',
        { en: 'lead, bring forth', ru: 'вести, приносить', es: 'conducir, generar' },
        { en: 'channeling steady flow', ru: 'направленный поток работы', es: 'flujo canalizado' }
      ),
      m(
        'ive',
        '-ive',
        'suffix',
        '-ive',
        { en: 'tending to / active quality', ru: 'склонный к действию', es: 'que tiende a' },
        { en: 'turns the yield into a lasting trait', ru: 'описывает плодотворный характер', es: 'convierte el rendimiento en rasgo' }
      ),
    ],
    coreMeaning: 'Achieving meaningful, useful results with your time and energy rather than merely staying busy.',
    translations: {
      ru: 'продуктивный, плодотворный, результативный',
      es: 'productivo, provechoso',
    },
    etymologyHook: {
      en: 'Pro- (forward) + duct (lead) + -ive (active): literally "leading results forward"—like a calm study sprint that yields real mastery.',
      ru: 'Pro- (вперёд) + duct (вести) + -ive (свойство): буквально «выводящий плоды вперёд» — когда дело даёт живой результат, а не просто суету.',
      es: 'Pro- (adelante) + duct (conducir) + -ive (cualidad): literalmente «llevar frutos hacia adelante», lograr avances reales.',
    },
    nuanceContrast: {
      compareWord: 'productive vs. busy',
      literalTrap: {
        en: 'You can be "busy" shuffling papers all day without being "productive"! Productive measures real progress or calm insight.',
        ru: 'Можно быть «busy» (весь день в суете), но не «productive» (результативным).',
        es: 'Puedes estar «busy» todo el día moviendo papeles sin ser «productive».',
      },
      realUsage: {
        en: 'Great collocations: "a productive meeting", "a productive morning", "counterproductive" (the opposite!).',
        ru: 'Частые связки: «a productive session», «a productive discussion», «counterproductive».',
        es: 'Colocaciones útiles: «a productive meeting», «a productive sprint», «counterproductive».',
      },
      exampleA: 'Ten focused minutes with word families felt surprisingly productive.',
      exampleB: 'I was busy answering pings all afternoon yet finished nothing major.',
    },
    examples: [
      {
        sentence: 'A short ten-minute practice sprint is often more productive than cramming for two tired hours.',
        iPlusOneFocus: 'more productive than + -ing',
        contextLabel: { en: 'Startup Loft B1', ru: 'Лофт стартапов B1', es: 'Loft de estudio B1' },
        translations: {
          ru: 'Короткий десятиминутный спринт часто продуктивнее, чем зубрёжка в течение двух уставших часов.',
          es: 'Una práctica breve de diez minutos suele ser más productiva que estudiar dos horas agotado.',
        },
      },
      {
        sentence: 'Even when we disagreed, the café debate stayed polite and remarkably productive.',
        iPlusOneFocus: 'stay [polite and] productive',
        contextLabel: { en: 'Meowhub discussion', ru: 'Беседа в Meowhub', es: 'Debate en Meowhub' },
        translations: {
          ru: 'Даже когда мнения разошлись, беседа в кафе осталась вежливой и удивительно продуктивной.',
          es: 'Incluso al discrepar, el debate en la cafetería fue cortés y muy productivo.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: '[pro- ⏩] + [duct 🚰] + [-ive ✨] = Flows forward into real fruit',
      caption: {
        en: 'Focused stream turns raw effort into tangible output.',
        ru: 'Собранный поток превращает усилие в осязаемый итог.',
        es: 'Una corriente enfocada convierte el esfuerzo en frutos claros.',
      },
    },
    posShifts: [
      { word: 'produce', partOfSpeech: 'verb', meaning: 'create or bring forth' },
      { word: 'product', partOfSpeech: 'noun', meaning: 'finished outcome or item' },
      { word: 'productive', partOfSpeech: 'adjective', meaning: 'yielding rich results' },
      { word: 'productivity', partOfSpeech: 'noun', meaning: 'rate of useful output' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Startup Loft', ru: 'Лофт стартапов', es: 'Loft de proyectos' },
        detail: 'B1 focus & workflow chat',
        navTab: 'multiplayer',
      },
    ],
    tags: ['root:duc', 'prefix:pro-', 'suffix:-ive', 'b1'],
  },
  {
    id: 'dict-curiosity',
    word: 'curiosity',
    lemma: 'curiosity',
    phonetic: '/ˌkjʊəriˈɒsəti/',
    partOfSpeech: 'noun',
    cefr: 'B2',
    register: 'neutral',
    familyId: 'affix-polarity',
    morphemes: [
      m(
        'curi',
        'curi(ous)',
        'root',
        'cur',
        { en: 'care, wonder, seek', ru: 'внимание, пытливость', es: 'cuidado, interés, indagar' },
        { en: 'from Latin cura ("attentive care")', ru: 'от латинского cura («забота, внимание»)', es: 'del latín cura («atención, interés»)' }
      ),
      m(
        'ity',
        '-ity',
        'suffix',
        '-ity',
        { en: 'concentrated inner state', ru: 'сконцентрированное свойство', es: 'cualidad concentrada' },
        { en: 'packs an adjective into an inner noun', ru: 'собирает качество в имя свойства', es: 'empaqueta el adjetivo en cualidad' }
      ),
    ],
    coreMeaning: 'A strong, playful desire to explore, ask "why?", and uncover how things work.',
    translations: {
      ru: 'любопытство, любознательность; диковинка',
      es: 'curiosidad, afán por descubrir',
    },
    etymologyHook: {
      en: 'From Latin cura ("care/attention") + -ity (inner quality): curiosity isn’t idle nosiness—it’s caring enough to look closer!',
      ru: 'От латинского cura («внимание, забота») + -ity (свойство): любознательность — это готовность присмотреться бережнее!',
      es: 'Del latín cura («cuidado, atención») + -ity: la curiosidad auténtica nace de prestar atención de verdad.',
    },
    nuanceContrast: {
      compareWord: 'curiosity vs. nosiness',
      literalTrap: {
        en: 'Watch the spelling shift! Adjective = curiOUS (ou), Noun = curiOsity (NO u!). Also, "curiosity" is warm wonder; "nosiness" is poking into private business.',
        ru: 'Ловушка орфографии! В «curious» есть u (ou), а в «curiosity» буква u исчезает! Плюс: «curiosity» — живой интерес, а «nosiness» — назойливое сувание носа.',
        es: '¡Ojo a la ortografía! «Curious» lleva ou, pero «curiosity» pierde la u. Y «curiosity» es interés sano; «nosiness» es ser entrometido.',
      },
      realUsage: {
        en: 'Famous proverb: "Curiosity killed the cat—but satisfaction brought it back!"',
        ru: 'Известная поговорка: «Curiosity killed the cat, but satisfaction brought it back!»',
        es: 'Refrán célebre: «Curiosity killed the cat, but satisfaction brought it back».',
      },
      exampleA: 'Out of pure curiosity, the kitten peeked inside the lantern crate.',
      exampleB: 'Constant nosiness about neighbors’ mail annoyed the block.',
    },
    examples: [
      {
        sentence: 'Out of sheer curiosity, the explorer cat climbed the spiral lighthouse stairs.',
        iPlusOneFocus: 'out of [sheer/pure] curiosity',
        contextLabel: { en: 'Collocation B2', ru: 'Сочетание B2', es: 'Colocación B2' },
        translations: {
          ru: 'Из чистого любопытства кот-исследователь поднялся по винтовой лестнице маяка.',
          es: 'Por pura curiosidad, el gato explorador subió la escalera de caracol del faro.',
        },
      },
      {
        sentence: 'Keeping a spark of curiosity turns tough grammar puzzles into miniature mysteries.',
        iPlusOneFocus: 'spark of curiosity',
        contextLabel: { en: 'Sleuthpawy mindset', ru: 'Настрой Sleuthpawy', es: 'Actitud Sleuthpawy' },
        translations: {
          ru: 'Искра любознательности превращает сложную грамматику в увлекательные мини-загадки.',
          es: 'Conservar una chispa de curiosidad convierte la gramática difícil en pequeños misterios.',
        },
      },
    ],
    visualCue: {
      motif: 'polarity-flip',
      formula: '[curi(ous) 🔍] + [-ity ✨] = Magnetic pull toward the unknown',
      caption: {
        en: 'Inner compass nudges paws gently toward hidden clues.',
        ru: 'Внутренний магнит притягивает внимание к загадкам.',
        es: 'Una brújula interior atrae los pasos hacia lo desconocido.',
      },
    },
    posShifts: [
      { word: 'curious', partOfSpeech: 'adjective', meaning: 'eager to learn or unusual' },
      { word: 'curiosity', partOfSpeech: 'noun', meaning: 'eagerness to know or explore' },
      { word: 'curiously', partOfSpeech: 'adverb', meaning: 'in an inquisitive or odd way' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Sleuthpawy Case', ru: 'Дело в Sleuthpawy', es: 'Caso en Sleuthpawy' },
        detail: 'Suffix -ity investigation',
        navTab: 'detective',
      },
      {
        mode: 'vocab',
        label: { en: 'Vocab Deck Card', ru: 'Карточка Vocab Deck', es: 'Tarjeta en Mazo' },
        detail: 'Card: vc-curiosity',
        navTab: 'vocab',
      },
    ],
    tags: ['suffix:-ity', 'b2', 'spelling-trap', 'sleuthpawy'],
    vocabCardId: 'vc-curiosity',
  },
  {
    id: 'dict-deduce',
    word: 'deduce',
    lemma: 'deduce',
    phonetic: '/dɪˈdjuːs/',
    partOfSpeech: 'verb',
    cefr: 'B2',
    register: 'formal',
    familyId: 'duc',
    morphemes: [
      m(
        'de',
        'de-',
        'prefix',
        'de-',
        { en: 'down from, off', ru: 'вниз от, из', es: 'desde, hacia abajo' },
        { en: 'draws a conclusion down from top clues', ru: 'вытягивает вывод из верхних фактов', es: 'extrae la conclusión desde los datos' }
      ),
      m(
        'duce',
        'duce',
        'root',
        'duc',
        { en: 'lead, draw', ru: 'вести, выводить', es: 'guiar, extraer' },
        { en: 'tracing a logical chain step by step', ru: 'логическая цепочка шаг за шагом', es: 'hilo lógico paso a paso' }
      ),
    ],
    coreMeaning: 'To figure out a hidden truth cleanly by reasoning from observed clues and facts.',
    translations: {
      ru: 'делать логический вывод, вычислять по уликам (дедукция)',
      es: 'deducir, inferir a partir de pistas',
    },
    etymologyHook: {
      en: 'De- (down from) + duce (lead/draw): pulling one clean logical thread downward out of scattered footprints until the culprit clicks.',
      ru: 'De- (из/вниз от) + duce (вести): вытянуть одну чёткую нить вывода прямо из разбросанных улик.',
      es: 'De- (desde) + duce (conducir): tirar de un hilo lógico desde las huellas hasta dar con la respuesta.',
    },
    nuanceContrast: {
      compareWord: 'deduce vs. guess / assume',
      literalTrap: {
        en: 'Do NOT mix up "deduce" (logical step from proof) with "reduce" (make smaller) or "assume" (jump without proof)!',
        ru: 'Не путайте с «reduce» (уменьшать) и «assume» (допускать без улик): «deduce» — строгий вывод из фактов!',
        es: 'No lo confundas con «reduce» (reducir) ni «assume» (suponer sin pruebas): «deduce» parte de indicios reales.',
      },
      realUsage: {
        en: 'Classic detective & reading comprehension verb: "What can you deduce from the muddy boots?"',
        ru: 'Классика детективных загадок: «What can we deduce from these clues?»',
        es: 'Verbo clave en misterio y lectura: «What can we deduce from this clue?»',
      },
      exampleA: 'From the wet paw prints, Sleuthpawy deduced the cat had just crossed the pier.',
      exampleB: 'Without checking the shelf, she merely assumed the key was missing.',
    },
    examples: [
      {
        sentence: 'By checking the prefix and root, you can deduce the meaning of an unfamiliar word.',
        iPlusOneFocus: 'deduce the meaning of + [noun]',
        contextLabel: { en: 'Word Anatomy strategy', ru: 'Стратегия Word Anatomy', es: 'Estrategia léxica' },
        translations: {
          ru: 'Проверив приставку и корень, можно логически вычислить значение незнакомого слова.',
          es: 'Al analizar el prefijo y la raíz, puedes deducir el significado de una palabra nueva.',
        },
      },
      {
        sentence: 'From two empty teacup saucers, the inspector deduced who had arrived early.',
        iPlusOneFocus: 'deduce [who/what] from [clues]',
        contextLabel: { en: 'Sleuthpawy investigation', ru: 'Расследование Sleuthpawy', es: 'Investigación' },
        translations: {
          ru: 'По двум пустым блюдцам инспектор вычислил, кто пришёл пораньше.',
          es: 'Por los dos platillos vacíos, el inspector dedujo quién había llegado antes.',
        },
      },
    ],
    visualCue: {
      motif: 'vector-path',
      formula: '[Clue A + Clue B] ──(de-duce 🔎)──▶ Solid Conclusion',
      caption: {
        en: 'Logical threads converge cleanly down to one answer.',
        ru: 'Нити улик сходятся вниз к одному точному выводу.',
        es: 'Los hilos lógicos convergen hacia una conclusión sólida.',
      },
    },
    posShifts: [
      { word: 'deduce', partOfSpeech: 'verb', meaning: 'conclude logically from clues' },
      { word: 'deduction', partOfSpeech: 'noun', meaning: 'reasoned conclusion (or subtraction)' },
      { word: 'deductive', partOfSpeech: 'adjective', meaning: 'based on step-by-step logic' },
    ],
    worldConnections: [
      {
        mode: 'detective',
        label: { en: 'Sleuthpawy Mystery', ru: 'Тайна Sleuthpawy', es: 'Misterio Sleuthpawy' },
        detail: 'Deduce roots & cases',
        navTab: 'detective',
      },
    ],
    tags: ['root:duc', 'prefix:de-', 'b2', 'detective', 'logic'],
  },
  {
    id: 'dict-resilient',
    word: 'resilient',
    lemma: 'resilient',
    phonetic: '/rɪˈzɪliənt/',
    partOfSpeech: 'adjective',
    cefr: 'C1',
    register: 'neutral',
    familyId: 'precision-nuance',
    morphemes: [
      m(
        're',
        're-',
        'prefix',
        're-',
        { en: 'back up again', ru: 'назад, снова вверх', es: 'de vuelta, hacia arriba' },
        { en: 'rebounds after being bent', ru: 'отпружинивает обратно после удара', es: 'rebota tras doblarse' }
      ),
      m(
        'sil',
        'sil(i)',
        'root',
        'sal',
        { en: 'leap, spring', ru: 'прыгать, пружинить', es: 'saltar, rebotar' },
        { en: 'from Latin salire ("to leap/bounce")', ru: 'от латинского salire («прыгать»)', es: 'del latín salire («saltar»)' }
      ),
      m(
        'ent',
        '-ent',
        'suffix',
        '-ent',
        { en: 'having the quality of', ru: 'обладающий свойством', es: 'que posee la cualidad' },
        { en: 'keeps the springy bounce alive', ru: 'делает упругость постоянным качеством', es: 'describe un temple elástico' }
      ),
    ],
    coreMeaning: 'Able to recover strength, calm, or shape quickly after setbacks, stress, or heavy weather.',
    translations: {
      ru: 'устойчивый, жизнестойкий, быстро восстанавливающийся',
      es: 'resiliente, capaz de reponerse con entereza',
    },
    etymologyHook: {
      en: 'Re- (back) + salire/sil (spring/leap): literally "springing back"—like a bamboo mast bending in a coastal gale and snapping cleanly upright.',
      ru: 'Re- (назад) + salire/sil (прыгать): буквально «отпружинивающий обратно» — как гибкая мачта, которая гнётся под порывом, но выпрямляется.',
      es: 'Re- (atrás) + salire/sil (saltar): literalmente «rebotar hacia arriba», como un mástil flexible que se dobla ante el viento y vuelve entero.',
    },
    nuanceContrast: {
      compareWord: 'resilient vs. stubborn / rigid',
      literalTrap: {
        en: '"Stubborn" refuses to bend and often snaps; "resilient" flexes under pressure and bounces back stronger.',
        ru: '«Stubborn» (упрямый) не гнётся и ломается, а «resilient» гибко держит удар и быстро возвращается в строй.',
        es: '«Stubborn» es rígido y se quiebra; «resilient» absorbe el golpe, se adapta y se recupera.',
      },
      realUsage: {
        en: 'Fits both character ("a resilient learner") and systems ("a resilient coastal boardwalk").',
        ru: 'Подходит и к характеру («resilient learner»), и к системам («resilient design»).',
        es: 'Sirve para personas («a resilient learner») y sistemas («a resilient bridge»).',
      },
      exampleA: 'Resilient learners treat a wrong answer as a signpost rather than a wall.',
      exampleB: 'Stubbornly repeating the same mistake wastes quiet energy.',
    },
    examples: [
      {
        sentence: 'Consistent daily habits make learners far more resilient when tricky idioms appear.',
        iPlusOneFocus: 'make [someone] more resilient when + clause',
        contextLabel: { en: 'C1 mindset', ru: 'Мышление C1', es: 'Mentalidad C1' },
        translations: {
          ru: 'Спокойные ежедневные привычки делают учеников куда более стойкими при встрече со сложными идиомами.',
          es: 'Los hábitos diarios constantes vuelven al aprendiz mucho más resiliente ante modismos difíciles.',
        },
      },
      {
        sentence: 'Notice how bamboo bends gracefully and stays resilient through autumn storms.',
        iPlusOneFocus: 'stay resilient through [difficulty]',
        contextLabel: { en: 'Botanical Deck cue', ru: 'Образ из оранжереи', es: 'Imagen botánica' },
        translations: {
          ru: 'Заметьте, как бамбук гибко гнётся и остаётся стойким в осенние шторма.',
          es: 'Fíjate en cómo el bambú se dobla con gracia y se mantiene resiliente en las tormentas.',
        },
      },
    ],
    visualCue: {
      motif: 'shield-cushion',
      formula: '[re- ↩️] + [sil(i) 🦘] + [-ent] = Bends under load, springs upright',
      caption: {
        en: 'Flexible arc absorbs shock and rebounds cleanly.',
        ru: 'Гибкая дуга гасит толчок и упруго возвращается вверх.',
        es: 'El arco flexible absorbe el golpe y rebota entero.',
      },
    },
    posShifts: [
      { word: 'resilient', partOfSpeech: 'adjective', meaning: 'able to recover swiftly' },
      { word: 'resilience', partOfSpeech: 'noun', meaning: 'elastic recovery strength' },
      { word: 'resiliently', partOfSpeech: 'adverb', meaning: 'bouncing back steadily' },
    ],
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Emerald Botanical Deck', ru: 'Изумрудная терраса', es: 'Terraza Botánica' },
        detail: 'C1 reflection & stories',
        navTab: 'multiplayer',
      },
    ],
    tags: ['prefix:re-', 'c1', 'mindset', 'character'],
  },
  {
    id: 'dict-piece-of-cake',
    word: 'a piece of cake',
    lemma: 'piece of cake',
    phonetic: '/ə piːs əv keɪk/',
    partOfSpeech: 'idiom (noun)',
    cefr: 'A1',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'piece',
        'a piece of',
        'particle',
        'piece',
        { en: 'one pleasant slice', ru: 'один приятный кусочек', es: 'una porción agradable' },
        { en: 'light, bite-sized effort', ru: 'лёгкое, посильное дело', es: 'esfuerzo ligero y breve' }
      ),
      m(
        'cake',
        'cake',
        'root',
        'cake',
        { en: 'sweet effortless treat', ru: 'вкусное простое угощение', es: 'pastel fácil de disfrutar' },
        { en: 'something enjoyed without struggle', ru: 'то, что даётся легко и с улыбкой', es: 'algo que sale sin esfuerzo' }
      ),
    ],
    coreMeaning: 'A task or puzzle that turns out to be super easy and pleasant to finish.',
    translations: {
      ru: 'проще простого, пара пустяков («как кусочек торта»)',
      es: 'pan comido, coser y cantar',
    },
    etymologyHook: {
      en: 'Born in warm café humor: nobody struggles to eat a soft slice of cake—so saying "That quiz was a piece of cake!" celebrates an effortless win.',
      ru: 'Юмор уютного кафе: никто не мучается, чтобы съесть мягкий кусочек торта — поэтому «a piece of cake» значит «проще простого»!',
      es: 'Nace del humor de cafetería: nadie sufre para comerse un trozo de pastel, así que «a piece of cake» significa «pan comido».',
    },
    nuanceContrast: {
      compareWord: 'a piece of cake vs. easy-going',
      literalTrap: {
        en: 'Do NOT use "a piece of cake" to describe a calm PERSON! A task is "a piece of cake"; a relaxed friend is "easy-going".',
        ru: 'Не путайте! «A piece of cake» — это о лёгкой ЗАДАЧЕ, а про спокойного человека говорят «easy-going»!',
        es: '¡No los mezcles! Una tarea es «a piece of cake», pero una persona tranquila es «easy-going».',
      },
      realUsage: {
        en: 'Friendly everyday reply after finishing a round: "Once I saw the 3D cat jump, in vs. on was a piece of cake!"',
        ru: 'Живая реплика после раунда: «Once you picture the 3D box, it’s a piece of cake!»',
        es: 'Respuesta natural tras acertar: «Once I pictured the 3D box, it was a piece of cake!»',
      },
      exampleA: 'After practicing twice, reading the café menu was a piece of cake.',
      exampleB: 'Our café host Mochi is warm and easy-going with beginners.',
    },
    examples: [
      {
        sentence: 'Once you see the cat sit inside the box, "in" versus "on" is a piece of cake!',
        iPlusOneFocus: '[task] is a piece of cake',
        contextLabel: { en: 'Beginner win A1', ru: 'Победа новичка A1', es: 'Logro inicial A1' },
        translations: {
          ru: 'Как только видишь кота внутри коробки, «in» против «on» — проще простого!',
          es: 'En cuanto ves al gato dentro de la caja, «in» frente a «on» es pan comido.',
        },
      },
      {
        sentence: 'Wait until you try the slow button—spelling long words becomes a piece of cake.',
        iPlusOneFocus: 'become a piece of cake',
        contextLabel: { en: 'Everyday idiom', ru: 'Живая идиома', es: 'Modismo diario' },
        translations: {
          ru: 'Попробуй кнопку медленной речи — правописание длинных слов станет парой пустяков.',
          es: 'Prueba el botón lento y verás cómo escribir palabras largas se vuelve pan comido.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Puzzle 🧩  →  [🍰 Piece of cake!] = Effortless win',
      caption: {
        en: 'Tricky task turns into a quick, sweet snack.',
        ru: 'Сложная задача превращается в лёгкий сладкий кусочек.',
        es: 'Un reto difícil se vuelve un bocado sencillo y dulce.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Cozy Cat Café', ru: 'Уютное котокафе', es: 'Café de Gatos' },
        detail: 'Friendly A1–A2 idiom',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'a1', 'everyday', 'speaking'],
  },
  {
    id: 'dict-on-the-same-page',
    word: 'on the same page',
    lemma: 'on the same page',
    phonetic: '/ɒn ðə seɪm peɪdʒ/',
    partOfSpeech: 'idiom',
    cefr: 'A2',
    register: 'everyday',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'on',
        'on the same',
        'particle',
        'on',
        { en: 'aligned at one spot', ru: 'на одной строке, в одном месте', es: 'en el mismo punto' },
        { en: 'shared mental coordinate', ru: 'общая точка отсчёта', es: 'punto de partida compartido' }
      ),
      m(
        'page',
        'page',
        'root',
        'page',
        { en: 'sheet of a shared script', ru: 'страница общего сценария', es: 'página del guion común' },
        { en: 'everyone following the same plan', ru: 'все сверяются по одному плану', es: 'todos siguen el mismo plan' }
      ),
    ],
    coreMeaning: 'Sharing the exact same understanding, goal, or plan before taking action together.',
    translations: {
      ru: 'быть на одной волне, понимать план одинаково',
      es: 'estar en la misma sintonía, compartir el mismo plan',
    },
    etymologyHook: {
      en: 'Imagine a rehearsal choir or film crew: if page 12 is open on every music stand, nobody plays bar 50 while another plays bar 4!',
      ru: 'Представьте оркестр или съёмочную группу: если у всех открыта одна и та же страница сценария, никто не играет не ту сцену.',
      es: 'Imagina una orquesta o rodaje: si todos miran la misma página del guion, nadie toca un compás equivocado.',
    },
    nuanceContrast: {
      compareWord: 'on the same page vs. agree on everything',
      literalTrap: {
        en: 'Being "on the same page" means you both understand the plan clearly—even if you still discuss small details!',
        ru: '«On the same page» — не про слепое согласие во всём, а про то, что обе стороны чётко поняли одни и те же правила и цель.',
        es: '«On the same page» no exige opinar igual en todo, sino tener clarísimo el mismo plan y objetivo.',
      },
      realUsage: {
        en: 'Natural meeting check-in: "Just to make sure we’re on the same page, let’s confirm the ferry time."',
        ru: 'Живая связка для диалога: «Just to be on the same page, are we meeting at five?»',
        es: 'Frase muy natural: «Just to make sure we are on the same page, we meet at five, right?»',
      },
      exampleA: 'Let’s review the rules quickly so the whole team is on the same page.',
      exampleB: 'After an hour of debate, both groups finally agreed on the budget.',
    },
    examples: [
      {
        sentence: 'Before starting the island scavenger hunt, check that both cats are on the same page.',
        iPlusOneFocus: 'be on the same page before [action]',
        contextLabel: { en: 'Co-op team sync', ru: 'Командная синхронизация', es: 'Coordinación en equipo' },
        translations: {
          ru: 'Перед стартом охоты за сокровищами на острове убедитесь, что оба кота одинаково поняли план.',
          es: 'Antes de empezar la búsqueda en la isla, comprueba que ambos gatos estén en la misma sintonía.',
        },
      },
      {
        sentence: 'Writing two short bullet points kept the studio and design team on the same page.',
        iPlusOneFocus: 'keep [team] on the same page',
        contextLabel: { en: 'Everyday teamwork', ru: 'Рабочая переписка', es: 'Trabajo en equipo' },
        translations: {
          ru: 'Два коротких пункта помогли студии и дизайнерам оставаться на одной странице.',
          es: 'Escribir dos puntos breves mantuvo al estudio y al equipo de diseño alineados.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Cat A 📖 p.12  +  Cat B 📖 p.12 = [On the same page 🤝]',
      caption: {
        en: 'Two readers point to the exact same open page together.',
        ru: 'Оба собеседника смотрят на одну и ту же страницу плана.',
        es: 'Dos lectores señalan exactamente la misma página abierta.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Startup Loft & Co-op', ru: 'Лофт и кооп-игры', es: 'Loft y cooperativo' },
        detail: 'Clear team alignment',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'a2', 'teamwork', 'speaking'],
  },
  {
    id: 'dict-burn-midnight-oil',
    word: 'burn the midnight oil',
    lemma: 'burn the midnight oil',
    phonetic: '/bɜːrn ðə ˈmɪdnaɪt ɔɪl/',
    partOfSpeech: 'idiom',
    cefr: 'B1',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'burn',
        'burn',
        'root',
        'burn',
        { en: 'keep a flame lit', ru: 'поддерживать огонь', es: 'mantener la llama' },
        { en: 'sustained quiet focus after dark', ru: 'сосредоточенная работа в тишине ночи', es: 'concentración sostenida de noche' }
      ),
      m(
        'midnight-oil',
        'the midnight oil',
        'particle',
        'oil',
        { en: 'late-night study lamp fuel', ru: 'масло ночной лампы', es: 'aceite de la lámpara nocturna' },
        { en: 'pre-electric reading lamps glowing at 12 AM', ru: 'свет лампы до глубокой ночи', es: 'lámpara de lectura hasta medianoche' }
      ),
    ],
    coreMeaning: 'To read, study, or craft something calmly late into the night after everyone else has turned in.',
    translations: {
      ru: 'засиживаться допоздна за работой или учёбой («жечь полуночное масло»)',
      es: 'quemarse las pestañas estudiando o trabajando hasta tarde',
    },
    etymologyHook: {
      en: 'Before electric bulbs, scholars poured lamp oil to keep reading past midnight—literally burning oil to finish one more chapter before dawn.',
      ru: 'До изобретения лампочек учёные подливали масло в настольную лампу, чтобы дочитать главу далеко за полночь.',
      es: 'Antes de la luz eléctrica, los estudiosos gastaban aceite de lámpara leyendo más allá de la medianoche.',
    },
    nuanceContrast: {
      compareWord: 'burn the midnight oil vs. burn out',
      literalTrap: {
        en: 'Very different vibes! "Burn the midnight oil" is proud or playful dedication on a project; "burn out" means total exhaustion.',
        ru: 'Не перепутайте с «burn out»! «Burn the midnight oil» — усердная ночная работа над важным делом, а «burn out» — выгорание без сил.',
        es: 'No lo confundas con «burn out»: «burn the midnight oil» expresa dedicación nocturna; «burn out» es agotamiento total.',
      },
      realUsage: {
        en: 'Always uses "the" ("burn THE midnight oil"). Works great in Starlight Observatory or exam prep stories.',
        ru: 'Всегда с артиклем «the» («burn THE midnight oil»). Отлично звучит в историях про подготовку и обсерваторию.',
        es: 'Lleva siempre «the» («burn THE midnight oil»). Ideal para relatos de estudio u observatorio.',
      },
      exampleA: 'Astronomers often burn the midnight oil charting faint constellations.',
      exampleB: 'Remember to rest early so you don’t burn out before finals.',
    },
    examples: [
      {
        sentence: 'The observatory cat burned the midnight oil sketching the new comet’s path.',
        iPlusOneFocus: 'burn the midnight oil + -ing',
        contextLabel: { en: 'Starlight Observatory', ru: 'Звёздная обсерватория', es: 'Observatorio Estelar' },
        translations: {
          ru: 'Кот из обсерватории засиделся за полночь, зарисовывая траекторию новой кометы.',
          es: 'El gato del observatorio trasnochó dibujando la órbita del nuevo cometa.',
        },
      },
      {
        sentence: 'Rather than burn the midnight oil on Friday, do ten calm flashcards each morning.',
        iPlusOneFocus: 'rather than burn the midnight oil',
        contextLabel: { en: 'Study balance B1', ru: 'Баланс учёбы B1', es: 'Hábito de estudio B1' },
        translations: {
          ru: 'Вместо того чтобы сидеть за учебником за полночь в пятницу, разбирайте десять карточек каждое утро.',
          es: 'En lugar de trasnochar el viernes, repasa diez tarjetas con calma cada mañana.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Midnight 🌙 + Brass Lamp 🪔 = [Warm Late Focus ✨]',
      caption: {
        en: 'Steady oil lamp glows gently beside open study notebooks.',
        ru: 'Тёплая лампа мягко светит над открытыми тетрадями в полночь.',
        es: 'Una lámpara cálida alumbra los cuadernos abiertos a medianoche.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Starlight Observatory', ru: 'Звёздная обсерватория', es: 'Observatorio Estelar' },
        detail: 'Late-night stargazing room',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'b1', 'study', 'phrasal-contrast'],
  },
  {
    id: 'dict-hit-the-nail',
    word: 'hit the nail on the head',
    lemma: 'hit the nail on the head',
    phonetic: '/hɪt ðə neɪl ɒn ðə hed/',
    partOfSpeech: 'idiom',
    cefr: 'B2',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'hit',
        'hit the nail',
        'root',
        'hit',
        { en: 'strike dead center', ru: 'ударить точно по шляпке', es: 'dar en el clavo' },
        { en: 'clean accurate strike', ru: 'точный удар без промаха', es: 'golpe exacto al primer intento' }
      ),
      m(
        'head',
        'on the head',
        'particle',
        'on',
        { en: 'right on the flat cap', ru: 'прямо в точку (в шляпку гвоздя)', es: 'justo en la cabeza' },
        { en: 'not bent sideways—100% accurate insight', ru: 'ни на миллиметр в сторону — точное попадание в суть', es: 'en el centro exacto de la verdad' }
      ),
    ],
    coreMeaning: 'To describe the exact cause of a problem or say something 100% spot-on with precision.',
    translations: {
      ru: 'попасть в самую точку, не в бровь, а в глаз («ударить прямо по шляпке гвоздя»)',
      es: 'dar en el clavo, acertar de lleno',
    },
    etymologyHook: {
      en: 'Carpenter’s precision: hit a nail crookedly and it bends sideways; strike it cleanly right on the flat head and it drives straight home.',
      ru: 'Мастерство плотника: ударишь криво — гвоздь согнётся, ударишь ровно по шляпке — он войдёт чисто и глубоко.',
      es: 'Precisión de carpintero: si golpeas de lado el clavo se dobla; si das justo en la cabeza, entra recto a la primera.',
    },
    nuanceContrast: {
      compareWord: 'hit the nail on the head vs. *hit the head',
      literalTrap: {
        en: 'Keep every piece intact ("hit THE nail on THE head")! Omitting "on the head" changes it to literal carpentry.',
        ru: 'Не теряйте концовку и артикли: строго «hit THE nail on THE head»!',
        es: 'Mantén la frase entera con ambos artículos: «hit THE nail on THE head».',
      },
      realUsage: {
        en: 'Best reply when a partner diagnoses a tricky point immediately: "You hit the nail on the head!"',
        ru: 'Идеальная похвала собеседнику за точный диагноз: «You hit the nail on the head!»',
        es: 'Elogio perfecto cuando alguien da con la clave: «You hit the nail on the head!»',
      },
      exampleA: 'Your comment about stress shifting on "export" hit the nail on the head.',
      exampleB: 'Your guess was close, though it missed the main cause by a little.',
    },
    examples: [
      {
        sentence: 'When she pointed out that prefixes steer direction, she hit the nail on the head.',
        iPlusOneFocus: 'hit the nail on the head',
        contextLabel: { en: 'Praise in discussion B2', ru: 'Похвала в дискуссии B2', es: 'Elogio en debate B2' },
        translations: {
          ru: 'Когда она отметила, что приставки задают направление, она попала в самую точку.',
          es: 'Cuando señaló que los prefijos marcan la dirección, dio en el clavo.',
        },
      },
      {
        sentence: 'That brief summary hits the nail on the head without wasting a single word.',
        iPlusOneFocus: 'hit the nail on the head without + -ing',
        contextLabel: { en: 'Editorial clarity', ru: 'Точность формулировки', es: 'Claridad editorial' },
        translations: {
          ru: 'Это краткое резюме бьёт точно в цель, не тратя ни одного лишнего слова.',
          es: 'Ese resumen da en el clavo sin desperdiciar ni una palabra.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Hammer 🔨 → [📍 Flat Nail Head] = Exact 100% Bullseye',
      caption: {
        en: 'Clean vertical strike drives straight into the core truth.',
        ru: 'Точный вертикальный удар попадает ровно в центр сути.',
        es: 'Un golpe limpio y recto acierta en el núcleo de la idea.',
      },
    },
    worldConnections: [
      {
        mode: 'lab',
        label: { en: 'Tinkerdeny Workshop', ru: 'Мастерская Tinkerdeny', es: 'Taller Tinkerdeny' },
        detail: 'Exact word mechanics',
        navTab: 'lab',
      },
    ],
    tags: ['idiom', 'b2', 'accuracy', 'conversation'],
  },
  {
    id: 'dict-cut-corners',
    word: 'cut corners',
    lemma: 'cut corners',
    phonetic: '/kʌt ˈkɔːrnərz/',
    partOfSpeech: 'idiom',
    cefr: 'C1',
    register: 'idiomatic',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'cut',
        'cut',
        'root',
        'cut',
        { en: 'slice off / skip', ru: 'срезать, пропустить', es: 'recortar, atajar' },
        { en: 'shaving off careful turns', ru: 'срез обязательных этапов ради скорости', es: 'saltarse pasos por prisa' }
      ),
      m(
        'corners',
        'corners',
        'particle',
        'corner',
        { en: 'full square turns of the track', ru: 'аккуратные углы маршрута', es: 'esquinas completas del camino' },
        { en: 'essential safety or craft steps', ru: 'важные детали качества или безопасности', es: 'pasos esenciales de calidad' }
      ),
    ],
    coreMeaning: 'To do something cheaply or hurriedly by skipping important steps, usually hurting quality or safety.',
    translations: {
      ru: 'срезать углы, халтурить ради экономии времени или средств',
      es: 'tomar atajos baratos, escatimar en calidad o pasos clave',
    },
    etymologyHook: {
      en: 'Horse-drawn carriages rushing a sharp turn literally cut across the curb corner—saving two seconds while risking a broken wheel.',
      ru: 'Кучера на каретах в спешке срезали поворот прямо по тротуару — экономили пару секунд, рискуя сломать колесо.',
      es: 'Los carruajes que apuraban una esquina recortaban por el borde: ahorraban segundos a costa de romper la rueda.',
    },
    nuanceContrast: {
      compareWord: 'cut corners vs. take a shortcut',
      literalTrap: {
        en: '"Take a shortcut" can be clever and smart; "cut corners" is almost ALWAYS negative—it implies careless, risky corner-cutting!',
        ru: 'Разница оценки! «Take a shortcut» бывает умным коротким путём, а «cut corners» почти всегда осуждает спешку в ущерб качеству.',
        es: '¡Gran diferencia de matiz! «Take a shortcut» puede ser ingenioso; «cut corners» casi siempre critica bajar la calidad por ir deprisa.',
      },
      realUsage: {
        en: 'Strong C1 critique in Glass Boardroom & Midnight Press: "We refuse to cut corners on safety checks."',
        ru: 'Выразительно для дебатов C1: «Never cut corners on verification».',
        es: 'Muy expresivo en C1: «We refuse to cut corners on verification».',
      },
      exampleA: 'Cutting corners on the pier railings risked every sailor’s safety.',
      exampleB: 'Taking a shortcut through the botanical garden saved ten minutes.',
    },
    examples: [
      {
        sentence: 'If builders cut corners on foundation checks, cracks surface before the first storm.',
        iPlusOneFocus: 'cut corners on [noun]',
        contextLabel: { en: 'Glass Boardroom C1', ru: 'Переговорная C1', es: 'Sala de juntas C1' },
        translations: {
          ru: 'Если строители экономят на проверке фундамента, трещины вылезают ещё до первого шторма.',
          es: 'Si los constructores recortan en revisar los cimientos, las grietas salen antes de la primera tormenta.',
        },
      },
      {
        sentence: 'Honest craftspeople simplify steps cleanly without cutting corners on durability.',
        iPlusOneFocus: 'without cutting corners on + noun',
        contextLabel: { en: 'Ethics & craft', ru: 'Этика мастерства', es: 'Ética y oficio' },
        translations: {
          ru: 'Честные мастера упрощают работу чисто, не жертвуя прочностью.',
          es: 'Los buenos artesanos simplifican el proceso sin escatimar en durabilidad.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Full Track ⌜ → Diagonal Shortcut ⚡ = [⚠️ Risky Corner-Cut]',
      caption: {
        en: 'Diagonal dash skips the sturdy corner stone to rush ahead.',
        ru: 'Рывок по диагонали пропускает опорный угол ради спешки.',
        es: 'El trazo diagonal se salta la esquina firme por pura prisa.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Glass Boardroom C1', ru: 'Переговорная терраса', es: 'Terraza ejecutiva' },
        detail: 'Standards vs. shortcuts',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'c1', 'ethics', 'boardroom'],
  },
  {
    id: 'dict-devils-advocate',
    word: 'play devil’s advocate',
    lemma: 'play devil’s advocate',
    phonetic: '/pleɪ ˈdevəlz ˈædvəkət/',
    partOfSpeech: 'idiom',
    cefr: 'C2',
    register: 'formal',
    isIdiom: true,
    familyId: 'idioms-atlas',
    morphemes: [
      m(
        'play',
        'play',
        'root',
        'play',
        { en: 'step into a role briefly', ru: 'временно сыграть роль', es: 'asumir un papel temporal' },
        { en: 'testing an idea from the opposite chair', ru: 'проверить идею с противоположного кресла', es: 'poner a prueba desde el otro bando' }
      ),
      m(
        'advocate',
        'devil’s advocate',
        'particle',
        'advocate',
        { en: 'appointed challenger', ru: 'оппонент ради проверки тезиса', es: 'abogado defensor de la postura opuesta' },
        { en: 'raises tough objections so weak flaws get fixed early', ru: 'поднимает жёсткие возражения, чтобы укрепить идею', es: 'plantea objeciones para fortalecer la idea' }
      ),
    ],
    coreMeaning: 'To intentionally argue against an idea you might even agree with—just to stress-test its logic and uncover hidden flaws.',
    translations: {
      ru: 'выступить «адвокатом дьявола» — намеренно возразить ради проверки аргумента',
      es: 'hacer de abogado del diablo — objetar a propósito para probar una idea',
    },
    etymologyHook: {
      en: 'Dating from 1587: before canonizing someone, an official "advocatus diaboli" was hired specifically to hunt for counterarguments and test every claim.',
      ru: 'С 1587 года в спорах назначали «advocatus diaboli» — человека, чья обязанность была искать слабые места, чтобы итоговое решение оказалось безупречным.',
      es: 'Desde 1587 existía el «advocatus diaboli», encargado oficial de buscar objeciones para garantizar que ningún fallo pasara inadvertido.',
    },
    nuanceContrast: {
      compareWord: 'play devil’s advocate vs. be contrarian',
      literalTrap: {
        en: 'Always preface calmly ("To play devil’s advocate for a second..."). Being "contrarian" means arguing just to annoy; playing devil’s advocate helps the whole team think sharper!',
        ru: 'Всегда предупреждайте мягко: «Let me play devil’s advocate for a moment». Ваша цель — не поспорить назло («contrarian»), а усилить общую идею!',
        es: 'Anúncialo con cortesía: «To play devil’s advocate for a moment...». No es llevar la contraria por capricho, sino reforzar el argumento.',
      },
      realUsage: {
        en: 'Notice the verb is "PLAY devil’s advocate" (with apostrophe-s, no "the" before devil’s!).',
        ru: 'Глагол строго «PLAY devil’s advocate» (без артикля «the» перед «devil’s»!).',
        es: 'Verbo fijo «PLAY devil’s advocate» (sin «the» delante de «devil’s»).',
      },
      exampleA: 'Just to play devil’s advocate: what happens if the ferry timetable slips by an hour?',
      exampleB: 'He rejected every proposal out of sheer contrarian habit.',
    },
    examples: [
      {
        sentence: 'To play devil’s advocate for a moment, wouldn’t stricter rules slow down spontaneous dialogue?',
        iPlusOneFocus: 'To play devil’s advocate for a moment, [question]',
        contextLabel: { en: 'Velvet Debate C2', ru: 'Амфитеатр дебатов C2', es: 'Anfiteatro C2' },
        translations: {
          ru: 'Если на секунду выступить адвокатом дьявола: разве более жёсткие правила не замедлят живой диалог?',
          es: 'Por hacer de abogado del diablo un momento, ¿no frenarían unas normas más estrictas el diálogo espontáneo?',
        },
      },
      {
        sentence: 'Good editors often play devil’s advocate to expose equivocal phrasing before publication.',
        iPlusOneFocus: 'play devil’s advocate to expose + [flaw]',
        contextLabel: { en: 'Midnight Press C2', ru: 'Редакционный салон C2', es: 'Salón de prensa C2' },
        translations: {
          ru: 'Хорошие редакторы нередко играют роль адвоката дьявола, чтобы выявить двусмысленные фразы до публикации.',
          es: 'Los buenos editores suelen hacer de abogado del diablo para detectar ambigüedades antes de publicar.',
        },
      },
    ],
    visualCue: {
      motif: 'idiom-spark',
      formula: 'Idea 💡 ← [⚖️ Stress-Test Objection] = Stronger Final Proof',
      caption: {
        en: 'Deliberate counter-pressure tests the arch before launch.',
        ru: 'Намеренное контрдавление проверяет прочность арки до запуска.',
        es: 'Una objeción deliberada pone a prueba el arco antes del estreno.',
      },
    },
    worldConnections: [
      {
        mode: 'multiplayer',
        label: { en: 'Velvet Debate Amphitheater', ru: 'Амфитеатр дебатов', es: 'Anfiteatro de debate' },
        detail: 'C2 counterarguments & steel-manning',
        navTab: 'multiplayer',
      },
    ],
    tags: ['idiom', 'c2', 'debate', 'steel-manning', 'formal'],
  },
];

export const DICTIONARY_ENTRIES: DictionaryEntry[] = [
  ...BASE_DICTIONARY_ENTRIES.map((entry) =>
    entry.posShifts && entry.posShifts.length > 0
      ? entry
      : { ...entry, posShifts: BASE_POS_SHIFTS_PATCH[entry.id] ?? [{ word: entry.lemma, partOfSpeech: entry.partOfSpeech, meaning: entry.coreMeaning }] }
  ),
  ...DICTIONARY_ENTRIES_WAVE2_A,
  ...DICTIONARY_ENTRIES_WAVE2_B,
  ...DICTIONARY_ENTRIES_WAVE2_C,
  ...DICTIONARY_ENTRIES_WAVE2_D,
];


