import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isSafeUrl, parseTags, parseVideoUrl, slugFromTitle, slugify, validateProject, videoEmbedUrl, videoFileUrl, videoWatchUrl } from '../../lib/validation';
import { listCategories } from '../../services/categoryService';
import {
  ConflictError, createProject, getProject, publishProject, unpublishProject, updateProject, ValidationError,
} from '../../services/projectService';
import PostViewer from '../../components/postViewer';
import { SITE_URL } from '../../lib/pageMeta';
import { htmlToText } from '../../lib/sanitizeHtml';
import {
  LEGACY_TITLE, contentModeOf, newSection, publicSections, sectionsFromProject, serializeSections, textToHtml, withPlaceholder,
} from '../../lib/sections';
import { Banner, buttonClass, useConfirm, useSession, useUnsavedGuard } from '../ui';
import { useProjectValidation } from '../hooks/useProjectValidation';
import { goToField } from '../SeoPanel';
import PageHead from './PageHead';
import EditorTabs from './EditorTabs';
import EditorActionBar from './EditorActionBar';
import ProjectDetailsForm from './ProjectDetailsForm';
import SectionBuilder from './SectionBuilder';
import PreviewPanel from './PreviewPanel';
import { PREVIEW_PATH, writeDraftPreview } from './previewChannel';

const errorMessage = (err) => {
  if (err instanceof ValidationError) return Object.values(err.fieldErrors).join(' ');
  if (err?.code === 'permission-denied') {
    return 'Firebase refused this change. If the app was just updated, re-publish firestore.rules in the Firebase console (Firestore → Rules), then try again.';
  }
  return err?.message || 'Something went wrong.';
};

// Every project starts with an active "Project Overview" section. A project that still has only the
// old description gets that text as the section's starting content; it is saved only when you save.
const defaultSections = (description) =>
  withPlaceholder([newSection({ title: LEGACY_TITLE, anchor: 'project-overview', html: textToHtml(description) })]);

const emptyForm = () => ({
  title: '', slug: '', type: 'Design', shortDescription: '', description: '',
  contentMode: 'sections', sections: defaultSections(''),
  categoryIds: [], techStackText: '', coverUrl: '', coverAlt: '', videoUrl: '', projectUrl: '',
  links: [], featured: false, sortOrder: 0, display: 'link', gallery: [],
});

function toForm(project) {
  return {
    title: project.title || '',
    slug: project.slug || '',
    type: project.type || 'Design',
    shortDescription: project.shortDescription || '',
    description: project.description || '',
    contentMode: 'sections',
    sections:
      contentModeOf(project) === 'sections' && (project.sections || []).length
        ? sectionsFromProject(project)
        : defaultSections(project.description),
    categoryIds: project.categoryIds || [],
    techStackText: (project.techStack || []).join(', '),
    coverUrl: project.coverMedia?.url || '',
    coverAlt: project.coverMedia?.alt || '',
    videoUrl: videoWatchUrl((project.media || []).find((m) => m.type === 'video')),
    projectUrl: project.projectUrl || '',
    links: project.links || [],
    featured: Boolean(project.featured),
    sortOrder: project.sortOrder ?? 0,
    display: project.display || 'link',
    gallery: project.gallery || [],
  };
}

function toInput(form) {
  return {
    title: form.title,
    slug: form.slug,
    type: form.type,
    shortDescription: form.shortDescription,
    description: form.description,
    contentMode: form.contentMode,
    sections: form.sections,
    categoryIds: form.categoryIds,
    techStack: parseTags(form.techStackText),
    coverMedia: { url: form.coverUrl.trim(), alt: form.coverAlt },
    videoUrl: form.videoUrl.trim(),
    projectUrl: form.projectUrl.trim(),
    links: form.links,
    featured: form.featured,
    sortOrder: Number(form.sortOrder),
    display: form.display,
    gallery: form.gallery,
  };
}

const TABS = [
  { id: 'details', label: 'Project details' },
  { id: 'overview', label: 'Project overview' },
];

