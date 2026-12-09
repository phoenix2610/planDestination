const K = 'pd_checkout';
export function startCheckout(navigate, item) {
  try { sessionStorage.setItem(K, JSON.stringify(item)); } catch {}
  navigate('/checkout', { state: { item } });
}
export function readCheckout() {
  try { return JSON.parse(sessionStorage.getItem(K)); } catch { return null; }
}
