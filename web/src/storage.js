export function loadSaved(key, fallback) {
  const saved = localStorage.getItem(key);
  if (!saved) return fallback;

  try {
    return JSON.parse(saved);
  } catch {
    // A broken value (edited by hand or from an old version) would crash the page, so start fresh.
    localStorage.removeItem(key);
    return fallback;
  }
}

export function saveValue(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
