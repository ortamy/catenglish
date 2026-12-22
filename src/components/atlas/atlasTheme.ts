import type { UiLocale, ScaffoldingMode } from '../../i18n/types.ts';
import {
  MEOWSCREENY_HALL_PALETTES,
  type MeowscreenyHallPalette,
} from '../../engine/meowscreenyHallEngine.ts';
import type { LocalizedCopy } from '../../types/dictionary.ts';
import type {
  AttentionPhase,
  VerbAxisId,
  VerbClusterDomain,
} from '../../types/semanticAtlas.ts';

export interface DomainThemeSpec {
  domain: VerbClusterDomain;
  stroke: string;
  fillSoft: string;
  chipBg: string;
  activeBtnClass: string;
  accentTextClass: string;
  badgeTextClass: string;
  shapeName: 'beam' | 'wave' | 'vector';
  hallPalette: MeowscreenyHallPalette;
}

/**
 * Domain visual coding aligned with MOTIF_ACCENTS in DictionaryVisualCue.tsx
 * and screening hall palettes from MEOWSCREENY_HALL_PALETTES:
 * visual -> emerald / lens beam, auditory -> sky / sound wave, locomotion -> amber / step vector.
 */
export const ATLAS_DOMAIN_THEMES: Record<VerbClusterDomain, DomainThemeSpec> = {
  visual: {
    domain: 'visual',
    stroke: '#059669',
    fillSoft: '#d1fae5',
    chipBg: 'bg-emerald-50/70 dark:bg-emerald-950/35',
    activeBtnClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
    badgeTextClass: 'text-emerald-800 dark:text-emerald-200',
    shapeName: 'beam',
    hallPalette: MEOWSCREENY_HALL_PALETTES['whiskers-corner-bookshop'],
  },
  auditory: {
    domain: 'auditory',
    stroke: '#0369a1',
    fillSoft: '#e0f2fe',
    chipBg: 'bg-sky-50/70 dark:bg-sky-950/35',
    activeBtnClass:
      'bg-sky-700 text-white border-sky-700 dark:bg-sky-600 dark:border-sky-500',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
    badgeTextClass: 'text-sky-800 dark:text-sky-200',
    shapeName: 'wave',
    hallPalette: MEOWSCREENY_HALL_PALETTES['tiny-box-lab'],
  },
  locomotion: {
    domain: 'locomotion',
    stroke: '#b45309',
    fillSoft: '#fef3c7',
    chipBg: 'bg-amber-50/70 dark:bg-amber-950/35',
    activeBtnClass:
      'bg-amber-700 text-white border-amber-700 dark:bg-amber-600 dark:border-amber-500',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    badgeTextClass: 'text-amber-800 dark:text-amber-200',
    shapeName: 'vector',
    hallPalette: MEOWSCREENY_HALL_PALETTES['missing-fish-mystery'],
  },
};

export const ATLAS_AXIS_ORDER: readonly VerbAxisId[] = [
  'distance',
  'duration',
  'intention',
  'effort',
  'signalSource',
] as const;

export const ATLAS_AXIS_LABELS: Record<VerbAxisId, LocalizedCopy> = {
  distance: { en: 'Distance', ru: 'Дистанция', es: 'Distancia' },
  duration: { en: 'Duration', ru: 'Длит.', es: 'Duración' },
  intention: { en: 'Intent', ru: 'Намер.', es: 'Intención' },
  effort: { en: 'Effort', ru: 'Усилие', es: 'Esfuerzo' },
  signalSource: { en: 'Source', ru: 'Источник', es: 'Origen' },
};

export const ATLAS_CLUSTER_SHORT_LABELS: Record<string, LocalizedCopy> = {
  sight: { en: 'Sight', ru: 'Зрение', es: 'Vista' },
  hearing: { en: 'Hearing', ru: 'Слух', es: 'Oído' },
  movement: { en: 'Motion', ru: 'Движение', es: 'Paso' },
};

export const ATLAS_DOMAIN_LABELS: Record<VerbClusterDomain, LocalizedCopy> = {
  visual: { en: 'Visual · Beam', ru: 'Зрение · Луч', es: 'Visual · Haz' },
  auditory: { en: 'Auditory · Wave', ru: 'Слух · Волна', es: 'Auditivo · Onda' },
  locomotion: { en: 'Motion · Vector', ru: 'Шаг · Вектор', es: 'Paso · Vector' },
};

