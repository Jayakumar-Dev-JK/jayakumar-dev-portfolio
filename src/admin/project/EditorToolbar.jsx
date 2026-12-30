import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  FaAlignJustify, FaAlignLeft, FaAlignRight, FaBold, FaChevronDown, FaItalic, FaLink, FaListOl, FaListUl,
  FaRedo, FaSmile, FaTasks, FaUnderline, FaUndo,
} from 'react-icons/fa';
import { LuTable } from 'react-icons/lu';
import { Popover } from '../popover';
import { Icon } from '../ui';

const STYLES = [
  { label: 'Paragraph', tag: 'p' },
  { label: 'Heading', tag: 'h3' },
  { label: 'Sub heading', tag: 'h4' },
  { label: 'Quote', tag: 'blockquote' },
];
const BLOCK_LABEL = { h3: 'Heading', h4: 'Sub heading', blockquote: 'Quote' };
const EMOJI = ['✅', '✔️', '✨', '⚡', '🔥', '🎯', '💡', '📌', '📈', '📊', '🛠️', '🧩', '📱', '💻', '🖥️', '🎨',
  '✏️', '📝', '📁', '🔍', '👥', '👍', '🚀', '⭐', '⚙️', '🔒', '⏱️', '💬', 'ℹ️', '⚠️', '➡️', '🎉'];

// Toolbar order: undo/redo | style | B I U | lists | align | link, emoji, table | More
const GROUPS = [
  [{ id: 'undo', label: 'Undo', icon: FaUndo }, { id: 'redo', label: 'Redo', icon: FaRedo }],
  [{ id: 'style', label: 'Text style', kind: 'style' }],
  [
    { id: 'bold', label: 'Bold', icon: FaBold, toggle: true },
    { id: 'italic', label: 'Italic', icon: FaItalic, toggle: true },
    { id: 'underline', label: 'Underline', icon: FaUnderline, toggle: true },
  ],
  [
    { id: 'insertUnorderedList', label: 'Bulleted list', icon: FaListUl, toggle: true },
    { id: 'insertOrderedList', label: 'Numbered list', icon: FaListOl, toggle: true },
    { id: 'checklist', label: 'Checklist', icon: FaTasks, toggle: true },
  ],
  [
    { id: 'justifyLeft', label: 'Align left', icon: FaAlignLeft, toggle: true },
    { id: 'justifyRight', label: 'Align right', icon: FaAlignRight, toggle: true },
    { id: 'justifyFull', label: 'Justify', icon: FaAlignJustify, toggle: true },
  ],
  [
    { id: 'link', label: 'Add link', icon: FaLink },
    { id: 'emoji', label: 'Emoji', icon: FaSmile, kind: 'emoji' },
    { id: 'table', label: 'Table', icon: LuTable, kind: 'table' },
  ],
];
const ITEMS = GROUPS.flat();

const btn =
  'inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded border border-admin-border px-0 text-xs text-admin-body hover:border-admin-accent-border hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent aria-pressed:border-admin-accent-border aria-pressed:bg-admin-accent-bg aria-pressed:text-admin-accent';
const menuItem =
  'flex w-full items-center rounded-md px-3 py-1.5 text-left text-sm text-admin-label hover:bg-slate-800 focus-visible:bg-slate-800 focus-visible:outline-none';
const noFocusSteal = (e) => e.preventDefault();
const show = (el, on) => {
  if (el) el.style.display = on ? '' : 'none';
};

function TableMenu({ onInsert, trigger }) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [header, setHeader] = useState(true);
  return (
    <Popover label="Insert table" keepEditorFocus renderTrigger={trigger} panelClassName="w-60 p-3">
      {(close) => (
        <div className="space-y-2 text-sm text-admin-label">
          {[['Rows', rows, setRows], ['Columns', cols, setCols]].map(([name, value, set]) => (
            <label key={name} className="flex items-center justify-between gap-3">
              {name}
              <select value={value} onChange={(e) => set(Number(e.target.value))} className="rounded border border-admin-border bg-admin-input px-2 py-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
          ))}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} className="h-4 w-4 accent-teal-400" />
            First row is a header
          </label>
          <button type="button" className={`${menuItem} justify-center border border-admin-accent-border text-admin-accent`}
            onClick={() => { close(); onInsert(rows, cols, header); }}>
            Insert table
          </button>
        </div>
      )}
    </Popover>
  );
}

