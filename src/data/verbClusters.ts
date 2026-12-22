import type { VerbClusterSpec } from '../types/semanticAtlas.ts';
import { VERB_CLUSTERS_WAVE2 } from './verbClustersWave2.ts';

export const VERB_CLUSTERS: readonly VerbClusterSpec[] = [
  {
    id: 'sight',
    domain: 'visual',
    title: {
      en: 'Visual Attention: See / Look at / Watch',
      ru: 'Зрительное внимание: See / Look at / Watch',
      es: 'Atención visual: See / Look at / Watch',
    },
    summary: {
      en: 'Contrasts passive peripheral contact, intentional head-aimed focus, and prolonged continuous tracking in the screening room.',
      ru: 'Противопоставляет случайный периферийный контакт, осознанное наведение взгляда и длительное непрерывное слежение в кинозале.',
      es: 'Contrasta el contacto periférico pasivo, el enfoque intencional y el seguimiento continuo en la sala de proyección.',
    },
    lessonIds: ['see-watch', 'see-watch-notice-stare'],
    tags: ['perception', 'vision', 'cinema', 'attention'],
    nodes: [
      {
        id: 'sight-see',
        verb: 'see',
        cefr: 'A1',
        phase: 'peripheral',
        durationSec: 4.2,
        axes: {
          distance: 0.55,
          duration: 0.12,
          intention: 0.08,
          effort: 0.05,
          signalSource: 0.15,
        },
        caption: {
          en: 'Light enters the eyes effortlessly while walking forward.',
          ru: 'Свет сам попадает в глаза без усилия, пока кот идёт вперёд.',
          es: 'La luz llega a los ojos sin esfuerzo mientras el gato camina.',
        },
        physicalCue: {
          en: 'Steady forward stride, relaxed whiskers, neutral lids, bird soft in periphery.',
          ru: 'Ровный шаг вперёд, расслабленные усы, спокойные веки, птица мягко на периферии.',
          es: 'Paso constante, bigotes relajados, párpados neutros y ave suave en la periferia.',
        },
        exampleEn: 'As the cat walked down the street, he saw a sparrow on the awning.',
        sightBeatId: 'see',
        directive: {
          camera: {
            movement: 'drift',
            fovDeltaDeg: 0,
            rackFocus: 0.0,
          },
          optics: {
            aspectRatio: '2.39:1',
            subjectSoftness: 0.65,
            bgBlur: 0.0,
            zoom: 1.0,
          },
          hallLighting: {
            roomDimFactor: 0.0,
            maskTighten: 0.0,
            beamIntensity: 1.0,
            accentHex: '#059669',
          },
          sound: {
            bed: 'Soft street ambience and distant cafe chatter',
            triggerCue: 'Brief subtle ear-flick brush',
            attenuationDb: 0,
          },
          cognitiveMarker: {
            phase: 'peripheral',
            markerKind: 'glint',
            label: '"see" — accidental, instant',
          },
        },
      },
      {
        id: 'sight-look-at',
        verb: 'look at',
        cefr: 'A1',
        phase: 'directed',
        durationSec: 3.8,
        axes: {
          distance: 0.45,
          duration: 0.38,
          intention: 0.88,
          effort: 0.52,
          signalSource: 0.78,
        },
        caption: {
          en: 'The cat halts, pivots its head, and aims focus at a chosen target.',
          ru: 'Кот останавливается, поворачивает голову и осознанно наводит фокус на цель.',
          es: 'El gato se detiene, gira la cabeza y dirige el enfoque hacia el objetivo.',
        },
        physicalCue: {
          en: 'Abrupt halt with slight crouch, whiskers fan forward, wide eyes snap to the awning.',
          ru: 'Резкая остановка с лёгким приседом, усы вперёд, широко раскрытые глаза на птице.',
          es: 'Parada brusca, bigotes hacia adelante y ojos abiertos fijos en el toldo.',
        },
        exampleEn: 'He stopped suddenly and looked at the sparrow perched above the door.',
        sightBeatId: 'look-at',
        directive: {
          camera: {
            movement: 'halt-snap',
            fovDeltaDeg: -4,
            rackFocus: 0.72,
          },
          optics: {
            aspectRatio: '2.39:1',
            subjectSoftness: 0.0,
            bgBlur: 0.58,
            zoom: 1.072,
          },
          hallLighting: {
            roomDimFactor: 0.05,
            maskTighten: 0.25,
            beamIntensity: 1.34,
            accentHex: '#059669',
          },
          sound: {
            bed: 'Street ambience slightly recessed',
            triggerCue: 'Crisp single sparrow chirp on lock',
            attenuationDb: -4,
          },
          cognitiveMarker: {
            phase: 'directed',
            markerKind: 'reticle',
            label: '"look at" — aimed, intentional',
          },
        },
      },
      {
        id: 'sight-watch',
        verb: 'watch',
        cefr: 'A1',
        phase: 'sustained',
        durationSec: 7.0,
        axes: {
          distance: 0.5,
          duration: 0.96,
          intention: 0.92,
          effort: 0.72,
          signalSource: 0.82,
        },
        caption: {
          en: 'Ongoing, unblinking concentration tracking every move over time.',
          ru: 'Длительная концентрация без моргания, отслеживающая каждое движение во времени.',
          es: 'Concentración continua y sin parpadear que sigue cada movimiento en el tiempo.',
        },
        physicalCue: {
          en: 'Still body, smooth head arc, dilated pupils, faint quiver at whisker tips.',
          ru: 'Неподвижное тело, плавная дуга головы, расширенные зрачки, лёгкая дрожь кончиков усов.',
          es: 'Cuerpo inmóvil, giro suave de cabeza, pupilas dilatadas y leve temblor en los bigotes.',
        },
        exampleEn: 'The cat stayed completely still and watched the sparrow hop to the lamppost.',
        sightBeatId: 'watch',
        directive: {
          camera: {
            movement: 'locked-pan',
            fovDeltaDeg: -6,
            rackFocus: 0.85,
          },
          optics: {
            aspectRatio: '2.39:1',
            subjectSoftness: 0.0,
            bgBlur: 0.68,
            zoom: 1.078,
          },
          hallLighting: {
            roomDimFactor: 0.15,
            maskTighten: 0.55,
            beamIntensity: 1.38,
            accentHex: '#059669',
          },
          sound: {
            bed: 'Low warm purr pulse with muted distant traffic',
            triggerCue: 'Soft wing flutter synced to pursuit arc',
            attenuationDb: -9,
          },
          cognitiveMarker: {
            phase: 'sustained',
            markerKind: 'time-bar',
            label: '"watch" — continuous over time',
          },
        },
      },
    ],
  },
  {
    id: 'hearing',
    domain: 'auditory',
    title: {
      en: 'Auditory Attention: Hear / Listen / Eavesdrop',
      ru: 'Слуховое внимание: Hear / Listen / Eavesdrop',
      es: 'Atención auditiva: Hear / Listen / Eavesdrop',
    },
    summary: {
      en: 'Maps sound reception from accidental noise reaching the ears to deliberate listening and covert overhearing.',
      ru: 'Показывает путь от случайного звука, долетевшего до ушей, к намеренному слушанию и скрытому подслушиванию.',
      es: 'Recorre la recepción sonora desde el ruido accidental hasta la escucha intencional y secreta.',
    },
    lessonIds: ['hear-listen', 'listen-to-vs-hear-about', 'hear-overhear-eavesdrop'],
    tags: ['perception', 'hearing', 'attention', 'stealth'],
    nodes: [
      {
        id: 'hearing-hear',
        verb: 'hear',
        cefr: 'A1',
        phase: 'peripheral',
        durationSec: 4.0,
        axes: {
          distance: 0.72,
          duration: 0.18,
          intention: 0.06,
          effort: 0.05,
          signalSource: 0.1,
        },
        caption: {
          en: 'Sound waves arrive on their own without trying to tune in.',
          ru: 'Звуковая волна приходит сама собой, без попытки прислушаться.',
          es: 'Las ondas sonoras llegan solas sin intentar prestar atención.',
        },
        physicalCue: {
          en: 'Neutral posture, brief unilateral ear swivel toward off-screen bell.',
          ru: 'Спокойная поза, короткий поворот одного уха в сторону закадрового колокольчика.',
          es: 'Postura neutra y breve giro de una oreja hacia una campana fuera de plano.',
        },
        exampleEn: 'From the sunny balcony, I could hear a bell ringing down the alley.',
        directive: {
          camera: {
            movement: 'drift',
            fovDeltaDeg: 0,
            rackFocus: 0.1,
          },
          optics: {
            aspectRatio: '2.35:1',
            subjectSoftness: 0.52,
            bgBlur: 0.12,
            zoom: 1.0,
          },
          hallLighting: {
            roomDimFactor: 0.02,
            maskTighten: 0.05,
            beamIntensity: 0.96,
            accentHex: '#0369a1',
          },
          sound: {
            bed: 'Open courtyard air and diffuse street murmur',
            triggerCue: 'Single soft off-axis chime',
            attenuationDb: -2,
          },
          cognitiveMarker: {
            phase: 'peripheral',
            markerKind: 'glint',
            label: '"hear" — passive reception',
          },
        },
      },
      {
        id: 'hearing-listen',
        verb: 'listen',
        cefr: 'A1',
        phase: 'directed',
        durationSec: 4.8,
        axes: {
          distance: 0.48,
          duration: 0.68,
          intention: 0.92,
          effort: 0.6,
          signalSource: 0.85,
        },
        caption: {
          en: 'Active mental tuning toward a chosen voice, rhythm, or melody.',
          ru: 'Осознанная настройка внимания на выбранный голос, ритм или мелодию.',
          es: 'Sintonía activa y voluntaria hacia una voz, ritmo o melodía elegida.',
        },
        physicalCue: {
          en: 'Both ears cupped cleanly forward, chin slightly tilted, breath slowed.',
          ru: 'Оба уха направлены строго вперёд, подбородок слегка наклонен, дыхание замедлено.',
          es: 'Ambas orejas orientadas al frente, mentón ligeramente inclinado y respiración calma.',
        },
        exampleEn: 'Sit quietly by the window and listen to the pianist practicing upstairs.',
        directive: {
          camera: {
            movement: 'halt-snap',
            fovDeltaDeg: -3,
            rackFocus: 0.64,
          },
          optics: {
            aspectRatio: '2.35:1',
            subjectSoftness: 0.12,
            bgBlur: 0.46,
            zoom: 1.055,
          },
          hallLighting: {
            roomDimFactor: 0.1,
            maskTighten: 0.3,
            beamIntensity: 1.18,
            accentHex: '#0369a1',
          },
          sound: {
            bed: 'Background hiss filtered down; target voice centered',
            triggerCue: 'Warm acoustic motif brought forward',
            attenuationDb: -6,
          },
          cognitiveMarker: {
            phase: 'directed',
            markerKind: 'reticle',
            label: '"listen" — intentional tuning',
          },
        },
      },
      {
        id: 'hearing-eavesdrop',
        verb: 'eavesdrop',
        cefr: 'B2',
        phase: 'sustained',
        durationSec: 6.2,
        axes: {
          distance: 0.28,
          duration: 0.88,
          intention: 0.98,
          effort: 0.92,
          signalSource: 0.9,
        },
        caption: {
          en: 'Secretly holding attention close to a private conversation behind cover.',
          ru: 'Скрытное удержание внимания рядом с чужим разговором из-за укрытия.',
          es: 'Escucha sostenida y oculta cerca de una conversación privada tras una pared.',
        },
        physicalCue: {
          en: 'Crouched low against doorway edge, ears angled backward/sideways, motionless tail.',
          ru: 'Низкая присевшая поза у кромки двери, уши развёрнуты вбок, хвост неподвижен.',
          es: 'Agachado junto al umbral, orejas ladeadas hacia la puerta y cola inmóvil.',
        },
        exampleEn: 'He lingered behind the curtain to eavesdrop on their whispered plans.',
        directive: {
          camera: {
            movement: 'locked-pan',
            fovDeltaDeg: -5,
            rackFocus: 0.82,
          },
          optics: {
            aspectRatio: '2.35:1',
            subjectSoftness: 0.05,
            bgBlur: 0.72,
            zoom: 1.08,
          },
          hallLighting: {
            roomDimFactor: 0.22,
            maskTighten: 0.65,
            beamIntensity: 0.92,
            accentHex: '#0369a1',
          },
          sound: {
            bed: 'Hushed room tone with tight bandpass on whispered dialogue',
            triggerCue: 'Creaking floorboard micro-cue suppressed',
            attenuationDb: -12,
          },
          cognitiveMarker: {
            phase: 'sustained',
            markerKind: 'time-bar',
            label: '"eavesdrop" — covert, sustained',
          },
        },
      },
    ],
  },
  {
    id: 'movement',
    domain: 'locomotion',
    title: {
      en: 'Locomotion Intent: Walk / Pace / Sneak',
      ru: 'Характер движения: Walk / Pace / Sneak',
      es: 'Intención de movimiento: Walk / Pace / Sneak',
    },
    summary: {
      en: 'Distinguishes neutral forward travel, repetitive anxious looping, and deliberate low-profile stealth.',
      ru: 'Разделяет нейтральный шаг вперёд, тревожное хождение кругами и осознанное скрытное передвижение.',
      es: 'Distingue el paso neutro, el caminar repetitivo por inquietud y el sigilo deliberado.',
    },
    lessonIds: [
      'position-and-movement',
      'go-come-direction',
      'wake-up-get-up',
      'quick-vs-fast-vs-early',
      'by-car-vs-on-foot',
      'b1-set-off-up-out',
      'b2-wonder-vs-wander',
      'b2-lie-vs-lay',
    ],
    tags: ['locomotion', 'manner', 'stealth', 'body-language'],
    nodes: [
      {
        id: 'movement-walk',
        verb: 'walk',
        cefr: 'A1',
        phase: 'peripheral',
        durationSec: 4.5,
        axes: {
          distance: 0.65,
          duration: 0.5,
          intention: 0.45,
          effort: 0.22,
          signalSource: 0.55,
        },
        caption: {
          en: 'Regular, unhurried steps moving naturally from one spot to another.',
          ru: 'Обычный размеренный шаг без спешки и скрытого напряжения.',
          es: 'Pasos regulares y tranquilos para ir de un lugar a otro sin prisa.',
        },
        physicalCue: {
          en: 'Even stride cadence, relaxed shoulders, balanced tail swing.',
          ru: 'Ровный ритм шагов, свободные плечи, спокойное покачивание хвоста.',
          es: 'Cadencia pareja, hombros relajados y balanceo natural de la cola.',
        },
        exampleEn: 'Every morning the cat walks calmly along the sunlit garden wall.',
        directive: {
          camera: {
            movement: 'drift',
            fovDeltaDeg: 0,
            rackFocus: 0.2,
          },
          optics: {
            aspectRatio: '2.35:1',
            subjectSoftness: 0.2,
            bgBlur: 0.15,
            zoom: 1.0,
          },
          hallLighting: {
            roomDimFactor: 0.02,
            maskTighten: 0.05,
            beamIntensity: 1.0,
            accentHex: '#b45309',
          },
          sound: {
            bed: 'Steady daylight outdoor breeze',
            triggerCue: 'Soft even paw taps on stone',
            attenuationDb: 0,
          },
          cognitiveMarker: {
            phase: 'peripheral',
            markerKind: 'glint',
            label: '"walk" — neutral baseline gait',
          },
        },
      },
      {
        id: 'movement-pace',
        verb: 'pace',
        cefr: 'B2',
        phase: 'directed',
        durationSec: 5.0,
        axes: {
          distance: 0.25,
          duration: 0.82,
          intention: 0.72,
          effort: 0.64,
          signalSource: 0.92,
        },
        caption: {
          en: 'Restless back-and-forth steps within a tight space while thinking or waiting.',
          ru: 'Напряжённые шаги туда-обратно в узком пространстве во время ожидания или раздумий.',
          es: 'Pasos inquietos de un lado a otro en un espacio corto mientras se piensa o espera.',
        },
        physicalCue: {
          en: 'Sharp turns at both edges, quicker tempo, twitching tail tip.',
          ru: 'Резкие развороты у границ отрезка, ускоренный темп, подёргивающийся кончик хвоста.',
          es: 'Giros secos en los extremos, ritmo más rápido y punta de cola agitada.',
        },
        exampleEn: 'He paced nervously across the narrow porch waiting for the door to open.',
        directive: {
          camera: {
            movement: 'locked-pan',
            fovDeltaDeg: -2,
            rackFocus: 0.45,
          },
          optics: {
            aspectRatio: '2.35:1',
            subjectSoftness: 0.08,
            bgBlur: 0.38,
            zoom: 1.045,
          },
          hallLighting: {
            roomDimFactor: 0.09,
            maskTighten: 0.32,
            beamIntensity: 1.2,
            accentHex: '#b45309',
          },
          sound: {
            bed: 'Tight interior echo framing footsteps',
            triggerCue: 'Rhythmic back-and-forth step loop',
            attenuationDb: -4,
          },
          cognitiveMarker: {
            phase: 'directed',
            markerKind: 'time-bar',
            label: '"pace" — repetitive loop, tense',
          },
        },
      },
      {
        id: 'movement-sneak',
        verb: 'sneak',
        cefr: 'B1',
        phase: 'sustained',
        durationSec: 5.8,
        axes: {
          distance: 0.35,
          duration: 0.78,
          intention: 0.98,
          effort: 0.95,
          signalSource: 0.96,
        },
        caption: {
          en: 'Low, silent, deliberate motion aimed at crossing unseen and unheard.',
          ru: 'Низкое, бесшумное и расчётливое движение с целью пройти незамеченным.',
          es: 'Movimiento bajo, silencioso y calculado para cruzar sin ser visto ni oído.',
        },
        physicalCue: {
          en: 'Belly close to floor, slow deliberate paw placement, flattened silhouette.',
          ru: 'Живот почти у пола, медленная точная постановка лап, прижатый силуэт.',
          es: 'Cuerpo pegado al suelo, pisadas lentas y precisas con silueta baja.',
        },
        exampleEn: 'The cat sneaked past the sleepy dog without making a single sound.',
        directive: {
          camera: {
            movement: 'halt-snap',
            fovDeltaDeg: -5,
            rackFocus: 0.76,
          },
          optics: {
            aspectRatio: '2.35:1',
            subjectSoftness: 0.0,
            bgBlur: 0.64,
            zoom: 1.08,
          },
          hallLighting: {
            roomDimFactor: 0.2,
            maskTighten: 0.6,
            beamIntensity: 0.88,
            accentHex: '#b45309',
          },
          sound: {
            bed: 'Deep hush with floor noise gated out',
            triggerCue: 'Single whispered paw slide',
            attenuationDb: -11,
          },
          cognitiveMarker: {
            phase: 'sustained',
            markerKind: 'reticle',
            label: '"sneak" — high effort, stealth',
          },
        },
      },
    ],
  },
  ...VERB_CLUSTERS_WAVE2,
] as const;

export function getVerbClusterById(id: string): VerbClusterSpec | undefined {
  const clean = id.trim().toLowerCase();
  if (!clean) return undefined;
  return VERB_CLUSTERS.find((cluster) => cluster.id.toLowerCase() === clean);
}

export function getVerbClusterByLessonId(lessonId: string): VerbClusterSpec | undefined {
  const clean = lessonId.trim().toLowerCase();
  if (!clean) return undefined;
  return VERB_CLUSTERS.find((cluster) =>
    cluster.lessonIds.some((id) => id.toLowerCase() === clean)
  );
}
