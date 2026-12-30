import { queryEquals } from '../lib/firestoreRest';
import { sanitizeHtml } from '../lib/sanitizeHtml';
import { contentModeOf } from '../lib/sections';
import { isSafeUrl, videoEmbedUrl, videoFileUrl } from '../lib/validation';

// Sections are sanitised again on the way out, whatever is stored. Unsafe image URLs are dropped.
export function mapSections(raw) {
  return (Array.isArray(raw) ? raw : [])
    .filter((s) => s && typeof s === 'object')
    .map((s, i) => ({
      id: String(s.id || `s${i}`),
      title: String(s.title || ''),
      subtitle: String(s.subtitle || ''),
      html: sanitizeHtml(s.html),
      images: (Array.isArray(s.images) ? s.images : [])
        .filter((m) => m && isSafeUrl(m.url))
        .map((m) => ({ url: m.url, alt: m.alt || '', caption: m.caption || '' })),
      visible: s.visible !== false,
      anchor: String(s.anchor || ''),
      order: Number.isFinite(Number(s.order)) && s.order !== '' && s.order != null ? Number(s.order) : i,
    }))
    .sort((a, b) => a.order - b.order);
}

// Maps a project document to the fields the public pages need. Unsafe URLs and unknown video
// providers are dropped here. The admin preview uses it too, so it shows what visitors will see.
export function mapPublicProject(id, data) {
  const video = (data.media || []).find((m) => m.type === 'video');
  return {
    id,
    slug: data.slug,
    previousSlugs: Array.isArray(data.previousSlugs) ? data.previousSlugs.filter((s) => typeof s === 'string') : [],
    type: data.type,
    title: data.title,
    description: data.shortDescription,
    fullDescription: typeof data.description === 'string' ? data.description : '',
    thumbnail: isSafeUrl(data.coverMedia?.url) ? data.coverMedia.url : null,
    thumbnailAlt: data.coverMedia?.alt || '',
    tags: Array.isArray(data.techStack) ? data.techStack : [],
    // Cards open the primary link directly, or show the post popup for gallery posts.
    display: data.display === 'gallery' ? 'gallery' : 'link',
    href: isSafeUrl(data.projectUrl) ? data.projectUrl : null,
    links: (Array.isArray(data.links) ? data.links : [])
      .filter((link) => isSafeUrl(link.url) && link.label)
      .map((link) => ({ label: link.label, url: link.url })),
    gallery: (Array.isArray(data.gallery) ? data.gallery : [])
      .filter((img) => isSafeUrl(img.url))
      .map((img) => ({ url: img.url, alt: img.alt || '' })),
    contentMode: contentModeOf(data),
    sections: mapSections(data.sections),
    videoEmbedUrl: videoEmbedUrl(video),
    videoFileUrl: videoFileUrl(video),
    categoryIds: Array.isArray(data.categoryIds) ? data.categoryIds : [],
    featured: Boolean(data.featured),
    sortOrder: Number(data.sortOrder) || 0,
  };
}

const toPublicProject = ({ id, data }) => mapPublicProject(id, data);
const categoryBySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name);

const byDisplayOrder = (a, b) =>
  Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder || a.title.localeCompare(b.title);

export async function fetchPublicPortfolio() {
  // The filters are required: Security Rules reject queries that could return drafts or inactive categories.
  const [projectDocs, categoryDocs] = await Promise.all([
    queryEquals('projects', 'status', 'published'),
    queryEquals('categories', 'active', true),
  ]);
  return {
    projects: projectDocs.map(toPublicProject).sort(byDisplayOrder),
    categories: categoryDocs.map(({ id, data }) => ({ id, ...data })).sort(categoryBySortOrder),
  };
}
