import React, { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, Compass, GraduationCap, Heart, RotateCcw, Sparkles, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { trackProductEvent } from '../engine/productAnalytics';
import { exactPreferredLevel, ONBOARDING_CEFR_LEVELS } from '../engine/preferredLevel.ts';
import { FIRST_60S_PROMPTS_BY_LEVEL } from '../engine/retentionEngine';
import type { AgeTrack, CefrLevel, PreferredCefrChoice } from '../types/learning';
import type { UiLocale } from '../i18n/types.ts';

export type LearnerForChoice = 'self' | 'child' | 'students' | 'skipped';
export type MainLearningGoalChoice = 'speak' | 'school' | 'travel' | 'work-or-study' | 'skipped';

export const ONBOARDING_TRACK_OPTIONS = [
  { id: 'kids', label: 'Kids · 6–11', outcome: 'Pictures, words and games' },
  { id: 'teens', label: 'Teens · 12–17', outcome: 'Visual lessons and Meowland' },
  { id: 'adults', label: 'Adults · 18+', outcome: 'English for everyday life' },
] as const;
export const ONBOARDING_LEVEL_OPTIONS = ONBOARDING_CEFR_LEVELS.map(id=>({id}));
const GOALS = [
  { id:'speak', labelKey:'quickSetup.goal.speak', hintKey:'quickSetup.goal.speakHint' },
  { id:'school', labelKey:'quickSetup.goal.school', hintKey:'quickSetup.goal.schoolHint' },
  { id:'travel', labelKey:'quickSetup.goal.travel', hintKey:'quickSetup.goal.travelHint' },
  { id:'work-or-study', labelKey:'quickSetup.goal.workOrStudy', hintKey:'quickSetup.goal.workOrStudyHint' },
] as const;

const PreviewStage = React.lazy(()=>import('../three/CatStage').then(m=>({default:m.CatStage})));
const PREVIEW = FIRST_60S_PROMPTS_BY_LEVEL.A1[0];
const previewFallback = '/kids-frames/in.webp';
type SetupStep = 1 | 2 | 3;
interface QuickSetupFlowProps {
  isOpen: boolean;
  initialTrack: AgeTrack;
  initialLevel?: PreferredCefrChoice;
  initialLearnerFor?: LearnerForChoice;
  initialMainLearningGoal?: MainLearningGoalChoice;
  /** Stable non-PII identity scope supplied by App; resets a draft on account switch. */
  draftScope?: string;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  onConfirm: (track:AgeTrack,level:PreferredCefrChoice,learnerFor:LearnerForChoice,mainLearningGoal:MainLearningGoalChoice)=>void;
  onSkip: (track:AgeTrack,level:PreferredCefrChoice,learnerFor:LearnerForChoice,mainLearningGoal:MainLearningGoalChoice)=>void;
  onClose?: ()=>void;
  onSelectUiLocale?: (locale:UiLocale)=>void;
}

export const QuickSetupFlow: React.FC<QuickSetupFlowProps> = ({
  isOpen,initialTrack,initialLevel='A1',initialLearnerFor='skipped',initialMainLearningGoal='skipped',
  draftScope='',reducedMotion=false,staticSceneMode=false,onConfirm,onSkip,onClose,onSelectUiLocale,
}) => {
  const {t,locale}=useI18n();
  const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const [step,setStep]=useState<SetupStep>(1);
  const [track,setTrack]=useState<AgeTrack>(initialTrack);
  const [who,setWho]=useState<LearnerForChoice>(initialLearnerFor);
  const [goal,setGoal]=useState<MainLearningGoalChoice>(initialMainLearningGoal);
  const [level,setLevel]=useState<CefrLevel>(exactPreferredLevel(initialLevel));
  const [unsure,setUnsure]=useState(false);
  const [previewAnswer,setPreviewAnswer]=useState<'in'|'on'|null>(null);
  const [replay,setReplay]=useState(0);
  const panel=useRef<HTMLElement>(null);
  const titleRef=useRef<HTMLHeadingElement>(null);
  const finished=useRef(false);

  // A close/reopen in the same profile resumes the draft. A different profile
  // or saved preference starts a new draft; no age/date/name is collected.
  useEffect(()=>{
    setStep(1);setTrack(initialTrack);setWho(initialLearnerFor);setGoal(initialMainLearningGoal);
    setLevel(exactPreferredLevel(initialLevel));setUnsure(false);setPreviewAnswer(null);finished.current=false;
  },[draftScope,initialTrack,initialLevel,initialLearnerFor,initialMainLearningGoal]);
  useEffect(()=>{
    if (!isOpen) return;
    finished.current=false;
    trackProductEvent('audience_setup_started');
    const former=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const originalOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const onKey=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();onClose?.();return;}
      if(e.key!=='Tab'||!panel.current)return;
      const candidates=Array.from(panel.current.querySelectorAll<HTMLElement>('button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),[tabindex="0"]')).filter(el=>el.getClientRects().length);
      if(!candidates.length){e.preventDefault();titleRef.current?.focus();return;}
      const first=candidates[0],last=candidates[candidates.length-1];
      if(!panel.current.contains(document.activeElement)){e.preventDefault();first.focus();}
      else if(e.shiftKey&&(document.activeElement===first||document.activeElement===titleRef.current)){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',onKey);
    const id=requestAnimationFrame(()=>titleRef.current?.focus());
    return()=>{cancelAnimationFrame(id);document.removeEventListener('keydown',onKey);document.body.style.overflow=originalOverflow;former?.focus();};
  },[isOpen,onClose]);
  useEffect(()=>{
    if(!isOpen)return;
    titleRef.current?.focus();
    if(step===2)trackProductEvent('goal_question_viewed',{questionId:'main_goal'});
  },[isOpen,step]);

  function finish(skip:boolean, nextTrack=track,nextWho=who,nextGoal=goal,nextLevel:PreferredCefrChoice=level){
    if(finished.current)return;finished.current=true;
    (skip?onSkip:onConfirm)(nextTrack,nextLevel,nextWho,nextGoal);
    // Reopening after a completed choice edits the path from the beginning.
    setStep(1);
  }
  function chooseAudience(nextTrack:AgeTrack,nextWho:LearnerForChoice){
    setTrack(nextTrack);setWho(nextWho);
    trackProductEvent('goal_question_answered',{questionId:'learner_for',value:nextWho});
    if(nextTrack==='kids'||nextWho==='child'){
      finish(false,'kids','child','skipped','A1');
      return;
    }
    setStep(2);
  }
  const nextGoal=(next:MainLearningGoalChoice)=>{
    setGoal(next);
    if(next==='skipped')trackProductEvent('goal_question_skipped',{questionId:'main_goal'});
    else trackProductEvent('goal_question_answered',{questionId:'main_goal',value:next});
    setStep(3);
  };
  if(!isOpen)return null;
  const headings={
    1:tr('Choose your learning adventure','Выбери свой путь','Elige tu aventura de aprendizaje'),
    2:tr('What would you like to practise?','Что хочется практиковать?','¿Qué quieres practicar?'),
    3:tr('Start where you feel comfortable','С какого уровня начнём?','Empieza donde te sientas cómodo'),
  };
  const levels:Record<CefrLevel,string>={
    A1:tr('First words & sentences','Первые слова и фразы','Primeras palabras y frases'),
    A2:tr('Everyday conversations','Повседневные ситуации','Conversaciones cotidianas'),
    B1:tr('Independent conversations','Самостоятельное общение','Conversación independiente'),
    B2:tr('More complex ideas','Более сложные мысли','Ideas más complejas'),
    C1:tr('Precise, fluent English','Точная и беглая речь','Inglés preciso y fluido'),
    C2:tr('Nuance & advanced expression','Нюансы и сложные темы','Matices y expresión avanzada'),
  };
  const cards={
    kids:[tr('Kids · 6–11','Дети · 6–11','Niños · 6–11'),tr('Pictures, first words and games','Картинки, первые слова и игры','Imágenes, palabras y juegos'),Sparkles],
    teens:[tr('Teens · 12–17','Подростки · 12–17','Adolescentes · 12–17'),tr('Scenes, lessons and Meowland','Сцены, уроки и Meowland','Escenas, lecciones y Meowland'),Compass],
    adults:[tr('Adults · 18+','Взрослые · 18+','Adultos · 18+'),tr('English for everyday life','Английский для жизни','Inglés para la vida'),BookOpen],
  } as const;
  const option="rounded-2xl border px-3 py-3 min-h-12 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-colors";
  const chosen=" border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40";
  const normal=" border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400";
  const primary="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";
  const textMuted="text-xs leading-snug text-slate-600 dark:text-[var(--text-muted)]";
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-3" style={{paddingBottom:'max(.75rem,env(safe-area-inset-bottom))',paddingTop:'max(.75rem,env(safe-area-inset-top))'}}>
    <div aria-hidden="true" data-testid="quick-setup-backdrop" onClick={onClose} className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"/>
    <section ref={panel} role="dialog" aria-modal="true" aria-labelledby="quick-setup-title" data-testid="dashboard-onboarding-card" className="relative flex flex-col w-full max-w-2xl max-h-full overflow-auto rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 sm:p-6 shadow-2xl text-slate-900 dark:text-[var(--text-primary)] space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{t('dashboard.setupStep',{step,total:3})} · {tr('Guest access','Без регистрации','Acceso sin registro')}</p>
          <h2 id="quick-setup-title" tabIndex={-1} ref={titleRef} className="font-display text-xl sm:text-2xl font-bold mt-1 outline-none">{headings[step]}</h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {step===1&&onSelectUiLocale&&<select data-testid="onboarding-language" aria-label={tr('Interface language','Язык интерфейса','Idioma de la interfaz')} value={locale} onChange={e=>onSelectUiLocale(e.target.value as UiLocale)} className="min-h-11 px-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)]"><option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option></select>}
          {step>1&&<button type="button" data-testid="onboarding-back-btn" onClick={()=>setStep((step-1) as SetupStep)} className="px-3 min-h-11 text-sm font-semibold rounded-xl border border-slate-200 dark:border-[var(--border-hairline)]">{t('common.back')}</button>}
          {onClose&&<button type="button" data-testid="onboarding-close-btn" onClick={onClose} className="inline-flex min-w-11 min-h-11 rounded-xl items-center justify-center hover:bg-slate-100 dark:hover:bg-[var(--surface-muted)]" aria-label={t('common.close')}><X size={20}/></button>}
        </div>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">{[1,2,3].map(s=><div key={s} className={'h-1 rounded-full flex-1 '+(s<=step?'bg-emerald-500':'bg-slate-200 dark:bg-[var(--border-hairline)]')}/>)}</div>
      {step===1&&<>
        <div data-testid="onboarding-preview" className="grid grid-cols-[100px_1fr] sm:grid-cols-[155px_1fr] items-center gap-3 rounded-2xl border border-emerald-100 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-2">
          <div className="h-24 sm:h-32">
            <Suspense fallback={<img src={previewFallback} alt="" className="w-full h-full object-contain rounded-xl"/>}><PreviewStage scene={PREVIEW.scene} frameless hideStatusDecor hideActionLabel hideTopLabel hideBottomCaption hideSlowMo groundedInitialFrame staticPreviewProgress={1} reducedMotion={reducedMotion} staticSceneMode={staticSceneMode} fallbackImageSrc={previewFallback} replayNonce={replay}/></Suspense>
          </div>
          <div className="min-w-0"><div className="flex items-center justify-between gap-1"><p className="text-sm font-bold">{tr('Try a tiny scene','Попробуй мини-сцену','Prueba una mini escena')}</p><button className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg text-emerald-700 dark:text-emerald-300" aria-label={tr('Replay scene','Повторить сцену','Repetir escena')} onClick={()=>setReplay(v=>v+1)}><RotateCcw size={16}/></button></div>
            <p className={textMuted}>The cat is ___ the box.</p>
            <div className="flex gap-2 mt-1">{(['in','on'] as const).map(a=><button type="button" key={a} aria-pressed={previewAnswer===a} onClick={()=>setPreviewAnswer(a)} data-testid={'onboarding-preview-'+a} className={'min-h-10 px-4 rounded-xl border font-bold text-sm '+(previewAnswer===a?(a==='in'?'bg-emerald-600 text-white border-emerald-600':'bg-amber-100 text-amber-900 border-amber-300'):'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)]')}>{a}</button>)}</div>
            <p aria-live="polite" className={textMuted+' mt-1'}>{previewAnswer==='in'?tr('Yes! In = inside.','Да! In = внутри.','¡Sí! In = dentro.'):previewAnswer==='on'?tr('Look: inside, not on top. Try again.','Смотри: внутри, не сверху. Попробуй ещё.','Mira: dentro, no encima. Intenta otra vez.'):tr('Watch, choose, learn.','Смотри, выбирай, учись.','Mira, elige, aprende.')}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">{ONBOARDING_TRACK_OPTIONS.map(({id})=>{const [label,hint,Icon]=cards[id];return <button key={id} type="button" data-testid={'onboarding-track-'+id} onClick={()=>chooseAudience(id,id==='kids'?'child':'self')} className={option+normal+' flex items-center gap-3 sm:flex-col sm:items-start'}><Icon className="w-5 h-5 text-emerald-600 shrink-0"/><span><strong className="text-sm block">{label}</strong><span className={textMuted}>{hint}</span></span><ArrowRight className="w-4 h-4 ml-auto sm:hidden text-slate-400"/></button>;})}</div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" data-testid="onboarding-who-child" onClick={()=>chooseAudience('kids','child')} className={option+normal+' flex items-center gap-2 text-sm font-semibold'}><Heart size={17} className="shrink-0 text-emerald-600"/>{tr('For my child','Для ребёнка','Para mi hijo/a')}</button>
          <button type="button" data-testid="onboarding-who-students" onClick={()=>chooseAudience('adults','students')} className={option+normal+' flex items-center gap-2 text-sm font-semibold'}><GraduationCap size={18} className="shrink-0 text-emerald-600"/>{tr('For teaching','Для обучения других','Para enseñar')}</button>
        </div>
        <p className={textMuted}>{tr('Kids start with a protected visual A1 experience. No name, date of birth or sign-up required.','Дети начинают с защищённого визуального курса A1. Имя, дата рождения и регистрация не нужны.','Los niños comienzan con un curso visual A1 protegido. Sin nombre, fecha de nacimiento ni registro.')}</p>
      </>}
      {step===2&&<>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{GOALS.map(g=><button type="button" key={g.id} data-testid={'onboarding-goal-'+g.id} aria-pressed={goal===g.id} className={option+(goal===g.id?chosen:normal)} onClick={()=>nextGoal(g.id)}><strong className="block text-sm">{t(g.labelKey)}</strong><span className={textMuted}>{t(g.hintKey)}</span></button>)}</div>
        <button type="button" data-testid="onboarding-goal-skip" className="self-start px-3 min-h-11 text-sm underline text-slate-600 dark:text-[var(--text-muted)]" onClick={()=>nextGoal('skipped')}>{tr('Just explore','Просто попробовать','Solo explorar')}</button>
        <button type="button" data-testid="onboarding-dismiss-btn" onClick={()=>finish(true,track,who,'skipped','A1')} className={primary}>{tr('Start with basics','Начать с простого','Empezar con lo básico')} <ArrowRight size={16}/></button>
      </>}
      {step===3&&<>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{ONBOARDING_LEVEL_OPTIONS.map(({id})=><button type="button" key={id} data-testid={'onboarding-level-'+id} aria-pressed={!unsure&&level===id} onClick={()=>{setLevel(id);setUnsure(false);}} className={option+(!unsure&&level===id?chosen:normal)}><span className="font-display font-bold text-lg flex justify-between">{id}{!unsure&&level===id&&<Check size={17} className="text-emerald-600"/>}</span><span className={textMuted}>{levels[id]}</span></button>)}</div>
        <button type="button" data-testid="onboarding-level-unsure" aria-pressed={unsure} onClick={()=>{setLevel('A1');setUnsure(true);}} className={option+(unsure?chosen:normal)+' text-sm font-semibold'}>{tr('Not sure? Try a beginner scene','Не уверен? Начни с простой сцены','¿No estás seguro? Prueba una escena básica')}</button>
        <p className={textMuted}>{tr('This is a starting preference, not a placement test. Change it anytime.','Это выбор стартового уровня, не тест знаний. Можно изменить позже.','Es una preferencia inicial, no una prueba de nivel. Puedes cambiarla después.')}</p>
        <div className="flex flex-wrap gap-2 justify-between items-center"><button type="button" data-testid="onboarding-dismiss-btn" onClick={()=>finish(true)} className="min-h-11 px-3 text-sm text-slate-600 dark:text-[var(--text-muted)]">{t('dashboard.skipForNow')}</button><button type="button" data-testid="onboarding-confirm-btn" className={primary+' flex-1 sm:flex-initial'} onClick={()=>finish(false)}>{tr('Start learning','Начать учиться','Empezar a aprender')} <ArrowRight size={18}/></button></div>
      </>}
    </section>
  </div>;
};
