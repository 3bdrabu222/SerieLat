import { FormEvent, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { AuthError, authField, AuthHeading, authSubmit } from './AuthTicket';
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

  // The form this replaces is longer, so a phone would be left looking at the footer
  useEffect(() => { window.scrollTo(0, 0); }, []);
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
      <AuthHeading title={t('Check your email')}>
        <p>{t('Enter the 6-digit code we sent to')} <bdi dir="ltr" className="block break-words text-white">{email}</bdi></p>
        <p className="mt-1 text-sm">{t('It can take a minute. Check your spam folder too.')}</p>
      </AuthHeading>

      {error && <AuthError>{error}</AuthError>}
      {notice && <div role="status" className="mb-6 rounded-md border border-green-600 bg-green-600/10 px-4 py-3 text-sm text-green-400">{notice}</div>}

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
            className={`${authField} !h-16 text-center text-3xl tracking-[0.5em]`}
          />
        </label>
        <button type="submit" disabled={loading || code.length !== 6} className={authSubmit}>
          {loading ? t('Checking...') : t('Confirm')}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button type="button" onClick={onBack} className="text-gray-400 hover:text-white">{t('Change my details')}</button>
        <button type="button" onClick={resend} disabled={wait > 0} className="font-semibold text-red-400 hover:text-red-300 disabled:cursor-not-allowed disabled:text-gray-500">
          {wait ? t('Send a new code in {seconds}s', { seconds: wait }) : t('Send a new code')}
        </button>
      </div>
    </>
  );
}
