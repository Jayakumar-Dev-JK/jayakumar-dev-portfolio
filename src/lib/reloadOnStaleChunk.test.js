import { reloadOnStaleChunk } from './reloadOnStaleChunk';

function fakeWindow() {
  const handlers = {};
  const store = {};
  return {
    handlers,
    addEventListener: (t, h) => { handlers[t] = h; },
    removeEventListener: (t) => { delete handlers[t]; },
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    location: { reload: jest.fn() },
  };
}

test('a missing page chunk reloads the page once, not in a loop', () => {
  const win = fakeWindow();
  reloadOnStaleChunk(win);
  win.handlers.unhandledrejection({ reason: { name: 'ChunkLoadError', message: 'Loading chunk 54 failed.' } });
  expect(win.location.reload).toHaveBeenCalledTimes(1);
  win.handlers.unhandledrejection({ reason: { name: 'ChunkLoadError', message: 'Loading chunk 54 failed.' } });
  expect(win.location.reload).toHaveBeenCalledTimes(1); // second failure right after: no loop
});

test('an HTML page served in place of a script also triggers the reload', () => {
  const win = fakeWindow();
  reloadOnStaleChunk(win);
  win.handlers.error({ message: "Uncaught SyntaxError: Unexpected token '<'" });
  expect(win.location.reload).toHaveBeenCalledTimes(1);
});

test('unrelated errors are left alone, and the listeners can be removed', () => {
  const win = fakeWindow();
  const stop = reloadOnStaleChunk(win);
  win.handlers.error({ message: 'TypeError: x is undefined' });
  expect(win.location.reload).not.toHaveBeenCalled();
  stop();
  expect(win.handlers.error).toBeUndefined();
});
