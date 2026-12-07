import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installLocationGate } from './lib/locationConsent';
import { initNativeOAuthListener } from './lib/oauth';
import { applyTheme } from './lib/theme';
import { initMusic } from './lib/bgMusic';

installLocationGate();
applyTheme();
initNativeOAuthListener();
initMusic();

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
