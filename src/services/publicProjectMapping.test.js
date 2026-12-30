import { mapPublicProject } from './publicProjectService';

jest.mock('../lib/firebase', () => ({ db: {} }));
jest.mock('./categoryService', () => ({ fetchActiveCategories: jest.fn() }));
jest.mock('firebase/firestore', () => ({ collection: jest.fn(), where: jest.fn(), query: jest.fn(), getDocs: jest.fn() }));

test('old slugs are exposed and anything that is not a string is dropped', () => {
  const project = mapPublicProject('p1', {
    slug: 'deskmate',
    previousSlugs: ['desk-mate', 42, 'office-desks'],
    type: 'Design',
    title: 'Deskmate',
    shortDescription: 'Office seat booking',
  });
  expect(project.previousSlugs).toEqual(['desk-mate', 'office-desks']);
});

test('projects saved before slug history existed still map cleanly', () => {
  const project = mapPublicProject('old', { slug: 'laya', type: 'Development', title: 'Laya', shortDescription: 'Shop' });
  expect(project.previousSlugs).toEqual([]);
});

test('sections are mapped in order, hidden ones flagged, and their HTML sanitised', () => {
  const project = mapPublicProject('p2', {
    slug: 'laya', type: 'Development', title: 'Laya', shortDescription: 'Shop', contentMode: 'sections',
    sections: [
      { id: 'b', title: 'Second', anchor: 'second', html: '<p>Two</p>', order: 1, visible: true },
      { id: 'a', title: 'First', anchor: 'first', html: '<p onclick="x()">One</p><script>bad()</script>', order: 0, visible: true },
      { id: 'c', title: 'Hidden', anchor: 'hidden', html: '<p>No</p>', order: 2, visible: false },
    ],
  });
  expect(project.contentMode).toBe('sections');
  expect(project.sections.map((s) => s.title)).toEqual(['First', 'Second', 'Hidden']);
  expect(project.sections[2].visible).toBe(false);
  expect(project.sections[0].html).toBe('<p>One</p>');
});
