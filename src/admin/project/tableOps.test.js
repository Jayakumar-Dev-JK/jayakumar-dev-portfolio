import * as ops from './tableOps';

const build = (html) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
};
const TABLE = '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr><tr><td>3</td><td>4</td></tr></tbody></table>';
const grid = (host) => [...host.querySelectorAll('tr')].map((r) => [...r.cells].map((c) => c.textContent));

test('adds a row below and above a body row, and below the header opens the body', () => {
  const host = build(TABLE);
  ops.addRow(host.querySelector('td'), 'below');
  expect(grid(host)).toHaveLength(4);
  ops.addRow(host.querySelector('th'), 'below'); // header: new row goes to the top of the body
  const rows = [...host.querySelectorAll('tbody tr')];
  expect(rows).toHaveLength(4);
  expect(rows[0].cells[0].textContent).toBe('');
  ops.addRow(host.querySelectorAll('tbody td')[0], 'above');
  expect(host.querySelectorAll('tbody tr')).toHaveLength(5);
  expect(host.querySelectorAll('thead tr')).toHaveLength(1);
});

test('adds a column left and right, keeping header cells as th', () => {
  const host = build(TABLE);
  ops.addColumn(host.querySelector('td'), 'right');
  expect(grid(host)[0]).toHaveLength(3);
  expect(host.querySelector('thead tr').cells[1].tagName).toBe('TH');
  expect(host.querySelector('tbody tr').cells[1].tagName).toBe('TD');
  ops.addColumn(host.querySelector('th'), 'left');
  expect(grid(host)[0]).toHaveLength(4);
});

test('deletes a row and a column, and deleting the last one removes the table', () => {
  const host = build(TABLE);
  ops.deleteRow(host.querySelector('tbody td'));
  expect(grid(host)).toEqual([['A', 'B'], ['3', '4']]);
  ops.deleteColumn(host.querySelector('td'));
  expect(grid(host)).toEqual([['B'], ['4']]);
  ops.deleteColumn(host.querySelector('td')); // only one column left
  expect(host.querySelector('table')).toBeNull();
});

test('toggles the header row both ways', () => {
  const host = build(TABLE);
  ops.toggleHeader(host.querySelector('th'));
  expect(host.querySelector('thead')).toBeNull();
  expect(host.querySelectorAll('th')).toHaveLength(0);
  ops.toggleHeader(host.querySelector('td'));
  expect(host.querySelectorAll('thead th')).toHaveLength(2);
  expect(ops.hasHeader(host.querySelector('table'))).toBe(true);
});

test('aligns a whole column', () => {
  const host = build(TABLE);
  ops.alignColumn(host.querySelectorAll('tbody td')[1], 'right');
  expect([...host.querySelectorAll('tr')].map((r) => r.cells[1].style.textAlign)).toEqual(['right', 'right', 'right']);
  ops.alignColumn(host.querySelector('td'), 'left');
  expect(host.querySelector('td').getAttribute('style')).toBeNull();
});
