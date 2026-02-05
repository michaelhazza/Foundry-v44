import { useState, useEffect, useCallback } from 'react';
import { apiGet, apiPost, setAccessToken } from '../lib/api.js';

interface User {
  id: string;
  email: string;
  role: string;
  organisationId: string;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const data = await apiGet('/api/auth/me');
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (email: string, password: string) => {
    const data = await apiPost('/api/auth/login', { email, password });
    setAccessToken(data.accessToken);
    await fetchUser();
    return data;
  };

  const register = async (email: string, password: string, name: string, organisationName: string) => {
    const data = await apiPost('/api/auth/register', { email, password, name, organisationName });
    setAccessToken(data.accessToken);
    await fetchUser();
    return data;
  };

  const logout = async () => {
    try {
      await apiPost('/api/auth/logout');
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
  };

  return { user, loading, login, register, logout, refetch: fetchUser };
}
