// After a deploy, a tab that was already open still asks for page files (chunks) that no longer
// exist. Reload once so it picks up the new version; the sessionStorage flag stops a reload loop.
const KEY = 'portfolio.staleChunkReload';
const WINDOW_MS = 10000;

const isStaleChunk = (reason) =>
  /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|Unexpected token '<'/i.test(
    `${reason?.name || ''} ${reason?.message || reason || ''}`
  );

export function reloadOnStaleChunk(win = window) {
  const onFailure = (event) => {
    if (!isStaleChunk(event.reason || event.error || event.message)) return;
    const last = Number(win.sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < WINDOW_MS) return; // already reloaded just now: let the error show
    win.sessionStorage.setItem(KEY, String(Date.now()));
    win.location.reload();
  };
  win.addEventListener('unhandledrejection', onFailure);
  win.addEventListener('error', onFailure);
  return () => {
    win.removeEventListener('unhandledrejection', onFailure);
    win.removeEventListener('error', onFailure);
  };
}
