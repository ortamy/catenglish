import type {
  SpeakingClubLevelFilter,
  SpeakingClubThemeId,
} from '../types/multiplayer.ts';
import type { UiLocale } from './types.ts';

export interface LocalizedMeowhubRoomMeta {
  title: string;
  topicTitle: string;
  subtitle: string;
  description: string;
  envLabel: string;
}

export interface LocalizedCoHostMeta {
  roleLabel: string;
  stanceLabel: string;
}

const LEVEL_FILTER_LABELS: Record<
  SpeakingClubLevelFilter,
  Record<UiLocale, string>
> = {
  all: {
    en: 'All Levels',
    ru: 'Все уровни',
    es: 'Todos',
  },
  A1: {
    en: 'Kids / A1',
    ru: 'Дети / A1',
    es: 'Niños / A1',
  },
  A2: {
    en: 'A2',
    ru: 'A2',
    es: 'A2',
  },
  B1: {
    en: 'B1',
    ru: 'B1',
    es: 'B1',
  },
  B2: {
    en: 'B2',
    ru: 'B2',
    es: 'B2',
  },
  C1: {
    en: 'C1',
    ru: 'C1',
    es: 'C1',
  },
  C2: {
    en: 'C2',
    ru: 'C2',
    es: 'C2',
  },
};

export const MEOWHUB_ROOM_LOCALIZED_META: Record<
  SpeakingClubThemeId,
  Record<UiLocale, LocalizedMeowhubRoomMeta>
