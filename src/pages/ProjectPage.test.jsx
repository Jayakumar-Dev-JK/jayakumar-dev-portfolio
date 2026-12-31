import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProjectPage from './ProjectPage';
import { ProjectCtaButtons, ProjectHero } from './project/ProjectHero';
import { ContentsNav, SectionArticle } from './project/ProjectSections';

// No REACT_APP_FIREBASE_* variables in tests, so the page uses the built-in projects.

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/projects/:slug" element={<ProjectPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const tag = (selector) => document.head.querySelector(selector);

beforeEach(() => {
  document.title = 'Home title';
});

test('shows the project with a single h1, its technologies, and sets the page metadata', () => {
  renderAt('/projects/laya');
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Laya/);
  expect(screen.getByRole('heading', { name: 'Technologies' })).toBeInTheDocument();
  expect(screen.getByText('MongoDB')).toBeInTheDocument();

  expect(document.title).toMatch(/Laya/);
  expect(tag('link[rel="canonical"]').getAttribute('href')).toBe('https://jayakumarwebdev.netlify.app/projects/laya');
  expect(tag('meta[name="description"]').getAttribute('content')).toMatch(/e-commerce web application/i);
  const ld = [...document.head.querySelectorAll('script[type="application/ld+json"][data-page-meta]')].map((s) =>
    JSON.parse(s.textContent)
  );
  expect(ld.map((d) => d['@type'])).toEqual(['CreativeWork', 'BreadcrumbList']);
});

test('removes its tags and restores the title when it unmounts', () => {
  const { unmount } = renderAt('/projects/laya');
  expect(document.title).not.toBe('Home title');
  unmount();
  expect(document.title).toBe('Home title');
  expect(document.head.querySelector('script[data-page-meta]')).toBeNull();
});

test('an unknown project shows the not-found page, marked noindex', () => {
  renderAt('/projects/does-not-exist');
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  expect(tag('meta[name="robots"]').getAttribute('content')).toBe('noindex, nofollow');
  expect(document.title).toMatch(/Page not found/);
});

test('links back to the homepage with a clean address (no #projects in the URL)', () => {
  renderAt('/projects/laya');
  expect(screen.getByRole('link', { name: /Projects/ })).toHaveAttribute('href', '/');
});

test('Contents entries are numbered links, and only the section being read has the highlight', () => {
  const onGo = jest.fn();
  const sections = [
    { id: 'a', title: 'First', anchor: 'first', html: '<p>One</p>', images: [] },
    { id: 'b', title: 'Second', anchor: 'second', html: '<p>Two</p>', images: [] },
  ];
  render(
    <>
      <ContentsNav items={sections} active="second" progress={0} onGo={onGo} />
      <SectionArticle sections={sections} active="second" />
    </>
  );
  const links = within(screen.getByRole('navigation', { name: 'Contents' })).getAllByRole('link');
  expect(links.map((l) => l.textContent)).toEqual(['01First', '02Second']);
  expect(links[1]).toHaveAttribute('href', '#second'); // a real link, so it works without scripts
  expect(links[1]).toHaveAttribute('aria-current', 'true');
  expect(links[0]).not.toHaveAttribute('aria-current');
  fireEvent.click(links[0]);
  expect(onGo).toHaveBeenCalledWith('first');
  const headings = screen.getAllByRole('heading', { level: 2 });
  expect(headings[1].closest('section')).toHaveClass('on');
  expect(headings[0].closest('section')).not.toHaveClass('on');
});

test('a table is wrapped in its own scroll frame', () => {
  const html = '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>';
  render(<SectionArticle sections={[{ id: 'a', title: 'T', anchor: 't', html, images: [] }]} />);
  expect(screen.getByRole('table').parentElement).toHaveClass('pj-tw');
});

test('three link buttons that share one URL all render', async () => {
  const url = 'https://example.com/within';
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  render(<ProjectCtaButtons links={[{ label: 'Live Demo', url }, { label: 'Case Study', url }, { label: 'Figma', url }]} />);
  expect(screen.getAllByRole('link')).toHaveLength(3);
  expect(spy.mock.calls.filter((c) => /same key/i.test(String(c[0])))).toHaveLength(0);
  spy.mockRestore();
});

test('a long title gets the smaller hero heading, a short one does not', () => {
  const heading = (title) => {
    const { container, unmount } = render(
      <ProjectHero project={{ title, description: '', tags: [], images: [], categories: [] }} links={[]} onLinkClick={() => {}} />,
      { wrapper: MemoryRouter }
    );
    const h1 = container.querySelector('h1');
    const long = h1.hasAttribute('data-long');
    unmount();
    return long;
  };
  expect(heading('Smart Admin Panel - Mobile E-Commerce Dashboard')).toBe(true);
  expect(heading('Why Weds')).toBe(false);
});

test('every project page ends with the thank-you footer, which is not a section', () => {
  renderAt('/projects/laya');
  expect(screen.getByRole('heading', { name: "Let's create something meaningful together." })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Back to top' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /meaningful together|Thank you/ })).toBeNull();
});
