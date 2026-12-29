import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import { CURRICULUM_LESSON_SUMMARIES } from '../data/curriculumIndex';
import { loadCurriculumLessons } from '../data/lazyDatasets';
import type { AgeTrack, CatPersonaId, Lesson, SceneSpec } from '../types/learning';
import type { StageReactionType, StageWordAssemblyConfig } from '../three/CatStage';
import { useI18n } from '../context/I18nContext';
const Player=lazy(()=>import('./LessonPlayer').then(m=>({default:m.LessonPlayer})));
const Stage=lazy(()=>import('../three/CatStage').then(m=>({default:m.CatStage})));
const noop=()=>{};
type StageState={scene:SceneSpec;reactionNonce?:number;reactionType?:StageReactionType;replayNonce?:number};

export default function OwnerQaLessons({track,persona,reduced}:{track:AgeTrack;persona:CatPersonaId;reduced:boolean}) {
  const {locale}=useI18n();
  const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const [level,setLevel]=useState('A1');
  const available=CURRICULUM_LESSON_SUMMARIES.filter(l=>l.estimatedLevel===level);
  const [id,setId]=useState(available[0]?.id??'');
  const selected=available.find(l=>l.id===id)??available[0];
  const [lesson,setLesson]=useState<Lesson|null>(null);
  const [state,setState]=useState<'idle'|'loading'|'unavailable'>('idle');
  const [revision,setRevision]=useState(0);
  const loadEpoch=useRef(0);
  useEffect(()=>{loadEpoch.current++;setLesson(null);setState('idle');return()=>{loadEpoch.current++;};},[level,id,track]);
  async function start(){
    const requested=selected?.id;
    if(!requested)return;
    const epoch=++loadEpoch.current;
    setState('loading');
    try {
      const result=(await loadCurriculumLessons()).find(l=>l.id===requested);
      if(!result)throw new Error('Lesson unavailable');
      if(epoch!==loadEpoch.current)return;
      setLesson(result);setRevision(v=>v+1);setState('idle');
    } catch {if(epoch===loadEpoch.current)setState('unavailable');}
  }
  const field='w-full min-w-0 h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm';
  return <section data-testid="owner-qa-lessons" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
    <h1 className="font-display font-bold text-xl flex items-center gap-2"><BookOpen size={20} className="text-emerald-600"/>{tr('Lesson checks','Проверка уроков','Prueba de lecciones')}</h1>
    <p className="text-xs text-slate-600">{tr('Actual learning player, isolated in QA. No cloud progress, rewards, analytics or voice requests.','Настоящий учебный экран в песочнице. Без облачного прогресса, наград, аналитики и голосовых запросов.','Reproductor real, aislado en QA. Sin progreso en la nube, premios, analítica ni voz.')}</p>
    <div className="grid sm:grid-cols-[7rem_minmax(0,1fr)_auto] gap-2 items-end">
      <label className="min-w-0 text-xs font-semibold">{tr('Level','Уровень','Nivel')}<select data-testid="qa-lesson-level" className={field} value={level} disabled={state==='loading'} onChange={e=>setLevel(e.target.value)}>{['A1','A2','B1','B2','C1','C2'].map(l=><option key={l}>{l}</option>)}</select></label>
      <label className="min-w-0 text-xs font-semibold">{tr('Lesson','Урок','Lección')}<select data-testid="qa-lesson-select" className={field} value={selected?.id??''} disabled={state==='loading'} onChange={e=>setId(e.target.value)}>{available.map(l=><option key={l.id} value={l.id}>{l.order}. {l.title}</option>)}</select></label>
      <button type="button" data-testid="qa-lesson-start" disabled={!selected||state==='loading'} onClick={()=>void start()} className="h-11 px-4 rounded-xl bg-emerald-700 text-white font-semibold text-sm whitespace-nowrap disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-emerald-600">{tr('Play','Играть','Jugar')}</button>
    </div>
    {state==='loading'&&<p role="status">{tr('Loading…','Загрузка…','Cargando…')}</p>}
    {state==='unavailable'&&<p role="alert">{tr('Could not load lesson. Retry.','Урок недоступен. Повторите.','No se pudo cargar. Reintenta.')}</p>}
    {lesson&&lesson.id===selected?.id&&<Suspense fallback={<p role="status">{tr('Loading…','Загрузка…','Cargando…')}</p>}><QaLessonPlayer key={lesson.id+':'+revision} lesson={lesson} track={track} persona={persona} reduced={reduced} onExit={()=>setLesson(null)} onReset={()=>setRevision(v=>v+1)}/></Suspense>}
  </section>;
}

function QaLessonPlayer({lesson,track,persona,reduced,onExit,onReset}:{lesson:Lesson;track:AgeTrack;persona:CatPersonaId;reduced:boolean;onExit:()=>void;onReset:()=>void}){
  const {locale}=useI18n();const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const [stage,setStage]=useState<StageState>({scene:lesson.defaultScene});
  const [assembly,setAssembly]=useState<StageWordAssemblyConfig>();
  const [finished,setFinished]=useState(false);
  const [russian,setRussian]=useState(locale==='ru');
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="text-sm">{lesson.estimatedLevel} · {lesson.title} · {track}</strong>
      <button data-testid="qa-lesson-reset" onClick={onReset} type="button" className="inline-flex h-10 items-center gap-1 px-3 rounded-xl border border-slate-200 font-semibold text-xs whitespace-nowrap"><RotateCcw size={15}/>{tr('Reset','Сброс','Reiniciar')}</button>
    </div>
    {finished?<p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-900">{tr('Completed locally. Nothing saved.','Завершено локально. Ничего не сохранено.','Completado localmente. Nada guardado.')}</p>:<div className="grid lg:grid-cols-2 gap-4">
      <div className="min-w-0 min-h-64"><Stage {...stage} catPersona={persona} wordAssembly={assembly} reducedMotion={reduced} groundedInitialFrame hideSlowMo className="h-64 sm:h-80"/></div>
      <div className="min-w-0"><Player lesson={lesson} track={track} soundEnabled={false} showRussian={russian} reducedMotion={reduced} onToggleRussian={()=>setRussian(v=>!v)} onSyncStage={setStage} onSyncWordAssembly={setAssembly} onSpeak={noop} onComplete={()=>setFinished(true)} onExit={onExit}/></div>
    </div>}
  </div>;
}