> = {
  'cozy-real-estate-lounge': {
    en: {
      title: 'Cozy Real Estate Lounge',
      topicTitle: 'Housing & Renting',
      subtitle: 'Own vs. rent, house vs. housing, neighborhoods & dream homes',
      description:
        'Settle beside the architectural scale-home model and blueprint wall to compare cozy apartments, suburbs, and dream rooms.',
      envLabel: 'Model Home Plinth & Emerald Sofa Lounge',
    },
    ru: {
      title: 'Уютная гостиная недвижимости',
      topicTitle: 'Жильё и аренда',
      subtitle: 'Покупка и аренда, house и housing, районы и дом мечты',
      description:
        'Устраивайтесь у макета дома и стены с чертежами, чтобы сравнить уютные квартиры, пригороды и комнаты мечты.',
      envLabel: 'Макет дома и изумрудная гостиная',
    },
    es: {
      title: 'Salón Inmobiliario Acogedor',
      topicTitle: 'Vivienda y alquiler',
      subtitle: 'Comprar o alquilar, house vs. housing, barrios y hogar ideal',
      description:
        'Siéntate junto a la maqueta arquitectónica y los planos para comparar apartamentos, suburbios y tu habitación ideal.',
      envLabel: 'Maqueta de casa y sofás esmeralda',
    },
  },
  'starlight-observatory': {
    en: {
      title: 'Starlight Observatory',
      topicTitle: 'Future, Tech & Dreams',
      subtitle: 'AI, space exploration & personal milestones',
      description:
        'Gaze under a twinkling night dome beside a brass telescope and star globe to share bold predictions and future goals.',
      envLabel: 'Star Dome, Brass Telescope & Starlight Parapet',
    },
    ru: {
      title: 'Звёздная обсерватория',
      topicTitle: 'Будущее, технологии и мечты',
      subtitle: 'ИИ, освоение космоса и личные цели',
      description:
        'Под мерцающим куполом у латунного телескопа и звёздного глобуса делитесь смелыми прогнозами и планами на будущее.',
      envLabel: 'Звёздный купол, телескоп и ночной парапет',
    },
    es: {
      title: 'Observatorio Estelar',
      topicTitle: 'Futuro, tecnología y sueños',
      subtitle: 'IA, exploración espacial y metas personales',
      description:
        'Contempla la cúpula nocturna junto al telescopio de latón y el globo celeste para compartir predicciones y objetivos.',
      envLabel: 'Cúpula estelar y telescopio de latón',
    },
  },
  'cozy-cat-cafe': {
    en: {
      title: 'Cozy Cat Café',
      topicTitle: 'Food, Habits & Daily Routine',
      subtitle: 'Cafés, simple cooking & your ideal weekend',
      description:
        'Gather on a warm wooden patio with striped café awnings, steaming mugs, and pastry displays for relaxed everyday English.',
      envLabel: 'Striped Espresso Counter & Steaming Tea Patio',
    },
    ru: {
      title: 'Уютное котокафе',
      topicTitle: 'Еда, привычки и распорядок дня',
      subtitle: 'Кофейни, простая готовка и идеальные выходные',
      description:
        'Собирайтесь на тёплой деревянной террасе под полосатым навесом с горячими кружками и выпечкой для лёгкого живого английского.',
      envLabel: 'Эспрессо-стойка и чайная терраса',
    },
    es: {
      title: 'Cafetería Felina Acogedora',
      topicTitle: 'Comida, hábitos y rutina diaria',
      subtitle: 'Cafés, cocina sencilla y tu fin de semana ideal',
      description:
        'Reúnete en la terraza de madera bajo el toldo a rayas, tazas humeantes y vitrina dulce para practicar inglés cotidiano.',
      envLabel: 'Barra de espresso y patio de té',
    },
  },
  'sunset-departure-gate': {
    en: {
      title: 'Sunset Departure Gate',
      topicTitle: 'Travel & Culture',
      subtitle: 'Flights, itineraries, local food & living abroad',
      description:
        'Wait at a glowing twilight boarding gate with a split-flap departure sign and rolling suitcases while swapping travel stories.',
      envLabel: 'Departure Split-Flap Gate & Sunset Tarmac',
    },
    ru: {
      title: 'Закатный гейт вылета',
      topicTitle: 'Путешествия и культура',
      subtitle: 'Перелёты, маршруты, местная кухня и жизнь за границей',
      description:
        'Устраивайтесь у сумеречного выхода на посадку рядом с табло рейсов и чемоданами, чтобы делиться историями поездок.',
      envLabel: 'Табло вылетов и закатная посадка',
    },
    es: {
      title: 'Puerta de Embarque al Atardecer',
      topicTitle: 'Viajes y cultura',
      subtitle: 'Vuelos, itinerarios, cocina local y vivir fuera',
      description:
        'Espera junto al tablero de salidas y las maletas al atardecer para intercambiar anécdotas y consejos de viaje.',
      envLabel: 'Tablero de salidas y pista al ocaso',
    },
  },
  'midnight-jazz-rooftop': {
    en: {
      title: 'Midnight Jazz Rooftop',
      topicTitle: 'Movies, Music & Games',
      subtitle: 'Stories, soundtracks, characters & favorite worlds',
      description:
        'Hang out under warm bistro string lights beside a brass sax stage and neon lounge tables to talk films, music, and games.',
      envLabel: 'String-Lit Jazz Stage & Rooftop Bistro Deck',
    },
    ru: {
      title: 'Полуночный джаз на крыше',
      topicTitle: 'Кино, музыка и игры',
      subtitle: 'Сюжеты, саундтреки, персонажи и любимые миры',
      description:
        'Отдыхайте под тёплыми гирляндами у джазовой сцены с саксофоном и неоновых столиков, обсуждая фильмы, музыку и игры.',
      envLabel: 'Джазовая сцена с гирляндами на крыше',
    },
    es: {
      title: 'Azotea de Jazz a Medianoche',
      topicTitle: 'Cine, música y juegos',
      subtitle: 'Historias, bandas sonoras, personajes y mundos favoritos',
      description:
        'Relájate bajo guirnaldas cálidas junto al escenario de saxofón y mesas de neón para hablar de cine, música y juegos.',
      envLabel: 'Escenario de jazz con guirnaldas',
    },
  },
  'emerald-botanical-deck': {
    en: {
      title: 'Emerald Botanical Deck',
      topicTitle: 'Health, Stress & Balance',
      subtitle: 'Habits, calm energy & smart recharging',
      description:
        'Breathe easy on a sunlit timber conservatory deck filled with lush monstera planters, a soothing water basin, and garden pergola.',
      envLabel: 'Sunlit Conservatory Pergola & Koi Water Basin',
    },
    ru: {
      title: 'Изумрудная оранжерея',
      topicTitle: 'Здоровье, стресс и баланс',
      subtitle: 'Привычки, спокойная энергия и восстановление сил',
      description:
        'Отдохните на солнечной террасе зимнего сада среди пышных монстер, водной чаши и деревянной перголы.',
      envLabel: 'Солнечная оранжерея и водный сад',
    },
    es: {
      title: 'Terraza Botánica Esmeralda',
      topicTitle: 'Salud, estrés y equilibrio',
      subtitle: 'Hábitos, energía tranquila y recarga inteligente',
      description:
        'Respira calma en una terraza soleada entre monsteras, un estanque sereno y una pérgola de madera.',
      envLabel: 'Pérgola soleada y estanque botánico',
    },
  },
  'lantern-night-market': {
    en: {
      title: 'Lantern Night Market',
      topicTitle: 'Money, Shopping & Value',
      subtitle: 'Budgets, smart bargains & online vs. local shops',
      description:
        'Stroll between glowing red-gold lantern arches and wooden market stalls to debate smart budgets, local crafts, and real value.',
      envLabel: 'Glowing Lantern Arch & Craft Market Stalls',
    },
    ru: {
      title: 'Ночной рынок фонарей',
      topicTitle: 'Деньги, покупки и ценность',
      subtitle: 'Бюджет, выгодные находки и местные лавки vs онлайн',
      description:
        'Прогуляйтесь среди красно-золотых арок с фонарями и ремесленных прилавков, обсуждая бюджет, качество и покупки.',
      envLabel: 'Арка с фонарями и ремесленные лавки',
    },
    es: {
      title: 'Mercado Nocturno de Faroles',
      topicTitle: 'Dinero, compras y valor',
      subtitle: 'Presupuestos, gangas y comercio local vs. en línea',
      description:
        'Pasea entre arcos de faroles dorados y puestos artesanales para debatir sobre presupuesto, calidad y valor real.',
      envLabel: 'Arco de faroles y puestos artesanales',
    },
  },
  'startup-loft': {
    en: {
      title: 'Startup Loft',
      topicTitle: 'Work, Skills & Side Projects',
      subtitle: 'Remote work, learning sprints & building products',
      description:
        'Collaborate around a glass sticky-note whiteboard and standing desk loft to practice workplace English, launches, and feedback.',
      envLabel: 'Sticky-Note Whiteboard & Co-Working Huddle Loft',
    },
    ru: {
      title: 'Стартап-лофт',
      topicTitle: 'Работа, навыки и пет-проекты',
      subtitle: 'Удалёнка, учебные спринты и запуск продуктов',
      description:
        'Собирайтесь у стеклянной доски со стикерами и рабочего стола в лофте, чтобы обсуждать проекты, запуски и обратную связь.',
      envLabel: 'Стеклянная доска и коворкинг-лофт',
    },
    es: {
      title: 'Loft de Startups',
      topicTitle: 'Trabajo, habilidades y proyectos',
      subtitle: 'Trabajo remoto, sprints y creación de productos',
      description:
        'Colabora junto a la pizarra de cristal con notas adhesivas para practicar inglés laboral, lanzamientos y feedback.',
      envLabel: 'Pizarra de cristal y loft de trabajo',
    },
  },
  'midnight-press-salon': {
    en: {
      title: 'Midnight Press & Editorial Salon',
      topicTitle: 'Media, Framing & Persuasion',
      subtitle: 'Headline framing, subtext, editorial nuance & spin',
      description:
        'Step beside a warm oak-and-brass printing press under amber banker lamps to dissect how framing, tone, and subtext sway public opinion.',
      envLabel: 'Ink & Oak Pressroom with Proof Sheets & Banker Lamps',
    },
    ru: {
      title: 'Полуночный салон прессы и редактуры',
      topicTitle: 'Медиа, подача и убеждение',
      subtitle: 'Заголовки, подтекст, редакционные нюансы и риторика',
      description:
        'У дубового печатного станка под янтарными лампами разбирайте, как подача, тон и подтекст формируют общественное мнение.',
      envLabel: 'Редакция у печатного станка и гранки',
    },
    es: {
      title: 'Salón de Prensa y Edición',
      topicTitle: 'Medios, enfoque y persuasión',
      subtitle: 'Titulares, subtexto, matices editoriales y sesgo',
      description:
        'Junto a la prensa de roble y latón bajo lámparas ámbar, analiza cómo el enfoque, el tono y el subtexto moldean opiniones.',
      envLabel: 'Imprenta de roble, galeradas y lámparas',
    },
  },
  'velvet-debate-amphitheater': {
    en: {
      title: 'Velvet Debate Amphitheater',
      topicTitle: 'Ethics, Trade-Offs & Argumentation',
      subtitle: 'Dilemmas, steelmanning, hedging & structured rebuttals',
      description:
        'Take the floor inside a brass-and-burgundy tiered mini-amphitheater to weigh moral dilemmas, concede strong counterpoints, and sharpen rebuttals.',
      envLabel: 'Tiered Velvet Debate Hall, Brass Lectern & Sand Hourglass',
    },
    ru: {
      title: 'Бархатный амфитеатр дебатов',
      topicTitle: 'Этика, компромиссы и аргументация',
      subtitle: 'Дилеммы, уступки сильным доводам и точные возражения',
      description:
        'Выходите к кафедре бордового мини-амфитеатра с песочными часами, чтобы взвешивать этические дилеммы и оттачивать аргументы.',
      envLabel: 'Зал дебатов, кафедра и песочные часы',
    },
    es: {
      title: 'Anfiteatro de Debate Terciopelo',
      topicTitle: 'Ética, dilemas y argumentación',
      subtitle: 'Concesiones tácticas, matización y réplicas sólidas',
      description:
        'Toma la palabra en el hemiciclo burdeos con atril de latón y reloj de arena para debatir dilemas éticos y refutar con precisión.',
      envLabel: 'Hemiciclo de debate y reloj de arena',
    },
  },
  'sunken-archive-vault': {
    en: {
      title: 'Sunken Archive & Rare Folio Vault',
      topicTitle: 'Idioms, Etymology & Subtext',
      subtitle: 'Word origins, dry understatement, register & literary allusion',
      description:
        'Explore towering mahogany folio stacks lit by emerald glass banker lamps, illuminated manuscripts, and rolling ladders to unpack English wit and origins.',
      envLabel: 'Mahogany Folio Vault, Rolling Ladder & Illuminated Manuscript',
    },
    ru: {
      title: 'Зал редких фолиантов и архива',
      topicTitle: 'Идиомы, этимология и подтекст',
      subtitle: 'Происхождение слов, тонкая ирония, регистр и аллюзии',
      description:
        'Среди стеллажей красного дерева, зелёных библиотечных ламп и редких манускриптов изучайте корни слов, идиомы и тонкое остроумие.',
      envLabel: 'Архив фолиантов и манускрипт на пюпитре',
    },
    es: {
      title: 'Archivo de Folios Raros',
      topicTitle: 'Modismos, etimología y subtexto',
      subtitle: 'Origen de palabras, ironía sutil, registro y alusión',
      description:
        'Explora estanterías de caoba iluminadas por lámparas esmeralda y manuscritos antiguos para descifrar modismos e ironía inglesa.',
      envLabel: 'Bóveda de caoba y manuscrito iluminado',
    },
  },
  'glass-boardroom-terrace': {
    en: {
      title: 'Glass Boardroom & Deal Terrace',
      topicTitle: 'Negotiations, Strategy & Diplomacy',
      subtitle: 'Tactful pushback, leverage, concessions & lasting consensus',
      description:
        'Meet beside a sunlit walnut conference table and glass strategy board overlooking the skyline to practice executive diplomacy and win-win dealmaking.',
      envLabel: 'Walnut Deal Table, Strategy Glass Board & Skyline Terrace',
    },
    ru: {
      title: 'Стеклянная переговорная на террасе',
      topicTitle: 'Переговоры, стратегия и дипломатия',
      subtitle: 'Тактичный отказ, рычаги влияния, уступки и консенсус',
      description:
        'За ореховым столом переговоров у стеклянной доски с видом на город практикуйте деловую дипломатию и поиск взаимовыгодных решений.',
      envLabel: 'Переговорный стол и панорамная терраса',
    },
    es: {
      title: 'Sala Acristalada y Terraza de Acuerdos',
      topicTitle: 'Negociación, estrategia y diplomacia',
      subtitle: 'Objeciones con tacto, margen, cesiones y consenso',
      description:
        'Reúnete junto a la mesa de nogal y la pizarra estratégica frente al horizonte urbano para practicar diplomacia y acuerdos sólidos.',
      envLabel: 'Mesa de nogal y terraza panorámica',
    },
  },
  'vintage-vinyl-booth': {
    en: {
      title: 'Vintage Vinyl & Radio Booth',
      topicTitle: 'Storytelling, Tone & Pop Culture',
      subtitle: 'Retro records, radio voice, nostalgia & memorable stories',
      description:
        'Spin glowing vinyl turntables beside an analog broadcast mic and record crates to share favorite songs, movie moments, and nostalgic stories.',
      envLabel: 'Analog Radio Console, Spinning Turntables & Record Crates',
    },
    ru: {
      title: 'Винтажная виниловая радиорубка',
      topicTitle: 'Истории, интонация и поп-культура',
      subtitle: 'Ретро-пластинки, радиоэфир, ностальгия и яркие сюжеты',
      description:
        'Крутите тёплый винил у аналогового микрофона и ящиков с пластинками, делясь любимыми песнями, сценами из кино и воспоминаниями.',
      envLabel: 'Радиопульт, винил и ящики с пластинками',
    },
    es: {
      title: 'Cabina de Vinilos y Radio Vintage',
      topicTitle: 'Relatos, tono y cultura pop',
      subtitle: 'Discos retro, locución, nostalgia e historias memorables',
      description:
        'Gira los platos de vinilo junto al micrófono analógico y cajas de discos para compartir canciones, escenas y recuerdos.',
      envLabel: 'Consola de radio, tocadiscos y vinilos',
    },
  },
  'harbor-ferry-deck': {
    en: {
      title: 'Harbor Night Ferry Deck',
      topicTitle: 'Cross-Cultural Journeys & Decisions',
      subtitle: 'Turning points, harbor crossings, curiosity & wise choices',
      description:
        'Stand beside a brass ship helm and lantern-lit teak ferry deck beneath a sweeping lighthouse beam to trade stories of crossroads and bold decisions.',
      envLabel: 'Teak Ferry Deck, Brass Helm & Sweeping Harbor Lighthouse',
    },
    ru: {
      title: 'Палуба ночного парома в гавани',
      topicTitle: 'Межкультурные поездки и решения',
      subtitle: 'Поворотные моменты, переправы, любознательность и выбор пути',
      description:
        'Встаньте у латунного штурвала на тиковой палубе под лучом маяка, чтобы обсуждать жизненные развилки и смелые решения.',
      envLabel: 'Тиковая палуба, штурвал и луч маяка',
    },
    es: {
      title: 'Cubierta del Ferry Nocturno',
      topicTitle: 'Viajes culturales y decisiones',
      subtitle: 'Puntos de inflexión, travesías y elecciones valientes',
      description:
        'Sitúate junto al timón de latón en la cubierta iluminada por faroles bajo el haz del faro para compartir relatos y decisiones.',
      envLabel: 'Cubierta de teca, timón y faro marino',
    },
  },
};

