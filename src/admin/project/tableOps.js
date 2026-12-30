// Table editing on the editor's own DOM. Every function takes the cell the caret is in and
// returns the cell the caret should move to (or null when the table was removed).

const make = (tag) => {
  const el = document.createElement(tag);
  el.innerHTML = '<br>';
  return el;
};
const tableOf = (cell) => cell.closest('table');
const colOf = (cell) => cell.cellIndex;

export function addRow(cell, where) {
  const row = cell.parentElement;
  const table = tableOf(cell);
  const inHead = row.parentElement.tagName === 'THEAD';
  const fresh = document.createElement('tr');
  for (let i = 0; i < row.cells.length; i += 1) fresh.appendChild(make('td'));
  if (inHead) {
    // Rows never go above the header; "below" opens the body.
    let body = table.tBodies[0];
    if (!body) body = table.appendChild(document.createElement('tbody'));
    body.insertBefore(fresh, body.firstChild);
  } else if (where === 'above') row.before(fresh);
  else row.after(fresh);
  return fresh.cells[colOf(cell)] || fresh.cells[0];
}

export function addColumn(cell, where) {
  const table = tableOf(cell);
  const at = colOf(cell);
  [...table.rows].forEach((row) => {
    const ref = row.cells[at];
    const fresh = make(ref && ref.tagName === 'TH' ? 'th' : 'td');
    if (!ref) row.appendChild(fresh);
    else if (where === 'left') ref.before(fresh);
    else ref.after(fresh);
  });
  return cell.parentElement.cells[where === 'left' ? at : at + 1];
}

export function deleteRow(cell) {
  const row = cell.parentElement;
  const table = tableOf(cell);
  if (table.rows.length <= 1) return deleteTable(cell);
  const target = row.nextElementSibling || row.previousElementSibling || table.rows[0];
  const section = row.parentElement;
  row.remove();
  if (section.tagName !== 'TABLE' && !section.rows.length) section.remove();
  const next = [...table.rows].find((r) => r === target) || table.rows[0];
  return next.cells[Math.min(colOf(cell), next.cells.length - 1)];
}

export function deleteColumn(cell) {
  const table = tableOf(cell);
  const at = colOf(cell);
  const home = cell.parentElement; // the caret's row, read before the cell is removed
  if (home.cells.length <= 1) return deleteTable(cell);
  [...table.rows].forEach((row) => row.cells[at]?.remove());
  return home.cells[Math.min(at, home.cells.length - 1)];
}

export function deleteTable(cell) {
  const table = tableOf(cell);
  table.remove();
  return null;
}

const retag = (cell, tag) => {
  const next = document.createElement(tag);
  next.innerHTML = cell.innerHTML;
  if (cell.style.textAlign) next.style.textAlign = cell.style.textAlign;
  cell.replaceWith(next);
  return next;
};

// First row <-> header row.
export function toggleHeader(cell) {
  const table = tableOf(cell);
  const at = colOf(cell);
  const rowIndex = cell.parentElement.rowIndex;
  if (table.tHead && table.tHead.rows.length) {
    const body = table.tBodies[0] || table.appendChild(document.createElement('tbody'));
    const row = table.tHead.rows[0];
    [...row.cells].forEach((c) => retag(c, 'td'));
    body.insertBefore(row, body.firstChild);
    if (!table.tHead.rows.length) table.tHead.remove();
  } else {
    const row = table.rows[0];
    if (!row) return cell;
    [...row.cells].forEach((c) => retag(c, 'th'));
    const head = document.createElement('thead');
    table.insertBefore(head, table.firstChild);
    head.appendChild(row);
  }
  const rows = [...table.rows];
  return (rows[Math.min(rowIndex, rows.length - 1)] || rows[0]).cells[at];
}

export function alignColumn(cell, align) {
  const table = tableOf(cell);
  const at = colOf(cell);
  [...table.rows].forEach((row) => {
    const c = row.cells[at];
    if (c) c.style.textAlign = align === 'left' ? '' : align;
    if (c && !c.getAttribute('style')) c.removeAttribute('style');
  });
  return cell;
}

export const hasHeader = (table) => Boolean(table?.tHead && table.tHead.rows.length);
