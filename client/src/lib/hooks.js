import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from './api.js';

export function useApi(path, query, deps = []) {
  const [state, setState] = useState({ data: null, loading: !!path, error: null });
  const q = JSON.stringify(query || {});
  const load = useCallback(() => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { query: JSON.parse(q) })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => setState({ data: null, loading: false, error }));
  }, [path, q, ...deps]);
  useEffect(load, [load]);
  return { ...state, reload: load, setData: (data) => setState((s) => ({ ...s, data })) };
}

export function useDebounce(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function useClickOutside(cb) {
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [cb]);
  return ref;
}

export function useTitle(t) {
  useEffect(() => {
    document.title = t ? `${t} · PlanDestination` : 'PlanDestination · Travel, beautifully planned';
  }, [t]);
}
