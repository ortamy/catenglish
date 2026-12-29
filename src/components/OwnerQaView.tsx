import { useState, lazy, Suspense } from 'react';
import { ArrowLeft, BookOpen, Coins, FlaskConical, Gamepad2, RotateCcw, Shirt, Users } from 'lucide-react';
import { ownerQaTabFromSearch, type OwnerQaTab } from '../engine/ownerCommandRoutes';
import { useQaAccess } from './OwnerQaLauncher';
import { QA_CATALOG, qaCatalogKey } from '../engine/ownerQaCatalog';
import { GAME_MODES } from '../engine/gamesCatalog';
import { createInitialProgress } from '../engine/progressEngine';
import { resolveAudiencePathSettings } from '../engine/audienceOnboardingEngine';
import { I18nProvider } from '../context/I18nContext';
import type { AgeTrack, CatPersonaId } from '../types/learning';
import type { UiLocale } from '../i18n/index';

const ItemPreview = lazy(() => import('./Interactive3DItemPreview').then(m => ({default:m.Interactive3DItemPreview})));
const ModePortrait = lazy(() => import('./GameModePortrait3D').then(m => ({default:m.GameModePortrait3D})));
const Arcade = lazy(() => import('./ArcadeView').then(m => ({default:m.ArcadeView})));
const Kids = lazy(() => import('./KidsExperience'));
const noOp = () => {};
const button = 'inline-flex h-9 md:h-10 items-center justify-center gap-2 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 whitespace-nowrap hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600';
const card = 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-6';
const initialLocale = (): UiLocale => navigator.language.startsWith('ru') ? 'ru' : navigator.language.startsWith('es') ? 'es' : 'en';
const Lessons = lazy(() => import('./OwnerQaLessons'));

export default function OwnerQaView() {
  // This is a separate entry point: App never mounts, so its account sync, analytics,
  // payment, reward and multiplayer effects never run for the sandbox.
  const access = useQaAccess(null, true, true);
  if (access !== 'allowed') return <main className="min-h-screen bg-[#f8faf9] p-6 text-slate-900">
    <section className={card+' mx-auto max-w-md'}>
      <FlaskConical className="text-emerald-600 mb-3" />
      <h1 className="font-display text-xl font-bold">Owner QA</h1>
      <p role="status" className="text-sm mt-2 mb-5">{access === 'checking' ? 'Checking administrator access…' : access === 'denied' ? 'Administrator account required.' : 'Access check unavailable. Preview disabled.'}</p>
      <a href="/studio" className={button}><ArrowLeft size={16}/>Studio</a>
    </section>
  </main>;
  return <Sandbox />;
}

