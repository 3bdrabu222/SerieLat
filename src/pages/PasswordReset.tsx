import { FormEvent, lazy, ReactNode, Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useTitle } from '../lib/hooks';
import { isArabic, t } from '../lib/i18n';

const LightRays = lazy(() => import('../components/reactbits/LightRays'));

const field = 'w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent';
const submit = 'w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition';

/** The server answers in English; its messages double as translation keys. */
const errorText = (err: any) => t(err.response?.data?.message || "Sorry, I'm having trouble connecting right now. Please try again.");

function Shell({ icon: Icon, title, text, error, children }: { icon: typeof KeyRound; title: string; text: string; error?: string; children?: ReactNode }) {
  return (
    <div className="full-bleed under-header relative isolate flex min-h-[90vh] items-center justify-center overflow-hidden bg-gray-950 px-4 pb-12 pt-24">
      <div className="absolute inset-0 -z-10"><Suspense fallback={null}><LightRays raysOrigin="top-center" raysColor="#ff8a70" lightSpread={0.8} rayLength={2.6} intensity={0.95} glow={0.5} atmosphere={0.25} haze={0.45} noiseAmount={0.08} mouseInfluence={0.2} maxDevicePixelRatio={1.5} /></Suspense></div>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-gray-800/80 p-8 backdrop-blur-md">
        <div className="mb-8 text-center" role="status">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-600"><Icon size={32} className="text-white" /></div>
          <h1 className="text-3xl font-bold text-white">{title}</h1>
          <p className="mt-2 text-gray-400">{text}</p>
        </div>
        {error && <div role="alert" className="mb-6 rounded-lg border border-red-500 bg-red-500/10 px-4 py-3 text-red-400">{error}</div>}
        {children}
        <p className="mt-6 text-center"><Link to="/login" className="font-semibold text-red-500 hover:text-red-400">{t('Back to sign in')}</Link></p>
      </div>
    </div>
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

  if (sent) return <Shell icon={MailCheck} title={t('Check your email')} text={t('If an account uses {email}, a reset link is on its way. It works for one hour. Check your spam folder too.', { email })} />;

  return (
    <Shell icon={KeyRound} title={t('Forgot password?')} text={t("Enter your email and we'll send you a link to choose a new one.")} error={error}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <label className="block text-sm font-medium text-gray-300">
          <span className="mb-2 block">{t('Email')}</span>
          <input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} className={field} placeholder={t('your@email.com')} />
        </label>
        <button type="submit" disabled={loading} className={submit}>{loading ? t('Sending...') : t('Send reset link')}</button>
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

  if (done) return <Shell icon={ShieldCheck} title={t('Password changed')} text={t('You can now sign in with your new password.')} />;

  return (
    <Shell icon={KeyRound} title={t('Choose a new password')} text={t('Use at least 6 characters.')} error={error}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <label className="block text-sm font-medium text-gray-300">
          <span className="mb-2 block">{t('New Password')}</span>
          <input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} className={field} />
        </label>
        <label className="block text-sm font-medium text-gray-300">
          <span className="mb-2 block">{t('Confirm New Password')}</span>
          <input type="password" autoComplete="new-password" minLength={6} required value={confirm} onChange={e => setConfirm(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={loading} className={submit}>{loading ? t('Saving...') : t('Save new password')}</button>
      </form>
    </Shell>
  );
}
