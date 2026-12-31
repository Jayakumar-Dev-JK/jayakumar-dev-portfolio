import { projectLinks } from './primaryLink';

const extra = [{ label: 'Case study', url: 'https://a.test' }, { label: 'Figma', url: 'https://b.test' }];

test('the primary link comes first when there is one', () => {
  const links = projectLinks({ href: 'https://live.test', links: extra });
  expect(links.map((l) => l.label)).toEqual(['View project', 'Case study', 'Figma']);
  expect(links.filter((l) => l.primary)).toHaveLength(1);
});

test('with no primary link, the first additional link is the primary one', () => {
  const links = projectLinks({ href: null, links: extra });
  expect(links.map((l) => l.label)).toEqual(['Case study', 'Figma']);
  expect(links[0].primary).toBe(true);
  expect(links[1].primary).toBeUndefined();
});

test('no links at all gives no buttons', () => {
  expect(projectLinks({ href: null, links: [] })).toEqual([]);
  expect(projectLinks({ href: null })).toEqual([]);
});
