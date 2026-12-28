import React from 'react';
import { Activity, ArrowRight, BarChart3, CircleDollarSign, ClipboardCheck, CreditCard, Eye, GraduationCap, Info, MousePointer2, ShieldAlert, Target, UserRoundPlus, Users } from 'lucide-react';

export type StudioDaily = { day:string; registrations:number; events:number; eventCounts:Record<string,number> };
type PaymentState='creating'|'pending'|'confirmed'|'canceled'|'disputed'|'partially_refunded'|'chargebacked'|'review_required';
export type StudioOrder = {orderId:string;tariffId:string;amountRub:number;coins:number;state:PaymentState;createdAt:string;updatedAt:string;confirmedAt:string|null;grantedAt:string|null};
export type StudioBusiness = {authorized:true;currency:'RUB';days:number;confirmedGrossRub:number;confirmedPayments:number;checkoutsStarted:number;checkoutsConfirmed:number;coinsGrantedOrders:number;unresolvedOrders:number;paymentIssues:number;paymentCoverageSince:string|null;visitCoverageSince?:string|null;landingCoverageSince?:string|null;daily:{day:string;confirmedPayments:number;confirmedGrossRub:number;coinsGrantedOrders:number}[];recentOrders:StudioOrder[]};
export type StudioData = { authorized:true; totalUsers:number; registeredToday:number; activeToday:number; users:{id:string;nickname:string;createdAt:string|null;lastActive:string|null;lessons:number}[]; daily:StudioDaily[]; totalUserRows:number; analyticsSince:string|null; days:number; business?:StudioBusiness|null };
type Tr=(en:string,ru:string)=>string;
const card='rounded-2xl border border-slate-200 bg-white p-4 sm:p-5';
const date=(value?:string|null)=>value?value.slice(0,10):'—';
const amount=(v:number)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(v)+' ₽';
const fmt=(v:number|null|undefined)=>v==null?'—':new Intl.NumberFormat('ru-RU').format(v);
const tariff:Record<string,string>={'mini-coin-pouch':'Mini','starter-coin-pouch':'Starter','scholar-wardrobe-pass':'Scholar','meowland-collector-pack':'Collector','academy-supporter-pack':'Academy'};
export function sumEvents(rows:StudioDaily[]){return rows.reduce<Record<string,number>>((out,r)=>{for(const[k,v]of Object.entries(r.eventCounts??{}))out[k]=(out[k]??0)+v;return out;},{});}
/** Aggregate anonymous event counters cannot establish a person-level conversion or retention cohort. */
export const STUDIO_LEARNING_TARGETS = [
  { key: 'activation', percent: 40, label: ['First lesson completion','Завершение первого урока'],
    definition: ['First-time target visitors finishing a lesson in their first session','Новые целевые посетители, завершившие урок в первой сессии'] },
  { key: 'returnD1', percent: 25, label: ['Return D1','Возврат D1'],
    definition: ['Same first-time cohort returning on the following UTC day','Та же когорта новых посетителей, вернувшихся на следующий день UTC'] },
  { key: 'returnD7', percent: 10, label: ['Return D7','Возврат D7'],
    definition: ['Same eligible cohort returning on UTC day 7','Та же когорта, вернувшаяся на седьмой день UTC'] },
] as const;
export function getStudioLearningSnapshot(rows: StudioDaily[]) {
  const totals = sumEvents(rows);
  // An absent event key may mean missing instrumentation, not an observed zero.
  const count = (name: string): number | null =>
    Object.hasOwn(totals, name) && Number.isFinite(totals[name]) && totals[name] >= 0 ? totals[name] : null;
  return {
    firstStarted: count('first_lesson_started'),
    firstCompleted: count('first_lesson_completed'),
    kidsStarted: count('kids_adventure_started'),
    kidsCompleted: count('kids_adventure_completed'),
    kidsPracticeStarted: count('kids_practice_started'),
    kidsPracticeCompleted: count('kids_practice_completed'),
    correctTasks: count('lesson_task_correct'),
    signupAfterSuccess: count('signup_after_success'),
    // Keep unknown until a privacy-safe, mature cohort is measured. Never divide unrelated event totals.
    activation: null,
    returnD1: null,
    returnD7: null,
  } as const;
}
function StudioLearningTargets({tr,onOpenProduct}:{tr:Tr;onOpenProduct?:()=>void}) {
  return <section className={card} data-testid="studio-learning-targets">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold flex items-center gap-2"><Target size={18} className="text-emerald-700"/>{tr('Early learning targets','Цели первого продуктового теста')}</h2>
      {onOpenProduct && <button onClick={onOpenProduct} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">{tr('Product','Продукт')}<ArrowRight size={15}/></button>}
    </div>
    <p className="text-xs text-slate-500 mt-2">{tr('Hypotheses for the first 100 target visitors, not competitor benchmarks or actual results.','Гипотезы для первых 100 целевых посетителей, не результаты и не отраслевые нормы.')}</p>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
      {STUDIO_LEARNING_TARGETS.map(target=><div key={target.key} data-testid={'studio-learning-'+target.key} className="min-w-0 rounded-xl bg-slate-50 p-3">
        <p className="text-sm font-semibold">{tr(target.label[0],target.label[1])}</p>
        <div className="flex flex-wrap items-baseline gap-2 mt-2"><strong className="text-2xl tabular-nums" aria-label={tr('Actual unavailable','Факт неизвестен')}>—</strong><span className="text-xs font-semibold text-emerald-800">{tr('Target','Цель')}: ≥{target.percent}%</span></div>
        <p className="text-xs text-slate-500 mt-1">{tr(target.definition[0],target.definition[1])}</p>
      </div>)}
    </div>
    <p className="text-xs text-slate-500 mt-3 flex items-start gap-1"><Info size={15} className="shrink-0"/>{tr('Actual percentages unavailable: anonymous event totals cannot identify a cohort.','Факт недоступен: по анонимным счётчикам нельзя выделить когорту.')}</p>
  </section>;
}
export function StudioProduct({data,tr,live,onOpenAnalytics,onOpenPayments}:{data:StudioData;tr:Tr;live:boolean|null;onOpenAnalytics:()=>void;onOpenPayments:()=>void}) {
  const learning = getStudioLearningSnapshot(data.daily);
  const counts = [
    [tr('First lesson starts','Запуски первого урока'),learning.firstStarted],
    [tr('First lesson completions','Завершения первого урока'),learning.firstCompleted],
    [tr('Kids adventure starts','Запуски детских приключений'),learning.kidsStarted],
    [tr('Kids adventure completions','Завершения детских приключений'),learning.kidsCompleted],
    [tr('Kids practice starts','Запуски детских повторений'),learning.kidsPracticeStarted],
    [tr('Kids practice completions','Завершения детских повторений'),learning.kidsPracticeCompleted],
    [tr('Correct tasks','Верные ответы'),learning.correctTasks],
    [tr('Signup after success events','Регистрация после успеха'),learning.signupAfterSuccess],
  ] as const;
  const priorities = [
    {level:'P0',title:tr('Safe release','Безопасный выпуск'),status:tr('Release gate','Условие выпуска'),
      why:tr('Verify legacy accounts, permissions and production smoke tests before rollout.','До выпуска проверить резервную копию и импорт аккаунтов, роли и smoke-тест production.')},
    {level:'P0',title:tr('First 5 minutes','Первые 5 минут'),status:tr('Measure','Измерить'),
      why:tr('One clear mission, a scene and friendly practice. Check first-session lesson completion.','Одна понятная миссия, сцена и дружелюбная практика. Проверить завершение урока в первой сессии.')},
    {level:'P1',title:tr('Ten flagship scenes','10 лучших сцен'),status:tr('Validate learning','Проверить знания'),
      why:tr('Test the existing 3D learning loop and delayed recall before widening the catalog.','Проверить учебный цикл 3D и отложенное воспроизведение, затем расширять каталог.')},
    {level:'P1',title:tr('Review and family experience','Повторение и опыт семьи'),status:tr('Collect evidence','Собрать данные'),
      why:tr('Review mistakes in new scenes; keep child purchases and pressure out, use aggregate learning outcomes.','Повторять ошибки в новых сценах, без покупок и давления на детей; измерять знания агрегированно.')},
    {level:'P1',title:tr('Return habit','Привычка возвращаться'),status:tr('No cohort data','Нет когортных данных'),
      why:tr('Measure D1 and D7 only with privacy-safe, mature cohorts. Do not derive retention from visits or sync counts.','Измерять D1/D7 по зрелым когортам с защитой приватности. Не считать возврат по визитам или синхронизации.')},
    {level:'P2',title:tr('Adult and parent monetization','Монетизация взрослых и родителей'),status:live===null?tr('Unknown','Неизвестно'):live?tr('Checkout enabled','Оплата включена'):tr('Checkout disabled','Оплата отключена'),
      why:tr('Free first route, optional paid themes only with verified payment and account delivery.','Бесплатный первый маршрут, платные темы — только с подтверждённой оплатой и начислением.')},
    {level:'P2',title:tr('Content acquisition','Привлечение через контент'),status:tr('Hypothesis','Гипотеза'),
      why:tr('Short original clips can link to a matching learning scene; measure acquisition before scaling.','Оригинальные короткие ролики ведут к соответствующей сцене. Измерить привлечение до масштабирования.')},
  ];
  return <div className="space-y-4" data-testid="studio-product">
    <StudioLearningTargets tr={tr}/>
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{tr('Observed learning events','Зафиксированные события обучения')}</h2><button onClick={onOpenAnalytics} className="inline-flex gap-1 items-center text-sm font-semibold text-emerald-700">{tr('Analytics','Аналитика')}<ArrowRight size={15}/></button></div>
      <p className="text-xs text-slate-500 mt-2">{tr('Anonymous event totals in the selected period, not unique learners, mastery or conversion. First lesson completions may include a first kids adventure; starts use separate events. A dash means no count was returned.','Анонимные события за период, не число учеников, не освоение знаний и не конверсия. Первое детское приключение может дать завершение первого урока, но запуск учитывается отдельно. Прочерк — счётчик не получен.')}</p>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mt-3">{counts.map(([label,value])=><div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><strong className="block text-xl tabular-nums mt-1">{fmt(value)}</strong></div>)}</div>
    </section>
    <section className={card}><h2 className="font-semibold">{tr('Product priorities','Приоритеты продукта')}</h2>
      <p className="text-xs text-slate-500 mt-1">{tr('Decision checklist, not a deployment status or feature completion report.','Список решений и проверок, не отчёт о выполнении работ или деплое.')}</p>
      <ol className="divide-y divide-slate-100 mt-3">{priorities.map(item=><li className="py-3 flex gap-3 items-start" key={item.title}>
        <span className="shrink-0 px-2 py-1 rounded-lg font-semibold text-xs bg-emerald-50 text-emerald-800">{item.level}</span>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><h3 className="font-semibold text-sm">{item.title}</h3><span className="rounded-full px-2 py-1 bg-slate-100 text-slate-600 text-xs leading-tight">{item.status}</span></div><p className="text-sm text-slate-600 mt-1">{item.why}</p></div>
      </li>)}</ol>
      <button onClick={onOpenPayments} className="mt-3 inline-flex gap-1 items-center text-sm font-semibold text-emerald-700">{tr('Payments','Оплаты')}<ArrowRight size={15}/></button>
    </section>
  </div>;
}
function Metric({label,value,detail,icon:Icon}:{label:string;value:string;detail:string;icon:typeof Activity}){
  return <div className={card}><span className="inline-flex p-2 rounded-xl bg-emerald-50 text-emerald-700"><Icon size={19}/></span><p className="text-xs font-semibold text-slate-500 mt-3">{label}</p><p className="font-display text-2xl sm:text-3xl font-bold tabular-nums leading-tight mt-1">{value}</p><p className="text-xs text-slate-500 mt-1">{detail}</p></div>;
}
function Bars({title,series,format,tr,empty}:{title:string;series:{day:string;value:number}[];format:(n:number)=>string;tr:Tr;empty?:string}){
 const maximum=Math.max(0,...series.map(d=>d.value));
 return <section className={card}><div className="flex justify-between items-center gap-2"><h2 className="font-semibold">{title}</h2><BarChart3 className="text-slate-400" size={18}/></div>
 {maximum>0?<><div className="mt-5 flex items-end gap-[2px] h-32" role="img" aria-label={title}>{series.map(d=><div key={d.day} className="flex-1 min-w-0 bg-emerald-400 rounded-t-sm" title={d.day+': '+format(d.value)} style={{height:d.value?Math.max(2,100*d.value/maximum)+'%':'1px',opacity:d.value?1:.25}}/>)}</div><div className="flex justify-between mt-2 text-xs text-slate-500"><span>{series[0]?.day}</span><span>{series.at(-1)?.day}</span></div></>:<div className="mt-5 flex items-center justify-center text-slate-500 text-sm min-h-32 bg-slate-50 rounded-lg">{empty??tr('No recorded activity','Нет зарегистрированной активности')}</div>}</section>;
}
export function StudioOverview({data,tr,onOpenPayments,onOpenAnalytics,onOpenProduct}:{data:StudioData;tr:Tr;onOpenPayments:()=>void;onOpenAnalytics:()=>void;onOpenProduct?:()=>void}){
 const events=sumEvents(data.daily), b=data.business, observed=Boolean(data.analyticsSince), visitsObserved=Boolean(b?.visitCoverageSince||events.visit_started), landingObserved=Boolean(b?.landingCoverageSince||events.landing_viewed), registrations=data.daily.reduce((n,r)=>n+r.registrations,0);
 const counts=[{icon:Eye,label:tr('Browser sessions','Сессии браузера'),val:visitsObserved?events.visit_started??0:null},{icon:MousePointer2,label:tr('Landing views','Просмотры лендинга'),val:landingObserved?events.landing_viewed??0:null},{icon:ClipboardCheck,label:tr('Audience selections','Ответы онбординга'),val:observed?(events.quicksetup_completed??0)+(events.quicksetup_skipped??0):null},{icon:GraduationCap,label:tr('First lessons completed','Первые уроки завершены'),val:observed?events.first_lesson_completed??0:null},{icon:UserRoundPlus,label:tr('New accounts','Регистрации'),val:registrations},{icon:CreditCard,label:tr('Checkouts created','Начатые оплаты'),val:b?.checkoutsStarted},{icon:CircleDollarSign,label:tr('Confirmed payments','Подтверждённые оплаты'),val:b?.confirmedPayments}];
 return <div className="space-y-4" data-testid="studio-business-overview">
  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
   <Metric icon={CircleDollarSign} label={tr('Gross confirmed','Подтверждённая выручка')} value={b?amount(b.confirmedGrossRub):'—'} detail={tr('Before fees and refunds','До комиссий и возвратов')}/>
   <Metric icon={CreditCard} label={tr('Confirmed payments','Оплаты')} value={fmt(b?.confirmedPayments)} detail={tr('Provider-confirmed','По подтверждению провайдера')}/>
   <Metric icon={Eye} label={tr('Browser sessions','Сессии сайта')} value={fmt(visitsObserved?events.visit_started??0:null)} detail={tr('Client-reported; not unique people','По браузерам, не уникальные люди')}/>
   <Metric icon={Users} label={tr('New accounts','Регистрации')} value={fmt(registrations)} detail={tr('In selected period','За выбранный период')}/>
  </div>
  <StudioLearningTargets tr={tr} onOpenProduct={onOpenProduct}/>
  {!b&&<div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900" role="status"><ShieldAlert size={19} className="shrink-0"/>{tr('Payment reporting is not connected; no zero amounts are assumed.','Отчёт оплат пока не подключён. Нулевые суммы не подставляются.')}</div>}
  <section className={card}><h2 className="font-semibold mb-3">{tr('Accounts & payment attention','Аккаунты и контроль оплат')}</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">{[
    [tr('All accounts','Всего аккаунтов'),fmt(data.totalUsers)],[tr('Synced today UTC','Синхр. сегодня UTC'),fmt(data.activeToday)],[tr('Pending / review','В ожидании / проверка'),fmt(b?.unresolvedOrders)],[tr('Payment issues','Споры / возвраты'),fmt(b?.paymentIssues)]
  ].map(([label,n])=><div key={label} className="bg-slate-50 p-3 rounded-xl"><p className="text-xs text-slate-500">{label}</p><strong className="text-xl tabular-nums">{n}</strong></div>)}</div><p className="text-xs text-slate-500 mt-3">{tr('Sync activity is not daily active users. Payment issues are current states across all orders.','Синхронизации — не DAU. Проблемы оплат — текущие статусы всех заказов.')}</p></section>
  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3"><Bars title={tr('Browser sessions by day','Сессии по дням')} series={data.daily.map(d=>({day:d.day,value:d.eventCounts?.visit_started??0}))} format={n=>fmt(n)} tr={tr} empty={visitsObserved?undefined:tr('No session telemetry yet','Сессии ещё не регистрируются')}/><Bars title={tr('Gross payments by day','Подтверждённые суммы по дням')} series={(b?.daily??[]).map(d=>({day:d.day,value:d.confirmedGrossRub}))} format={amount} tr={tr} empty={b?undefined:tr('Payment data unavailable','Данные оплат недоступны')}/></div>
  <section className={card}><div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h2 className="font-semibold">{tr('Learning & sales funnel','Воронка обучения и продаж')}</h2><button onClick={onOpenAnalytics} className="inline-flex gap-1 items-center text-sm font-semibold text-emerald-700">{tr('Audience','Аудитория')}<ArrowRight size={15}/></button></div>
   <div className="divide-y divide-slate-100">{counts.map(({icon:Icon,label,val})=><div key={label} className="flex items-center gap-2 py-2.5 text-sm"><Icon size={17} className="text-slate-500"/><span>{label}</span><strong className="ml-auto tabular-nums">{fmt(val)}</strong></div>)}</div>
   <p className="text-xs text-slate-500 mt-3 flex items-start gap-1"><Info size={15} className="shrink-0"/>{tr('Steps are aggregate events, not linked individual conversions.','Шаги — агрегаты, не индивидуальная конверсия.')} {observed?tr('Telemetry since ','Данные с ')+date(data.analyticsSince):tr('Telemetry not yet recorded.','Телеметрии пока нет.')}</p>
  </section>
  <section className={card} aria-label={tr('Next action','Что требует внимания')}><h2 className="font-semibold">{tr('What needs attention','Что требует внимания')}</h2><p className="text-sm text-slate-600 mt-2">{b?.paymentIssues?tr('Review disputed, refunded or uncredited orders in the payment journal.','Проверьте спорные, возвращённые и неначисленные заказы в журнале оплат.'):!b?tr('Connect verified payment reporting before making revenue decisions.','Подключите отчёт по проверенным оплатам, прежде чем оценивать выручку.'):!visitsObserved?tr('Enable privacy-safe browser session telemetry and check the first real events.','Подключите безопасный учёт посещений и проверьте первые реальные события.'):b.checkoutsStarted>0&&b.checkoutsConfirmed===0?tr('Inspect pending checkout statuses; do not assume that attempted orders were paid.','Разберите ожидающие оплаты; созданные счета ещё не означают продажи.'):tr('Compare audience selections, lesson completions and actual payments. Work on the largest measured gap.','Сравните выбор аудитории, завершённые уроки и реальные оплаты. Улучшайте самый слабый измеренный этап.')}</p></section>
 <button onClick={onOpenPayments} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between font-semibold text-sm text-emerald-700">{tr('Payment detail','Журнал оплат')}<ArrowRight size={17}/></button>
 </div>;
}
const states:Record<PaymentState,[string,string]>={creating:['Creating','Создаётся'],pending:['Pending','Ожидание'],confirmed:['Confirmed','Подтверждена'],canceled:['Canceled','Отменена'],disputed:['Disputed','Спор'],partially_refunded:['Partial refund','Частичный возврат'],chargebacked:['Chargeback','Чарджбэк'],review_required:['Review','Проверить']};
export function StudioPayments({business:b,tr,live}:{business:StudioBusiness|null|undefined;tr:Tr;live:boolean|null}){
 if(!b)return <section className={card} data-testid="studio-payments-unavailable"><ShieldAlert className="text-amber-600" size={24}/><h2 className="mt-3 font-semibold">{tr('Payment reports unavailable','Данные оплат недоступны')}</h2><p className="text-sm text-slate-500 mt-2">{tr('Connect verified payment storage before reporting revenue. No estimates are shown.','Сначала подключите проверенное хранилище оплат. Оценочных сумм здесь нет.')}</p></section>;
 return <div className="space-y-4" data-testid="studio-payments">
 <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex gap-2 items-center text-sm"><span className={'w-2.5 h-2.5 rounded-full '+(live?'bg-emerald-600':'bg-amber-500')}/>{live===null?tr('Live checkout status unknown','Статус приёма платежей неизвестен'):live?tr('Live checkout enabled','Приём платежей включён'):tr('Live checkout disabled','Приём платежей выключен')}</div>
 <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
  <Metric icon={CircleDollarSign} label={tr('Gross confirmed','Подтверждённая выручка')} value={amount(b.confirmedGrossRub)} detail={tr('RUB • gross, not profit','RUB • валовая, не прибыль')}/>
  <Metric icon={CreditCard} label={tr('Checkouts','Созданные счета')} value={fmt(b.checkoutsStarted)} detail={tr('Confirmed from cohort: ','Подтверждено из них: ')+fmt(b.checkoutsConfirmed)}/>
  <Metric icon={ClipboardCheck} label={tr('Granted purchases','Начисленные покупки')} value={fmt(b.coinsGrantedOrders)} detail={tr('Durable account credit','Начисление зафиксировано в БД')}/>
  <Metric icon={ShieldAlert} label={tr('Payment issues','Проблемные оплаты')} value={fmt(b.paymentIssues)} detail={tr('Disputes, refunds, review','Споры, возвраты, проверка')}/>
 </div>
 <section className={card}><h2 className="font-semibold">{tr('Payment journal','Журнал оплат')}</h2><p className="text-xs text-slate-500 mt-1 mb-3">{tr('Latest 50 orders matching the period. Confirmation time = event received. Net proceeds, fees and refund amounts are not known.','До 50 заказов за период. Дата оплаты — момент получения подтверждения. Чистая выручка, комиссии и суммы возвратов не известны.')}</p>
 <div className="overflow-x-auto"><table className="w-full text-left text-sm whitespace-nowrap"><thead className="text-xs text-slate-500 border-b border-slate-200"><tr><th className="py-2">{tr('Order','Заказ')}</th><th>{tr('Tariff','Тариф')}</th><th>{tr('Amount','Сумма')}</th><th>{tr('Status','Статус')}</th><th>{tr('Confirmed','Подтверждение')}</th><th>{tr('Granted','Начисление')}</th></tr></thead><tbody>{b.recentOrders.map(o=><tr key={o.orderId} className="border-b border-slate-100"><td className="py-3 pr-3 font-mono text-xs text-slate-500" title={o.orderId}>{o.orderId.slice(0,8)} · {date(o.createdAt)}</td><td className="pr-3 font-medium">{tariff[o.tariffId]??o.tariffId}</td><td className="pr-3 font-semibold tabular-nums">{amount(o.amountRub)}</td><td className="pr-3"><span className={'rounded-full px-2 py-1 text-xs font-semibold '+(o.state==='confirmed'?'bg-emerald-100 text-emerald-900':o.state==='canceled'?'bg-slate-100 text-slate-600':'bg-amber-100 text-amber-900')}>{tr(...(states[o.state]??['Unknown','Неизвестно']))}</span></td><td className="pr-3">{date(o.confirmedAt)}</td><td>{o.grantedAt?tr('Yes','Да'):'—'}</td></tr>)}</tbody></table></div>
 {!b.recentOrders.length&&<p className="rounded-xl bg-slate-50 py-8 text-center mt-3 text-sm text-slate-500">{tr('No orders recorded in this period','За этот период заказов нет')}</p>}
 </section></div>;
}
