import React, { useEffect, useState } from 'react';
import { Activity, ArrowLeft, BookOpen, Cat, ChartNoAxesCombined, ChevronLeft, ChevronRight, CircleHelp, Database, LayoutDashboard, LockKeyhole, RefreshCw, Search, Settings, UserRound, Users } from 'lucide-react';

type Daily = { day: string; registrations: number; events: number; eventCounts: Record<string, number> };
type UserRow = { id: string; nickname: string; createdAt: string | null; lastActive: string | null; lessons: number };
type StudioData = { authorized: true; totalUsers: number; registeredToday: number; activeToday: number; users: UserRow[]; daily: Daily[]; totalUserRows: number; analyticsSince: string | null; days: number };
const tabs = [
  { id: 'overview', en: 'Overview', ru: 'Обзор', icon: LayoutDashboard },
  { id: 'users', en: 'Users', ru: 'Пользователи', icon: Users },
  { id: 'learning', en: 'Learning', ru: 'Обучение', icon: BookOpen },
  { id: 'analytics', en: 'Analytics', ru: 'Аналитика', icon: ChartNoAxesCombined },
  { id: 'settings', en: 'Settings', ru: 'Настройки', icon: Settings },
] as const;
const fmt = (value: string | null) => value ? value.slice(0, 10) : '—';

