import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/500-italic.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/red-hat-mono/500.css';
import App from './App';
import './index.css';

// Activate non-blocking Material Symbols stylesheet cleanly without inline HTML handlers (CSP-safe)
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
