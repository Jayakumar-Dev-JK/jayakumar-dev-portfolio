import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { useStuckHeader } from './usePageScroll';

function Page() {
  const root = useRef(null);
  useStuckHeader(root);
  return <main ref={root} data-testid="root" />;
}

test('the header turns solid once the page has scrolled, and clear again at the top', () => {
  // Frames run later, as in a browser: queue them and flush by hand.
  let queue = [];
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => queue.push(cb));
  const flush = () => act(() => { const run = queue; queue = []; run.forEach((f) => f(0)); });
  render(<Page />);
  expect(screen.getByTestId('root')).not.toHaveClass('stuck');
  act(() => {
    window.pageYOffset = 120;
    window.dispatchEvent(new Event('scroll'));
  });
  flush();
  expect(screen.getByTestId('root')).toHaveClass('stuck');
  act(() => {
    window.pageYOffset = 0;
    window.dispatchEvent(new Event('scroll'));
  });
  flush();
  expect(screen.getByTestId('root')).not.toHaveClass('stuck');
  jest.restoreAllMocks();
});
