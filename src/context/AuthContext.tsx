import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { leaveProgress, startSync } from '../lib/progressSync';
import axiosClient, { SESSION_ENDED } from '../api/axiosClient';

interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: 'user' | 'admin';
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  verifyEmail: (pendingId: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (changes: { name: string; username?: string }) => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if user is authenticated on mount
  useEffect(() => {
    checkAuth();
    const signOut = () => setUser(null);
    window.addEventListener(SESSION_ENDED, signOut);
    return () => window.removeEventListener(SESSION_ENDED, signOut);
  }, []);

  const userId = user?.id;
  useEffect(() => (userId ? startSync(userId) : undefined), [userId]);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setLoading(false);
        return;
      }

      // Try to get user profile
      const { data } = await axiosClient.get('/user/profile');
      setUser(data.user);
    } catch {
      // axiosClient has already tried to renew the session
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (identifier: string, password: string) => {
    const { data } = await axiosClient.post('/auth/login', { identifier, password });
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
  };

  const verifyEmail = async (pendingId: string, code: string) => {
    const { data } = await axiosClient.post('/auth/verify-email', { pendingId, code });
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
  };

  const logout = async () => {
    if (user) await leaveProgress(user.id);
    try {
      await axiosClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      setUser(null);
    }
  };

  const updateProfile = async (changes: { name: string; username?: string }) => {
    const { data } = await axiosClient.put('/user/profile', changes);
    setUser(data.user);
  };

  const value = {
    user,
    loading,
    login,
    verifyEmail,
    logout,
    updateProfile,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
