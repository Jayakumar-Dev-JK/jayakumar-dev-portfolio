import React from 'react';
import { useScrollProgress } from './useScrollProgress';
import './projectFooter.css';

// The button turns on once the page has scrolled this far (10%); before that it is dimmed and disabled.
export const ACTIVE_FROM = 0.1;

const reduceMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// Round button fixed at the bottom right of the page. Its ring fills as the page scrolls (100% at the very end).
// Near the top there is nowhere to go back to, so it stays disabled until ACTIVE_FROM.
// It scrolls to the top without adding a history entry, then moves keyboard focus to the page heading.
export default function BackToTopButton() {
  const progress = useScrollProgress();

  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
    const heading = document.querySelector('main h1');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  };

  return (
    <button type="button" className="pf-top" aria-label="Back to top" onClick={backToTop} disabled={progress < ACTIVE_FROM}>
      <svg className="pf-ring" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
        <circle className="pf-ring-track" cx="28" cy="28" r="26" pathLength="100" />
        <circle
          className="pf-ring-fill"
          cx="28"
          cy="28"
          r="26"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - Math.round(progress * 1000) / 10}
        />
      </svg>
      <svg className="pf-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
