import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';

export type QaAccess = 'checking' | 'allowed' | 'denied' | 'unavailable';

export async function requestQaAccess(signal: AbortSignal, authToken?: string | null): Promise<QaAccess> {
  try {
    const r = await fetch('/api/admin/qa-capability', {
      credentials: 'same-origin', cache: 'no-store', signal,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    });
    if (r.status === 401 || r.status === 403) return 'denied';
    if (!r.ok) return 'unavailable';
    const data = await r.json();
    return data?.authorized === true ? 'allowed' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export function useQaAccess(authToken?: string | null, active = true, poll = false, sessionKey = ''): QaAccess {
  const [state, setState] = useState<{access: QaAccess; sessionKey: string}>({access: 'checking', sessionKey});
  const setAccess = (access: QaAccess) => setState({access, sessionKey});
  useEffect(() => {
    if (!active) { setAccess('denied'); return; }
    let controller: AbortController | undefined;
    const check = () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      void requestQaAccess(current.signal, authToken).then(next => {
        if (!current.signal.aborted) setAccess(next);
      });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
      else if (poll) { controller?.abort(); setAccess('checking'); }
    };
    check();
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') check(); }, poll ? 30000 : 60000);
    return () => {
      controller?.abort(); window.clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authToken, active, poll, sessionKey]);
  return !active ? 'denied' : state.sessionKey === sessionKey ? state.access : 'checking';
}

export function OwnerQaLauncher({ access, locale }: { access: QaAccess; locale: string }) {
  if (access !== 'allowed') return null;
  return (
    <a data-testid="owner-qa-launcher" href="/owner-qa"
      className="fixed z-40 right-3 bottom-[max(5rem,calc(var(--hud-dock-h,0px)+0.75rem))] md:bottom-4 inline-flex h-9 md:h-10 items-center gap-2 px-4 rounded-full bg-slate-900 text-white shadow-lg border border-slate-700 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-500"
      title={locale === 'ru' ? 'Изолированная проверка продукта' : locale === 'es' ? 'Pruebas aisladas' : 'Isolated product QA'}>
      <FlaskConical size={16} className="text-emerald-300" /> QA
    </a>
  );
}
