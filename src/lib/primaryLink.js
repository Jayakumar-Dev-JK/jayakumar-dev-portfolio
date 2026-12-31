// The buttons shown on a project: the primary link first, then the additional links.
// With no primary link, the first additional link takes its place (and keeps its own label).
export function projectLinks({ href, links = [] }) {
  if (href) return [{ label: 'View project', url: href, primary: true }, ...links];
  return links.map((link, i) => (i === 0 ? { ...link, primary: true } : link));
}
