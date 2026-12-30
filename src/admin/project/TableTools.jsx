import React from 'react';
import {
  LuAlignCenter, LuAlignLeft, LuAlignRight, LuBetweenHorizontalEnd, LuBetweenHorizontalStart,
  LuBetweenVerticalEnd, LuBetweenVerticalStart, LuHeading, LuTrash2,
} from 'react-icons/lu';
import { Icon } from '../ui';

const tool =
  'inline-flex h-6 shrink-0 items-center rounded border border-admin-border px-2 text-xs text-admin-body hover:border-admin-accent-border hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent aria-pressed:border-admin-accent-border aria-pressed:bg-admin-accent-bg aria-pressed:text-admin-accent';
const danger =
  'inline-flex h-6 shrink-0 items-center rounded border border-admin-border px-2 text-xs text-admin-danger-text hover:border-red-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent';
const keep = (e) => e.preventDefault(); // clicking must not move the caret out of the table

// Appears under the toolbar while the caret is inside a table. Wraps onto more lines instead of scrolling.
export default function TableTools({ header, align, onOp }) {
  const b = (label, op, arg, extra = {}) => (
    <button type="button" className={extra.danger ? danger : tool} onMouseDown={keep} onClick={() => onOp(op, arg)}
      aria-pressed={extra.pressed} title={extra.title || label}>
      {extra.icon && <Icon as={extra.icon} size={13} className="mr-1" />}
      {label}
    </button>
  );
  return (
    <div role="toolbar" aria-label="Table tools" className="flex flex-wrap items-center gap-1.5 border-b border-admin-border bg-admin-app/40 px-2.5 py-2">
      <span className="mr-1 text-xs font-semibold text-admin-label">Table</span>
      {b('Row above', 'addRow', 'above', { icon: LuBetweenHorizontalStart })}
      {b('Row below', 'addRow', 'below', { icon: LuBetweenHorizontalEnd })}
      {b('Column left', 'addColumn', 'left', { icon: LuBetweenVerticalStart })}
      {b('Column right', 'addColumn', 'right', { icon: LuBetweenVerticalEnd })}
      <span aria-hidden="true" className="h-3 w-px bg-admin-border" />
      {b('Header row', 'toggleHeader', undefined, { icon: LuHeading, pressed: header, title: 'Turn the first row into a header' })}
      {[['left', LuAlignLeft], ['center', LuAlignCenter], ['right', LuAlignRight]].map(([a, glyph]) => (
        <button key={a} type="button" className={tool} onMouseDown={keep} onClick={() => onOp('alignColumn', a)}
          aria-pressed={align === a} title={`Align column ${a}`}>
          <Icon as={glyph} size={13} className="mr-1" />
          {a[0].toUpperCase() + a.slice(1)}
        </button>
      ))}
      <span aria-hidden="true" className="h-3 w-px bg-admin-border" />
      {b('Delete row', 'deleteRow', undefined, { danger: true, icon: LuTrash2 })}
      {b('Delete column', 'deleteColumn', undefined, { danger: true, icon: LuTrash2 })}
      {b('Delete table', 'deleteTable', undefined, { danger: true, icon: LuTrash2 })}
    </div>
  );
}
