import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initPWAInstallListener } from './hooks/usePWAInstall';
import './index.css';

initPWAInstallListener();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Ignore if running in an environment that blocks service workers
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
