import { FormEvent, useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { isArabic, t } from '../lib/i18n';

const errorText = (err: any) => t(err.response?.data?.message || "Sorry, I'm having trouble connecting right now. Please try again.");

/** Second step of sign-up: the code from the email creates the account and signs in. */
export function VerifyCode({ pendingId, email, onBack }: { pendingId: string; email: string; onBack: () => void }) {
  const { verifyEmail } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await verifyEmail(pendingId, code); // the page leaves by itself once signed in
    } catch (err) {
      setError(errorText(err));
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError('');
    setNotice('');
    setWait(60);
    try {
      await axiosClient.post('/auth/resend-code', { pendingId, lang: isArabic ? 'ar' : 'en' });
      setNotice(t('A new code is on its way. The old one no longer works.'));
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <>
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-600"><MailCheck size={32} className="text-white" /></div>
        <h1 className="text-3xl font-bold text-white">{t('Check your email')}</h1>
        <p className="mt-2 text-gray-400">{t('Enter the 6-digit code we sent to')} <bdi dir="ltr" className="block break-words text-white">{email}</bdi></p>
        <p className="mt-1 text-sm text-gray-400">{t('It can take a minute. Check your spam folder too.')}</p>
      </div>

      {error && <div role="alert" className="mb-6 rounded-lg border border-red-500 bg-red-500/10 px-4 py-3 text-red-400">{error}</div>}
      {notice && <div role="status" className="mb-6 rounded-lg border border-green-600 bg-green-600/10 px-4 py-3 text-green-400">{notice}</div>}

      <form onSubmit={submit} className="space-y-6">
        <label className="block text-sm font-medium text-gray-300">
          <span className="mb-2 block">{t('Verification code')}</span>
          <input
            type="text"
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            // Arabic keyboards type Arabic digits
            onChange={e => setCode(e.target.value.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, ''))}
            className="w-full rounded-lg border border-gray-600 bg-gray-700 px-4 py-3 text-center text-2xl tracking-[0.5em] text-white focus:border-transparent focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </label>
        <button type="submit" disabled={loading || code.length !== 6} className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? t('Checking...') : t('Confirm')}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button type="button" onClick={onBack} className="text-gray-400 hover:text-white">{t('Change my details')}</button>
        <button type="button" onClick={resend} disabled={wait > 0} className="font-semibold text-red-500 hover:text-red-400 disabled:cursor-not-allowed disabled:text-gray-500">
          {wait ? t('Send a new code in {seconds}s', { seconds: wait }) : t('Send a new code')}
        </button>
      </div>
    </>
  );
}