export const MEOWHUB_COHOST_LOCALIZED_COPY: Record<
  string,
  Record<UiLocale, LocalizedCoHostMeta>
> = {
  'ai-hazel': {
    en: { roleLabel: 'City Renter', stanceLabel: 'Loves flexible renting downtown' },
    ru: { roleLabel: 'Арендатор в центре', stanceLabel: 'Ценит гибкую аренду в городе' },
    es: { roleLabel: 'Inquilina urbana', stanceLabel: 'Prefiere alquilar con flexibilidad en el centro' },
  },
  'ai-barnaby': {
    en: { roleLabel: 'Suburb Planner', stanceLabel: 'Prefers owning a quiet house with a garden' },
    ru: { roleLabel: 'Любитель пригорода', stanceLabel: 'Мечтает о собственном тихом доме с садом' },
    es: { roleLabel: 'Amante residencial', stanceLabel: 'Prefiere una casa tranquila con jardín' },
  },
  'ai-nova': {
    en: { roleLabel: 'Space Optimist', stanceLabel: 'Thrilled by orbit, AI, and bold tech leaps' },
    ru: { roleLabel: 'Космический оптимист', stanceLabel: 'Вдохновляется орбитой, ИИ и смелыми технологиями' },
    es: { roleLabel: 'Optimista espacial', stanceLabel: 'Entusiasmada con la órbita, la IA y los avances' },
  },
  'ai-orion': {
    en: { roleLabel: 'Mindful Futurist', stanceLabel: 'Asks how tech serves calm human connection' },
    ru: { roleLabel: 'Вдумчивый футуролог', stanceLabel: 'Ищет, как технологии берегут живое общение' },
    es: { roleLabel: 'Futurista consciente', stanceLabel: 'Cuida cómo la tecnología sirve a las personas' },
  },
  'ai-mochi': {
    en: { roleLabel: 'Early Barista', stanceLabel: 'Loves crisp morning routines & fresh tea' },
    ru: { roleLabel: 'Ранняя бариста', stanceLabel: 'Обожает бодрое утро и свежий чай' },
    es: { roleLabel: 'Barista madrugadora', stanceLabel: 'Ama las mañanas ordenadas y el té fresco' },
  },
  'ai-latte': {
    en: { roleLabel: 'Weekend Sleeper', stanceLabel: 'Loves slow cozy mornings & late brunch' },
    ru: { roleLabel: 'Соня выходного дня', stanceLabel: 'Ценит уютное неспешное утро и поздний бранч' },
    es: { roleLabel: 'Dormilón de finde', stanceLabel: 'Disfruta mañanas lentas y brunch tranquilo' },
  },
  'ai-milo-cap': {
    en: { roleLabel: 'Checklist Pro', stanceLabel: 'Never travels without a color-coded itinerary' },
    ru: { roleLabel: 'Мастер чек-листов', stanceLabel: 'Не летает без чёткого маршрута' },
    es: { roleLabel: 'Rey del itinerario', stanceLabel: 'Siempre viaja con plan organizado' },
  },
  'ai-sora': {
    en: { roleLabel: 'Free Wanderer', stanceLabel: 'Packs one light bag and asks locals for tips' },
    ru: { roleLabel: 'Вольная странница', stanceLabel: 'Берёт лёгкий рюкзак и спрашивает советы у местных' },
    es: { roleLabel: 'Viajera libre', stanceLabel: 'Lleva equipaje ligero y pide consejos locales' },
  },
  'ai-biscuit': {
    en: { roleLabel: 'Story Buff', stanceLabel: 'Judges everything by clever plot and character' },
    ru: { roleLabel: 'Знаток сюжетов', stanceLabel: 'Оценивает истории по характерам и диалогам' },
    es: { roleLabel: 'Fan de historias', stanceLabel: 'Valora ante todo la trama y los personajes' },
  },
  'ai-cleo': {
    en: { roleLabel: 'Rhythm Maker', stanceLabel: 'Follows rhythm, groove, and atmosphere first' },
    ru: { roleLabel: 'Хранитель ритма', stanceLabel: 'Ставит грув, ритм и атмосферу на первое место' },
    es: { roleLabel: 'Creadora de ritmo', stanceLabel: 'Sigue primero el ritmo, el groove y el ambiente' },
  },
  'ai-willow': {
    en: { roleLabel: 'Zen Gardener', stanceLabel: 'Finds balance in quiet leaves, breath, and calm' },
    ru: { roleLabel: 'Дзен-садовник', stanceLabel: 'Находит баланс в тишине, дыхании и листьях' },
    es: { roleLabel: 'Jardinera zen', stanceLabel: 'Encuentra equilibrio en hojas, calma y respiro' },
  },
  'ai-dash': {
    en: { roleLabel: 'Active Mover', stanceLabel: 'Recharges energy with brisk stretches and runs' },
    ru: { roleLabel: 'Энергичный атлет', stanceLabel: 'Восстанавливает силы бодрой разминкой и движением' },
    es: { roleLabel: 'Atleta activo', stanceLabel: 'Recarga energía con estiramientos y caminatas' },
  },
  'ai-penny': {
    en: { roleLabel: 'Budget Hawk', stanceLabel: 'Loves smart comparisons and clever bargains' },
    ru: { roleLabel: 'Мастер экономии', stanceLabel: 'Любит умные сравнения и выгодные находки' },
    es: { roleLabel: 'Estratega de ahorro', stanceLabel: 'Compara precios y caza buenas ofertas' },
  },
  'ai-kuro': {
    en: { roleLabel: 'Craft Supporter', stanceLabel: 'Invests in durable local work and real value' },
    ru: { roleLabel: 'Ценитель ремесла', stanceLabel: 'Выбирает долговечную ручную работу и качество' },
    es: { roleLabel: 'Apoyo artesanal', stanceLabel: 'Invierte en calidad duradera y oficio local' },
  },
  'ai-ada': {
    en: { roleLabel: 'Rapid Shipper', stanceLabel: 'Ships tiny prototypes early and adapts fast' },
    ru: { roleLabel: 'Быстрый запускатель', stanceLabel: 'Выпускает ранние прототипы и гибко учится на откликах' },
    es: { roleLabel: 'Lanzadora ágil', stanceLabel: 'Publica prototipos pronto y se adapta rápido' },
  },
  'ai-julian': {
    en: { roleLabel: 'Systems Strategist', stanceLabel: 'Protects clarity, craft, and sustainable deadlines' },
    ru: { roleLabel: 'Системный стратег', stanceLabel: 'Бережёт ясность, качество и спокойные дедлайны' },
    es: { roleLabel: 'Estratega de sistemas', stanceLabel: 'Cuida la claridad, el oficio y plazos sanos' },
  },
  'ai-clive': {
    en: { roleLabel: 'Chief Editor', stanceLabel: 'Prioritizes factual rigor, restraint, and verifiable context' },
    ru: { roleLabel: 'Главный редактор', stanceLabel: 'Требует точности фактов, сдержанности и проверяемого контекста' },
    es: { roleLabel: 'Editor jefe', stanceLabel: 'Prioriza rigor fáctico, mesura y contexto verificable' },
  },
  'ai-nadia': {
    en: { roleLabel: 'Op-Ed Columnist', stanceLabel: 'Studies emotional resonance, metaphor, and reader subtext' },
    ru: { roleLabel: 'Колумнистка мнений', stanceLabel: 'Разбирает эмоциональный отклик, метафоры и подтекст' },
    es: { roleLabel: 'Columnista de opinión', stanceLabel: 'Analiza resonancia emocional, metáforas y subtexto' },
  },
  'ai-soren': {
    en: { roleLabel: 'Principled Ethicist', stanceLabel: 'Defends universal duties and non-negotiable rights' },
    ru: { roleLabel: 'Принципиальный этик', stanceLabel: 'Отстаивает базовые принципы и незыблемые права' },
    es: { roleLabel: 'Eticista de principios', stanceLabel: 'Defiende deberes universales y derechos firmes' },
  },
  'ai-tessa': {
    en: { roleLabel: 'Pragmatic Strategist', stanceLabel: 'Tests measurable outcomes and real-world trade-offs' },
    ru: { roleLabel: 'Прагматичный стратег', stanceLabel: 'Проверяет измеримый эффект и реальные компромиссы' },
    es: { roleLabel: 'Estratega pragmática', stanceLabel: 'Evalúa resultados medibles y compromisos reales' },
  },
  'ai-alistair': {
    en: { roleLabel: 'Etymology Keeper', stanceLabel: 'Traces living expressions back to ancient roots and craft' },
    ru: { roleLabel: 'Хранитель этимологии', stanceLabel: 'Возводит живые выражения к их старинным корням' },
    es: { roleLabel: 'Guardián etimológico', stanceLabel: 'Rastrea expresiones vivas hasta sus raíces antiguas' },
  },
  'ai-beatrice': {
    en: { roleLabel: 'Idiom Sleuth', stanceLabel: 'Listens for modern register shifts, irony, and street wit' },
    ru: { roleLabel: 'Сыщица идиом', stanceLabel: 'Улавливает смену регистра, иронию и живое остроумие' },
    es: { roleLabel: 'Sabuesa de modismos', stanceLabel: 'Detecta cambios de registro, ironía y chispa verbal' },
  },
  'ai-claire': {
    en: { roleLabel: 'Lead Diplomat', stanceLabel: 'Protects relationships, tactful phrasing, and durable consensus' },
    ru: { roleLabel: 'Ведущий дипломат', stanceLabel: 'Бережёт отношения, тактичные формулировки и прочный консенсус' },
    es: { roleLabel: 'Diplomática principal', stanceLabel: 'Cuida vínculos, tacto verbal y consenso duradero' },
  },
  'ai-victor': {
    en: { roleLabel: 'Deal Strategist', stanceLabel: 'Sharpens clear boundaries, alternatives, and measurable terms' },
    ru: { roleLabel: 'Стратег сделок', stanceLabel: 'Оттачивает чёткие границы, альтернативы и измеримые условия' },
    es: { roleLabel: 'Estratega de acuerdos', stanceLabel: 'Define límites claros, alternativas y términos medibles' },
  },
  'ai-mimi': {
    en: { roleLabel: 'Radio Host', stanceLabel: 'Loves warm storytelling and upbeat on-air energy' },
    ru: { roleLabel: 'Радиоведущая', stanceLabel: 'Обожает тёплые истории и бодрую энергию эфира' },
    es: { roleLabel: 'Locutora de radio', stanceLabel: 'Ama contar historias cálidas con energía en vivo' },
  },
  'ai-otis': {
    en: { roleLabel: 'Crate Digger', stanceLabel: 'Admires classic vinyl craft, warm analog sound, and liner notes' },
    ru: { roleLabel: 'Охотник за винилом', stanceLabel: 'Ценит тёплый аналоговый звук и истории на обложках' },
    es: { roleLabel: 'Coleccionista de vinilos', stanceLabel: 'Admira el sonido analógico y las historias de portada' },
  },
  'ai-pip': {
    en: { roleLabel: 'Ferry Navigator', stanceLabel: 'Welcomes bold horizons and learning by sailing out' },
    ru: { roleLabel: 'Штурман парома', stanceLabel: 'Смело встречает новые горизонты и учится в пути' },
    es: { roleLabel: 'Navegante del ferry', stanceLabel: 'Abraza nuevos horizontes y aprende al zarpar' },
  },
  'ai-marina': {
    en: { roleLabel: 'Deck Chronicler', stanceLabel: 'Values quiet reflection, weather checks, and thoughtful turns' },
    ru: { roleLabel: 'Летописец палубы', stanceLabel: 'Ценит спокойное наблюдение, сверку с погодой и взвешенный курс' },
    es: { roleLabel: 'Cronista de cubierta', stanceLabel: 'Valora observar el clima y tomar decisiones serenas' },
  },
};