export default function EditorToolbar({ fmt, onCommand, onStyle, onEmoji, onTable }) {
  const barRef = useRef(null);
  const [hidden, setHidden] = useState([]);

  // Nothing ever scrolls sideways: whatever doesn't fit moves into "More", and a divider goes
  // away with its group.
  const fit = useCallback(() => {
    const bar = barRef.current;
    if (!bar || !bar.offsetParent) return;
    const buttons = [...bar.querySelectorAll('[data-tb]')];
    const groups = [...bar.querySelectorAll('[data-group]')];
    const seps = [...bar.querySelectorAll('[data-sep]')];
    const more = bar.querySelector('[data-more]');
    [...buttons, ...groups, ...seps].forEach((el) => show(el, true));
    show(more, false);
    const hiddenNow = new Set();
    if (bar.scrollWidth > bar.clientWidth) {
      show(more, true);
      for (let i = buttons.length - 1; i >= 0 && bar.scrollWidth > bar.clientWidth; i -= 1) {
        show(buttons[i], false);
        hiddenNow.add(buttons[i].dataset.tb);
      }
    }
    let seen = false;
    groups.forEach((g, i) => {
      const any = [...g.querySelectorAll('[data-tb]')].some((b) => b.style.display !== 'none');
      show(g, any);
      if (i > 0) show(seps[i - 1], any && seen);
      seen = seen || any;
    });
    setHidden((prev) => {
      const next = ITEMS.map((x) => x.id).filter((id) => hiddenNow.has(id));
      return prev.join() === next.join() ? prev : next;
    });
  }, []);

  useLayoutEffect(fit);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [fit]);

  const toolbarButton = (item) => {
    const Glyph = item.icon;
    return (props) => (
      <button type="button" data-tb={item.id} aria-label={item.label} title={item.label}
        aria-pressed={item.toggle ? Boolean(fmt[item.id]) : undefined} className={btn}
        {...props} onMouseDown={noFocusSteal}>
        <Icon as={Glyph} size={12} />
      </button>
    );
  };

  const renderItem = (item) => {
    if (item.kind === 'style') {
      return (
        <Popover key={item.id} label="Text style" keepEditorFocus
          renderTrigger={(p) => (
            <button type="button" data-tb="style" aria-label="Text style" title="Text style" {...p}
              className={`${btn} min-w-[88px] justify-between gap-2 px-2 font-medium`}>
              {BLOCK_LABEL[fmt.block] || 'Paragraph'}
              <Icon as={FaChevronDown} size={9} />
            </button>
          )}>
          {(close) => STYLES.map((s) => (
            <button key={s.tag} type="button" role="menuitem" className={menuItem} onMouseDown={noFocusSteal}
              onClick={() => { close(); onStyle(s.tag); }}>{s.label}</button>
          ))}
        </Popover>
      );
    }
    if (item.kind === 'emoji') {
      return (
        <Popover key={item.id} label="Emoji" keepEditorFocus panelClassName="grid grid-cols-8 gap-0.5"
          renderTrigger={(p) => toolbarButton(item)(p)}>
          {(close) => EMOJI.map((e) => (
            <button key={e} type="button" role="menuitem" aria-label={`Insert ${e}`} onMouseDown={noFocusSteal}
              className="h-8 w-8 rounded-md text-lg hover:bg-slate-800 focus-visible:bg-slate-800 focus-visible:outline-none"
              onClick={() => { close(); onEmoji(e); }}>{e}</button>
          ))}
        </Popover>
      );
    }
    if (item.kind === 'table') {
      return <TableMenu key={item.id} onInsert={onTable} trigger={(p) => toolbarButton(item)(p)} />;
    }
    return React.cloneElement(toolbarButton(item)({ onClick: () => onCommand(item.id) }), { key: item.id });
  };

  const overflow = ITEMS.filter((i) => hidden.includes(i.id));

  return (
    <div ref={barRef} role="toolbar" aria-label="Text formatting"
      className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap border-b border-admin-border px-2.5 py-2">
      {GROUPS.map((group, gi) => (
        <React.Fragment key={gi}>
          {gi > 0 && <span data-sep aria-hidden="true" className="h-3 w-px shrink-0 bg-admin-border" />}
          <span data-group className="flex items-center gap-1">{group.map(renderItem)}</span>
        </React.Fragment>
      ))}
      <span data-more style={{ display: 'none' }} className="ml-auto shrink-0">
        <Popover label="More formatting" keepEditorFocus panelClassName="max-h-72 overflow-auto"
          renderTrigger={(p) => (
            <button type="button" {...p} title="More" className={`${btn} gap-1 px-2 font-medium`}>
              More <Icon as={FaChevronDown} size={9} />
            </button>
          )}>
          {(close) => overflow.map((item) => {
            if (item.kind === 'style') {
              return STYLES.map((s) => (
                <button key={s.tag} type="button" role="menuitem" className={menuItem} onMouseDown={noFocusSteal}
                  onClick={() => { close(); onStyle(s.tag); }}>Style: {s.label}</button>
              ));
            }
            if (item.kind === 'emoji') {
              return (
                <div key="emoji" role="group" aria-label="Emoji" className="grid grid-cols-8 gap-0.5 border-t border-admin-border pt-1">
                  {EMOJI.map((e) => (
                    <button key={e} type="button" role="menuitem" aria-label={`Insert ${e}`} onMouseDown={noFocusSteal}
                      className="h-8 w-8 rounded-md text-lg hover:bg-slate-800 focus-visible:bg-slate-800 focus-visible:outline-none"
                      onClick={() => { close(); onEmoji(e); }}>{e}</button>
                  ))}
                </div>
              );
            }
            if (item.kind === 'table') {
              return (
                <button key="table" type="button" role="menuitem" className={menuItem} onMouseDown={noFocusSteal}
                  onClick={() => { close(); onTable(3, 3); }}>Insert table</button>
              );
            }
            return (
              <button key={item.id} type="button" role="menuitem" className={menuItem} onMouseDown={noFocusSteal}
                onClick={() => { close(); onCommand(item.id); }}>{item.label}</button>
            );
          })}
        </Popover>
      </span>
    </div>
  );
}
