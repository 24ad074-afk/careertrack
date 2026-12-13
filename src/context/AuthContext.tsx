import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import api, { setInMemoryToken } from '../services/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  login: (payload: { email: string; password: string }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      setIsLoading(true);
      try {
        const res = await api.post<{ token: string; user: User }>('/auth/register', payload);
        setInMemoryToken(res.data.token);
        setUser(res.data.user);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const login = useCallback(async (payload: { email: string; password: string }) => {
    setIsLoading(true);
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/login', payload);
      setInMemoryToken(res.data.token);
      setUser(res.data.user);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loginDemo = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/demo');
      setInMemoryToken(res.data.token);
      setUser(res.data.user);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setInMemoryToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await api.get<{ user: User }>('/auth/me');
    setUser(res.data.user);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        register,
        login,
        loginDemo,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
