import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { API_URL } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

const KEY = 'serielat:visitor';
const BEAT = 2 * 60 * 1000;

/** A random number kept in this browser. It says nothing about who the person is. */
function visitorId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(KEY, id);
  }
  return id;
}

function send(body: { path?: string; from?: string }) {
  try {
    fetch(`${API_URL}/visit`, {
      method: 'POST', keepalive: true, credentials: 'omit',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitor: visitorId(), ...body }),
    }).catch(() => {});
  } catch { /* storage is blocked: this visit is simply not counted */ }
}

/** Counts opened pages, and shows that someone is still here. Admins are left out. */
export function useVisitCounter() {
  const { pathname } = useLocation();
  const { loading, isAdmin } = useAuth();
  const counted = useRef('');
  const counting = !loading && !isAdmin && !navigator.webdriver;

  useEffect(() => {
    if (!counting || counted.current === pathname) return;
    const first = !counted.current;
    counted.current = pathname;
    // Links from our emails hold a private key after the first word
    const path = /^\/(reset-password|alerts)\//.test(pathname) ? pathname.split('/').slice(0, 2).join('/') : pathname;
    send({ path, from: first ? document.referrer.split('/')[2] : undefined });
  }, [counting, pathname]);

  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => document.visibilityState === 'visible' && send({}), BEAT);
    return () => clearInterval(timer);
  }, [counting]);
}
