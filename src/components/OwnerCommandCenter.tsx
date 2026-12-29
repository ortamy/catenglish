import { BookOpen, ChartNoAxesCombined, CreditCard, FlaskConical, Gamepad2, ShieldCheck, Shirt, Target, Users } from 'lucide-react';
import type { LinkedAccountSummary } from '../types/multiplayer';

type Props = { locale: string; account?: LinkedAccountSummary | null; onShop?: () => void; onWorld?: () => void; onRooms?: () => void; studio?: boolean };
export function OwnerCommandCenter({locale,account,onShop,onWorld,onRooms,studio=false}: Props) {
  const tr = (en:string,ru:string,es:string) => locale==='ru'?ru:locale==='es'?es:en;
  const timestamp = account?.lastSyncedAt ? new Date(account.lastSyncedAt) : null;
  const sync = timestamp && Number.isFinite(timestamp.getTime()) ? timestamp.toLocaleString(locale) : '—';
  const linkClass='flex min-w-0 items-center gap-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-2.5 sm:p-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] hover:border-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600';
  return <section data-testid="owner-command-center" aria-label={tr('Owner commands','Пульт владельца','Panel del propietario')} className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 sm:p-5 space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] flex gap-2 items-center"><ShieldCheck className="text-emerald-600 shrink-0" size={20}/>{tr('Owner control','Пульт владельца','Panel del propietario')}</h2>
        <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1">{tr('Verified administrator','Администратор подтверждён','Administrador verificado')}{account&&<> · {tr('Last account sync:','Последняя синхронизация:','Última sincronización:')} <span className="tabular-nums">{sync}</span></>}</p>
      </div>
      <span className="rounded-full bg-emerald-100 text-emerald-900 font-semibold text-xs py-1 px-2.5 whitespace-nowrap">ADMIN ∞</span>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {!studio?<a data-testid="owner-command-studio" href="/studio" className={linkClass}><ChartNoAxesCombined size={17} className="shrink-0 text-emerald-600"/>{tr('Studio','Студия','Estudio')}</a>:<a href="/studio?tab=product" className={linkClass}><Target size={17} className="shrink-0 text-emerald-600"/>{tr('Product','Продукт','Producto')}</a>}
      <a data-testid="owner-command-payments" href="/studio?tab=payments" className={linkClass}><CreditCard size={17} className="shrink-0 text-emerald-600"/>{tr('Payments','Оплаты','Pagos')}</a>
      <a data-testid="owner-command-lessons" href="/owner-qa?tab=lessons" className={linkClass}><BookOpen size={17} className="shrink-0 text-emerald-600"/>{tr('Lessons','Уроки','Lecciones')}</a>
      <a data-testid="owner-command-games" href="/owner-qa?tab=games" className={linkClass}><Gamepad2 size={17} className="shrink-0 text-emerald-600"/>{tr('Games','Игры','Juegos')}</a>
      <a href="/owner-qa?tab=audience" className={linkClass}><Users size={17} className="shrink-0 text-emerald-600"/>{tr('Paths','Пути','Rutas')}</a>
      {onShop?<button data-testid="owner-command-shop" type="button" onClick={onShop} className={linkClass}><Shirt size={17} className="shrink-0 text-emerald-600"/>{tr('Shop','Магазин','Tienda')}</button>:<a href="/owner-qa?tab=catalog" className={linkClass}><Shirt size={17} className="shrink-0 text-emerald-600"/>{tr('Catalog','Каталог','Catálogo')}</a>}
      {onWorld&&<button data-testid="owner-command-world" type="button" onClick={onWorld} className={linkClass}><Gamepad2 size={17} className="shrink-0 text-emerald-600"/>Meowland</button>}
      {onRooms&&<button data-testid="owner-command-rooms" type="button" onClick={onRooms} className={linkClass}><Users size={17} className="shrink-0 text-emerald-600"/>{tr('Rooms','Комнаты','Salas')}</button>}
      {!studio&&<a href="/owner-qa?tab=catalog" className={linkClass}><FlaskConical size={17} className="shrink-0 text-emerald-600"/>{tr('Preview','Примерка','Prueba')}</a>}
    </div>
    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">{tr('QA is isolated: no rewards, payments or saved learning progress. Live rooms verify moderation independently.','QA изолирован: без наград, оплат и сохранения прогресса. Права в живой комнате проверяются отдельно.','QA aislado: sin premios, pagos ni progreso guardado. Los permisos de salas se verifican por separado.')}</p>
  </section>;
}
