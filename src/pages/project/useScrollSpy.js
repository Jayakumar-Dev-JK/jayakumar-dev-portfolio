import { useCallback, useEffect, useRef, useState } from 'react';
import { pickActiveSection } from '../../lib/activeSection';

const HEADER = 46; // px, the sticky top bar

// Which section the reader is on: the one that fills the most of the reading area (the screen under the
// pinned header, and under the tab strip on narrow screens). That is the same rule the home page menu
// uses, so the highlighted entry is always the section you are mostly looking at. The final section also
// counts once the page is scrolled to its end, otherwise a short last section could never be reached. Also gives the reading progress
// (0-100) for the narrow tab strip. Reads happen at most once per frame.
export function useScrollSpy(rootRef, articleRef, anchors, deps = []) {
  const [active, setActive] = useState(anchors[0] || '');
  const [progress, setProgress] = useState(0);
  const locked = useRef(null); // { anchor, y }: an entry the reader just clicked. y is where the page settled (null while it glides)
  const settle = useRef(0);
  const frame = useRef(0);

  const measure = useCallback(() => {
    frame.current = 0;
    const art = articleRef.current;
    const root = rootRef.current;
    if (!art || !anchors.length) return;
    const toc = root?.querySelector('.pj-toc');
    const narrow = Boolean(root && toc && root.clientWidth <= 900);
    const top = (narrow ? toc.getBoundingClientRect().bottom : HEADER) + 8;
    const bottom = window.innerHeight;

    // How many pixels of each section are on screen, in document order.
    const els = [...art.querySelectorAll('[data-anchor]')];
    const visible = new Map();
    anchors.forEach((a) => {
      const el = els.find((e) => e.dataset.anchor === a);
      const r = el?.getBoundingClientRect();
      visible.set(a, r ? Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top)) : 0);
    });
    let current = pickActiveSection(visible) || anchors[0];

    const doc = document.documentElement;
    const y = window.pageYOffset || 0;
    const atEnd = window.innerHeight + y >= doc.scrollHeight - 4;
    if (atEnd && doc.scrollHeight > window.innerHeight + 4) current = anchors[anchors.length - 1];

    // At the very top, or while the first section has not yet reached the reading line, the first entry is
    // the active one. This wins over the "most visible" rule, which could otherwise favour a taller section
    // below a short first one.
    const firstTop = els.find((e) => e.dataset.anchor === anchors[0])?.getBoundingClientRect().top;
    if (y <= 4 || (firstTop != null && firstTop >= top)) current = anchors[0];

    // A clicked entry stays highlighted until the reader scrolls away from where it landed.
    const lock = locked.current;
    if (lock) {
      if (lock.y != null && Math.abs(y - lock.y) > 120) locked.current = null;
      else current = lock.anchor;
    }
    setActive(current);

    const rect = art.getBoundingClientRect();
    const span = rect.height - (window.innerHeight - top);
    setProgress(span > 4 ? Math.min(100, Math.max(0, ((top - rect.top) / span) * 100)) : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootRef, articleRef, anchors.join('|')]);

  const schedule = useCallback(() => {
    if (!frame.current) frame.current = window.requestAnimationFrame(measure);
  }, [measure]);

  // The clicked entry is highlighted straight away instead of the highlight sweeping through every section on
  // the way. The lock lets go once the page stops moving (or the reader scrolls by hand); after that the
  // position decides again.
  const unlock = useCallback(() => {
    clearTimeout(settle.current);
    if (locked.current) {
      locked.current = null;
      schedule();
    }
  }, [schedule]);
  // When the page stops moving, remember where it landed; scrolling 120px or more away lets go.
  const land = useCallback(() => {
    if (locked.current) locked.current.y = window.pageYOffset || 0;
  }, []);
  const choose = useCallback((anchor) => {
    locked.current = { anchor, y: null };
    setActive(anchor);
    clearTimeout(settle.current);
    settle.current = setTimeout(land, 900);
  }, [land]);
  const onScroll = useCallback(() => {
    schedule();
    if (locked.current && locked.current.y == null) {
      clearTimeout(settle.current);
      settle.current = setTimeout(land, 160);
    }
  }, [schedule, land]);

  useEffect(() => {
    measure();
    const art = articleRef.current;
    const release = () => unlock(); // the reader took over: wheel, touch, keys
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    ['wheel', 'touchstart', 'keydown', 'hashchange'].forEach((t) => window.addEventListener(t, release, { passive: true }));
    const ro = typeof ResizeObserver === 'undefined' || !art ? null : new ResizeObserver(schedule);
    ro?.observe(art);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
      ['wheel', 'touchstart', 'keydown', 'hashchange'].forEach((t) => window.removeEventListener(t, release));
      clearTimeout(settle.current);
      ro?.disconnect();
      if (frame.current) window.cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, schedule, onScroll, unlock, ...deps]);

  return { active, progress, measure, choose };
}