const KEYWORD_GLOSSES: Record<string, { ru: string; es: string }> = {
  own: { ru: 'владеть', es: 'poseer' },
  rent: { ru: 'арендовать', es: 'alquilar' },
  house: { ru: 'дом', es: 'casa' },
  housing: { ru: 'жильё', es: 'vivienda' },
  suburbs: { ru: 'пригород', es: 'suburbios' },
  deposit: { ru: 'залог', es: 'depósito' },
  forecast: { ru: 'прогноз', es: 'pronóstico' },
  orbit: { ru: 'орбита', es: 'órbita' },
  innovation: { ru: 'инновация', es: 'innovación' },
  ambition: { ru: 'амбиция', es: 'ambición' },
  curious: { ru: 'любознательный', es: 'curioso' },
  milestone: { ru: 'веха', es: 'hito' },
  routine: { ru: 'распорядок', es: 'rutina' },
  mug: { ru: 'кружка', es: 'taza' },
  habit: { ru: 'привычка', es: 'hábito' },
  weekend: { ru: 'выходные', es: 'fin de semana' },
  relax: { ru: 'расслабиться', es: 'relajarse' },
  cozy: { ru: 'уютный', es: 'acogedor' },
  boarding: { ru: 'посадка', es: 'embarque' },
  itinerary: { ru: 'маршрут', es: 'itinerario' },
  abroad: { ru: 'за границей', es: 'en el extranjero' },
  luggage: { ru: 'багаж', es: 'equipaje' },
  local: { ru: 'местный', es: 'local' },
  discover: { ru: 'открывать', es: 'descubrir' },
  soundtrack: { ru: 'саундтрек', es: 'banda sonora' },
  plot: { ru: 'сюжет', es: 'trama' },
  rhythm: { ru: 'ритм', es: 'ritmo' },
  scene: { ru: 'сцена', es: 'escena' },
  character: { ru: 'персонаж', es: 'personaje' },
  genre: { ru: 'жанр', es: 'género' },
  balance: { ru: 'баланс', es: 'equilibrio' },
  recharge: { ru: 'восстановить силы', es: 'recargarse' },
  calm: { ru: 'спокойный', es: 'calma' },
  focus: { ru: 'фокус', es: 'enfoque' },
  stretch: { ru: 'размяться', es: 'estirarse' },
  recover: { ru: 'восстанавливаться', es: 'recuperarse' },
  budget: { ru: 'бюджет', es: 'presupuesto' },
  bargain: { ru: 'выгодная покупка', es: 'ganga' },
  spend: { ru: 'тратить', es: 'gastar' },
  worth: { ru: 'стоящий', es: 'valioso' },
  compare: { ru: 'сравнивать', es: 'comparar' },
  value: { ru: 'ценность', es: 'valor' },
  remote: { ru: 'удалённо', es: 'remoto' },
  prototype: { ru: 'прототип', es: 'prototipo' },
  deadline: { ru: 'дедлайн', es: 'plazo' },
  launch: { ru: 'запуск', es: 'lanzamiento' },
  feedback: { ru: 'обратная связь', es: 'comentarios' },
  adapt: { ru: 'адаптироваться', es: 'adaptarse' },
  framing: { ru: 'подача (фрейминг)', es: 'enfoque' },
  subtext: { ru: 'подтекст', es: 'subtexto' },
  persuade: { ru: 'убеждать', es: 'persuadir' },
  editorial: { ru: 'редакционный', es: 'editorial' },
  nuance: { ru: 'нюанс', es: 'matiz' },
  spin: { ru: 'предвзятая подача', es: 'sesgo' },
  dilemma: { ru: 'дилемма', es: 'dilema' },
  concession: { ru: 'уступка', es: 'concesión' },
  tradeoff: { ru: 'компромисс', es: 'contrapartida' },
  rebuttal: { ru: 'возражение', es: 'réplica' },
  hedging: { ru: 'смягчение речи', es: 'matización' },
  ethics: { ru: 'этика', es: 'ética' },
  idiom: { ru: 'идиома', es: 'modismo' },
  etymology: { ru: 'этимология', es: 'etimología' },
  irony: { ru: 'ирония', es: 'ironía' },
  register: { ru: 'регистр речи', es: 'registro' },
  understatement: { ru: 'сдержанный намёк', es: 'atenuación' },
  allusion: { ru: 'аллюзия', es: 'alusión' },
  negotiate: { ru: 'вести переговоры', es: 'negociar' },
  diplomacy: { ru: 'дипломатия', es: 'diplomacia' },
  tactful: { ru: 'тактичный', es: 'con tacto' },
  leverage: { ru: 'рычаг влияния', es: 'ventaja' },
  consensus: { ru: 'консенсус', es: 'consenso' },
  compromise: { ru: 'компромисс', es: 'acuerdo mutuo' },
  vinyl: { ru: 'винил', es: 'vinilo' },
  broadcast: { ru: 'радиоэфир', es: 'transmisión' },
  encore: { ru: 'на бис', es: 'bis' },
  nostalgia: { ru: 'ностальгия', es: 'nostalgia' },
  melody: { ru: 'мелодия', es: 'melodía' },
  audience: { ru: 'аудитория', es: 'audiencia' },
  harbor: { ru: 'гавань', es: 'puerto' },
  horizon: { ru: 'горизонт', es: 'horizonte' },
  ferry: { ru: 'паром', es: 'ferry' },
  crossroads: { ru: 'перепутье', es: 'encrucijada' },
  lantern: { ru: 'фонарь', es: 'farol' },
  decision: { ru: 'решение', es: 'decisión' },
};

