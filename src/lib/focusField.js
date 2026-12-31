const reduceMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// Waits (up to `timeout` ms) for a section and its field to be on the page, as lazily loaded sections
// arrive after the route changes; then scrolls the section into view and focuses the field without
// scrolling again. Sections above it can still grow for a moment (images, data), so for `settle` ms the
// section is kept in view while the field keeps focus, until the visitor scrolls, taps or types.
// Returns a function that stops everything.
export function scrollToAndFocus(sectionId, fieldId, { timeout = 8000, settle = 8000 } = {}) {
  let frame = 0;
  let stopped = false;
  let cleanupSettle = () => {};
  const started = Date.now();

  const keepInView = (section, field) => {
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (document.activeElement === field) section.scrollIntoView({ block: 'start' });
    });
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((type) => window.removeEventListener(type, stop));
    };
    // The sections around it grow as their content arrives. (Watching the scroller itself is not enough:
    // on wide screens the home page scrolls inside a column whose own size never changes.)
    const siblings = section.parentElement ? [...section.parentElement.children] : [document.body];
    siblings.forEach((el) => observer.observe(el));
    const timer = setTimeout(stop, settle);
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((type) => window.addEventListener(type, stop, { passive: true }));
    cleanupSettle = stop;
  };

  const attempt = () => {
    if (stopped) return;
    const section = document.getElementById(sectionId);
    const field = document.getElementById(fieldId);
    if (section && field) {
      section.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      field.focus({ preventScroll: true });
      keepInView(section, field);
      return;
    }
    if (Date.now() - started < timeout) frame = requestAnimationFrame(attempt);
  };
  attempt();
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    cleanupSettle();
  };
}
