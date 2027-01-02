import { createContext, useCallback, useContext, useState } from 'react';
import { apiFetch } from '../api/client.js';
import { getDemoUser } from '../api/mockApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getDemoUser());
  const [role, setRole] = useState('customer');

  const updateProfile = useCallback(async (payload) => {
    const data = await apiFetch('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const value = {
    user: { ...user, role },
    loading: false,
    isAuthenticated: true,
    isAdmin: role === 'admin',
    isCustomer: role === 'customer',
    role,
    setRole,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
