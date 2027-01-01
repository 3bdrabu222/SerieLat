import { useTitle } from '../lib/hooks';
import { isArabic, t } from '../lib/i18n';
import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { VerifyCode } from '../components/VerifyCode';
import { AuthError, authField, AuthHeading, authLabel, authLink, authSubmit, AuthTicket, MemberStub, PasswordField } from '../components/AuthTicket';
import { UsernameField } from '../components/UsernameField';

export const Register = () => {
  useTitle(t('Sign Up'));
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingId, setPendingId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Prevent multiple submissions
    if (loading) return;
    
    setError('');

    if (password !== confirmPassword) {
      setError(t('Passwords do not match'));
      return;
    }

    if (password.length < 6) {
      setError(t('Password must be at least 6 characters'));
      return;
    }

    setLoading(true);

    try {
      const { data } = await axiosClient.post('/auth/register', {
        name,
        username,
        email,
        password,
        lang: isArabic ? 'ar' : 'en'
      });

      setLoading(false);
      // The account is created once the emailed code is entered
      if (data.pendingId) return setPendingId(data.pendingId);
      navigate('/login', { replace: true });
    } catch (err: any) {
      // Display error and keep user on register page
      console.error('Registration error:', err);
      const errorMessage = t(err.response?.data?.message || 'Registration failed. Please try again.');
      setError(errorMessage);
      setLoading(false);
      // Don't navigate, don't reset form - keep the entered values
    }
  };

  return (
    <AuthTicket stub={<MemberStub name={name.trim()} username={username} />}>
      {pendingId ? <VerifyCode pendingId={pendingId} email={email.trim()} onBack={() => setPendingId('')} /> : (
        <>
          <AuthHeading title={t('Create Account')}>
            {t('Already have an account?')} <Link to="/login" className={authLink}>{t('Sign in')}</Link>
          </AuthHeading>
          {error && <AuthError>{error}</AuthError>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className={authLabel}>{t('Full Name')}</label>
                <input id="name" type="text" value={name} onChange={e => setName(e.target.value)} required maxLength={60} autoComplete="name" className={authField} />
              </div>
              <UsernameField value={username} onChange={setUsername} required labelClass={authLabel} inputClass={authField} />
            </div>
            <div>
              <label htmlFor="email" className={authLabel}>{t('Email')}</label>
              <input id="email" type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" className={authField} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <PasswordField id="new-password" label={t('Password')} value={password} onChange={e => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
              <PasswordField id="confirm-password" label={t('Confirm Password')} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
            </div>
            <button type="submit" disabled={loading} className={authSubmit}>{loading ? t('Creating account...') : t('Sign Up')}</button>
          </form>
        </>
      )}
    </AuthTicket>
  );
};
