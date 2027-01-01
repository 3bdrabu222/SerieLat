import { FormEvent, ReactNode, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { AuthError, authField, AuthHeading, authLabel, authLink, authSubmit, AuthTicket, FilmStub, PasswordField } from '../components/AuthTicket';
import { useTitle } from '../lib/hooks';
import { isArabic, t } from '../lib/i18n';

/** The server answers in English; its messages double as translation keys. */
const errorText = (err: any) => t(err.response?.data?.message || "Sorry, I'm having trouble connecting right now. Please try again.");

function Shell({ title, text, error, children }: { title: string; text: string; error?: string; children?: ReactNode }) {
  return (
    <AuthTicket stub={<FilmStub />}>
      <div role="status"><AuthHeading title={title}>{text}</AuthHeading></div>
      {error && <AuthError>{error}</AuthError>}
      {children}
      <p className="mt-6"><Link to="/login" className={authLink}>{t('Back to sign in')}</Link></p>
    </AuthTicket>
  );
}

export function ForgotPassword() {
  useTitle(t('Forgot password?'));
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axiosClient.post('/auth/forgot-password', { email, lang: isArabic ? 'ar' : 'en' });
      setSent(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  if (sent) return <Shell title={t('Check your email')} text={t('If an account uses {email}, a reset link is on its way. It works for one hour. Check your spam folder too.', { email })} />;

  return (
    <Shell title={t('Forgot password?')} text={t("Enter your email and we'll send you a link to choose a new one.")} error={error}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="email" className={authLabel}>{t('Email')}</label>
          <input id="email" type="email" dir="ltr" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} className={authField} />
        </div>
        <button type="submit" disabled={loading} className={authSubmit}>{loading ? t('Sending...') : t('Send reset link')}</button>
      </form>
    </Shell>
  );
}

export function ResetPassword() {
  useTitle(t('Choose a new password'));
  const { token = '' } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setError(t('Passwords do not match'));
    setError('');
    setLoading(true);
    try {
      await axiosClient.post(`/auth/reset-password/${encodeURIComponent(token)}`, { password });
      localStorage.removeItem('accessToken');
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  if (done) return <Shell title={t('Password changed')} text={t('You can now sign in with your new password.')} />;

  return (
    <Shell title={t('Choose a new password')} text={t('Use at least 6 characters.')} error={error}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <PasswordField id="password" label={t('New Password')} autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField id="confirm" label={t('Confirm New Password')} autoComplete="new-password" minLength={6} required value={confirm} onChange={e => setConfirm(e.target.value)} />
        <button type="submit" disabled={loading} className={authSubmit}>{loading ? t('Saving...') : t('Save new password')}</button>
      </form>
    </Shell>
  );
}
