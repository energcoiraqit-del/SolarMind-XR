import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Cairo (SIL OFL 1.1): the brand's Arabic typeface, open-licensed.
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import './styles.css';
import App from './App';
import { C } from './content';
import * as lab from './store';
import { registerServiceWorker } from './sw/register';

// Dev-only handle for automated UI checks.
if (import.meta.env.DEV) (window as unknown as { __lab: typeof lab }).__lab = lab;

document.documentElement.lang = C.lang;
document.documentElement.dir = C.dir;
document.title = C.ui.appTitle;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline use after the first visit (production builds only). An update is applied only at the next start.
registerServiceWorker(() => lab.getState().phase === 'age');
