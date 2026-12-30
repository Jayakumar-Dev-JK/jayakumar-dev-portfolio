import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { useCursorSpotlight } from './useCursorSpotlight';

function Page() {
  const root = useRef(null);
  const glow = useRef(null);
  useCursorSpotlight(root, glow);
  return (
    <main ref={root}>
      <div ref={glow} data-testid="glow" />
    </main>
  );
}

const media = (matches) => (q) => ({ matches: matches(q), addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });

afterEach(() => {
  delete window.matchMedia;
  jest.restoreAllMocks();
});

test('the glow layer follows the mouse with a transform, and hides when the mouse leaves', () => {
  window.matchMedia = media((q) => q.includes('hover: hover'));
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1; });
  render(<Page />);
  window.dispatchEvent(new MouseEvent('mousemove', { clientX: 120, clientY: 340 }));
  expect(screen.getByTestId('glow').style.transform).toBe('translate3d(120px, 340px, 0)');
  expect(screen.getByTestId('glow').style.opacity).toBe('1');
  document.documentElement.dispatchEvent(new MouseEvent('mouseleave'));
  expect(screen.getByTestId('glow').style.opacity).toBe('0');
});

test('does nothing on touch screens or with reduced motion', () => {
  window.matchMedia = media((q) => q.includes('reduce'));
  render(<Page />);
  window.dispatchEvent(new MouseEvent('mousemove', { clientX: 10, clientY: 10 }));
  expect(screen.getByTestId('glow').style.transform).toBe('');
});