export function getLocalizedLevelFilterLabel(
  filterId: SpeakingClubLevelFilter,
  locale: UiLocale | string
): string {
  const safeLocale: UiLocale = locale === 'ru' || locale === 'es' ? locale : 'en';
  return LEVEL_FILTER_LABELS[filterId]?.[safeLocale] ?? LEVEL_FILTER_LABELS[filterId].en;
}

export function getLocalizedRoomMetadata(
  themeId: SpeakingClubThemeId,
  locale: UiLocale | string
): LocalizedMeowhubRoomMeta {
  const safeLocale: UiLocale = locale === 'ru' || locale === 'es' ? locale : 'en';
  const entry = MEOWHUB_ROOM_LOCALIZED_META[themeId];
  return entry?.[safeLocale] ?? entry?.en;
}

export function getLocalizedCoHostCopy(
  hostId: string,
  locale: UiLocale | string
): LocalizedCoHostMeta | null {
  const safeLocale: UiLocale = locale === 'ru' || locale === 'es' ? locale : 'en';
  const entry = MEOWHUB_COHOST_LOCALIZED_COPY[hostId];
  return entry ? (entry[safeLocale] ?? entry.en) : null;
}

export function getLocalizedKeywordGloss(
  keyword: string,
  locale: UiLocale | string
): string | null {
  if (locale !== 'ru' && locale !== 'es') return null;
  const entry = KEYWORD_GLOSSES[keyword.toLowerCase()];
  return entry ? entry[locale] : null;
}
