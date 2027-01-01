import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { API_URL } from './api/axiosClient';

// The free backend sleeps when idle and needs about half a minute to start.
// Waking it now means it is ready by the time someone signs in or opens the chat.
fetch(`${API_URL}/health`).catch(() => {});

// After a new release, a tab that was already open asks for page files that no
// longer exist. Reload once to pick up the new ones.
window.addEventListener('vite:preloadError', event => {
  const last = Number(sessionStorage.getItem('reloadedAt'));
  if (Date.now() - last < 60_000) return;
  sessionStorage.setItem('reloadedAt', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
