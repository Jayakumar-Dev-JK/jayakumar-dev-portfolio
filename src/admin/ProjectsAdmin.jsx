import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LEGACY_PROJECTS } from '../data/legacyProjects';
import { PROJECT_TYPES } from '../lib/validation';
import { listCategories } from '../services/categoryService';
import {
  archiveProject,
  importLegacyProjects,
  listProjects,
  permanentlyDeleteProject,
  publishProject,
  restoreProject,
  softDeleteProject,
  unpublishProject,
  ValidationError,
} from '../services/projectService';
import { cardImageUrl, fitImageUrl } from '../lib/images';
import { SeoBadge } from './SeoPanel';
import {
  FaCode,
  FaEllipsisV,
  FaFileImport,
  FaList,
  FaPalette,
  FaPen,
  FaPlus,
  FaSearch,
  FaStar,
  FaThLarge,
  FaUndo,
} from 'react-icons/fa';
import {
  buttonClass,
  Card,
  EmptyState,
  ErrorState,
  formatDate,
  Icon,
  inputClass,
  MenuButton,
  SkeletonRows,
  smallButtonClass,
  StatusBadge,
  useConfirm,
  useSession,
  useToast,
} from './ui';

const errorMessage = (err) => {
  if (err instanceof ValidationError) return Object.values(err.fieldErrors).join(' ');
  if (err?.code === 'permission-denied') {
    return 'Firebase refused this change. If the app was just updated, re-publish firestore.rules in the Firebase console (Firestore → Rules), then try again.';
  }
  return err?.message || 'Something went wrong.';
};

/* ======================================================================
   Project list (card and table views)
   ====================================================================== */

const STATUS_TABS = [
  { id: 'active', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Draft' },
  { id: 'archived', label: 'Archived' },
  { id: 'trash', label: 'Trash' },
];

const SORTS = [
  { id: 'updated', label: 'Recently updated' },
  { id: 'title', label: 'Title A–Z' },
  { id: 'order', label: 'Manual order' },
];

const VIEW_KEY = 'admin.projects.view';

function readView() {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards';
  } catch {
    return 'cards';
  }
}

function writeView(view) {
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage can be blocked; the toggle still works for this visit.
  }
}

function matchesStatus(project, filter) {
  if (filter === 'trash') return Boolean(project.deletedAt);
  if (project.deletedAt) return false;
  return filter === 'active' || project.status === filter;
}

