import { useEffect } from 'react';

// The project page scrolls as ONE ordinary page, so the browser's own smooth scrolling applies and
// there is no hand-off between two scroll areas. The header and the Contents list stay in view with
// CSS `position: sticky`; this only tells the CSS when the page has moved, so the header can turn solid.
export function useStuckHeader(rootRef, deps = []) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let frame = 0;
    const run = () => {
      frame = 0;
      root.classList.toggle('stuck', (window.pageYOffset || 0) > 4);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(run);
    };
    run();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootRef, ...deps]);
}
