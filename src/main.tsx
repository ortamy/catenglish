import {createRoot} from 'react-dom/client';
import {installGlobalAudioUnlock} from './audio/soundEffects';
import App from './App.tsx';
import './index.css';

installGlobalAudioUnlock();

createRoot(document.getElementById('root')!).render(<App />);
