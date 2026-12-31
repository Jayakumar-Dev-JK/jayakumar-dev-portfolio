import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import { htmlToText } from '../lib/sanitizeHtml';
import { projectLinks } from '../lib/primaryLink';
import { publicSections } from '../lib/sections';
import { ContentsNav, SectionArticle, SectionFigures } from './project/ProjectSections';
import { ProjectHero, StickyTopBar } from './project/ProjectHero';
import { useScrollSpy } from './project/useScrollSpy';
import { useCursorSpotlight } from './project/useCursorSpotlight';
import { useStuckHeader } from './project/usePageScroll';
import ProjectFooter, { BackToTopButton } from '../components/ProjectFooter';
import './projectPage.css';
import { SITE_URL, seoDescription, seoTitle, usePageMeta } from '../lib/pageMeta';
import { resolveProject } from '../lib/projectLookup';
import { STATIC_PORTFOLIO } from '../components/projects';
import NotFound from './NotFound';

// First-party analytics, loaded on demand and never allowed to break the page.
function track(method, ...args) {
  if (!isFirebaseConfigured) return;
  import('../services/analyticsService')
    .then((analytics) => analytics[method](...args))
    .catch(() => {});
}

// Loads the published project with this slug. Firebase is loaded on demand, as on the homepage.
function useProject(slug) {
  const [state, setState] = useState(() =>
    isFirebaseConfigured
      ? { status: 'loading', project: null, redirectTo: null, categories: [] }
      : {
          status: 'ready',
          ...resolveProject(STATIC_PORTFOLIO.projects, slug),
          categories: STATIC_PORTFOLIO.categories,
        }
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setState({
        status: 'ready',
        ...resolveProject(STATIC_PORTFOLIO.projects, slug),
        categories: STATIC_PORTFOLIO.categories,
      });
      return undefined;
    }
    let cancelled = false;
    setState({ status: 'loading', project: null, redirectTo: null, categories: [] });
    import('../services/publicProjectService')
      .then(({ fetchPublicPortfolio }) => fetchPublicPortfolio())
      .then(({ projects, categories }) => {
        if (!cancelled) setState({ status: 'ready', ...resolveProject(projects, slug), categories });
      })
      .catch((err) => {
        console.error('Failed to load project', err);
        if (!cancelled) setState({ status: 'error', project: null, redirectTo: null, categories: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return state;
}

const pageShell = 'min-h-screen bg-slate-900 px-6 py-12 text-slate-400 antialiased md:px-12 md:py-16';

function buildJsonLd(project, canonical, image, description) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      '@id': `${canonical}#project`,
      name: project.title,
      description,
      url: canonical,
      image,
      genre: project.type === 'Design' ? 'UI/UX design' : 'Web development',
      keywords: project.tags.join(', ') || undefined,
      author: { '@id': `${SITE_URL}/#person` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Projects', item: `${SITE_URL}/#projects` },
        { '@type': 'ListItem', position: 3, name: project.title, item: canonical },
      ],
    },
  ];
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// `preview` is the admin's "Preview page": it shows exactly what visitors will see, but leaves
// the page's head tags and the view counter alone and keeps every link on the page.
export function ProjectDetails({ project, categories, preview = false }) {
  const canonical = `${SITE_URL}/projects/${project.slug || project.id}`;
  const sections = useMemo(() => publicSections(project), [project]);
  const bodyText = useMemo(() => sections.map((s) => htmlToText(s.html)).join(' '), [sections]);
  const description = seoDescription({ ...project, fullDescription: bodyText });
  const image = project.thumbnail || `${SITE_URL}/logo512.png`;
  const jsonLd = useMemo(
    () => buildJsonLd(project, canonical, image, description),
    [project, canonical, image, description]
  );
  usePageMeta({ title: seoTitle(project.title), description, image, canonical, jsonLd, enabled: !preview });

  useEffect(() => {
    if (!preview) track('recordView', project.id);
  }, [project.id, preview]);

  const categoryNames = (project.categoryIds || [])
    .map((id) => categories.find((c) => c.id === id)?.name)
    .filter(Boolean);
  const links = projectLinks(project);
  const extraImages = (project.gallery || []).filter((img) => img.url !== project.thumbnail);

  const toc = sections.filter((s) => s.title && s.anchor);
  const anchors = toc.map((s) => s.anchor);
  const hasBody = sections.length > 0 || extraImages.length > 0;

  const rootRef = useRef(null);
  const glowRef = useRef(null);
  const articleRef = useRef(null);
  useCursorSpotlight(rootRef, glowRef);
  useStuckHeader(rootRef, [hasBody]);
  const { active, progress, choose } = useScrollSpy(rootRef, articleRef, anchors, [hasBody]);

  // One ordinary page scroll: the browser animates it. The CSS scroll-margin keeps the section's title
  // clear of the pinned header (and, on narrow screens, the tab strip).
  const goTo = useCallback(
    (anchor) => {
      choose(anchor);
      const art = articleRef.current;
      const el = art && [...art.querySelectorAll('[data-anchor]')].find((e) => e.dataset.anchor === anchor);
      el?.scrollIntoView?.({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    },
    [choose]
  );

  // /projects/:slug#section-anchor opens at that section.
  useEffect(() => {
    if (preview) return undefined;
    let hash = '';
    try {
      hash = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return undefined; // a malformed #fragment is ignored instead of crashing the page
    }
    if (!hash || !anchors.includes(hash)) return undefined;
    const timer = setTimeout(() => goTo(hash), 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, project.id]);

  const eyebrow = [project.type, ...categoryNames].join(' · ');

  return (
    <main ref={rootRef} className="pj">
      <div ref={glowRef} className="pj-glow" aria-hidden="true" />
      <StickyTopBar eyebrow={eyebrow} preview={preview} />
      <ProjectHero
        project={project}
        links={links}
        onLinkClick={(link) => !preview && track('recordOutboundClick', project.id, link.url)}
      />
      <div className="pj-body">
        <div className="pj-in">
          {hasBody ? (
            <div className={`pj-grid${toc.length > 1 ? '' : ' solo'}`}>
              {toc.length > 1 && <ContentsNav items={toc} active={active} progress={progress} onGo={goTo} />}
              <article ref={articleRef} aria-label="Project details">
                <SectionArticle
                  sections={sections}
                  active={active}
                  extra={
                    extraImages.length > 0 && (
                      <section className="pj-sec">
                        <SectionFigures
                          images={extraImages.map((img, i) => ({ ...img, alt: img.alt || `${project.title} - image ${i + 1}` }))}
                        />
                      </section>
                    )
                  }
                />
              </article>
              {/* The same thank-you footer on every project page, in the content column beside the Contents rail. */}
              <ProjectFooter />
            </div>
          ) : (
            <ProjectFooter />
          )}
        </div>
      </div>
      <BackToTopButton />
    </main>
  );
}

export default function ProjectPage() {
  const { slug } = useParams();
  const { status, project, redirectTo, categories } = useProject(slug);

  if (status === 'loading') {
    return (
      <main className={pageShell}>
        <p className="mx-auto max-w-3xl text-sm" role="status">
          Loading project…
        </p>
      </main>
    );
  }
  if (status === 'error') {
    return (
      <main className={pageShell}>
        <p className="mx-auto max-w-3xl text-sm" role="alert">
          This project couldn't be loaded right now. Please refresh the page to try again.
        </p>
      </main>
    );
  }
  // A project that was renamed: its old address leads to the current one.
  if (redirectTo) return <Navigate to={redirectTo} replace />;
  if (!project) return <NotFound />;
  return <ProjectDetails project={project} categories={categories} />;
}