export default function StudioView() {
  const [ru, setRu] = useState(() => navigator.language.startsWith('ru'));
  const tr = (en: string, russian: string) => ru ? russian : en;
  const [tab, setTab] = useState<typeof tabs[number]['id']>('overview');
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [rev, setRev] = useState(0);
  const [data, setData] = useState<StudioData | null>(null);
  const [status, setStatus] = useState<'loading'|'ready'|'login'|'denied'|'unavailable'>('loading');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading'); setData(null);
    void fetch(`/api/admin/studio?days=${days}&offset=${page * 50}`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async (r) => {
        if (controller.signal.aborted) return;
        if (r.status === 401) { setStatus('login'); return; }
        if (r.status === 403) { setStatus('denied'); return; }
        if (!r.ok) throw new Error('Unavailable');
        const result = await r.json() as StudioData;
        if (!result.authorized || !Array.isArray(result.daily) || !Array.isArray(result.users)) throw new Error('Invalid');
        if (!controller.signal.aborted) { setData(result); setStatus('ready'); }
      }).catch(() => { if (!controller.signal.aborted) setStatus('unavailable'); });
    return () => controller.abort();
  }, [days,page,rev]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const res = await fetch('/api/auth/login',{ method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json','X-Requested-With':'CatenglishApp'}, body:JSON.stringify({email,password}) });
      if (!res.ok) throw new Error('Login failed');
      setPassword(''); setRev(v=>v+1);
    } catch { setError(tr('Sign-in failed. Check your account and try again.','Не удалось войти. Проверьте данные аккаунта.')); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true);
    try {
      const r=await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',headers:{'X-Requested-With':'CatenglishApp'}});
      if(!r.ok) throw new Error('Logout failed');
      setData(null);setStatus('login');setRev(v=>v+1);
    } catch {setError(tr('Could not sign out. Try again.','Не удалось выйти. Повторите попытку.'));}
    finally {setBusy(false);}
  }

  const card='rounded-2xl border border-slate-200 bg-white p-4 sm:p-5';
  const button='inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50';
  const totals = (data?.daily ?? []).reduce<Record<string,number>>((sum,row)=>{
    for(const [key,value] of Object.entries(row.eventCounts ?? {})) sum[key]=(sum[key]??0)+value;
    return sum;
  },{});
  const visibleUsers=(data?.users ?? []).filter(u=>u.nickname.toLocaleLowerCase().includes(query.toLocaleLowerCase()) || u.id.includes(query));
  return <div className="min-h-screen bg-[#f8faf9] text-slate-900">
    <header className="border-b border-slate-200 bg-white sticky top-0 z-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <a href="/?landing=0" className="inline-flex items-center gap-2 font-display font-bold text-lg whitespace-nowrap"><Cat className="h-6 w-6 text-emerald-600"/>CatEnglish <span className="text-xs font-semibold text-slate-500">Studio</span></a>
        <div className="flex gap-2 items-center"><button className={button} onClick={()=>setRu(!ru)}>{ru?'EN':'RU'}</button><a className={button} href="/"><ArrowLeft size={15}/>{tr('App','Приложение')}</a>{status==='ready'||status==='denied'?<button className={button} disabled={busy} onClick={logout}>{tr('Exit','Выйти')}</button>:null}</div>
      </div>
    </header>
    {status!=='ready'||!data ? <main className="max-w-md mx-auto px-4 py-16"><section className={card}>
      <LockKeyhole className="text-emerald-600 w-9 h-9 mb-5"/><h1 className="font-display text-xl font-bold">{tr('CatEnglish Studio','CatEnglish Studio')}</h1>
      <p className="text-sm mt-2 text-slate-500">{status==='loading'?tr('Checking access…','Проверка доступа…'):status==='login'?tr('Sign in with your administrator account.','Войдите в аккаунт администратора.'):status==='denied'?tr('This account has no administrator role.','У аккаунта нет роли администратора.'):tr('The dedicated database is not available yet.','Выделенная база данных пока недоступна.')}</p>
      {status==='login'&&<form className="mt-5 space-y-3" onSubmit={login}><label className="block text-xs font-semibold">Email<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 mt-1 bg-white"/></label><label className="block text-xs font-semibold">{tr('Password','Пароль')}<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 mt-1 bg-white"/></label><button disabled={busy} className="w-full h-10 rounded-xl bg-emerald-600 text-white font-semibold text-sm">{tr('Sign in','Войти')}</button></form>}
      {status==='unavailable'&&<button className={button+' mt-4'} onClick={()=>setRev(v=>v+1)}><RefreshCw size={14}/>{tr('Retry','Повторить')}</button>}
      {error&&<p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
    </section></main> : <div className="mx-auto max-w-[1440px] flex flex-col md:flex-row gap-4 sm:gap-6 p-4 sm:p-6">
      <nav aria-label="Studio" className="flex md:flex-col gap-1 overflow-x-auto md:w-52 md:shrink-0">{tabs.map(item=><button key={item.id} onClick={()=>setTab(item.id)} aria-current={tab===item.id?'page':undefined} className={`flex items-center gap-2 whitespace-nowrap shrink-0 h-10 px-3 rounded-xl text-sm font-semibold text-left ${tab===item.id?'bg-emerald-100 text-emerald-900':'hover:bg-white text-slate-600'}`}><item.icon size={17}/>{ru?item.ru:item.en}</button>)}</nav>
      <main className="flex-1 min-w-0 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap"><h1 className="font-display font-bold text-2xl">{ru?tabs.find(t=>t.id===tab)?.ru:tabs.find(t=>t.id===tab)?.en}</h1><div className="flex items-center gap-2"><select aria-label={tr('Period','Период')} className={button} value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(d=><option key={d} value={d}>{d} {tr('days','дн.')}</option>)}</select><button className={button} onClick={()=>setRev(v=>v+1)} aria-label={tr('Refresh','Обновить')}><RefreshCw size={16}/></button></div></div>
        {error&&<p role="alert" className="text-sm text-rose-600">{error}</p>}
        {tab==='overview'&&<>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{[{icon:Users,label:tr('Accounts','Аккаунты'),val:data.totalUsers},{icon:UserRound,label:tr('New today (UTC)','Новые сегодня (UTC)'),val:data.registeredToday},{icon:Activity,label:tr('Synced today (UTC)','Синхронизации сегодня (UTC)'),val:data.activeToday}].map(k=><div key={k.label} className={card}><k.icon size={20} className="text-emerald-600"/><p className="text-xs text-slate-500 mt-3">{k.label}</p><p className="font-display text-3xl font-bold tabular-nums mt-1">{k.val.toLocaleString()}</p></div>)}</div>
          <section className={card}><h2 className="font-semibold">{tr('Registrations','Регистрации')}</h2><div className="mt-5 flex items-end gap-1 h-28 overflow-hidden" role="img" aria-label={tr('Daily registrations','Регистрации по дням')}>{data.daily.map(d=><div key={d.day} className="flex-1 min-w-0 bg-emerald-400 rounded-t-sm" title={`${d.day}: ${d.registrations}`} style={{height:`${Math.max(1,d.registrations*100/Math.max(1,...data.daily.map(i=>i.registrations)))}%`}}/>)}</div><div className="flex justify-between mt-2 text-xs text-slate-500"><span>{data.daily[0]?.day}</span><span>{data.daily.at(-1)?.day}</span></div></section>
        </>}
        {tab==='users'&&<section className={card}><div className="flex items-center gap-2 mb-3"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr('Search this page','Поиск на странице')} className="w-full h-10 outline-none bg-transparent text-sm"/></div><div className="overflow-x-auto"><table className="w-full text-sm text-left whitespace-nowrap"><thead className="text-xs text-slate-500 border-b border-slate-200"><tr><th className="py-3">{tr('Name','Имя')}</th><th className="px-3">{tr('Joined','Дата регистрации')}</th><th className="px-3">{tr('Last sync','Синхронизация')}</th><th>{tr('Lessons','Уроки')}</th></tr></thead><tbody>{visibleUsers.map(u=><tr key={u.id} className="border-b border-slate-100"><td className="py-3 pr-3 font-semibold">{u.nickname}<small className="block text-slate-500 font-normal">{u.id.slice(0,8)}</small></td><td className="px-3">{fmt(u.createdAt)}</td><td className="px-3">{fmt(u.lastActive)}</td><td>{u.lessons}</td></tr>)}</tbody></table>{!visibleUsers.length&&<p className="text-sm text-slate-500 py-6">{tr('No accounts on this page.','На этой странице нет аккаунтов.')}</p>}</div><footer className="flex justify-between items-center gap-2 mt-3"><span className="text-xs text-slate-500">{data.totalUserRows} {tr('accounts','аккаунтов')}</span><div className="flex gap-2"><button className={button} disabled={page===0} onClick={()=>setPage(v=>v-1)} aria-label={tr('Previous','Назад')}><ChevronLeft size={16}/></button><button className={button} disabled={(page+1)*50>=data.totalUserRows} onClick={()=>setPage(v=>v+1)} aria-label={tr('Next','Далее')}><ChevronRight size={16}/></button></div></footer></section>}
        {tab==='analytics'&&<section className={card} data-testid="studio-audience"><h2 className="font-semibold">{tr('Audience qualification','Квалификация аудитории')}</h2><p className="text-xs text-slate-500 mb-4">{tr('Anonymous onboarding selections, not unique visitors.','Анонимные ответы онбординга, не уникальные посетители.')}</p><div className="grid grid-cols-3 gap-2 mb-4">{[[tr('Landing views','Просмотры'),totals.landing_viewed??0],[tr('Setup starts','Начали'),totals.audience_setup_started??0],[tr('Selections','Ответили'),(totals.quicksetup_completed??0)+(totals.quicksetup_skipped??0)]].map(([label,n])=><div key={label} className="rounded-lg bg-emerald-50 p-2"><p className="text-xs text-slate-600">{label}</p><strong className="text-lg tabular-nums">{n}</strong></div>)}</div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{[
          [tr('Age group','Возраст'),[['audience_age_kids',tr('Kids 6–11','Дети 6–11')],['audience_age_teens',tr('Teens 12–17','Подростки 12–17')],['audience_age_adults',tr('Adults 18+','Взрослые 18+')]]],
          [tr('Learner','Кто учится'),[['audience_for_self',tr('Self','Для себя')],['audience_for_child',tr('Child','Для ребёнка')],['audience_for_students',tr('Students','Для учеников')],['audience_for_unknown',tr('Unspecified','Не указано')]]],
          [tr('Goal','Цель'),[['audience_goal_speak',tr('Speaking','Разговор')],['audience_goal_school',tr('School','Школа')],['audience_goal_travel',tr('Travel','Путешествия')],['audience_goal_work_study',tr('Work or study','Работа / учёба')],['audience_goal_unknown',tr('Unspecified','Не указано')]]],
          [tr('Level','Уровень'),[['audience_level_a1','A1'],['audience_level_a2','A2'],['audience_level_b1plus','B1+']]],
        ].map(([heading,rows])=><div key={heading as string} className="rounded-xl border border-slate-100 p-3"><h3 className="font-semibold text-sm mb-2">{heading as string}</h3>{(rows as string[][]).map(([key,label])=><div key={key} className="flex justify-between gap-2 py-1.5 text-sm"><span>{label}</span><strong className="tabular-nums">{totals[key]??0}</strong></div>)}</div>)}</div></section>}
        {(tab==='learning'||tab==='analytics')&&<section className={card}><h2 className="font-semibold mb-1">{tr('Product events','События продукта')}</h2><p className="text-xs text-slate-500 mb-4">{tr('Reported actions, not unique users or verified conversion.','Количество событий, не уникальные пользователи или подтверждённая конверсия.')} {data.analyticsSince?fmt(data.analyticsSince):tr('No recorded events yet.','Событий пока нет.')}</p><div className="divide-y divide-slate-100">{Object.entries(totals).filter(([k])=>tab!=='learning'||/lesson|warmup|quicksetup|demo/.test(k)).sort((a,b)=>b[1]-a[1]).map(([k,v])=><div className="flex items-center justify-between gap-3 py-3" key={k}><span className="text-sm break-all">{k.replaceAll('_',' ')}</span><span className="font-semibold tabular-nums">{v.toLocaleString()}</span></div>)}</div>{!Object.keys(totals).length&&<p className="text-sm text-slate-500 py-3">{tr('Waiting for real activity.','Ожидаем реальную активность.')}</p>}</section>}
        {tab==='settings'&&<section className={card}><div className="flex items-center gap-3"><Database className="text-emerald-600"/><div><h2 className="font-semibold">Supabase</h2><p className="text-xs text-slate-500">{tr('Private database • role checked on each request','Закрытая БД • роль проверяется на каждом запросе')}</p></div></div><div className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600 flex gap-2"><CircleHelp size={18} className="shrink-0"/>{tr('This studio is read-only. Account roles are managed securely in the database. Retention and purchases are not estimated.','Админка пока только для чтения. Роли назначаются в БД. Удержание и оплаты не оцениваются без фактических данных.')}</div></section>}
      </main>
    </div>}
  </div>;
}