export const ATLAS_PHASE_LABELS: Record<AttentionPhase, LocalizedCopy> = {
  peripheral: { en: 'Peripheral', ru: 'Периферия', es: 'Periférica' },
  directed: { en: 'Directed', ru: 'Направлено', es: 'Dirigida' },
  sustained: { en: 'Sustained', ru: 'Удержание', es: 'Sostenida' },
};

export const ATLAS_UI_COPY = {
  title: {
    en: 'Verb Cluster Atlas',
    ru: 'Атлас глагольных кластеров',
    es: 'Atlas de verbos',
  },
  subtitle: {
    en: 'Compare attention axes and preview 2.35:1 / 2.39:1 screening cues.',
    ru: 'Сравните оси внимания и предпросмотр сцен 2.35:1 / 2.39:1.',
    es: 'Compara ejes de atención y previsualiza encuadres 2.35:1 / 2.39:1.',
  },
  englishOnlyNote: {
    en: 'English-only mode active: UI copy locked to English.',
    ru: 'English-only mode active: UI copy locked to English.',
    es: 'English-only mode active: UI copy locked to English.',
  },
  radarTitle: {
    en: 'Semantic Axes',
    ru: 'Семантические оси',
    es: 'Ejes semánticos',
  },
  previewTitle: {
    en: 'Screening Frame',
    ru: 'Кадр кинозала',
    es: 'Encuadre de sala',
  },
  controlsTitle: {
    en: 'Scene Controls',
    ru: 'Параметры сцены',
    es: 'Controles',
  },
  exampleHeading: {
    en: 'Example (EN)',
    ru: 'Пример (EN)',
    es: 'Ejemplo (EN)',
  },
  physicalCueHeading: {
    en: 'Body Cue',
    ru: 'Физический сигнал',
    es: 'Señal física',
  },
  soundHeading: {
    en: 'Sound Bed',
    ru: 'Звуковой слой',
    es: 'Sonido',
  },
  aspectLabel: {
    en: 'Aspect',
    ru: 'Формат',
    es: 'Formato',
  },
  roomDimLabel: {
    en: 'Room Dim',
    ru: 'Затемнение',
    es: 'Oscuridad',
  },
  rackFocusLabel: {
    en: 'Rack Focus',
    ru: 'Фокус',
    es: 'Enfoque',
  },
  durationLabel: {
    en: 'Duration',
    ru: 'Длительность',
    es: 'Duración',
  },
  peripheryLabel: {
    en: 'Periphery',
    ru: 'Периферия',
    es: 'Periferia',
  },
  focusVectorLabel: {
    en: 'Focus Vector',
    ru: 'Вектор фокуса',
    es: 'Vector foco',
  },
  maskLabel: {
    en: 'Mask',
    ru: 'Маска',
    es: 'Máscara',
  },
  holdLabel: {
    en: 'Hold',
    ru: 'Удержание',
    es: 'Retención',
  },
  importHint: {
    en: 'Paste ScenePresetExportV1 JSON to validate and apply.',
    ru: 'Вставьте JSON формата ScenePresetExportV1 для проверки и загрузки.',
    es: 'Pega JSON ScenePresetExportV1 para validar y aplicar.',
  },
  importSuccess: {
    en: 'Preset validated and applied.',
    ru: 'Пресет проверен и применён.',
    es: 'Preset validado y aplicado.',
  },
  importErrorPrefix: {
    en: 'Invalid preset:',
    ru: 'Ошибка пресета:',
    es: 'Preset inválido:',
  },
  importClusterMismatch: {
    en: 'Cluster ID not found in atlas.',
    ru: 'Кластер из файла не найден в атласе.',
    es: 'El cluster del archivo no existe en el atlas.',
  },
  fileReadError: {
    en: 'Could not read the selected file.',
    ru: 'Не удалось прочитать выбранный файл.',
    es: 'No se pudo leer el archivo seleccionado.',
  },
  downloadStarted: {
    en: 'Downloaded',
    ru: 'Скачано',
    es: 'Descargado',
  },
  savedPresetsHeading: {
    en: 'Saved Presets',
    ru: 'Сохранённые пресеты',
    es: 'Presets guardados',
  },
  presetNamePlaceholder: {
    en: 'Preset name',
    ru: 'Название пресета',
    es: 'Nombre del preset',
  },
  presetSaved: {
    en: 'Saved locally.',
    ru: 'Сохранено локально.',
    es: 'Guardado localmente.',
  },
  btnReset: { en: 'Reset', ru: 'Сброс', es: 'Reiniciar' },
  btnJson: { en: 'JSON', ru: 'JSON', es: 'JSON' },
  btnMd: { en: 'MD', ru: 'MD', es: 'MD' },
  btnImport: { en: 'Import', ru: 'Импорт', es: 'Importar' },
  btnApply: { en: 'Apply', ru: 'Применить', es: 'Aplicar' },
  btnCancel: { en: 'Cancel', ru: 'Отмена', es: 'Cancelar' },
  btnFile: { en: 'File', ru: 'Файл', es: 'Archivo' },
  btnBack: { en: 'Back', ru: 'Назад', es: 'Volver' },
  btnCinema: { en: 'Cinema', ru: 'Кино', es: 'Cine' },
  btnSave: { en: 'Save', ru: 'Сохранить', es: 'Guardar' },
  btnLoad: { en: 'Load', ru: 'Открыть', es: 'Cargar' },
  btnDelete: { en: 'Delete', ru: 'Удалить', es: 'Borrar' },
} as const satisfies Record<string, LocalizedCopy>;

