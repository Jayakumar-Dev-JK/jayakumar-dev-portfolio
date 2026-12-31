import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ProjectFooter, { BackToTopButton, readScrollProgress } from '.';
import { ACTIVE_FROM } from './BackToTopButton';

function Landing() {
  const location = useLocation();
  return <p data-testid="landing">{`${location.pathname}${location.hash} ${JSON.stringify(location.state)}`}</p>;
}

const renderFooter = (props) =>
  render(
    <MemoryRouter initialEntries={['/projects/laya']}>
      <Routes>
        <Route path="/projects/:slug" element={<ProjectFooter {...props} />} />
        <Route path="/" element={<Landing />} />
      </Routes>
    </MemoryRouter>
  );

test('thanks the reader and offers one next step', () => {
  renderFooter();
  expect(screen.getByText('Thank you')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: "Let's create something meaningful together." })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Get in touch' })).toHaveAttribute('href', '/#contact');
  expect(screen.getByRole('link', { name: 'GitHub (opens in a new tab)' })).toHaveAttribute('href', 'https://github.com/Jayakumar-Dev-JK');
  expect(screen.getByRole('link', { name: 'Behance (opens in a new tab)' })).toBeInTheDocument();
  expect(screen.getByText(/All rights reserved/)).toBeInTheDocument();
  // No "Back to top" text link in the footer itself.
  expect(screen.queryByRole('link', { name: /back to top/i })).toBeNull();
});

test('"Get in touch" goes to the home contact section, asking it to focus the first field', () => {
  renderFooter();
  fireEvent.click(screen.getByRole('link', { name: 'Get in touch' }));
  expect(screen.getByTestId('landing')).toHaveTextContent('/#contact {"focus":"contact"}');
});

test('"Download resume" only shows when there is a resume to link to', () => {
  const { unmount } = renderFooter();
  expect(screen.queryByRole('link', { name: /Download resume/ })).toBeNull();
  unmount();
  renderFooter({ resumeHref: 'https://files.example.com/resume.pdf' });
  const link = screen.getByRole('link', { name: /Download resume/ });
  expect(link).toHaveAttribute('href', 'https://files.example.com/resume.pdf');
  expect(link).toHaveAttribute('download');
  expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
});

test('a placeholder resume value is treated as missing', () => {
  renderFooter({ resumeHref: '[YOUR RESUME URL]' });
  expect(screen.queryByRole('link', { name: /Download resume/ })).toBeNull();
});

describe('scroll progress', () => {
  const page = (scrollY, scrollHeight, innerHeight) => ({
    scrollY,
    innerHeight,
    document: { documentElement: { scrollHeight, scrollTop: scrollY } },
  });

  test('is 0 at the top, 1 at the very bottom and clamped in between', () => {
    expect(readScrollProgress(page(0, 3000, 1000))).toBe(0);
    expect(readScrollProgress(page(1000, 3000, 1000))).toBe(0.5);
    expect(readScrollProgress(page(2000, 3000, 1000))).toBe(1);
    expect(readScrollProgress(page(2400, 3000, 1000))).toBe(1);
  });

  test('a page shorter than the screen counts as 0', () => {
    expect(readScrollProgress(page(0, 800, 1000))).toBe(0);
  });
});

describe('back to top', () => {
  let scrollTo;
  beforeEach(() => {
    scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });
  afterEach(() => scrollTo.mockRestore());

  test('is an icon-only button with a decorative ring that follows the scroll', async () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 3000 });
    window.innerHeight = 1000;
    const { container } = render(<BackToTopButton />);
    const button = screen.getByRole('button', { name: 'Back to top' });
    expect(button.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const fill = container.querySelector('.pf-ring-fill');
    expect(fill.getAttribute('stroke-dashoffset')).toBe('100');
    expect(button).toBeDisabled();
    act(() => {
      window.scrollY = 2000;
      window.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() => expect(fill.getAttribute('stroke-dashoffset')).toBe('0'));
    expect(button).toBeEnabled();
    window.scrollY = 0;
  });

  test('stays disabled until the page has scrolled 10%, then turns on', async () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 3000 });
    window.innerHeight = 1000;
    render(<BackToTopButton />);
    const button = screen.getByRole('button', { name: 'Back to top' });
    const scrollTo = async (y) => {
      act(() => {
        window.scrollY = y;
        window.dispatchEvent(new Event('scroll'));
      });
      await new Promise((r) => requestAnimationFrame(r));
    };
    await scrollTo(2000 * ACTIVE_FROM - 20); // 9%
    expect(button).toBeDisabled();
    await scrollTo(2000 * ACTIVE_FROM); // 10%
    await waitFor(() => expect(button).toBeEnabled());
    window.scrollY = 0;
  });

  test('scrolls to the top without a history entry and moves focus to the page heading', async () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 3000 });
    window.innerHeight = 1000;
    window.scrollY = 1000;
    render(
      <main>
        <h1>Project</h1>
        <BackToTopButton />
      </main>
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Back to top' })).toBeEnabled());
    const before = window.history.length;
    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    expect(window.history.length).toBe(before);
    window.scrollY = 0;
  });
});
