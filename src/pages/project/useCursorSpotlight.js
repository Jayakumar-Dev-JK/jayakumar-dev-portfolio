import { useEffect } from 'react';

// The soft blue glow that follows the mouse on the home page, for the project page too. The glow is its
// own layer that the GPU moves with `transform`, so following the mouse never repaints the page and
// never slows scrolling. Skipped for touch screens and for people who ask for less motion.
export function useCursorSpotlight(rootRef, glowRef) {
  useEffect(() => {
    const root = rootRef.current;
    const glow = glowRef.current;
    if (!root || !glow || typeof window === 'undefined' || !window.matchMedia) return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frame = 0;
    let x = null;
    let y = null;
    const paint = () => {
      frame = 0;
      if (x == null) return;
      const box = root.getBoundingClientRect(); // the glow lives inside the page, so convert to its coordinates
      glow.style.transform = `translate3d(${x - box.left}px, ${y - box.top}px, 0)`;
      glow.style.opacity = '1';
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      schedule();
    };
    const onLeave = () => {
      x = null;
      glow.style.opacity = '0';
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', schedule, { passive: true }); // the page moved under a still mouse
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('scroll', schedule);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [rootRef, glowRef]);
}
