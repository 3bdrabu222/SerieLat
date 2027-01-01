import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { AuthError, AuthHeading, authLink, authSubmit, AuthTicket, FilmStub } from '../components/AuthTicket';
import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';

/**
 * Where the links in the alert emails lead. It waits for a click, because mail
 * programs open links by themselves to check them.
 */
export function AlertLink() {
  const { key } = useParams();
  const confirm = useSearchParams()[0].has('confirm');
  useTitle(t('Email alerts'));
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState('');

  const act = async () => {
    setState('busy');
    setError('');
    try {
      await axiosClient.post('/alerts/link', { key, action: confirm ? 'confirm' : 'stop' });
      setState('done');
    } catch (e: any) {
      setError(t(e.response?.data?.message || 'Something went wrong'));
      setState('ask');
    }
  };

  const text = confirm
    ? { title: t('Confirm your email'), body: t('Press the button and we will start sending your alerts.'), button: t('Confirm my email'), done: t('Confirmed. Your alerts are on.') }
    : { title: t('Stop email alerts'), body: t('You will get no more emails about new episodes and films.'), button: t('Stop these emails'), done: t('Stopped. You can turn them on again in Settings.') };

  return (
    <AuthTicket stub={<FilmStub />}>
      <div role="status"><AuthHeading title={text.title}>{state === 'done' ? text.done : text.body}</AuthHeading></div>
      {error && <AuthError>{error}</AuthError>}
      {state !== 'done' && <button onClick={act} disabled={state === 'busy'} className={authSubmit}>{state === 'busy' ? t('One moment...') : text.button}</button>}
      <p className="mt-6"><Link to="/" className={authLink}>{t('Go to the home page')}</Link></p>
    </AuthTicket>
  );
}
