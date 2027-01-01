import { lazy, Suspense } from 'react';
import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn } from 'lucide-react';

const LightRays = lazy(() => import('../components/reactbits/LightRays'));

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
    <div className="full-bleed under-header relative isolate flex min-h-[90vh] items-center justify-center overflow-hidden bg-gray-950 px-4 pb-12 pt-24">
      <div className="absolute inset-0 -z-10"><Suspense fallback={null}><LightRays raysOrigin="top-center" raysColor="#ff8a70" lightSpread={0.8} rayLength={2.6} intensity={0.95} glow={0.5} atmosphere={0.25} haze={0.45} noiseAmount={0.08} mouseInfluence={0.2} maxDevicePixelRatio={1.5} /></Suspense></div>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-gray-800/80 p-8 backdrop-blur-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-600 rounded-full mb-4">
            <LogIn size={32} className="text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white">{t('Welcome Back')}</h2>
          <p className="text-gray-400 mt-2">{t('Sign in to your account')}</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="identifier" className="block text-sm font-medium text-gray-300 mb-2">
              {t('Username or email')}
            </label>
            <input
              id="identifier"
              type="text"
              dir="ltr"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t('Password')}
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="••••••••"
            />
            <Link to="/forgot-password" className="mt-2 inline-block text-sm text-gray-400 hover:text-red-400">{t('Forgot password?')}</Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? t('Signing in...') : t('Sign In')}
          </button>
        </form>

        <p className="text-center text-gray-400 mt-6">
          {t('Don\'t have an account?')}{' '}
          <Link to="/register" className="text-red-500 hover:text-red-400 font-semibold">
            {t('Sign up')}
          </Link>
        </p>
      </div>
    </div>
  );
};
