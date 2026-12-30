import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getProject, unpublishProject, updateProject } from '../services/projectService';
import { listCategories } from '../services/categoryService';
import { SessionContext, UnsavedGuardProvider } from './ui';
import { ProjectEditor } from './ProjectsAdmin';

// The services are replaced, so these tests cover the editor's own behaviour only.
jest.mock('../services/projectService', () => ({
  ConflictError: class ConflictError extends Error {},
  ValidationError: class ValidationError extends Error {},
  archiveProject: jest.fn(),
  createProject: jest.fn(),
  getProject: jest.fn(),
  importLegacyProjects: jest.fn(),
  listProjects: jest.fn(),
  permanentlyDeleteProject: jest.fn(),
  publishProject: jest.fn(),
  restoreProject: jest.fn(),
  softDeleteProject: jest.fn(),
  unpublishProject: jest.fn(),
  updateProject: jest.fn(),
}));
jest.mock('../services/categoryService', () => ({ listCategories: jest.fn() }));
jest.mock('../services/mediaService', () => ({
  MEDIA_LIMITS: { image: { label: 'image', maxBytes: 1, formats: [] }, video: { label: 'video', maxBytes: 1, formats: [] } },
  deleteMedia: jest.fn(),
  findMediaUsage: jest.fn(),
  listMedia: jest.fn(),
  uploadFile: jest.fn(),
}));

const project = (extra = {}) => ({
  id: 'p1',
  title: 'Why Weds',
  slug: 'why-weds',
  type: 'Development',
  status: 'published',
  shortDescription: 'Wedding planning web app.',
  description: '',
  categoryIds: ['web'],
  techStack: ['React'],
  coverMedia: { type: 'image', url: 'https://img.example/a.png', alt: 'Home' },
  media: [],
  links: [],
  projectUrl: '',
  featured: false,
  sortOrder: 0,
  display: 'link',
  gallery: [],
  publishedAt: { toMillis: () => 1 },
  updatedAt: { toMillis: () => 1 },
  ...extra,
});

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/admin/projects/p1']}>
      <SessionContext.Provider value={{ status: 'admin', user: { uid: 'admin-uid' } }}>
        <UnsavedGuardProvider>
          <Routes>
            <Route path="/admin/projects/:id" element={<ProjectEditor />} />
          </Routes>
        </UnsavedGuardProvider>
      </SessionContext.Provider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listCategories.mockResolvedValue([{ id: 'web', name: 'Web Apps', active: true, projectTypes: ['Development'] }]);
  unpublishProject.mockResolvedValue(undefined);
});

const bar = () => screen.getByRole('status', { name: '' }).parentElement; // the sticky action bar

test('a published project has an Unpublish button next to Save changes, and no Publish', async () => {
  getProject.mockResolvedValue(project());
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Unpublish' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
  // They share the same action bar.
  expect(within(bar()).getByRole('button', { name: 'Unpublish' })).toBeInTheDocument();
});

