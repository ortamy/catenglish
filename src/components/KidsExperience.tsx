import React, {useState, useEffect, useRef} from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Gamepad2, Headphones, House, LockKeyhole, Play, RotateCcw, Settings2, Star, Volume2, VolumeX, X } from 'lucide-react';
import { CatBrandMark } from './CatBrandMark';
import { CatStage } from '../three/CatStage';
import { KIDS_ADVENTURES, getKidsNext, kidsChoices, kidsFrame, kidsPoseProgress, kidsCamera, mergeKidsAdventureIds, type KidsAdventure, type KidsWord } from '../data/kidsAdventures';
import { useI18n } from '../context/I18nContext';
import { buildKidsPractice, kidsPracticeSummary, recordKidsRecall, type KidsRecallMemory } from '../engine/kidsPracticeEngine';
import type { UserProgress } from '../types/learning';
import type { UiLocale } from '../i18n/index';

type Page='home'|'adventures'|'games'|'cat';
type Mode='lesson'|'listen'|'spell'|'story'|'practice';
interface Props {
  progress: UserProgress;
  isLinked: boolean;
  onActivate: ()=>void;
  onComplete: (id:string)=>void;
  onAdventureStart: ()=>void;
  onPracticeEvent?: (event:'start'|'complete')=>void;
  onSpeak: (word:string)=>void;
  onStop: ()=>void;
  onToggleVoice: ()=>void;
  onLocale: (locale: UiLocale)=>void;
  onToggleReducedMotion: ()=>void;
  onAccount: ()=>void;
  onAdult: ()=>void;
  onGrammar: ()=>void;
  onLegal: ()=>void;
}
const button = 'ce-kids-button';
const title = (a:KidsAdventure, locale:string) => a.title[locale==='ru'?1:locale==='es'?2:0];
const wordImage = (w:KidsWord, text=false) => <img src={kidsFrame(w.id)} alt={text?w.scene.accessibleText:''} className="ce-kids-thumb" draggable={false}/>;
const randomOptions=(letter:string,step:number)=> {
  const others='abcdefghijklmnopqrstuvwxyz'.split('').filter(c=>c!==letter.toLowerCase());
  const choices=[letter,others[(step*7+3)%others.length],others[(step*7+11)%others.length]];
  return choices.map((_,i)=>choices[(i+step+1)%3]);
};