function Sandbox() {
  const [locale, setLocale] = useState<UiLocale>(initialLocale);
  const tr = (en: string, ru: string, es: string) => locale==='ru'?ru:locale==='es'?es:en;
  const [tab, setTab] = useState<OwnerQaTab>(()=>ownerQaTabFromSearch(window.location.search));
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [selected, setSelected] = useState(qaCatalogKey(QA_CATALOG[0]));
  const [persona,setPersona] = useState<CatPersonaId>('classic');
  const [track,setTrack] = useState<AgeTrack>('kids');
  const [testProgress,setTestProgress] = useState(() => ({...createInitialProgress('kids'), voiceEnabled:false, soundEnabled:false}));
  const [revision,setRevision] = useState(0);
  const [mode,setMode] = useState(GAME_MODES[0].id);
  const [reduced,setReduced] = useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const localName = (item: typeof QA_CATALOG[number]) => locale==='ru'?(item.ruName??item.name):locale==='es'?(item.esName??item.name):item.name;
  const filtered = QA_CATALOG.filter(item => (kind==='all'||item.descriptor.kind===kind) && localName(item).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const item = filtered.find(entry=>qaCatalogKey(entry)===selected) ?? filtered[0];
  const modeSpec = GAME_MODES.find(m=>m.id===mode)!;
  const audience = resolveAudiencePathSettings({track, preferredCefrLevel:'A1', learnerFor:track==='kids'?'child':'self', mainLearningGoal:'skipped'});
  function reset() {
    setSelected(qaCatalogKey(QA_CATALOG[0])); setKind('all'); setQuery(''); setPersona('classic');
    setTrack('kids'); setTestProgress({...createInitialProgress('kids'),voiceEnabled:false,soundEnabled:false});
    setMode(GAME_MODES[0].id); setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches); setRevision(n=>n+1); setTab('catalog');
  }
  return <I18nProvider locale={locale} scaffoldingMode={audience.scaffoldingMode}>
    <div className="min-h-screen bg-[#f8faf9] text-slate-900 pb-24">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto p-3 flex items-center gap-2 flex-wrap">
          <a href="/" className={button}><ArrowLeft size={16}/>{tr('App','Выход','Salir')}</a>
          <div className="mr-auto font-display font-bold flex items-center gap-2"><FlaskConical className="text-emerald-600" size={19}/>Owner QA</div>
          <a href="/studio" className={button} data-testid="qa-studio-link">Studio</a>
          <select className={button} aria-label="Language" value={locale} onChange={e=>setLocale(e.target.value as UiLocale)}><option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option></select>
          <span data-testid="qa-unlimited-coins" className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 text-emerald-800 px-3 font-bold text-sm"><Coins size={16}/> ∞ <small>{tr('Test','Тест','Prueba')}</small></span>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4">
        <p className="text-sm text-slate-600">{tr('Preview only. Unlimited test attempts; no actual ownership, payments, coins, saved progress, analytics or AI requests. Changes reset when you leave.','Только проверка. Неограниченные тестовые действия; без реальных покупок, монет, сохранения прогресса, аналитики и запросов ИИ. Выход сбрасывает состояние.','Solo pruebas. Sin compras, monedas, progreso guardado, analítica ni solicitudes de IA reales. Los cambios se borran al salir.')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex gap-1 items-center text-xs font-semibold"><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/>{tr('Reduced motion','Меньше анимации','Movimiento reducido')}</label>
          <label className="inline-flex gap-1 items-center text-xs font-semibold">{tr('Track','Путь','Ruta')}<select value={track} className={button} onChange={e=>setTrack(e.target.value as AgeTrack)}>{(['kids','teens','adults'] as const).map(t=><option key={t}>{t}</option>)}</select></label>
        </div>
        <Suspense fallback={<p role="status">Loading…</p>}>
        {tab==='lessons'&&<Lessons key={revision} track={track} persona={persona} reduced={reduced}/>}
        {tab==='catalog'&&<section className={card+' grid md:grid-cols-2 gap-5'}>
          <div className="min-w-0 space-y-3">
            <h1 className="font-display font-bold text-xl">{tr('Item preview','Примерка','Vista previa')} <small className="text-slate-500">{QA_CATALOG.length}</small></h1>
            <label className="block text-sm font-semibold">{tr('Category','Категория','Categoría')}
              <select className="block w-full h-10 mt-1 rounded-xl border border-slate-200 px-3" value={kind} onChange={e=>setKind(e.target.value)}>
                {['all',...new Set(QA_CATALOG.map(e=>e.descriptor.kind))].map(k=><option key={k}>{k}</option>)}
              </select>
            </label>
            <input aria-label={tr('Search','Поиск','Buscar')} placeholder={tr('Search','Поиск','Buscar')} className="w-full h-10 border border-slate-200 rounded-xl px-3" value={query} onChange={e=>setQuery(e.target.value)}/>
            <div className="max-h-[32vh] overflow-auto border rounded-xl border-slate-200 divide-y divide-slate-100" data-testid="qa-catalog-list">
              {filtered.map(entry=><button key={qaCatalogKey(entry)} className={'w-full flex text-left gap-2 items-center p-3 text-sm '+(item&&qaCatalogKey(entry)===qaCatalogKey(item)?'bg-emerald-100 text-emerald-900':'hover:bg-slate-50')} onClick={()=>setSelected(qaCatalogKey(entry))}><span className="flex-1 min-w-0">{localName(entry)}</span><small>{entry.crypto?'Crypto':entry.descriptor.kind}</small></button>)}
              {!filtered.length&&<p className="p-4 text-sm">{tr('No matches','Нет совпадений','Sin resultados')}</p>}
            </div>
          </div>
          {item&&<div className="min-w-0">
            <div className="h-64 bg-slate-50 rounded-2xl overflow-hidden">
              <ItemPreview descriptor={item.descriptor} persona={persona} accentHex={item.accentHex} ariaLabel={localName(item)} className="w-full h-full" reducedMotion={reduced} testId="qa-item-3d"/>
            </div>
            <h2 className="font-display text-lg font-bold mt-3">{localName(item)}</h2>
            <p className="text-xs text-slate-500 mb-3">{item.crypto?tr('Crypto cosmetic · visual only','Криптопредмет · только визуал','Objeto cripto · solo visual'):tr('All items can be previewed without spending.','Все предметы доступны для примерки без затрат.','Prueba todos los objetos sin gastar.')}</p>
            <select aria-label={tr('Persona','Персонаж','Personaje')} className={button} value={persona} onChange={e=>setPersona(e.target.value as CatPersonaId)}><option value="classic">Classic</option><option value="pink-teacher">Pink teacher</option></select>
          </div>}
        </section>}
        {tab==='games'&&<section className={card+' space-y-3'}>
          <h1 className="font-display font-bold text-xl">{tr('Game modes','Режимы','Modos')}</h1>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{GAME_MODES.map(m=><button key={m.id} className={'rounded-xl border p-3 text-left text-sm '+(mode===m.id?'border-emerald-500 bg-emerald-50':'border-slate-200')} onClick={()=>setMode(m.id)}>{m.title}</button>)}</div>
          <div className="flex flex-col sm:flex-row gap-4 items-center"><ModePortrait modeId={mode} sizeClassName="w-40 h-40 rounded-2xl" hovered reducedMotion={reduced}/><div><h2 className="font-bold">{modeSpec.title}</h2><p className="text-sm text-slate-600">{modeSpec.tagline}</p><p className="text-xs mt-2 text-slate-500">{tr('Portrait preview; live networked modes are not hooked up.','Превью режима; сетевые режимы не подключены в тестовой зоне.','Vista visual; los modos en red no están conectados.')}</p></div></div>
          <div className="flex gap-2 flex-wrap"><button className={button} onClick={()=>setTab('arcade')}>{tr('Arcade','Аркада','Arcade')} ✓</button><button className={button} onClick={()=>setTab('kids')}>{tr('Kids','Дети','Niños')} ✓</button></div>
        </section>}
        {tab==='audience'&&<section className={card+' space-y-3'}>
          <h1 className="font-display font-bold text-xl">{tr('Audience variants','Аудитории','Audiencias')}</h1>
          <div className="flex flex-wrap gap-2">{(['kids','teens','adults'] as const).map(t=><button className={button+(track===t?' !bg-emerald-100':'')} key={t} onClick={()=>setTrack(t)}>{t}</button>)}</div>
          <div className="rounded-xl bg-slate-50 p-4"><p>{audience.defaultHomeView}</p><p className="text-sm text-slate-600">A1 · {audience.scaffoldingMode} · {audience.learnerFor}</p></div>

          <p className="text-xs text-slate-500">{tr('Uses the audience resolver; the full teen/adult home is not mounted in QA.','Проверяется выбор пути; полные экраны подростков и взрослых здесь не загружаются.','Comprueba la ruta; no monta la pantalla completa de jóvenes/adultos.')}</p>
          {track==='kids'&&<button className={button} onClick={()=>setTab('kids')}>{tr('Play','Играть','Jugar')}</button>}
        </section>}
        {tab==='arcade'&&<section className={card}><Arcade key={revision} showRussian={locale==='ru'} professorAccessories={false} catPersona={persona} reducedMotion={reduced} onSpeak={noOp}/></section>}
        {tab==='kids'&&<section className={card}><Kids key={revision} progress={{...testProgress,reducedMotion:reduced}} isLinked={false} onActivate={noOp} onComplete={id=>setTestProgress(p=>({...p,kidsAdventureCompletedIds:[...new Set([...(p.kidsAdventureCompletedIds??[]),id])]}))} onAdventureStart={noOp} onSpeak={noOp} onStop={noOp} onToggleVoice={noOp} onLocale={setLocale} onToggleReducedMotion={()=>setReduced(x=>!x)} onAccount={noOp} onAdult={()=>setTab('audience')} onGrammar={()=>setTab('games')} onLegal={noOp}/></section>}
        </Suspense>
      </main>
      <nav aria-label="Owner QA" className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex max-w-[calc(100%-1rem)] items-center gap-0.5 p-1.5 bg-slate-900 text-white rounded-full shadow-lg border border-slate-700">
        {([{id:'catalog',icon:Shirt,label:tr('Items','Вещи','Objetos')},{id:'games',icon:Gamepad2,label:tr('Games','Игры','Juegos')},{id:'audience',icon:Users,label:tr('Paths','Пути','Rutas')},{id:'lessons',icon:BookOpen,label:tr('Lessons','Уроки','Clases')}] as const).map(t=><button key={t.id} aria-current={tab===t.id?'page':undefined} onClick={()=>setTab(t.id)} className={'h-9 md:h-10 rounded-full px-1.5 sm:px-4 flex items-center gap-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap '+(tab===t.id?'bg-emerald-400 text-slate-950':'hover:bg-slate-700')}><t.icon size={15}/>{t.label}</button>)}
        <button className="h-9 md:h-10 rounded-full px-2 hover:bg-slate-700" title={tr('Reset','Сброс','Reiniciar')} aria-label={tr('Reset','Сброс','Reiniciar')} onClick={reset}><RotateCcw size={16}/></button>
      </nav>
    </div>
  </I18nProvider>;
}