export const ATLAS_STORAGE_ERROR_COPY: Record<
  'empty-name' | 'serialize-failed' | 'invalid-preset' | 'storage-unavailable' | 'persist-failed',
  LocalizedCopy
> = {
  'empty-name': {
    en: 'Preset name must be non-empty.',
    ru: 'Введите название пресета.',
    es: 'El nombre del preset no puede estar vacío.',
  },
  'serialize-failed': {
    en: 'Preset could not be serialized.',
    ru: 'Не удалось сериализовать пресет.',
    es: 'No se pudo serializar el preset.',
  },
  'invalid-preset': {
    en: 'Preset failed validation.',
    ru: 'Пресет не прошёл проверку.',
    es: 'El preset no pasó la validación.',
  },
  'storage-unavailable': {
    en: 'Browser storage is unavailable.',
    ru: 'Хранилище браузера недоступно.',
    es: 'El almacenamiento del navegador no está disponible.',
  },
  'persist-failed': {
    en: 'Could not save preset in browser storage (quota or access error).',
    ru: 'Не удалось сохранить пресет в хранилище браузера (квота или доступ).',
    es: 'No se pudo guardar el preset en el navegador (cuota o acceso).',
  },
};

/**
 * Distinct dash patterns & node strokes so verbs remain distinguishable without hue alone.
 */
export const SERIES_STYLES = [
  { dash: '4,3', opacityFill: 0.14, strokeWidth: 1.75, marker: 'circle' as const },
  { dash: 'none', opacityFill: 0.22, strokeWidth: 2.1, marker: 'diamond' as const },
  { dash: '8,2.5', opacityFill: 0.3, strokeWidth: 2.5, marker: 'square' as const },
  { dash: '2,2', opacityFill: 0.18, strokeWidth: 1.85, marker: 'circle' as const },
  { dash: '10,3,2,3', opacityFill: 0.2, strokeWidth: 2.0, marker: 'diamond' as const },
] as const;

export function resolveAtlasLocale(
  requestedLocale: UiLocale,
  scaffoldingMode: ScaffoldingMode
): UiLocale {
  if (scaffoldingMode === 'english-only') {
    return 'en';
  }
  return requestedLocale;
}

export function buildDomainSeriesColors(domain: VerbClusterDomain, count: number): string[] {
  const palettes: Record<VerbClusterDomain, string[]> = {
    visual: ['#34d399', '#059669', '#065f46', '#10b981', '#047857'],
    auditory: ['#38bdf8', '#0284c7', '#0c4a6e', '#0369a1', '#075985'],
    locomotion: ['#f59e0b', '#d97706', '#92400e', '#b45309', '#78350f'],
  };
  const list = palettes[domain];
  return Array.from({ length: count }, (_, idx) => list[idx % list.length]);
}
