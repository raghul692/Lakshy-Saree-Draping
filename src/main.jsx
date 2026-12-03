import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Activate non-blocking Google Fonts stylesheets cleanly without inline HTML handlers (CSP-safe)
if (typeof document !== 'undefined') {
  document.querySelectorAll('link[data-async-font]').forEach((link) => {
    const activate = () => {
      link.media = 'all';
    };
    if (link.sheet) activate();
    else link.addEventListener('load', activate, { once: true });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Defer PWA Service Worker registration until after window load so critical render stays unblocked
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, { once: true });
}