export default function KidsExperience({progress,isLinked,onActivate,onComplete,onAdventureStart,onPracticeEvent,onSpeak,onStop,onToggleVoice,onLocale,onToggleReducedMotion,onAccount,onAdult,onGrammar,onLegal}:Props) {
  const {locale}=useI18n();
  const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const [page,setPage]=useState<Page>('home');
  const [session,setSession]=useState<{adventure:KidsAdventure;mode:Mode}|null>(null);
  const [recall,setRecall]=useState<KidsRecallMemory>({});
  const [parent,setParent]=useState(false);
  const [unlocked,setUnlocked]=useState(false);
  const [answer,setAnswer]=useState('');
  const [question,setQuestion]=useState<[number,number]>([7,6]);
  const [parentError,setParentError]=useState(false);
  const dialogRef=useRef<HTMLElement>(null);
  const parentButtonRef=useRef<HTMLButtonElement>(null);
  const completed=mergeKidsAdventureIds(progress.kidsAdventureCompletedIds);
  const next=getKidsNext(completed);
  const summary=kidsPracticeSummary(completed,recall);
  const practice=buildKidsPractice(completed,recall);
  const homeAdventure=completed.length===KIDS_ADVENTURES.length&&practice?practice:next;
  const homeWord=homeAdventure.id==='actions'?homeAdventure.words[2]:homeAdventure.words[0];
  function start(adventure:KidsAdventure,mode:Mode='lesson'){
    onActivate(); if(mode==='lesson')onAdventureStart(); if(mode==='practice')onPracticeEvent?.('start'); setSession({adventure,mode}); window.scrollTo(0,0);
  }
  function startPractice(completedIds=completed){const planned=buildKidsPractice(completedIds,recall);if(planned)start(planned,'practice');}
  function nextAdventure(finishedId:string){const ids=mergeKidsAdventureIds(completed,[finishedId]);if(ids.length===KIDS_ADVENTURES.length)startPractice(ids);else start(getKidsNext(ids));}
  function navigate(target:Page){onStop();setSession(null);setPage(target);window.scrollTo(0,0);}
  function openParent(){setQuestion([7+Math.floor(Math.random()*8),5+Math.floor(Math.random()*7)]);setParent(true);setUnlocked(false);setAnswer('');setParentError(false);}
  function closeParent(){setParent(false);setUnlocked(false);setAnswer('');parentButtonRef.current?.focus();}
  useEffect(()=>setRecall({}),[isLinked]);
  useEffect(()=>{if(parent && unlocked)dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();},[parent,unlocked]);
  // A friction gate for grown-up navigation, not an authentication or purchase authorization mechanism.
  return <div className="ce-kids" data-testid="kids-experience">
    <header className="ce-kids-header">
      <button type="button" className="ce-kids-brand" onClick={()=>navigate('home')}><CatBrandMark className="w-9 h-9"/> Catenglish</button>
      <div className="ce-kids-header-right">
        <span className="ce-kids-stars" aria-label={tr('Stars','Звёзды','Estrellas')+': '+completed.length}><Star size={20} fill="#fbbf24" color="#b45309"/>{completed.length}</span>
        <button type="button" ref={parentButtonRef} className="ce-kids-icon" aria-label={tr('Parents','Родителям','Familias')} title={tr('Parents','Родителям','Familias')} onClick={openParent}><LockKeyhole size={20}/></button>
      </div>
    </header>
    <main className="ce-kids-main">
      {session ? <KidsSession key={session.adventure.id+session.mode} adventure={session.adventure} mode={session.mode} progress={progress} onSpeak={onSpeak} onStop={onStop} onBack={()=>navigate(page)} onFinish={()=>{if(session.mode==='lesson')onComplete(session.adventure.id);if(session.mode==='practice')onPracticeEvent?.('complete');}} onNext={()=>nextAdventure(session.adventure.id)} onRepeat={()=>{if(session.mode==='practice')onPracticeEvent?.('start');else if(session.mode==='lesson')onAdventureStart();}} onPractice={session.mode==='lesson'?()=>startPractice(mergeKidsAdventureIds(completed,[session.adventure.id])):undefined} onRecall={(word,firstTry)=>setRecall(previous=>recordKidsRecall(previous,word,firstTry))} onToggleVoice={onToggleVoice}/> :
      page==='home' ? <>
        <section className="ce-kids-home">
          <div className="ce-kids-hero-copy"><span className="ce-kids-kicker">{tr('LET’S PLAY','ПОИГРАЕМ','VAMOS A JUGAR')}</span><h1>{tr('Hello, little explorer!','Привет, исследователь!','¡Hola, explorador!')}</h1><p>{tr('Learn English with your cat.','Учим английский вместе с котом.','Aprende inglés con tu gato.')}</p>
          <button className={button+' ce-kids-primary'} onClick={()=>completed.length===KIDS_ADVENTURES.length?startPractice():start(next)}><Play fill="currentColor" size={24}/>{completed.length?tr('Continue','Продолжить','Continuar'):tr('Start','Начать','Empezar')}<ArrowRight size={20}/></button>
          <small>{title(homeAdventure,locale)} · {tr('3 words','3 слова','3 palabras')}</small></div>
          <div className="ce-kids-hero-scene"><CatStage hideStatusDecor groundedInitialFrame staticPreviewProgress={kidsPoseProgress(homeWord)} cameraAngle={kidsCamera(homeWord)} scene={homeWord.scene} frameless hideActionLabel hideTopLabel hideBottomCaption reducedMotion={progress.reducedMotion} staticSceneMode={progress.staticSceneMode} fallbackImageSrc={kidsFrame(homeWord.id)}/></div>
        </section>
        {practice&&<button className={button+' mt-4 w-full'} onClick={()=>startPractice()}><RotateCcw size={22}/>{tr('Practice','Повторить','Repasar')}<ChevronRight size={20}/></button>}
        <section className="ce-kids-home-shortcuts">
          <button onClick={()=>navigate('adventures')}><BookOpen size={28}/><strong>{tr('Adventures','Приключения','Aventuras')}</strong><ChevronRight size={21}/></button>
          <button onClick={()=>navigate('games')}><Gamepad2 size={28}/><strong>{tr('Games','Игры','Juegos')}</strong><ChevronRight size={21}/></button>
        </section>
      </> : page==='adventures'? <>
        <h1>{tr('Adventures','Приключения','Aventuras')}</h1><p className="ce-kids-muted">{completed.length} / {KIDS_ADVENTURES.length} {tr('stars','звёзд','estrellas')}</p>
        <div className="ce-kids-map">{KIDS_ADVENTURES.map((a,i)=><button className="ce-kids-map-card" key={a.id} onClick={()=>start(a)}>{wordImage(a.words[0])}<span><small>{i+1}</small><strong>{title(a,locale)}</strong></span><Star size={24} fill={completed.includes(a.id)?'#fbbf24':'none'} color={completed.includes(a.id)?'#b45309':'#94a3b8'}/></button>)}</div>
      </> : page==='games'? <>
        <h1>{tr('Let’s play!','Поиграем!','¡A jugar!')}</h1>
        <div className="ce-kids-game-grid">
        {([
          ['listen','listen',tr('Find the word','Найди слово','Encuentra la palabra'),Headphones],
          ['spell','book',tr('Build a word','Собери слово','Completa la palabra'),BookOpen],
          ['story','jump',tr('Cat’s story','История кота','Historia del gato'),Play],
        ] as const).map(([mode,img,label,Icon])=><button key={mode} className="ce-kids-game-card" onClick={()=>start(mode==='story'?KIDS_ADVENTURES[9]:mode==='listen'?KIDS_ADVENTURES[1]:next,mode)}><img src={kidsFrame(img)} alt="" className="ce-kids-thumb"/><span><Icon size={24}/><strong>{label}</strong><ChevronRight size={22}/></span></button>)}
        </div>
      </> : <>
        <h1>{tr('My cat','Мой кот','Mi gato')}</h1>
        <section className="ce-kids-profile">
          <div className="ce-kids-hero-scene"><CatStage hideStatusDecor groundedInitialFrame staticPreviewProgress={1} scene={KIDS_ADVENTURES[0].words[1].scene} frameless hideActionLabel hideTopLabel hideBottomCaption fallbackImageSrc={kidsFrame('sleep')} reducedMotion={progress.reducedMotion} staticSceneMode={progress.staticSceneMode}/></div>
          <h2><Star size={24} color="#b45309" fill="#fbbf24"/> {completed.length} {tr('stars','звёзд','estrellas')}</h2><p>{completed.length} / 10 {tr('adventures','приключений','aventuras')}</p>
          <button className={button} onClick={()=>navigate('adventures')}>{tr('Play','Играть','Jugar')}<ArrowRight size={20}/></button>
        </section>
      </>}
    </main>
    {!session && <nav className="ce-kids-nav" aria-label={tr('Navigation','Навигация','Navegación')}>{([
      ['home',House,tr('Home','Дом','Inicio')],['adventures',BookOpen,tr('Adventures','Приключения','Aventuras')],['games',Gamepad2,tr('Games','Игры','Juegos')],['cat',Star,tr('My cat','Мой кот','Mi gato')]
    ] as const).map(([id,Icon,label])=><button key={id} aria-current={page===id?'page':undefined} onClick={()=>navigate(id)}><Icon size={23}/><span>{label}</span></button>)}</nav>}
    {parent && <div className="ce-kids-modal-backdrop" onClick={closeParent}>
      <section ref={dialogRef} className="ce-kids-modal" role="dialog" aria-modal="true" aria-label={tr('For grown-ups','Для родителей','Para adultos')} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')closeParent();if(e.key==='Tab'){const items=Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled])')??[]);const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}}>
        <button className="ce-kids-icon ce-kids-close" aria-label={tr('Close','Закрыть','Cerrar')} onClick={closeParent}><X size={22}/></button>
        <h2>{tr('For grown-ups','Для родителей','Para adultos')}</h2>
        {!unlocked ? <form onSubmit={e=>{e.preventDefault();if(Number(answer)===question[0]+question[1] && answer.trim()){setUnlocked(true);setParentError(false);}else setParentError(true);}}>
          <p>{tr('Solve to continue','Решите пример','Resuelve para continuar')}</p><label className="ce-kids-equation" htmlFor="parent-answer">{question[0]} + {question[1]} = ?</label><input autoFocus id="parent-answer" inputMode="numeric" autoComplete="off" value={answer} onChange={e=>setAnswer(e.target.value)} required/>
          {parentError&&<p role="alert">{tr('Try again','Попробуйте ещё','Inténtalo otra vez')}</p>}<button className={button+' ce-kids-primary'}>{tr('Continue','Продолжить','Continuar')}</button>
        </form>:<>
          <p>{completed.length} / 10 {tr('completed adventures','пройденных приключений','aventuras completadas')}</p>
          <p>{summary.wordsPracticed} {tr('words encountered','слов в приключениях','palabras exploradas')}{summary.wordsToRevisit>0&&<> · {summary.wordsToRevisit} {tr('to revisit this session','для повторения сейчас','para repasar ahora')}</>}</p>
          <button className={button} onClick={onToggleVoice}>{progress.voiceEnabled?<Volume2 size={20}/>:<VolumeX size={20}/>} {tr('Audio','Звук','Audio')}: {progress.voiceEnabled?tr('On','Вкл.','Sí'):tr('Off','Выкл.','No')}</button>
          <div className="ce-kids-parent-locales" aria-label={tr('Language','Язык','Idioma')}>{(['en','ru','es'] as const).map(code=><button key={code} className={button} aria-pressed={locale===code} onClick={()=>onLocale(code)}>{code.toUpperCase()}</button>)}</div>
          <button className={button} onClick={onToggleReducedMotion}>{tr('Animation','Анимация','Animación')}: {progress.reducedMotion?tr('Less','Меньше','Menos'):tr('Full','Все','Completa')}</button>
          <button className={button} onClick={()=>{closeParent();onAccount();}}>{isLinked?tr('Account','Аккаунт','Cuenta'):tr('Sign in','Войти','Entrar')}</button>
          <button className={button} onClick={()=>{closeParent();onLegal();}}>{tr('Privacy','Конфиденциальность','Privacidad')}</button>
          <button className={button} onClick={()=>{closeParent();onGrammar();}}><BookOpen size={20}/>{tr('Grammar lessons','Уроки грамматики','Gramática')}</button>
          <button className={button} onClick={()=>{closeParent();onAdult();}}><Settings2 size={20}/>{tr('Full course','Взрослый курс','Curso completo')}</button>
        </>}
      </section>
    </div>}
  </div>;
}

