import { useEffect, useState } from 'react';

// How far the page is scrolled, from 0 (top) to 1 (bottom). Read on scroll (passive, at most once per
// frame), on resize, and when the page's height changes (images, lazy content).
export function readScrollProgress(win = window) {
  const doc = win.document.documentElement;
  const max = doc.scrollHeight - win.innerHeight;
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, (win.scrollY || doc.scrollTop) / max));
}

export function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setProgress(readScrollProgress());
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
    };
  }, []);
  return progress;
}
