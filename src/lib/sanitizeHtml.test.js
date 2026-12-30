import { htmlToText, sanitizeHtml } from './sanitizeHtml';
import { uniqueAnchor } from './uniqueAnchor';

test('keeps allowed tags and removes every attribute except a safe href', () => {
  expect(sanitizeHtml('<p style="color:red" onclick="x()">Hi <strong class="a">there</strong></p>')).toBe(
    '<p>Hi <strong>there</strong></p>'
  );
  expect(sanitizeHtml('<a href="https://example.com" target="_blank" onclick="x()">go</a>')).toBe(
    '<a href="https://example.com" rel="noopener">go</a>'
  );
});

test('drops scripts, frames and unsafe links', () => {
  expect(sanitizeHtml('<p>a</p><script>alert(1)</script><iframe src="https://x.y"></iframe>')).toBe('<p>a</p>');
  expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('x');
  expect(sanitizeHtml('<a href="http://example.com">x</a>')).toBe('x');
  expect(sanitizeHtml('<img src="https://x.y/a.png" onerror="x()">text')).toBe('text');
});

test('normalises editor output', () => {
  expect(sanitizeHtml('<b>x</b><i>y</i><strike>z</strike>')).toBe('<strong>x</strong><em>y</em><s>z</s>');
  expect(sanitizeHtml('<div>line</div>')).toBe('<p>line</p>');
});

test('keeps the checklist marker only on ul', () => {
  expect(sanitizeHtml('<ul data-list="check"><li>a</li></ul>')).toBe('<ul data-list="check"><li>a</li></ul>');
  expect(sanitizeHtml('<ul data-list="other"><li>a</li></ul>')).toBe('<ul><li>a</li></ul>');
  expect(sanitizeHtml('<p data-list="check">a</p>')).toBe('<p>a</p>');
});

test('keeps text alignment and nothing else from style', () => {
  expect(sanitizeHtml('<p style="text-align: right; color: red; position: fixed">a</p>')).toBe('<p style="text-align: right;">a</p>');
  expect(sanitizeHtml('<p style="text-align: evil">a</p>')).toBe('<p>a</p>');
});

test('keeps tables and headings', () => {
  const t = '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>b</td></tr></tbody></table>';
  expect(sanitizeHtml(t)).toBe(t);
  expect(sanitizeHtml('<h1>x</h1><h3>y</h3>')).toBe('x<h3>y</h3>');
});

test('handles empty and non-string input', () => {
  expect(sanitizeHtml('')).toBe('');
  expect(sanitizeHtml(null)).toBe('');
  expect(htmlToText('<p>Hello <b>big</b>   world</p>')).toBe('Hello big world');
});

test('anchors are unique within a project', () => {
  expect(uniqueAnchor('The Challenge', [])).toBe('the-challenge');
  expect(uniqueAnchor('The Challenge', ['the-challenge'])).toBe('the-challenge-2');
  expect(uniqueAnchor('The Challenge', ['the-challenge', 'the-challenge-2'])).toBe('the-challenge-3');
  expect(uniqueAnchor('', [])).toBe('section');
});

test('keeps column alignment on table cells and nothing else from style', () => {
  const out = sanitizeHtml('<table><tbody><tr><td style="text-align:right;color:red">1</td></tr></tbody></table>');
  expect(out).toContain('<td style="text-align: right;">1</td>');
  expect(out).not.toContain('color');
});