interface SessionProps {adventure:KidsAdventure;mode:Mode;progress:UserProgress;onSpeak:(word:string)=>void;onStop:()=>void;onBack:()=>void;onFinish:()=>void;onNext:()=>void;onRepeat:()=>void;onPractice?:()=>void;onRecall:(word:KidsWord,firstTry:boolean)=>void;onToggleVoice:()=>void}
function KidsSession({adventure,mode,progress,onSpeak,onStop,onBack,onFinish,onNext,onRepeat,onPractice,onRecall,onToggleVoice}:SessionProps) {
  const {locale}=useI18n(); const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const [step,setStep]=useState(0); const [feedback,setFeedback]=useState<'right'|'retry'|null>(null); const [replay,setReplay]=useState(0);
  const total=mode==='lesson'?6:3; const done=step>=total;
  const teach=mode==='lesson'&&step<3;
  const wordIndex=(mode==='lesson'?Math.max(0,step-3):step)%3;
  const target=teach?adventure.words[step]:adventure.words[wordIndex];
  const canSpeak=progress.voiceEnabled;
  const finishRef=useRef(false); const guard=useRef(false); const hadMistake=useRef(false); const answered=useRef(false);
  const stageRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{guard.current=false;hadMistake.current=false;answered.current=false;},[step]);
  useEffect(()=>()=>onStop(),[onStop]);
  function advance(){
    if(guard.current)return;guard.current=true;onStop();setFeedback(null);setStep(n=>n+1);
    if(step===total-1 && !finishRef.current){finishRef.current=true;onFinish();}
  }
  function choose(value:string){if(answered.current||guard.current)return;const correct=mode==='spell'?target.word[0]:target.id;
    setFeedback(value===correct?'right':'retry');if(value===correct){answered.current=true;onRecall(target,!hadMistake.current);onSpeak(target.word);setReplay(n=>n+1);}else hadMistake.current=true;
  }
  const isPicture=mode==='listen'||mode==='story'||(mode==='practice'&&step%2===1);
  const scene=target.scene;
  useEffect(()=>{if(!done && (teach || isPicture) && canSpeak) onSpeak(target.word);},[step,done,teach,isPicture,canSpeak,onSpeak,target.word]);
  // In picture-choice challenges the target is not shown before the answer.
  const showScene=!isPicture||feedback==='right';
  return <section className="ce-kids-session" data-testid="kids-session">
    <div className="ce-kids-session-top"><button className="ce-kids-icon" onClick={onBack} aria-label={tr('Back','Назад','Atrás')}><ArrowLeft size={24}/></button>
      <div className="ce-kids-progress" role="progressbar" aria-label={tr('Progress','Прогресс','Progreso')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(step,total)}>{Array.from({length:total},(_,i)=><span key={i} className={i<step?'ce-kids-progress-filled':''}/>)}</div><span>{Math.min(step+1,total)}/{total}</span></div>
    {done?<div className="ce-kids-done" data-testid="kids-done"><Star size={78} fill="#fbbf24" color="#b45309"/><h1>{tr('Great job!','Молодец!','¡Muy bien!')}</h1><div className="ce-kids-word-recap">{adventure.words.map(w=><button key={w.id} onClick={()=>onSpeak(w.word)}>{wordImage(w)}<strong>{w.word}</strong><Volume2 size={18}/></button>)}</div><button className={button+' ce-kids-primary'} onClick={mode==='lesson'?onNext:onBack}>{tr('Next','Дальше','Siguiente')}<ArrowRight size={20}/></button>{onPractice&&<button className={button} onClick={onPractice}><RotateCcw size={20}/>{tr('Practice','Повторить','Repasar')}</button>}<button className={button} onClick={()=>{onRepeat();finishRef.current=false;guard.current=false;hadMistake.current=false;answered.current=false;setFeedback(null);setStep(0);}}><RotateCcw size={20}/>{tr('Again','Ещё','Otra vez')}</button></div>:
    <><h1 className="ce-kids-instruction">{teach?target.word:mode==='spell'?tr('Complete the word','Собери слово','Completa la palabra'):isPicture?mode==='story'?([tr('First:','Сначала:','Primero:'),tr('Then:','Потом:','Después:'),tr('Finally:','В конце:','Finalmente:')][step]+' '+target.word):mode==='practice'&&canSpeak&&feedback!=='right'?tr('Listen & choose','Слушай и выбирай','Escucha y elige'):target.word:tr('What do you see?','Что ты видишь?','¿Qué ves?')}</h1>
      {showScene?<div className="ce-kids-scene" ref={stageRef}><CatStage hideStatusDecor groundedInitialFrame staticPreviewProgress={kidsPoseProgress(target)} cameraAngle={kidsCamera(target)} key={target.id} scene={scene} onCatTap={teach?()=>{setReplay(n=>n+1);onSpeak(target.word);}:undefined} reactionNonce={feedback==='right'?1:0} reactionType="celebrate" frameless hideActionLabel hideTopLabel hideBottomCaption fallbackImageSrc={kidsFrame(target.id)} replayNonce={replay} reducedMotion={progress.reducedMotion} staticSceneMode={progress.staticSceneMode}/></div>:<div className="ce-kids-listen"><Headphones size={52}/><button className={button} onClick={()=>{if(!canSpeak)onToggleVoice();else onSpeak(target.word);}}>{canSpeak?<Volume2 size={24}/>:<VolumeX size={24}/>} {tr('Listen','Слушай','Escucha')}</button></div>}
      <div className="ce-kids-controls">{(teach||feedback==='right'||isPicture)&&<button className="ce-kids-icon" aria-label={tr('Listen','Слушать','Escuchar')} onClick={()=>{if(!canSpeak)onToggleVoice();else onSpeak(target.word);}}>{canSpeak?<Volume2 size={23}/>:<VolumeX size={23}/>}</button>}
      {showScene&&<button className="ce-kids-icon" aria-label={tr('Replay','Повтор','Repetir')} onClick={()=>setReplay(n=>n+1)}><RotateCcw size={22}/></button>}</div>
      {!teach && <div className="ce-kids-answer-block">
        {mode==='spell'&&<div className="ce-kids-spelling" aria-label={tr('Missing first letter','Пропущена первая буква','Falta la primera letra')}>_ {target.word.slice(1)}</div>}
        <div className={'ce-kids-choices '+(isPicture?'ce-kids-picture-choices':'')}>
        {mode==='spell'?randomOptions(target.word[0],step).map(letter=><button className={button} key={letter} disabled={feedback==='right'} onClick={()=>choose(letter)}>{letter}</button>):
          kidsChoices(adventure,wordIndex).choices.map(w=><button className={button+(feedback==='right'&&w.id===target.id?' ce-kids-correct':'')} key={w.id} disabled={feedback==='right'} aria-label={isPicture?w.scene.accessibleText:w.word} onClick={()=>choose(w.id)}>{isPicture?wordImage(w,true):w.word}</button>)}
        </div>
        <div className="ce-kids-feedback" aria-live="polite">{feedback==='right'?<><Check size={21}/>{tr('Yes!','Верно!','¡Sí!')}</>:feedback==='retry'?<><CircleHelp size={20}/>{tr('Try again','Ещё раз','Inténtalo otra vez')}</>:null}</div>
      </div>}
      {(teach||feedback==='right')&&<button className={button+' ce-kids-primary ce-kids-next'} onClick={advance}>{tr('Next','Дальше','Siguiente')}<ArrowRight size={22}/></button>}
    </>}
  </section>;
}
