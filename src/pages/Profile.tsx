import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Shield, Calendar } from 'lucide-react';

export const Profile = () => {
  useTitle(t('Profile'));
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="min-h-[70vh] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="bg-gray-800 rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-red-600 h-32"></div>
          
          {/* Profile Content */}
          <div className="px-8 pb-8">
            <div className="relative -mt-16 mb-6">
              <div className="inline-flex items-center justify-center w-32 h-32 bg-gray-700 rounded-full border-4 border-gray-800">
                <User size={64} className="text-gray-300" />
              </div>
            </div>

            <h1 className="text-3xl font-bold text-white mb-2">{user.name}</h1>
            {user.username && <p className="text-gray-300"><bdi dir="ltr">@{user.username}</bdi></p>}
            <p className="text-gray-400 mb-8">{t('Member Profile')}</p>

            {/* Info Cards */}
            <div className="grid gap-6">
              <div className="bg-gray-700/50 rounded-xl p-6 flex items-center gap-4">
                <div className="bg-red-600 p-3 rounded-lg">
                  <Mail size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-gray-400 text-sm">{t('Email Address')}</p>
                  <p className="text-white font-semibold">{user.email}</p>
                </div>
              </div>

              <div className="bg-gray-700/50 rounded-xl p-6 flex items-center gap-4">
                <div className="bg-red-600 p-3 rounded-lg">
                  <Shield size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-gray-400 text-sm">{t('Account Role')}</p>
                  <p className="text-white font-semibold capitalize">{t(user.role)}</p>
                </div>
              </div>

              <div className="bg-gray-700/50 rounded-xl p-6 flex items-center gap-4">
                <div className="bg-green-600 p-3 rounded-lg">
                  <Calendar size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-gray-400 text-sm">{t('Account ID')}</p>
                  <p className="text-white font-semibold font-mono text-sm">{user.id}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
