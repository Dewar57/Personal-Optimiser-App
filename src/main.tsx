import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { followAppearance } from './app/appearance.ts';
import { reloadOnMissingFile } from './app/reload.ts';
import { preloadScreens } from './app/screens.ts';
import { getAppSync, startSync } from './app/sync.ts';
import { getDb } from './storage/db.ts';
import { persistenceOnStart } from './storage/persist.ts';

followAppearance();
reloadOnMissingFile();
void persistenceOnStart();
// Optional sync to the owner's server (D28); does nothing until signed in.
startSync(getDb(), getAppSync());

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
preloadScreens();
