import { sanitizeHtml, htmlToText } from './sanitizeHtml';
import { uniqueAnchor } from './uniqueAnchor';
import { isSafeUrl, slugify } from './validation';

// Project sections: an ordered list that replaces the single plain-text description.
// Editor sections carry two extra fields (`manual`: the anchor was edited by hand) that are never saved.

export const SECTION_TITLE_MAX = 24;
export const MAX_SECTIONS = 30;
export const LEGACY_TITLE = 'Project Overview';

export const newId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const newSection = (over = {}) => ({
  id: newId(),
  title: '',
  subtitle: '',
  html: '',
  images: [],
  visible: true,
  anchor: '',
  manual: false,
  ...over,
});

export const isEmptySection = (s) => !s.title.trim() && !htmlToText(s.html) && !s.images.length;

// The list always ends with one empty section, ready to type into.
export function withPlaceholder(list) {
  const last = list[list.length - 1];
  return last && isEmptySection(last) ? list : [...list, newSection()];
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Plain text with blank-line paragraphs -> the HTML the editor and the page use.
export function textToHtml(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export const contentModeOf = (project) => (project?.contentMode === 'sections' ? 'sections' : 'legacy');

// Stored project -> editor sections (with the trailing placeholder).
export function sectionsFromProject(project) {
  const stored = Array.isArray(project?.sections) ? project.sections : [];
  const list = [...stored]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((s) => {
      const title = String(s.title || '');
      const anchor = String(s.anchor || '');
      return newSection({
        id: s.id || newId(),
        title,
        subtitle: String(s.subtitle || ''),
        html: String(s.html || ''),
        images: (Array.isArray(s.images) ? s.images : []).map((m) => ({
          url: m.url,
          alt: m.alt || '',
          caption: m.caption || '',
        })),
        visible: s.visible !== false,
        anchor,
        manual: Boolean(anchor) && !(anchor === slugify(title) || anchor.startsWith(`${slugify(title)}-`)),
      });
    });
  return withPlaceholder(list);
}

// Editor sections -> what is saved: placeholders dropped, HTML sanitised, anchors unique, order set.
export function serializeSections(sections) {
  const taken = [];
  return sections
    .filter((s) => !isEmptySection(s))
    .slice(0, MAX_SECTIONS)
    .map((s, i) => {
      const anchor = uniqueAnchor(s.anchor || s.title, taken);
      taken.push(anchor);
      return {
        id: s.id,
        title: s.title.trim().slice(0, SECTION_TITLE_MAX),
        subtitle: s.subtitle.trim(),
        html: sanitizeHtml(s.html),
        images: s.images
          .filter((m) => isSafeUrl(m.url))
          .map((m) => ({ url: m.url.trim(), alt: (m.alt || '').trim(), caption: (m.caption || '').trim() })),
        visible: i === 0 ? true : s.visible !== false,
        anchor,
        order: i,
      };
    });
}

// What the public page shows. Legacy projects (no sections yet) show their description as the first
// section, built here at render time: nothing is written back to the project.
export function publicSections(project) {
  if (contentModeOf(project) === 'sections') {
    return (project.sections || []).filter(
      (s) => s.visible !== false && (htmlToText(s.html) || (s.images || []).length || String(s.title || '').trim())
    );
  }
  const html = textToHtml(project?.fullDescription);
  return html
    ? [{ id: 'overview', title: LEGACY_TITLE, subtitle: '', html, images: [], visible: true, anchor: 'project-overview', order: 0 }]
    : [];
}
