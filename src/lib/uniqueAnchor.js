import { slugify } from './validation';

// An anchor is the #fragment of a section link. It is derived from the title and must be
// unique within the project: "intro", "intro-2", "intro-3"…
export function uniqueAnchor(base, taken = []) {
  const root = slugify(base) || 'section';
  const used = new Set(taken);
  if (!used.has(root)) return root;
  let n = 2;
  while (used.has(`${root}-${n}`)) n += 1;
  return `${root}-${n}`;
}
