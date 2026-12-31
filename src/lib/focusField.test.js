import { scrollToAndFocus } from './focusField';

afterEach(() => {
  document.body.innerHTML = '';
});

test('scrolls the section into view and focuses the field once both exist', () => {
  document.body.innerHTML = '<section id="contact"><input id="name" /></section>';
  const section = document.getElementById('contact');
  section.scrollIntoView = jest.fn();
  scrollToAndFocus('contact', 'name');
  expect(section.scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
  expect(document.activeElement).toBe(document.getElementById('name'));
});

test('waits for a field that is not on the page yet', () => {
  jest.useFakeTimers();
  const stop = scrollToAndFocus('contact', 'name');
  document.body.innerHTML = '<section id="contact"><input id="name" /></section>';
  document.getElementById('contact').scrollIntoView = jest.fn();
  jest.advanceTimersByTime(50);
  expect(document.activeElement).toBe(document.getElementById('name'));
  stop();
  jest.useRealTimers();
});
