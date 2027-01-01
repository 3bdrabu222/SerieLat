import { useTitle } from '../lib/hooks';
import { t, setLanguage } from '../lib/i18n';
import axiosClient from '../api/axiosClient';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  User,
  Shield,
  Globe,
  Palette,
  Mail,
  Lock,
  Trash2,
  Eye,
  EyeOff,
  Monitor,
  Sun,
  Moon,
  Check,
  AlertTriangle,
  Settings as SettingsIcon,
  Info,
  Code,
  Rocket,
  Heart,
  MapPin,
  Phone,
  Github,
  Linkedin,
  Facebook,
  Twitter,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AlertSettings } from '../components/AlertSettings';
import { UsernameField } from '../components/UsernameField';

type SettingsTab = 'profile' | 'alerts' | 'privacy' | 'appearance' | 'language' | 'about';

export function Settings() {
  useTitle(t('Settings'));
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  
  const [activeTab, setActiveTab] = useState<SettingsTab>(useSearchParams()[0].get('tab') === 'alerts' ? 'alerts' : 'profile');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Profile Settings
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [saveError, setSaveError] = useState('');
  
  // Password Change
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Delete Account
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Theme Settings
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(
    (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'dark'
  );
  
  useEffect(() => {
    // Apply theme
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveError('');
    try {
      await updateProfile({ name: name.trim(), username: username || undefined });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      setSaveError(t(error.response?.data?.message || 'Could not save. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword !== confirmPassword) {
      alert(t('Passwords do not match!'));
      return;
    }
    
    if (newPassword.length < 6) {
      alert(t('Password must be at least 6 characters!'));
      return;
    }

    try {
      await axiosClient.post('/user/change-password', { currentPassword, newPassword });
      alert(t('Password changed successfully!'));
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      // An ended session sends the user to the login page by itself
      if (error.response?.status === 401) alert(t('Your session has expired. Please login again.'));
      else alert(t(error.response?.data?.message || 'Failed to change password'));
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await axiosClient.delete('/user/delete-account');
      await logout();
      navigate('/');
    } catch (error: any) {
      // An ended session sends the user to the login page by itself
      if (error.response?.status === 401) alert(t('Your session has expired. Please login again.'));
      else alert(t(error.response?.data?.message || 'Failed to delete account'));
    }
  };

  const tabs = [
    { id: 'profile', label: t('Profile'), icon: User },
    { id: 'alerts', label: t('Email alerts'), icon: Bell },
    { id: 'privacy', label: t('Privacy & Security'), icon: Shield },
    { id: 'appearance', label: t('Appearance'), icon: Palette },
    { id: 'language', label: t('Language'), icon: Globe },
    { id: 'about', label: t('About Us'), icon: Info }
  ];

  return (
    <div className="min-h-[70vh] py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-red-600 ">
            <SettingsIcon className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-display text-gray-900 dark:text-white ">
              {t('Settings')}
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              {t('Manage your account preferences')}
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-1"
        >
          <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-xl rounded-2xl p-2 border border-gray-200/50 dark:border-gray-700/50 sticky top-24">
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as SettingsTab)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                      isActive
                        ? 'bg-red-600 text-white '
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </motion.div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 md:p-8 border border-gray-200/50 dark:border-gray-700/50"
            >
              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                      {t('Profile Settings')}
                    </h2>
                    
                    <div className="w-24 h-24 mb-8 rounded-full bg-red-600 flex items-center justify-center text-white text-3xl font-bold">
                      {user?.name?.charAt(0).toUpperCase()}
                    </div>

                    {/* Name & Email */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          {t('Full Name')}
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          maxLength={60}
                          className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-gray-900 dark:text-white"
                        />
                      </div>
                      <UsernameField
                        value={username}
                        onChange={setUsername}
                        current={user?.username}
                        labelClass="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                        inputClass="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-gray-900 dark:text-white"
                      />
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          {t('Email Address')}
                        </label>
                        <input
                          type="email"
                          value={user?.email || ''}
                          readOnly
                          dir="ltr"
                          className="opacity-70 cursor-not-allowed w-full px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'alerts' && <AlertSettings />}

              {/* Privacy Tab */}
              {activeTab === 'privacy' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                    {t('Privacy & Security')}
                  </h2>
                  
                  <div className="space-y-4">
                      <button
                        onClick={() => setShowPasswordModal(true)}
                        className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all "
                      >
                        <Lock className="w-4 h-4" />
                        {t('Change Password')}
                      </button>
                      
                      <button
                        onClick={() => setShowDeleteModal(true)}
                        className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all "
                      >
                        <Trash2 className="w-4 h-4" />
                        {t('Delete Account')}
                      </button>
                    </div>
                </div>
              )}

              {/* Appearance Tab */}
              {activeTab === 'appearance' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                    {t('Appearance Settings')}
                  </h2>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <ThemeCard
                      icon={Sun}
                      title={t('Light')}
                      selected={theme === 'light'}
                      onClick={() => setTheme('light')}
                    />
                    <ThemeCard
                      icon={Moon}
                      title={t('Dark')}
                      selected={theme === 'dark'}
                      onClick={() => setTheme('dark')}
                    />
                    <ThemeCard
                      icon={Monitor}
                      title={t('System')}
                      selected={theme === 'system'}
                      onClick={() => setTheme('system')}
                    />
                  </div>
                </div>
              )}

              {/* Language Tab */}
              {activeTab === 'language' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                    {t('Language Settings')}
                  </h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                      {t('Select Language')}
                    </label>
                    <select
                      value={document.documentElement.lang}
                      onChange={(e) => setLanguage(e.target.value as 'ar' | 'en')}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-gray-900 dark:text-white"
                    >
                      <option value="ar">العربية</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>
              )}

              {/* About Us Tab */}
              {activeTab === 'about' && (
                <div className="space-y-8">
                  {/* Header Section */}
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-3 mb-4">
                      <div className="p-3 rounded-2xl bg-red-600 ">
                        <Info className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <h2 className="text-3xl font-display text-gray-900 dark:text-white mb-2">
                      {t('SerieLat')}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400 italic">
                      {t('"Your Gateway to Movies & TV Magic"')}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
                      {t('Founded December 1, 2024')}
                    </p>
                  </div>

                  {/* Mission Statement */}
                  <div className="p-6 bg-gray-100 dark:bg-gray-800 rounded-xl border border-red-200 dark:border-red-800">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                      <Rocket className="w-5 h-5 text-red-600 dark:text-red-400" />
                      {t('Our Mission')}
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {t('To provide users with a modern, fast, and intelligent platform for discovering movies, TV shows, and actors—powered by advanced search, AI assistance, and seamless user experience.')}
                    </p>
                  </div>

                  {/* Founder Section */}
                  <div className="p-6 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      <User className="w-5 h-5 text-red-600 dark:text-red-400" />
                      {t('Founder & Team')}
                    </h3>
                    <div className="space-y-3">
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {t('Abdurabu Saleh Abdurabu Ali')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-sm font-medium">
                          {t('Founder & Lead Developer')}
                        </span>
                        <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-sm font-medium">
                          {t('UI/UX Designer')}
                        </span>
                        <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
                          {t('Backend Engineer')}
                        </span>
                        <span className="px-3 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full text-sm font-medium">
                          {t('API Integration Specialist')}
                        </span>
                        <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-sm font-medium">
                          {t('AI Features Developer')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Key Features */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      <Heart className="w-5 h-5 text-red-600 dark:text-red-400" />
                      {t('Key Features')}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        'Powerful search for Movies, TV Shows & People',
                        'AI-powered chatbot for recommendations',
                        'Clean, modern UI with smooth UX',
                        'Favorites system (Movies, TV, People)',
                        'Watch Later functionality',
                        'Best 100 curated lists',
                        'Genre & Year filtering',
                        'Actor profiles with complete works',
                        'Fully responsive design',
                        'Fast TMDB-powered database'
                      ].map((feature, index) => (
                        <div key={index} className="flex items-start gap-2 p-3 bg-white dark:bg-gray-800 rounded-lg">
                          <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                          <span className="text-sm text-gray-700 dark:text-gray-300">{t(feature)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Technology Stack */}
                  <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700/50 rounded-xl">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      <Code className="w-5 h-5 text-red-600 dark:text-red-400" />
                      {t('Technology Stack')}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('Frontend:')}</strong> {t('React + Vite')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('Backend:')}</strong> {t('Node.js + Express')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('Database:')}</strong> {t('MongoDB Atlas')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('APIs:')}</strong> {t('TMDB + Brevo')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('Hosting:')}</strong> {t('Vercel + Render')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('Auth:')}</strong> {t('JWT')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('Styling:')}</strong> {t('TailwindCSS')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300"><strong>{t('AI:')}</strong> {t('Gemini API')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Future Roadmap */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      <Rocket className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                      {t('Future Roadmap')}
                    </h3>
                    <div className="space-y-2">
                      {[
                        'Personalized AI-powered recommendations',
                        'Mobile app (iOS + Android)',
                        'User reviews & ratings system',
                        'Watch history tracking',
                        'Community features (lists, comments, profiles)',
                        'Premium subscription with analytics',
                        'Full cast & crew system',
                        'Social login options',
                        'Smart summaries & actor info generation'
                      ].map((item, index) => (
                        <div key={index} className="flex items-center gap-2 p-2">
                          <div className="w-1.5 h-1.5 bg-red-600 rounded-full"></div>
                          <span className="text-sm text-gray-700 dark:text-gray-300">{t(item)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div className="p-6 bg-gray-100 dark:bg-gray-800 rounded-xl border border-red-200 dark:border-red-800">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                      {t('Get in Touch')}
                    </h3>
                    <div className="space-y-3">
                      <a href="mailto:alshrafi1999@gmail.com" className="flex items-center gap-3 text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 transition-colors">
                        <Mail className="w-5 h-5" />
                        <span>{t('alshrafi1999@gmail.com')}</span>
                      </a>
                      <a href="tel:+966552445377" className="flex items-center gap-3 text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 transition-colors">
                        <Phone className="w-5 h-5" />
                        <span>+966 552 445 377</span>
                      </a>
                      <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                        <MapPin className="w-5 h-5" />
                        <span>{t('Saudi Arabia — Riyadh')}</span>
                      </div>
                    </div>

                    {/* Social Links */}
                    <div className="mt-6 pt-6 border-t border-red-200 dark:border-red-800">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('Follow Us:')}</p>
                      <div className="flex flex-wrap gap-3">
                        <a
                          href="https://x.com/3bdurabu"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg transition-colors"
                        >
                          <Twitter className="w-4 h-4" />
                          <span className="text-sm">{t('Twitter')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href="https://www.facebook.com/3bdurabu"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                        >
                          <Facebook className="w-4 h-4" />
                          <span className="text-sm">{t('Facebook')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href="https://github.com/3bdrabu222"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-900 text-white rounded-lg transition-colors"
                        >
                          <Github className="w-4 h-4" />
                          <span className="text-sm">{t('GitHub')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href="https://www.linkedin.com/in/abdurabu-saleh-ba7a7531a"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg transition-colors"
                        >
                          <Linkedin className="w-4 h-4" />
                          <span className="text-sm">{t('LinkedIn')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Copyright */}
                  <div className="text-center pt-6 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {t('© 2024 SerieLat. All Rights Reserved.')}
                    </p>
                  </div>
                </div>
              )}

              {/* Save Button: the other tabs apply their changes straight away */}
              {activeTab === 'profile' && <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700 flex items-center gap-4">
                <button
                  onClick={handleSaveSettings}
                  disabled={isSaving || !name.trim() || (!username && !!user?.username) || (name.trim() === user?.name && username === (user?.username || ''))}
                  className="flex items-center gap-2 px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-all disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {t('Saving...')}
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      {t('Save Changes')}
                    </>
                  )}
                </button>
                
                {saveSuccess && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-green-500 font-medium flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    {t('Saved successfully!')}
                  </motion.span>
                )}
                {saveError && <span role="alert" className="text-red-500 font-medium">{saveError}</span>}
              </div>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Password Change Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <Modal onClose={() => setShowPasswordModal(false)}>
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                {t('Change Password')}
              </h3>
              
              <div className="space-y-4">
                <PasswordInput
                  label={t('Current Password')}
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  show={showCurrentPassword}
                  onToggle={() => setShowCurrentPassword(!showCurrentPassword)}
                />
                <PasswordInput
                  label={t('New Password')}
                  value={newPassword}
                  onChange={setNewPassword}
                  show={showNewPassword}
                  onToggle={() => setShowNewPassword(!showNewPassword)}
                />
                <PasswordInput
                  label={t('Confirm New Password')}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  show={showConfirmPassword}
                  onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={handlePasswordChange}
                  className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all"
                >
                  {t('Update Password')}
                </button>
                <button
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-xl font-medium transition-all"
                >
                  {t('Cancel')}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Delete Account Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <Modal onClose={() => setShowDeleteModal(false)}>
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {t('Delete Account')}
                </h3>
              </div>
              
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {t('Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.')}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={handleDeleteAccount}
                  className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-all"
                >
                  {t('Yes, Delete My Account')}
                </button>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-xl font-medium transition-all"
                >
                  {t('Cancel')}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

// Reusable Components
function ThemeCard({ icon: Icon, title, selected, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`p-6 rounded-xl border-2 transition-all ${
        selected
          ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
      }`}
    >
      <Icon className={`w-8 h-8 mx-auto mb-3 ${
        selected ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'
      }`} />
      <p className={`font-medium ${
        selected ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'
      }`}>
        {title}
      </p>
    </button>
  );
}

function PasswordInput({ label, value, onChange, show, onToggle }: any) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {label}
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-4 py-3 pe-12 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-gray-900 dark:text-white"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute end-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}

function Modal({ children, onClose }: any) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