test('a draft has no Unpublish button', async () => {
  getProject.mockResolvedValue(project({ status: 'draft', publishedAt: null }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.queryByRole('button', { name: 'Unpublish' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
});

test('"View live page" is a new-tab link for a published project, outside the title row', async () => {
  getProject.mockResolvedValue(project());
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  const live = screen.getByRole('link', { name: /View live page/ });
  expect(live).toHaveAttribute('href', '/projects/why-weds');
  expect(live).toHaveAttribute('target', '_blank');
  expect(screen.getByRole('heading', { name: 'Edit project' }).parentElement).not.toContainElement(live);
});

test('the preview tabs are Card and Search, with Search showing first', async () => {
  getProject.mockResolvedValue(project());
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.queryByRole('radio', { name: 'Project page' })).toBeNull();
  expect(screen.getByRole('radio', { name: 'Search', checked: true })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Google result preview' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'Card' }));
  expect(screen.getByRole('radio', { name: 'Card', checked: true })).toBeInTheDocument();
});

test('"Preview page" opens a new tab with the unsaved edits, and keeps it in step', async () => {
  jest.useFakeTimers();
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  getProject.mockResolvedValue(project());
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Unsaved title' } });
  fireEvent.click(screen.getByRole('button', { name: /Preview page/ }));
  expect(open).toHaveBeenCalledWith('/admin/preview', 'portfolio-draft-preview');
  expect(JSON.parse(window.localStorage.getItem('portfolio.admin.draftPreview')).project.title).toBe('Unsaved title');
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Typed after opening' } });
  act(() => jest.advanceTimersByTime(300));
  expect(JSON.parse(window.localStorage.getItem('portfolio.admin.draftPreview')).project.title).toBe('Typed after opening');
  expect(updateProject).not.toHaveBeenCalled();
  open.mockRestore();
  jest.useRealTimers();
});

test('a draft has no "View live page" (there is no live page)', async () => {
  getProject.mockResolvedValue(project({ status: 'draft', publishedAt: null }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.queryByRole('link', { name: /View live page/ })).toBeNull();
  expect(screen.getByRole('button', { name: /Preview page/ })).toBeInTheDocument();
});

test('Unpublish asks first, and Cancel changes nothing', async () => {
  getProject.mockResolvedValue(project());
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveTextContent('Unpublish "Why Weds"?');
  expect(dialog).toHaveTextContent('It disappears from the public portfolio');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(unpublishProject).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Unpublish' })).toBeInTheDocument();
});

test('confirming unpublishes, then the editor behaves like a draft', async () => {
  getProject.mockResolvedValueOnce(project()).mockResolvedValue(project({ status: 'draft', updatedAt: { toMillis: () => 2 } }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Unpublish' }));

  await waitFor(() => expect(unpublishProject).toHaveBeenCalledWith('p1', 'admin-uid'));
  expect(await screen.findByText('"Why Weds" is now a draft.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Unpublish' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /View live page/ })).toBeNull();
});

test('unsaved edits are not lost when unpublishing, and the dialog says so', async () => {
  getProject.mockResolvedValueOnce(project()).mockResolvedValue(project({ status: 'draft', updatedAt: { toMillis: () => 2 } }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Why Weds (new name)' } });
  fireEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveTextContent('Your unsaved changes stay in the form.');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Unpublish' }));

  await screen.findByText('"Why Weds" is now a draft.');
  expect(screen.getByLabelText(/^Title/)).toHaveValue('Why Weds (new name)');
  expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
});

test('a failed unpublish shows the error and leaves the project published', async () => {
  getProject.mockResolvedValue(project());
  unpublishProject.mockRejectedValue(new Error('Network down.'));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Unpublish' }));
  expect(await screen.findByText(/Network down\./)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Unpublish' })).toBeInTheDocument();
});

/* ---------- V2: sections, conversion, checklist ---------- */

test('every project opens with an active Project Overview section, filled from the old description', async () => {
  getProject.mockResolvedValue(project({ description: 'Old story.' }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.click(screen.getByRole('tab', { name: 'Project overview' }));
  expect(screen.queryByRole('button', { name: /Convert to sections/ })).toBeNull();
  expect(screen.getByLabelText(/^Section title/i, { selector: 'input' })).toHaveValue('Project Overview');
  expect(screen.getAllByText('Old story.').length).toBeGreaterThan(0);
  expect(screen.getByText('All changes saved')).toBeInTheDocument(); // nothing is changed until you edit
});

test('the checklist covers project details only and says sections are not checked', async () => {
  getProject.mockResolvedValue(project({ status: 'draft', publishedAt: null, shortDescription: '' }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.getByText(/Sections are never checked/)).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /short description/i }).length).toBeGreaterThan(0);
});

test('Publish is blocked by unresolved project details and never saves', async () => {
  getProject.mockResolvedValue(project({ status: 'draft', publishedAt: null, shortDescription: '' }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
  expect(await screen.findByText(/Fix the project details/)).toBeInTheDocument();
  expect(updateProject).not.toHaveBeenCalled();
});

test('the editor tabs switch in place and keep what was typed', async () => {
  getProject.mockResolvedValue(project());
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Changed' } });
  fireEvent.click(screen.getByRole('tab', { name: 'Project overview' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Project details' }));
  expect(screen.getByLabelText(/^Title/)).toHaveValue('Changed');
});

test('a "Show post popup" project has no Project overview tab, and previews its popup instead of a page', async () => {
  getProject.mockResolvedValue(project({ display: 'gallery' }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.queryByRole('tab', { name: 'Project overview' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Preview popup' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /View live page/ })).toBeNull();
});

test('the editor toolbar has no strikethrough, and the preview shows three page actions', async () => {
  getProject.mockResolvedValue(project({ status: 'draft', publishedAt: null }));
  renderEditor();
  await screen.findByRole('heading', { name: 'Edit project' });
  expect(screen.getByRole('group', { name: /page actions/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /preview page/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /view live page/i })).toBeDisabled(); // a draft has no live page yet
  expect(screen.getByRole('button', { name: /copy page link/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /project overview/i }));
  fireEvent.click(screen.getAllByRole('button', { name: /expand section/i })[0]);
  expect(await screen.findByRole('button', { name: /bold/i })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /strikethrough/i })).not.toBeInTheDocument();
});
