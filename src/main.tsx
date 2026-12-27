import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {installGlobalAudioUnlock} from './audio/soundEffects';
import App from './App.tsx';
import './index.css';

installGlobalAudioUnlock();

const StudioView = lazy(() => import('./components/StudioView'));
const isStudio = /^\/(studio|admin)\/?$/.test(window.location.pathname);
createRoot(document.getElementById('root')!).render(isStudio ? <Suspense fallback={<main className="p-6">Loading…</main>}><StudioView /></Suspense> : <App />);
