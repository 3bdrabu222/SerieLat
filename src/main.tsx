import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { API_URL } from './api/axiosClient';

// The free backend sleeps when idle and needs about half a minute to start.
// Waking it now means it is ready by the time someone signs in or opens the chat.
fetch(`${API_URL}/health`).catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