export function ProjectEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { user } = useSession();

  const [loadState, setLoadState] = useState('loading');
  const [categories, setCategories] = useState([]);
  const [stored, setStored] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [initial, setInitial] = useState(form);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewTabOpen = useRef(false); // once the preview tab has been opened, keep it in step
  const [tab, setTab] = useState('details');
  const [pane, setPane] = useState('edit'); // below 1060px: which column is shown
  const [confirm, confirmDialog] = useConfirm();
  const [unpublishing, setUnpublishing] = useState(false);
  const checklistRef = useRef(null);

  const load = useCallback(async () => {
    setLoadState('loading');
    try {
      const [cats, project] = await Promise.all([listCategories(), isNew ? null : getProject(id)]);
      setCategories(cats);
      if (!isNew && !project) {
        setLoadState('missing');
        return;
      }
      const next = project ? toForm(project) : emptyForm();
      setStored(project);
      setForm(next);
      setInitial(next);
      setSlugTouched(Boolean(project));
      setErrors({});
      setLoadState('ready');
    } catch (err) {
      setNotice({ tone: 'error', text: `Couldn't load: ${errorMessage(err)}` });
      setLoadState('error');
    }
  }, [id, isNew]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setSections = useCallback(
    (fn) => setForm((f) => ({ ...f, sections: typeof fn === 'function' ? fn(f.sections) : fn })),
    []
  );
  const onTitle = (value) =>
    setForm((f) => ({ ...f, title: value, slug: slugTouched ? f.slug : slugFromTitle(value) }));
  const onType = (type) =>
    setForm((f) => ({
      ...f,
      type,
      categoryIds: f.categoryIds.filter((cid) => categories.find((c) => c.id === cid)?.projectTypes?.includes(type)),
    }));
  // One category per project. Choosing "Others" (posters, banners…) switches the card to the post popup.
  const setCategory = (cid) =>
    setForm((f) => ({ ...f, categoryIds: [cid], display: cid === 'others' ? 'gallery' : f.display }));
  const addGalleryImage = (item) =>
    setForm((f) =>
      f.gallery.some((img) => img.url === item.url) ? f : { ...f, gallery: [...f.gallery, { url: item.url, alt: item.altText || '' }] }
    );
  const updateGalleryAlt = (index, alt) =>
    setForm((f) => ({ ...f, gallery: f.gallery.map((img, i) => (i === index ? { ...img, alt } : img)) }));
  const moveGalleryImage = (index, step) =>
    setForm((f) => {
      const gallery = [...f.gallery];
      const target = index + step;
      if (target < 0 || target >= gallery.length) return f;
      [gallery[index], gallery[target]] = [gallery[target], gallery[index]];
      return { ...f, gallery };
    });
  const updateLink = (index, key, value) =>
    setForm((f) => ({ ...f, links: f.links.map((l, i) => (i === index ? { ...l, [key]: value } : l)) }));

  const typeCategories = categories.filter(
    (c) => (c.projectTypes || []).includes(form.type) && (c.active || form.categoryIds.includes(c.id))
  );

  const input = toInput(form);
  const validation = useProjectValidation({ ...input, sections: undefined }, categories);

  // Focus a field from the checklist: switch to the details tab first if needed.
  const goTo = (fieldId) => {
    setPane('edit');
    setTab('details');
    setTimeout(() => goToField(fieldId), 30);
  };

  const showChecklist = () => {
    setPane('preview');
    setTimeout(() => checklistRef.current?.querySelector('#validation-checklist')?.focus(), 30);
  };

  const save = async ({ publish, stay = true }) => {
    const fieldErrors = validateProject(input, {
      publish: publish || stored?.status === 'published',
      categories,
    });
    setErrors(fieldErrors);
    setNotice(null);
    if (Object.keys(fieldErrors).length) {
      setNotice({ tone: 'error', text: 'Please fix the highlighted fields.' });
      if (publish) showChecklist();
      return false;
    }

    setSaving(true);
    let createdId = null;
    let saved = false;
    let published = !publish;
    try {
      if (isNew) createdId = await createProject(input, user.uid);
      else await updateProject(id, input, user.uid, stored?.updatedAt?.toMillis?.() ?? null);
      saved = true;
      setInitial(form);
      if (publish) await publishProject(createdId || id, user.uid);
      published = true;
      setNotice({ tone: 'success', text: publish ? 'Saved and published.' : 'Saved.' });
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fieldErrors);
      setNotice({
        tone: 'error',
        text: saved ? `Saved, but not published: ${errorMessage(err)}` : errorMessage(err),
        conflict: err instanceof ConflictError,
      });
    } finally {
      setSaving(false);
    }
    if (!stay) return saved && published;
    if (createdId) navigate(`/admin/projects/${createdId}`, { replace: true });
    else if (saved) await load();
    return saved && published;
  };

  const publish = () => {
    if (validation.blocking.length) {
      setNotice({ tone: 'error', text: 'Fix the project details listed in the checklist before publishing.' });
      showChecklist();
      return;
    }
    save({ publish: true });
  };

  const { leave, guardClick } = useUnsavedGuard({
    dirty,
    save: () => save({ publish: false, stay: false }),
    saveLabel: 'Save & leave',
    description:
      stored?.status === 'published'
        ? 'This project is live. Your changes are not saved yet, so visitors still see the last saved version.'
        : 'You have unsaved changes to this project. Save them as a draft, or discard them and leave.',
  });
  const cancel = () => leave('/admin');

  const unpublish = async () => {
    if (!stored) return;
    const ok = await confirm({
      title: `Unpublish "${stored.title}"?`,
      description: `It disappears from the public portfolio. You can publish it again at any time.${
        dirty ? ' Your unsaved changes stay in the form.' : ''
      }`,
      confirmLabel: 'Unpublish',
      tone: 'warn',
    });
    if (!ok) return;
    setUnpublishing(true);
    setNotice(null);
    try {
      await unpublishProject(id, user.uid);
      setStored(await getProject(id));
      setNotice({ tone: 'success', text: `"${stored.title}" is now a draft.` });
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setUnpublishing(false);
    }
  };

  // Live preview data. Sections are sanitised exactly as they will be saved.
  const sectionsForPreview = useMemo(
    () => (form.contentMode === 'sections' ? serializeSections(form.sections) : []),
    [form.contentMode, form.sections]
  );

  const isPublished = stored?.status === 'published';
  // A "Show post popup" project opens a popup instead of its own page, so it has no page content
  // to build: the overview tab is hidden. Its sections are kept in the form, not discarded.
  const isPopup = form.display === 'gallery';
  const tabs = isPopup ? TABS.filter((t) => t.id === 'details') : TABS;
  const activeTab = isPopup ? 'details' : tab;
  const preview = {
    id: 'preview',
    slug: form.slug,
    type: form.type,
    title: form.title || 'Project title',
    description: form.shortDescription || 'Short description',
    fullDescription: form.description,
    contentMode: form.contentMode,
    sections: sectionsForPreview,
    thumbnail: isSafeUrl(form.coverUrl) ? form.coverUrl : form.gallery.find((img) => isSafeUrl(img.url))?.url || null,
    thumbnailAlt: form.coverAlt,
    tags: parseTags(form.techStackText),
    display: form.display,
    href: isSafeUrl(form.projectUrl) ? form.projectUrl : null,
    links: form.links.filter((l) => l.label && isSafeUrl(l.url)),
    gallery: form.gallery.filter((img) => isSafeUrl(img.url)),
    videoEmbedUrl: videoEmbedUrl(parseVideoUrl(form.videoUrl)),
    videoFileUrl: videoFileUrl(parseVideoUrl(form.videoUrl)),
    categoryIds: form.categoryIds,
  };
  // The search preview reads the first lines of the page, whichever way the content is stored.
  const firstText = publicSections(preview).map((s) => htmlToText(s.html)).join(' ');
  const seoInput = { ...input, sections: undefined, description: firstText };

  // "Preview page" opens a browser tab showing the current, even unsaved, page. While it is open
  // the editor keeps it in step: sections are re-written on every change.
  const draftPayload = JSON.stringify({
    project: preview,
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    published: isPublished,
  });
  useEffect(() => {
    if (!previewTabOpen.current) return undefined;
    const timer = setTimeout(() => writeDraftPreview(JSON.parse(draftPayload)), 120);
    return () => clearTimeout(timer);
  }, [draftPayload]);
  const openPreviewTab = () => {
    previewTabOpen.current = true;
    writeDraftPreview(JSON.parse(draftPayload));
    window.open(PREVIEW_PATH, 'portfolio-draft-preview');
  };

  if (loadState === 'loading') return <p role="status">Loading…</p>;
  if (loadState === 'missing') {
    return (
      <Banner tone="error">
        This project doesn't exist. <Link to="/admin" className="underline">Back to projects</Link>
      </Banner>
    );
  }
  if (loadState === 'error') {
    return (
      <>
        {notice && <Banner tone="error">{notice.text}</Banner>}
        <button type="button" className={buttonClass.secondary} onClick={load}>
          Try again
        </button>
      </>
    );
  }

  const errorProps = (key) => (errors[key] ? { 'aria-invalid': true, 'aria-describedby': `${key}-error` } : {});
  const pageAddress = `${SITE_URL}/projects/${form.slug || 'your-project'}`;
  const slugChangesLiveAddress =
    Boolean(stored?.slug) && Boolean(form.slug) && form.slug !== stored.slug &&
    (stored.status === 'published' || Boolean(stored.publishedAt));

  return (
    <section aria-labelledby="editor-heading">
      {confirmDialog}
      <PageHead isNew={isNew} stored={stored} onBack={guardClick('/admin')} />

      {notice && (
        <Banner tone={notice.tone} onDismiss={() => setNotice(null)}>
          {notice.text}{' '}
          {notice.conflict && (
            <button type="button" className="underline" onClick={load}>
              Reload latest version
            </button>
          )}
        </Banner>
      )}

      <div className="mb-4 min-[1060px]:hidden">
        <div role="group" aria-label="Show" className="inline-flex rounded-full border border-admin-border p-1">
          {[['edit', 'Edit'], ['preview', 'Preview']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={pane === value} onClick={() => setPane(value)}
              className={`h-8 rounded-full px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent ${pane === value ? 'bg-admin-accent-bright text-slate-900' : 'text-admin-muted hover:text-admin-accent'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save({ publish: false });
        }}
        className="grid gap-6 min-[1060px]:grid-cols-[minmax(0,6fr)_minmax(15rem,4fr)]"
      >
        <div className={`min-w-0 ${pane === 'preview' ? 'max-[1059px]:hidden' : ''}`}>
          {tabs.length > 1 && <EditorTabs tabs={tabs} value={activeTab} onChange={setTab} />}

          <div role="tabpanel" id="editor-panel-details" aria-labelledby="editor-tab-details" hidden={activeTab !== 'details'}>
            <ProjectDetailsForm
              form={form} errors={errors} errorProps={errorProps} update={update} setForm={setForm}
              onTitle={onTitle} onType={onType} setCategory={setCategory} setSlugTouched={setSlugTouched} slugify={slugify}
              typeCategories={typeCategories} pageAddress={pageAddress} slugChangesLiveAddress={slugChangesLiveAddress}
              stored={stored} addGalleryImage={addGalleryImage} updateGalleryAlt={updateGalleryAlt}
              moveGalleryImage={moveGalleryImage} updateLink={updateLink}
            />
          </div>

          <div role="tabpanel" id="editor-panel-overview" aria-labelledby="editor-tab-overview" hidden={activeTab !== 'overview'}>
            <SectionBuilder sections={form.sections} setSections={setSections} />
          </div>

          <EditorActionBar
            saving={saving} unpublishing={unpublishing} isPublished={isPublished}
            canPublish={!stored?.deletedAt} dirty={dirty} stored={stored}
            onPublish={publish} onUnpublish={unpublish} onCancel={cancel}
          />
          {isPublished && (
            <p className="mt-2 text-xs text-admin-muted">
              This project is live. Saved changes appear on the portfolio immediately. Its page refreshes for search engines within about 5 minutes.
            </p>
          )}
        </div>

        <aside
          ref={checklistRef}
          aria-label="Previews"
          className={`min-w-0 min-[1060px]:sticky min-[1060px]:top-20 min-[1060px]:max-h-[calc(100vh-6rem)] min-[1060px]:self-start min-[1060px]:overflow-y-auto min-[1060px]:pr-1 ${pane === 'edit' ? 'max-[1059px]:hidden' : ''}`}
        >
          <PreviewPanel
            preview={preview} seoInput={seoInput} type={form.type} validation={validation}
            liveSlug={isPublished ? stored?.slug : null} pageAddress={pageAddress}
            popup={isPopup} onPreviewPage={isPopup ? () => setPreviewOpen(true) : openPreviewTab} onOpenPopup={() => setPreviewOpen(true)} onGo={goTo}
          />
        </aside>
      </form>

      {previewOpen && (
        <PostViewer
          project={preview}
          categoryNames={form.categoryIds.map((cid) => categories.find((c) => c.id === cid)?.name).filter(Boolean)}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </section>
  );
}
