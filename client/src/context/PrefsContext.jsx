import { createContext, useContext, useEffect, useState } from 'react';
import { getCurrency, setCurrency as setCur } from '../lib/format.js';

const Ctx = createContext(null);
export const usePrefs = () => useContext(Ctx);

const read = (k, d) => {
  try { return localStorage.getItem(k) || d; } catch { return d; }
};

export function PrefsProvider({ children }) {
  const [currency, setCurrencyState] = useState(getCurrency());
  const [theme, setTheme] = useState(read('pd_theme', 'system'));
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0d1412' : '#13231f');
    };
    apply();
    try { localStorage.setItem('pd_theme', theme); } catch {}
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  const setCurrency = (c) => {
    setCur(c);
    setCurrencyState(c);
  };
  const resolved = theme === 'system' ? (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme;
  return <Ctx.Provider value={{ currency, setCurrency, theme, setTheme, resolved }}>{children}</Ctx.Provider>;
}
