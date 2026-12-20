import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { i18nReady } from './i18n/i18n';
import './styles/global.css';
import { AuthProvider } from './context/AuthContext';
import { ConsentProvider } from './context/ConsentContext.jsx';
import { reloadForNewVersion } from './lib/staleBuild';

const render = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConsentProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ConsentProvider>
  </React.StrictMode>
);

// A lazy page or game whose chunk was removed by a newer deploy: reload once
// to get the new build instead of failing (see src/lib/staleBuild.js).
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

// Wait for the visitor's language (a small extra chunk unless it is English)
// so the first paint is already translated. Render anyway if it failed.
i18nReady.then(render, render);