const SORTERS = {
  updated: (a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0),
  title: (a, b) => a.title.localeCompare(b.title),
  order: (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
};

// "Oct 19, 2026"; the full date and time stays in the tooltip.
const shortDate = (timestamp) => {
  const date = timestamp?.toDate?.();
  return date ? date.toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';
};

const monogram = (title) =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

// Where "View" opens: the post popup for posts, else the project's own link.
// Every project has its own page; the card on the homepage and any shared link lead to it.
const publicUrl = (p) => (p.slug ? `/projects/${p.slug}` : null);

// Cover image, or a type-colored monogram when there is none.
function ProjectThumb({ project, className = '' }) {
  const cover = project.coverMedia?.url;
  if (cover) {
    const src = project.display === 'gallery' ? fitImageUrl(cover, 480, 270) : cardImageUrl(cover, 480);
    return (
      <div className={`overflow-hidden bg-slate-950 ${className}`}>
        <img
          src={src}
          alt=""
          loading="lazy"
          className={`h-full w-full ${project.display === 'gallery' ? 'object-contain' : 'object-cover object-top'}`}
        />
      </div>
    );
  }
  const tone =
    project.type === 'Design'
      ? 'border-admin-accent-border bg-admin-accent-bg text-admin-accent-text'
      : 'border-blue-400/40 bg-blue-500/10 text-blue-200';
  return (
    <div aria-hidden="true" className={`flex items-center justify-center border text-xs font-semibold ${tone} ${className}`}>
      {monogram(project.title)}
    </div>
  );
}

function FeaturedStar({ featured, size = 16 }) {
  return (
    <span title={featured ? 'Featured' : 'Not featured'} className="inline-flex">
      <Icon as={FaStar} size={size} className={featured ? 'text-admin-accent' : 'text-slate-600'} />
      <span className="sr-only">{featured ? 'Featured' : 'Not featured'}</span>
    </span>
  );
}

const kebabClass =
  'flex h-8 w-8 items-center justify-center rounded-full border border-admin-border text-admin-body hover:border-admin-accent-border hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent max-md:h-11 max-md:w-11';

export function ProjectsList() {
  const { user } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [data, setData] = useState({ status: 'loading', projects: [], categories: [] });
  const [filters, setFilters] = useState({ type: 'all', status: 'active', category: 'all', featured: false, search: '', sort: 'updated' });
  const [view, setView] = useState(readView);
  const [busyId, setBusyId] = useState(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const [projects, categories] = await Promise.all([listProjects(), listCategories()]);
      setData({ status: 'ready', projects, categories });
    } catch (err) {
      setData((d) => ({ ...d, status: 'error' }));
      setLoadError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeView = (next) => {
    setView(next);
    writeView(next);
  };

  const categoryNames = (p) =>
    (p.categoryIds || []).map((id) => data.categories.find((c) => c.id === id)?.name || id).join(', ') || 'No category';
  const setFilter = (key) => (e) =>
    setFilters((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const counts = Object.fromEntries(
    STATUS_TABS.map((tab) => [tab.id, data.projects.filter((p) => matchesStatus(p, tab.id)).length])
  );

  const search = filters.search.trim().toLowerCase();
  const visible = data.projects
    .filter(
      (p) =>
        matchesStatus(p, filters.status) &&
        (filters.type === 'all' || p.type === filters.type) &&
        (filters.category === 'all' || (p.categoryIds || []).includes(filters.category)) &&
        (!filters.featured || p.featured) &&
        (!search || p.title.toLowerCase().includes(search) || p.slug.includes(search))
    )
    .sort(SORTERS[filters.sort]);

  const filtersActive =
    filters.type !== 'all' || filters.category !== 'all' || filters.featured || Boolean(search);
  const clearFilters = () => setFilters((f) => ({ ...f, type: 'all', category: 'all', featured: false, search: '' }));

  const legacyMissing = LEGACY_PROJECTS.some((l) => !data.projects.some((p) => p.slug === l.slug));

  // Runs an action with optional confirmation, then reports the outcome as a toast.
  const run = async (id, action, { dialog, success, undo } = {}) => {
    if (dialog && !(await confirm(dialog))) return;
    setBusyId(id);
    try {
      await action();
      toast.show({ text: success, action: undo });
      await load();
    } catch (err) {
      toast.show({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const uid = user.uid;
  const ACTIONS = {
    publish: (p) => run(p.id, () => publishProject(p.id, uid), { success: `"${p.title}" is live.` }),
    unpublish: (p) =>
      run(p.id, () => unpublishProject(p.id, uid), {
        dialog: {
          title: `Unpublish "${p.title}"?`,
          description: 'It disappears from the public portfolio. You can publish it again at any time.',
          confirmLabel: 'Unpublish',
          tone: 'warn',
        },
        success: `"${p.title}" is now a draft.`,
      }),
    archive: (p) =>
      run(p.id, () => archiveProject(p.id, uid), {
        dialog: {
          title: `Archive "${p.title}"?`,
          description: 'It is hidden from the portfolio and moved to Archived. Its analytics are kept.',
          confirmLabel: 'Archive',
          tone: 'warn',
        },
        success: `"${p.title}" archived.`,
      }),
    restore: (p) => run(p.id, () => restoreProject(p.id, uid), { success: `"${p.title}" restored as a draft.` }),
    trash: (p) =>
      run(p.id, () => softDeleteProject(p.id, uid), {
        dialog: {
          title: `Move "${p.title}" to the trash?`,
          description: 'It is hidden from the portfolio. You can restore it from Trash.',
          confirmLabel: 'Move to trash',
          tone: 'danger',
        },
        success: `"${p.title}" moved to the trash.`,
        undo: { label: 'Undo', onClick: () => ACTIONS.restore(p) },
      }),
    purge: (p) =>
      run(p.id, () => permanentlyDeleteProject(p.id, uid), {
        dialog: {
          title: `Delete "${p.title}" permanently?`,
          description: 'This removes the project for good. It cannot be undone.',
          confirmLabel: 'Delete permanently',
          tone: 'danger',
          confirmText: 'delete',
        },
        success: 'Project permanently deleted.',
      }),
  };

  // Primary button + menu items for a project, by status.
  const actionsFor = (p) => {
    const url = publicUrl(p);
    const edit = { label: 'Edit', onSelect: () => navigate(`/admin/projects/${p.id}`) };
    const trash = { label: 'Move to trash', tone: 'danger', onSelect: () => ACTIONS.trash(p) };
    if (p.deletedAt) {
      return {
        primary: { label: 'Restore', icon: FaUndo, onClick: () => ACTIONS.restore(p) },
        menu: [{ label: 'Delete permanently', tone: 'danger', onSelect: () => ACTIONS.purge(p) }],
      };
    }
    if (p.status === 'archived') {
      return { primary: { label: 'Restore', icon: FaUndo, onClick: () => ACTIONS.restore(p) }, menu: [edit, trash] };
    }
    const primary = { label: 'Edit', icon: FaPen, to: `/admin/projects/${p.id}` };
    if (p.status === 'published') {
      return {
        primary,
        menu: [
          ...(url ? [{ label: 'View on site', href: url, external: true }] : []),
          { label: 'Unpublish', onSelect: () => ACTIONS.unpublish(p) },
          { label: 'Archive', onSelect: () => ACTIONS.archive(p) },
          trash,
        ],
      };
    }
    return {
      primary,
      menu: [
        { label: 'Publish', onSelect: () => ACTIONS.publish(p) },
        { label: 'Archive', onSelect: () => ACTIONS.archive(p) },
        trash,
      ],
    };
  };

  // A render function (not a component) so open menus survive re-renders.
  const renderActions = (project) => {
    const { primary, menu } = actionsFor(project);
    const busy = busyId === project.id;
    return (
      <div className="flex items-center justify-end gap-2">
        {primary.to ? (
          <Link to={primary.to} className={smallButtonClass.secondary}>
            <Icon as={primary.icon} size={11} />
            {primary.label}
          </Link>
        ) : (
          <button type="button" className={smallButtonClass.secondary} onClick={primary.onClick} disabled={busy}>
            <Icon as={primary.icon} size={11} />
            {primary.label}
          </button>
        )}
        <MenuButton
          ariaLabel={`More actions for ${project.title}`}
          buttonClassName={kebabClass}
          label={<Icon as={FaEllipsisV} size={13} />}
          items={menu.map((item) => ({ ...item, disabled: busy }))}
        />
      </div>
    );
  };

  const runImport = () =>
    run('import', async () => {
      const count = await importLegacyProjects(uid);
      if (count === 0) throw new Error('Nothing to import: all original projects already exist.');
    }, {
      dialog: {
        title: 'Import the original projects?',
        description: 'Adds the 4 projects that were built into the site as published Development projects.',
        confirmLabel: 'Import',
      },
      success: 'Original projects imported and published.',
    });

  const tabClass = (on) =>
    `inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent max-md:min-h-11 ${
      on ? 'border-admin-accent-border bg-admin-accent-bg text-admin-accent-text' : 'border-admin-border text-admin-body hover:text-admin-accent'
    }`;
  const viewButtonClass = (on) =>
    `flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent max-md:h-11 max-md:w-11 ${
      on ? 'bg-admin-accent-bg text-admin-accent-text' : 'text-admin-muted hover:text-admin-accent'
    }`;

  return (
    <section aria-labelledby="projects-heading" className="flex flex-col gap-6">
      {confirmDialog}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 id="projects-heading" className="text-xl font-bold text-admin-heading">
            Projects
          </h1>
          <p className="text-admin-muted">Create, publish and organise the projects shown on your portfolio.</p>
          <p className="text-xs text-admin-muted">
            Each published project gets its own page and is added to the{' '}
            <a href="/sitemap.xml" target="_blank" rel="noreferrer noopener" className="underline">sitemap<span className="sr-only"> (opens in a new tab)</span></a>{' '}
            automatically. Google picks new pages up on its own schedule.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.status === 'ready' && legacyMissing && (
            <button type="button" className={buttonClass.secondary} onClick={runImport} disabled={busyId === 'import'}>
              <Icon as={FaFileImport} size={14} />
              {busyId === 'import' ? 'Importing…' : 'Import original projects'}
            </button>
          )}
          <Link to="/admin/projects/new" className={buttonClass.primary}>
            <Icon as={FaPlus} size={13} />
            Add project
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filters.status === tab.id}
              onClick={() => setFilters((f) => ({ ...f, status: tab.id }))}
              className={tabClass(filters.status === tab.id)}
            >
              {tab.label}
              <span className={`text-xs ${filters.status === tab.id ? 'text-admin-accent-text' : 'text-admin-muted'}`}>
                {counts[tab.id]}
              </span>
            </button>
          ))}
        </div>
        <div className="flex rounded-full border border-admin-border p-1" role="group" aria-label="Layout">
          <button type="button" aria-pressed={view === 'cards'} onClick={() => changeView('cards')} className={viewButtonClass(view === 'cards')} title="Card view">
            <Icon as={FaThLarge} size={14} />
            <span className="sr-only">Card view</span>
          </button>
          <button type="button" aria-pressed={view === 'table'} onClick={() => changeView('table')} className={viewButtonClass(view === 'table')} title="Table view">
            <Icon as={FaList} size={14} />
            <span className="sr-only">Table view</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] items-end gap-3">
        <div className="col-span-full min-w-0 sm:col-span-2">
          <label htmlFor="project-search" className="mb-1 block font-medium text-admin-label">Search</label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-admin-muted">
              <Icon as={FaSearch} size={13} />
            </span>
            <input id="project-search" type="search" placeholder="Title or slug" value={filters.search} onChange={setFilter('search')} className={`${inputClass} h-9 pl-9`} />
          </div>
        </div>
        <div>
          <label htmlFor="project-type" className="mb-1 block font-medium text-admin-label">Type</label>
          <select id="project-type" value={filters.type} onChange={setFilter('type')} className={`${inputClass} h-9`}>
            <option value="all">All types</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="project-category" className="mb-1 block font-medium text-admin-label">Category</label>
          <select id="project-category" value={filters.category} onChange={setFilter('category')} className={`${inputClass} h-9`}>
            <option value="all">All categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="project-sort" className="mb-1 block font-medium text-admin-label">Sort</label>
          <select id="project-sort" value={filters.sort} onChange={setFilter('sort')} className={`${inputClass} h-9`}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
        <label className="flex h-9 items-center gap-2 font-medium text-admin-label max-md:min-h-11">
          <input type="checkbox" checked={filters.featured} onChange={setFilter('featured')} className="h-4 w-4 accent-teal-400" />
          Featured only
        </label>
      </div>

      {data.status === 'loading' && <SkeletonRows count={5} label="Loading projects" />}
      {data.status === 'error' && (
        <ErrorState title="Couldn't load projects" onRetry={load}>
          {loadError}
        </ErrorState>
      )}

      {data.status === 'ready' && visible.length === 0 && (
        <EmptyState
          title={data.projects.length === 0 ? 'No projects yet' : 'No projects match'}
          actions={
            data.projects.length === 0 ? (
              <Link to="/admin/projects/new" className={buttonClass.primary}>
                <Icon as={FaPlus} size={13} />
                Add project
              </Link>
            ) : (
              filtersActive && (
                <button type="button" className={buttonClass.secondary} onClick={clearFilters}>
                  Clear filters
                </button>
              )
            )
          }
        >
          {data.projects.length === 0
            ? 'Add your first project to get started.'
            : 'Try another status tab or clear the filters.'}
        </EmptyState>
      )}

      {data.status === 'ready' && visible.length > 0 && view === 'cards' && (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Projects">
          {visible.map((p) => (
            <Card as="li" key={p.id} className="flex min-w-0 flex-col transition-colors hover:border-admin-border">
              {/* Clip only the image: clipping the whole card would hide the actions menu. */}
              <div className="relative overflow-hidden rounded-t-lg">
                <ProjectThumb project={p} className="aspect-video w-full" />
                <span className="absolute left-3 top-3 rounded-full bg-admin-app/90 shadow-overlay">
                  <StatusBadge project={p} />
                </span>
                <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-admin-app/90 shadow-overlay">
                  <FeaturedStar featured={p.featured} size={13} />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <h2 className="truncate font-medium text-admin-strong" title={p.title}>
                    <Link to={`/admin/projects/${p.id}`} className="block truncate py-1 max-md:py-3 hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent">
                      {p.title}
                    </Link>
                  </h2>
                  <p className="truncate text-xs text-admin-muted">/{p.slug}</p>
                </div>
                <p className="flex items-center gap-2 text-xs text-admin-body">
                  <Icon as={p.type === 'Design' ? FaPalette : FaCode} size={12} className="text-admin-muted" />
                  <span className="truncate">
                    {p.type} · {categoryNames(p)}
                  </span>
                </p>
                {!p.deletedAt && p.status !== 'archived' && (
                  <p className="flex items-center gap-2 text-xs text-admin-muted">
                    <span>Search</span>
                    <SeoBadge project={p} />
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-admin-subtle pt-3">
                  <span className="text-xs text-admin-muted" title={formatDate(p.updatedAt)}>Updated {shortDate(p.updatedAt)}</span>
                  {renderActions(p)}
                </div>
              </div>
            </Card>
          ))}
        </ul>
      )}

      {data.status === 'ready' && visible.length > 0 && view === 'table' && (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <caption className="sr-only">Projects</caption>
            <thead>
              <tr className="bg-slate-800/30 text-xs font-semibold text-admin-muted">
                <th scope="col" className="px-4 py-2.5 font-semibold">Project</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Type</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Category</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Search</th>
                <th scope="col" className="px-3 py-2.5 font-semibold"><span className="sr-only">Featured</span></th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Updated</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id} className="border-t border-admin-subtle hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProjectThumb project={p} className="h-9 w-12 shrink-0 rounded-md" />
                      <div className="min-w-0">
                        <Link to={`/admin/projects/${p.id}`} className="block max-w-[18rem] truncate font-medium text-admin-strong hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent" title={p.title}>
                          {p.title}
                        </Link>
                        <span className="block max-w-[18rem] truncate text-xs text-admin-muted">/{p.slug}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">{p.type}</td>
                  <td className="max-w-[10rem] truncate px-3 py-3">{categoryNames(p)}</td>
                  <td className="px-3 py-3"><StatusBadge project={p} /></td>
                  <td className="px-3 py-3">{!p.deletedAt && p.status !== 'archived' ? <SeoBadge project={p} /> : null}</td>
                  <td className="px-3 py-3"><FeaturedStar featured={p.featured} /></td>
                  <td className="whitespace-nowrap px-3 py-3 text-admin-muted" title={formatDate(p.updatedAt)}>{shortDate(p.updatedAt)}</td>
                  <td className="px-4 py-3">{renderActions(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {data.status === 'ready' && data.projects.length > 0 && (
        <p className="text-admin-muted">
          Showing {visible.length} of {counts[filters.status]} {filters.status === 'trash' ? 'in the trash' : 'projects'}
          {data.projects.length >= 500 && ' · only the 500 most recently updated are loaded'}
        </p>
      )}
    </section>
  );
}

// The project editor (details + section builder + live preview) lives in ./project.
export { ProjectEditor } from './project/ProjectEditorPage';
