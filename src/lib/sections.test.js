import {
  contentModeOf,
  isEmptySection,
  newSection,
  publicSections,
  sectionsFromProject,
  serializeSections,
  textToHtml,
  withPlaceholder,
} from './sections';

test('the list always ends with one empty placeholder', () => {
  expect(withPlaceholder([])).toHaveLength(1);
  const one = [newSection({ title: 'A' })];
  const list = withPlaceholder(one);
  expect(list).toHaveLength(2);
  expect(isEmptySection(list[1])).toBe(true);
  expect(withPlaceholder(list)).toBe(list);
});

test('saving drops placeholders, sanitises html, keeps anchors unique and the first section visible', () => {
  const out = serializeSections([
    newSection({ title: 'Intro', html: '<p onclick="x()">Hi</p>', visible: false }),
    newSection({ title: 'Intro', html: '<p>Again</p>' }),
    newSection({ title: 'x'.repeat(40), images: [{ url: 'http://bad.example/a.png' }, { url: 'https://ok.example/a.png', alt: ' a ' }] }),
    newSection(),
  ]);
  expect(out).toHaveLength(3);
  expect(out[0]).toMatchObject({ anchor: 'intro', html: '<p>Hi</p>', visible: true, order: 0 });
  expect(out[1].anchor).toBe('intro-2');
  expect(out[2].title).toHaveLength(24);
  expect(out[2].images).toEqual([{ url: 'https://ok.example/a.png', alt: 'a', caption: '' }]);
});

test('stored sections load in order with a placeholder; legacy is the default mode', () => {
  const list = sectionsFromProject({
    sections: [
      { id: 'b', title: 'Second', anchor: 'second', order: 1, html: '<p>b</p>' },
      { id: 'a', title: 'First', anchor: 'custom-link', order: 0, html: '<p>a</p>' },
    ],
  });
  expect(list.map((s) => s.id).slice(0, 2)).toEqual(['a', 'b']);
  expect(list[0].manual).toBe(true);
  expect(list[1].manual).toBe(false);
  expect(list).toHaveLength(3);
  expect(contentModeOf({})).toBe('legacy');
  expect(contentModeOf({ contentMode: 'sections' })).toBe('sections');
});

test('a legacy description is shown as the first section, without being converted', () => {
  expect(textToHtml('One\n\nTwo <b>')).toBe('<p>One</p><p>Two &lt;b&gt;</p>');
  const legacy = publicSections({ fullDescription: 'Hello there' });
  expect(legacy).toHaveLength(1);
  expect(legacy[0]).toMatchObject({ title: 'Project Overview', html: '<p>Hello there</p>' });
  expect(publicSections({ fullDescription: '' })).toEqual([]);
});

test('sections projects show visible, non-empty sections only', () => {
  const shown = publicSections({
    contentMode: 'sections',
    fullDescription: 'ignored',
    sections: [
      { id: '1', title: 'A', html: '<p>a</p>', visible: true },
      { id: '2', title: 'B', html: '<p>b</p>', visible: false },
      { id: '3', title: '', html: '', images: [] },
    ],
  });
  expect(shown.map((s) => s.id)).toEqual(['1']);
});
