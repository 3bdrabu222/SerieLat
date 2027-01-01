import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthError, authField, AuthHeading, authLabel, authLink, authSubmit, AuthTicket, FilmStub, PasswordField } from '../components/AuthTicket';

export const Login = () => {
  useTitle(t('Login'));
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Prevent default form behavior
    if (loading) return;
    
    setError('');
    setLoading(true);

    try {
      await login(identifier, password);
      // Only navigate if login was successful
      setLoading(false);
      navigate('/', { replace: true });
    } catch (err: any) {
      // Display error message and keep user on login page
      console.error('Login error:', err);
      const errorData = err.response?.data;
      
      const errorMessage = t(errorData?.message || "Sorry, I'm having trouble connecting right now. Please try again.");
      setError(errorMessage);
      setLoading(false);
      // Don't navigate, don't reset form - keep the entered values
    }
  };

  return (
    <AuthTicket stub={<FilmStub />}>
      <AuthHeading title={t('Welcome Back')}>
        {t('Don\'t have an account?')} <Link to="/register" className={authLink}>{t('Sign up')}</Link>
      </AuthHeading>
      {error && <AuthError>{error}</AuthError>}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="identifier" className={authLabel}>{t('Username or email')}</label>
          <input
            id="identifier"
            type="text"
            dir="ltr"
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            className={authField}
          />
        </div>
        <div>
          <PasswordField id="password" label={t('Password')} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
          <Link to="/forgot-password" className="mt-3 inline-block text-sm text-gray-400 hover:text-white hover:underline">{t('Forgot password?')}</Link>
        </div>
        <button type="submit" disabled={loading} className={authSubmit}>{loading ? t('Signing in...') : t('Sign In')}</button>
      </form>
    </AuthTicket>
  );
};
