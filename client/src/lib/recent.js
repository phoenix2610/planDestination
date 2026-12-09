const read = (k) => {
  try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; }
};
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

export function addRecentView(item) {
  if (!item?.key) return;
  write('pd_recent_views', [{ ...item, at: Date.now() }, ...read('pd_recent_views').filter((x) => x.key !== item.key)].slice(0, 12));
}
export const recentViews = () => read('pd_recent_views');

export function addRecentSearch(s) {
  if (!s?.to) return;
  write('pd_recent_searches', [{ ...s, at: Date.now() }, ...read('pd_recent_searches').filter((x) => x.to !== s.to)].slice(0, 8));
}
export const recentSearches = () => read('pd_recent_searches');
export const clearRecent = () => {
  write('pd_recent_views', []);
  write('pd_recent_searches', []);
};
