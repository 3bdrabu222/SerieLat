import { lazy, Suspense } from 'react';
import { useTitle } from '../lib/hooks';
import { isArabic, t } from '../lib/i18n';
import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { VerifyCode } from '../components/VerifyCode';
import { UsernameField } from '../components/UsernameField';

const LightRays = lazy(() => import('../components/reactbits/LightRays'));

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
    <div className="full-bleed under-header relative isolate flex min-h-[90vh] items-center justify-center overflow-hidden bg-gray-950 px-4 pb-12 pt-24">
      <div className="absolute inset-0 -z-10"><Suspense fallback={null}><LightRays raysOrigin="top-center" raysColor="#ff8a70" lightSpread={0.8} rayLength={2.6} intensity={0.95} glow={0.5} atmosphere={0.25} haze={0.45} noiseAmount={0.08} mouseInfluence={0.2} maxDevicePixelRatio={1.5} /></Suspense></div>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-gray-800/80 p-8 backdrop-blur-md">
        {pendingId ? <VerifyCode pendingId={pendingId} email={email.trim()} onBack={() => setPendingId('')} /> : <>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-600 rounded-full mb-4">
            <UserPlus size={32} className="text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white">{t('Create Account')}</h2>
          <p className="text-gray-400 mt-2">{t('Join SerieLat today')}</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t('Full Name')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder={t('John Doe')}
            />
          </div>

          <UsernameField
            value={username}
            onChange={setUsername}
            required
            labelClass="block text-sm font-medium text-gray-300 mb-2"
            inputClass="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          />

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t('Email')}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder={t('your@email.com')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t('Password')}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t('Confirm Password')}
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? t('Creating account...') : t('Sign Up')}
          </button>
        </form>

        <p className="text-center text-gray-400 mt-6">
          {t('Already have an account?')}{' '}
          <Link to="/login" className="text-red-500 hover:text-red-400 font-semibold">
            {t('Sign in')}
          </Link>
        </p>
        </>}
      </div>
    </div>
  );
};
