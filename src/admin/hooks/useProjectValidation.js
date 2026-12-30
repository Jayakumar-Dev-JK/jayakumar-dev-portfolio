import { useMemo } from 'react';
import { validateProject } from '../../lib/validation';

// Checks the project DETAILS only. Sections are never validated: headings, images, anchors and
// links there are all optional.
const TITLE_SOFT_LIMIT = 58;

// validateProject's keys -> the id of the field to focus when the checklist item is clicked.
const FIELD_FOR = {
  title: 'title',
  slug: 'slug',
  type: 'type-group',
  shortDescription: 'shortDescription',
  description: 'description',
  categoryIds: 'category-group',
  techStack: 'techStack',
  coverUrl: 'coverUrl',
  coverAlt: 'coverAlt',
  videoUrl: 'videoUrl',
  projectUrl: 'projectUrl',
  gallery: 'gallery-section',
  links: 'links-section',
  sortOrder: 'sortOrder',
};

function projectProblems(input, categories) {
  const errors = validateProject(input, { publish: true, categories });
  const list = Object.entries(errors).map(([key, message]) => ({
    key,
    message,
    field: key.startsWith('link-') ? `${key}-url` : FIELD_FOR[key] || key,
    soft: false,
  }));
  const titleLength = (input.title || '').trim().length;
  if (titleLength > TITLE_SOFT_LIMIT) {
    list.push({
      key: 'title-long',
      message: `The title is ${titleLength} characters. Over ${TITLE_SOFT_LIMIT} it runs past two lines in the page header.`,
      field: 'title',
      soft: true,
    });
  }
  return list;
}

export function useProjectValidation(input, categories) {
  return useMemo(() => {
    const all = projectProblems(input, categories);
    return { all, blocking: all.filter((p) => !p.soft), suggestions: all.filter((p) => p.soft) };
    // `input` is rebuilt on each render; its content is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(input), categories]);
}
