import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {installGlobalAudioUnlock} from './audio/soundEffects';
import './index.css';

installGlobalAudioUnlock();

const App = lazy(() => import('./App'));
const StudioView = lazy(() => import('./components/StudioView'));
const OwnerQaView = lazy(() => import('./components/OwnerQaView'));
const isOwnerQa = /^\/owner-qa\/?$/.test(window.location.pathname);
const isStudio = /^\/(studio|admin)\/?$/.test(window.location.pathname);
// Only the selected entry point is requested. In particular, Studio does not
// download the learning application, world renderer, or storefront.
createRoot(document.getElementById('root')!).render(
  <Suspense fallback={<main role="status" className="p-6">Loading…</main>}>
    {isOwnerQa ? <OwnerQaView /> : isStudio ? <StudioView /> : <App />}
  </Suspense>
);
