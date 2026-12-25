import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './styles-editorial.css';
import './styles-structure.css';
import './styles-identity.css';
import './styles-final.css';

// A reload should always start at the top instead of restoring an old scroll
// position (which can land the homepage in its books section).
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
);
