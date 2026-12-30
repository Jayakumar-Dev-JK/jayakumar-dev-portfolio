// Hands the editor's current (even unsaved) project to the "Preview page" browser tab.
// Both tabs are the same origin, so localStorage plus the `storage` event is enough: the editor
// writes on every change, and the preview tab re-renders. Nothing is saved to the database.
const PREVIEW_KEY = 'portfolio.admin.draftPreview';
export const PREVIEW_PATH = '/admin/preview';

export function writeDraftPreview(payload) {
  try {
    window.localStorage.setItem(PREVIEW_KEY, JSON.stringify({ ...payload, at: Date.now() }));
    return true;
  } catch {
    return false; // storage full or blocked
  }
}

export function readDraftPreview() {
  try {
    const raw = window.localStorage.getItem(PREVIEW_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Calls back whenever another tab writes a new draft. Returns the unsubscribe function.
export function watchDraftPreview(callback) {
  const onStorage = (e) => {
    if (e.key === PREVIEW_KEY) callback(readDraftPreview());
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
