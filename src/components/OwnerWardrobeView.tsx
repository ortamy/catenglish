import { useState } from 'react';
import { ArrowLeft, Check, Coins, FlaskConical, Search, Shirt } from 'lucide-react';
import { QA_CATALOG, qaCatalogKey, resolveQaFittingOutfits } from '../engine/ownerQaCatalog';
import { Interactive3DItemPreview } from './Interactive3DItemPreview';
import { useI18n } from '../context/I18nContext';
import type { CatPersonaId, CatOutfitId } from '../types/learning';

const button='inline-flex h-9 sm:h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 whitespace-nowrap hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600';

/**
 * Role-derived access to the entire current catalog. This view never mounts the
 * purchasing storefront, receives no mutable progress, and owns local-only fittings.
 * Crypto items are artwork previews, not payment/on-chain ownership.
 */
export default function OwnerWardrobeView({onBack,onRealStore,reducedMotion,onFitOutfits}:{onBack:()=>void;onRealStore:()=>void;reducedMotion:boolean;onFitOutfits:(ids:CatOutfitId[]|null)=>void}) {
  const {locale}=useI18n();
  const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const [category,setCategory]=useState('all');
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState(qaCatalogKey(QA_CATALOG[0]));
  const [equipped,setEquipped]=useState<string|null>(null);
  const [persona,setPersona]=useState<CatPersonaId>('classic');
  const name=(e:typeof QA_CATALOG[number])=>locale==='ru'?e.ruName??e.name:locale==='es'?e.esName??e.name:e.name;
  const filtered=QA_CATALOG.filter(e=>(category==='all'||e.descriptor.kind===category)&&name(e).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const item=filtered.find(e=>qaCatalogKey(e)===selected)??filtered[0];
  const equippedItem=QA_CATALOG.find(e=>qaCatalogKey(e)===equipped);
  return <section data-testid="owner-wardrobe" className="rounded-2xl border border-slate-200 bg-white text-slate-900 p-4 sm:p-6 space-y-4">
    <div className="flex flex-wrap items-center gap-2">
      <button className={button} onClick={onBack} aria-label={tr('Back','Назад','Atrás')}><ArrowLeft size={16}/></button>
      <div className="mr-auto"><h1 className="font-display text-xl font-bold">{tr('Owner wardrobe','Гардероб владельца','Colección de propietario')}</h1><p className="text-xs text-slate-600">{QA_CATALOG.length} {tr('items available automatically','предметов доступны автоматически','objetos disponibles automáticamente')}</p></div>
      <span data-testid="owner-shop-infinity" className="inline-flex h-9 sm:h-10 items-center justify-center gap-1 px-3 rounded-xl bg-emerald-100 text-emerald-900 text-lg font-bold whitespace-nowrap"><Coins size={16}/>∞</span>
      <a className={button} href="/owner-qa"><FlaskConical size={16}/>QA</a>
    </div>
    <p className="text-sm text-slate-600">{tr('All current and future catalog items are unlocked for your administrator fitting session. No purchase or balance changes. Crypto cosmetics are visual previews; outfit fittings can appear in the current session, but never change your saved gameplay inventory.','Все текущие и новые предметы автоматически доступны для примерки администратору. Покупок и списаний нет. Криптопредметы — визуальное превью; костюмы можно примерить в текущей сессии, но сохранённый игровой инвентарь не меняется.','Todos los objetos actuales y futuros están disponibles en la prueba de administrador. Sin compras ni cambios de saldo. Los objetos cripto son vistas visuales; los trajes se pueden probar en la sesión, sin cambiar el inventario guardado.')}</p>
    <div className="grid lg:grid-cols-[1.1fr_1fr] gap-4">
      <div className="min-w-0 space-y-3">
        <div className="flex gap-2 flex-wrap">
          <select aria-label={tr('Category','Категория','Categoría')} value={category} onChange={e=>setCategory(e.target.value)} className={button}>{['all',...new Set(QA_CATALOG.map(e=>e.descriptor.kind))].map(k=><option key={k}>{k}</option>)}</select>
          <label className="min-w-0 flex-1 flex h-9 sm:h-10 gap-2 items-center border border-slate-200 rounded-xl px-2"><Search size={16}/><input className="min-w-0 w-full outline-none bg-transparent text-sm" aria-label={tr('Search','Поиск','Buscar')} placeholder={tr('Search','Поиск','Buscar')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
        </div>
        <div className="max-h-[42vh] overflow-auto rounded-xl border border-slate-200 divide-y divide-slate-100" data-testid="owner-wardrobe-catalog">
          {filtered.map(e=><button key={qaCatalogKey(e)} className={'w-full text-left flex items-center gap-2 p-3 text-sm '+(item&&qaCatalogKey(item)===qaCatalogKey(e)?'bg-emerald-50':'hover:bg-slate-50')} onClick={()=>setSelected(qaCatalogKey(e))}>
            <span className="min-w-0 flex-1">{name(e)}</span><span className="inline-flex gap-1 items-center whitespace-nowrap text-emerald-700 text-xs font-semibold"><Check size={14}/>{e.crypto?tr('Preview','Превью','Vista'):tr('Unlocked','Доступно','Disponible')}</span>
          </button>)}
          {!filtered.length&&<p className="p-3 text-sm">{tr('No matches','Нет совпадений','Sin resultados')}</p>}
        </div>
      </div>
      <div className="min-w-0 space-y-3">
        {item&&<>
          <div className="h-56 sm:h-64 w-full overflow-hidden bg-slate-50 rounded-2xl"><Interactive3DItemPreview descriptor={item.descriptor} persona={persona} accentHex={item.accentHex} ariaLabel={name(item)} reducedMotion={reducedMotion} className="w-full h-full"/></div>
          <h2 className="font-display font-bold">{name(item)}</h2>
          <div className="flex flex-wrap gap-2">
            <button data-testid="owner-wardrobe-equip" className="inline-flex h-9 sm:h-10 items-center gap-2 bg-emerald-600 text-white font-semibold px-3 rounded-xl whitespace-nowrap" onClick={()=>{const current=qaCatalogKey(item); const next=equipped===current?null:current; setEquipped(next); const outfits=resolveQaFittingOutfits(item.descriptor); if(outfits)onFitOutfits(next?outfits:null);}}><Shirt size={16}/>{equipped===qaCatalogKey(item)?tr('Remove','Снять','Quitar'):item.crypto?tr('Preview','Примерить','Probar'):tr('Equip','Надеть','Equipar')}</button>
            <select className={button} aria-label={tr('Persona','Персонаж','Personaje')} value={persona} onChange={e=>setPersona(e.target.value as CatPersonaId)}><option value="classic">Classic</option><option value="pink-teacher">Pink teacher</option></select>
          </div>
        </>}
        {equippedItem&&<p data-testid="owner-wardrobe-equipped" className="text-xs text-emerald-800 rounded-xl bg-emerald-50 px-3 py-2">{tr('Test fitting','Тестовая примерка','Prueba')}: {name(equippedItem)}</p>}
      </div>
    </div>
    <button className={button} onClick={onRealStore}>{tr('Real store','Обычный магазин','Tienda real')}</button>
    <p className="text-xs text-slate-500">{tr('Real store uses your actual account balance.','Обычный магазин использует реальный баланс аккаунта.','La tienda real usa el saldo real.')}</p>
  </section>;
}
