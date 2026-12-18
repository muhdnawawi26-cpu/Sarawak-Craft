import { createContext, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false); // false until the first "who am I" answer arrives

  useEffect(() => {
    api('/me')
      .then((data) => {
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  function startSession(data) {
    setCsrfToken(data.csrfToken);
    setUser(data.user);
    return data.user;
  }

  async function login(email, password) {
    return startSession(await api('/login', { method: 'POST', body: { email, password } }));
  }

  async function register(fields) {
    return startSession(await api('/register', { method: 'POST', body: fields }));
  }

  async function logout() {
    await api('/logout', { method: 'POST', body: {} });
    setCsrfToken('');
    setUser(null);
  }

  async function saveProfile(fields) {
    const data = await api('/me', { method: 'PUT', body: fields });
    setUser(data.user);
  }

  return <AuthContext.Provider value={{ user, ready, login, register, logout, saveProfile }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
