import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {installGlobalAudioUnlock} from './audio/soundEffects';
import App from './App.tsx';
import './index.css';

installGlobalAudioUnlock();

const StudioView = lazy(() => import('./components/StudioView'));
const OwnerQaView = lazy(() => import('./components/OwnerQaView'));
const isOwnerQa = /^\/owner-qa\/?$/.test(window.location.pathname);
const isStudio = /^\/(studio|admin)\/?$/.test(window.location.pathname);
createRoot(document.getElementById('root')!).render(isOwnerQa ? <Suspense fallback={<main className="p-6">Loading…</main>}><OwnerQaView /></Suspense> : isStudio ? <Suspense fallback={<main className="p-6">Loading…</main>}><StudioView /></Suspense> : <App />);
