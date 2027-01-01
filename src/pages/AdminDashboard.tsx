import { useTitle } from '../lib/hooks';
import { t, DATE_LOCALE } from '../lib/i18n';
import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { Shield, Users, Trash2 } from 'lucide-react';
import { VisitorStats } from '../components/VisitorStats';

interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: string;
  createdAt: string;
}

export const AdminDashboard = () => {
  useTitle(t('Admin'));
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data } = await axiosClient.get('/user/admin/users');
      setUsers(data.users);
    } catch (err: any) {
      setError(err.response?.data?.message || t('Failed to fetch users'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm(t('Are you sure you want to delete this user?'))) return;

    try {
      await axiosClient.delete(`/user/admin/users/${userId}`);
      setUsers(users.filter(u => u.id !== userId));
    } catch (err: any) {
      alert(err.response?.data?.message || t('Failed to delete user'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center ">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gray-800 rounded-2xl p-8 mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-red-600 p-4 rounded-xl">
              <Shield size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">{t('Admin Dashboard')}</h1>
              <p className="text-gray-400 mt-1">{t('Manage users and system settings')}</p>
            </div>
          </div>
        </div>

        <VisitorStats />

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-800 rounded-xl p-6">
            <div className="flex items-center gap-4">
              <div className="bg-red-600 p-3 rounded-lg">
                <Users size={24} className="text-white" />
              </div>
              <div>
                <p className="text-gray-400 text-sm">{t('Total Users')}</p>
                <p className="text-white text-2xl font-bold">{users.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-gray-800 rounded-xl p-6">
            <div className="flex items-center gap-4">
              <div className="bg-red-600 p-3 rounded-lg">
                <Shield size={24} className="text-white" />
              </div>
              <div>
                <p className="text-gray-400 text-sm">{t('Admins')}</p>
                <p className="text-white text-2xl font-bold">
                  {users.filter(u => u.role === 'admin').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-800 rounded-xl p-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-600 p-3 rounded-lg">
                <Users size={24} className="text-white" />
              </div>
              <div>
                <p className="text-gray-400 text-sm">{t('Regular Users')}</p>
                <p className="text-white text-2xl font-bold">
                  {users.filter(u => u.role === 'user').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-gray-800 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-bold text-white">{t('All Users')}</h2>
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border-b border-red-500 text-red-500">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-6 py-4 text-start text-sm font-semibold text-gray-300">{t('Name')}</th>
                  <th className="px-6 py-4 text-start text-sm font-semibold text-gray-300">{t('Email')}</th>
                  <th className="px-6 py-4 text-start text-sm font-semibold text-gray-300">{t('Role')}</th>
                  <th className="px-6 py-4 text-start text-sm font-semibold text-gray-300">{t('Joined')}</th>
                  <th className="px-6 py-4 text-start text-sm font-semibold text-gray-300">{t('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-700/50 transition">
                    <td className="px-6 py-4 text-white">
                      {user.name}
                      {user.username && <span className="block text-sm text-gray-400"><bdi dir="ltr">@{user.username}</bdi></span>}
                    </td>
                    <td className="px-6 py-4 text-gray-300">{user.email}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          user.role === 'admin'
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-600 text-white'
                        }`}
                      >
                        {t(user.role)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      {new Date(user.createdAt).toLocaleDateString(DATE_LOCALE)}
                    </td>
                    <td className="px-6 py-4">
                      {user.id !== me?.id && <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-500 hover:text-red-400 transition"
                        title={t('Delete user')}
                      >
                        <Trash2 size={18} />
                      </button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
