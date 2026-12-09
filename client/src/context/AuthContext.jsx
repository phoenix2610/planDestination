import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../lib/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [unread, setUnread] = useState(0);
  const [wish, setWish] = useState([]);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setReady(true);
      return;
    }
    try {
      const { user } = await api('/auth/me');
      setUser(user);
      const [n, w] = await Promise.all([api('/me/notifications'), api('/me/wishlist')]);
      setUnread(n.filter((x) => !x.read).length);
      setWish(w.map((x) => x.key));
    } catch {
      setToken(null);
      setUser(null);
    }
    setReady(true);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email, password) => {
    const r = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(r.token);
    await refresh();
    return r.user;
  };
  const signup = async (body) => {
    const r = await api('/auth/signup', { method: 'POST', body });
    setToken(r.token);
    await refresh();
    return r.user;
  };
  const logout = () => {
    setToken(null);
    setUser(null);
    setWish([]);
    setUnread(0);
  };
  const toggleWish = async (item) => {
    const r = await api('/me/wishlist', { method: 'POST', body: item });
    setWish((w) => (r.saved ? [...w, item.key] : w.filter((k) => k !== item.key)));
    return r.saved;
  };

  return <Ctx.Provider value={{ user, ready, login, signup, logout, refresh, setUser, unread, setUnread, wish, toggleWish }}>{children}</Ctx.Provider>;
}
