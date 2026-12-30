import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { htmlToText, sanitizeHtml } from '../../lib/sanitizeHtml';
import { isSafeUrl } from '../../lib/validation';
import { smallButtonClass, inputClass } from '../ui';
import EditorToolbar from './EditorToolbar';
import TableTools from './TableTools';
import * as tableOps from './tableOps';
import './richText.css';

const TOGGLES = ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList',
  'justifyLeft', 'justifyRight', 'justifyFull'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Inline rich-text editor (never a modal). It edits the section's HTML; the sanitiser runs when the
// page is previewed, saved and shown, so whatever the browser produces here is made safe on the way out.
export default function RichTextEditor({ id, label, value, onChange }) {
  const edRef = useRef(null);
  const rangeRef = useRef(null);
  const lastHtml = useRef(null);
  const [fmt, setFmt] = useState({});
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');

  // Put the stored HTML into the editor, but only when it changed from outside (not from typing).
  useLayoutEffect(() => {
    if (edRef.current && value !== lastHtml.current) {
      edRef.current.innerHTML = sanitizeHtml(value);
      lastHtml.current = value;
    }
  }, [value]);

  const text = useMemo(() => htmlToText(value), [value]);
  const words = text ? text.split(' ').length : 0;

  const readState = () => {
    const next = {};
    TOGGLES.forEach((c) => {
      try { next[c] = document.queryCommandState(c); } catch { next[c] = false; }
    });
    let block = '';
    try { block = String(document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, ''); } catch { /* unsupported */ }
    next.block = block;
    const node = document.getSelection()?.anchorNode;
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    next.checklist = Boolean(el?.closest?.('ul[data-list="check"]'));
    const cellEl = el?.closest?.('td,th');
    next.inTable = Boolean(cellEl && edRef.current?.contains(cellEl));
    next.header = next.inTable ? tableOps.hasHeader(cellEl.closest('table')) : false;
    next.columnAlign = next.inTable ? cellEl.style.textAlign || 'left' : '';
    setFmt((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  };

  // Remember the selection, so toolbar buttons and menus can act on it, and show the active formats.
  useEffect(() => {
    const onSelection = () => {
      const sel = document.getSelection();
      const ed = edRef.current;
      if (!sel || !sel.rangeCount || !ed || !ed.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
      rangeRef.current = sel.getRangeAt(0).cloneRange();
      readState();
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, []);

  const emit = () => {
    const html = edRef.current.innerHTML;
    lastHtml.current = html;
    onChange(html);
    readState();
  };
  const restore = () => {
    const ed = edRef.current;
    ed.focus({ preventScroll: true });
    const range = rangeRef.current;
    if (range && ed.contains(range.startContainer)) {
      const sel = document.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };
  const exec = (cmd, arg) => {
    restore();
    try { document.execCommand('styleWithCSS', false, false); } catch { /* unsupported */ }
    document.execCommand(cmd, false, arg);
    emit();
  };

  const onCommand = (cmd) => {
    if (cmd === 'link') { restore(); setLinkOpen(true); setLinkError(''); return; }
    if (cmd === 'checklist') {
      restore();
      document.execCommand('insertUnorderedList');
      const node = document.getSelection()?.anchorNode;
      const ul = (node && (node.nodeType === 1 ? node : node.parentElement))?.closest?.('ul');
      if (ul) {
        if (ul.getAttribute('data-list') === 'check') ul.removeAttribute('data-list');
        else ul.setAttribute('data-list', 'check');
      }
      emit();
      return;
    }
    exec(cmd);
  };
  const onStyle = (tag) => exec('formatBlock', `<${tag}>`);
  const onEmoji = (e) => exec('insertText', e);
  const onTable = (rows, cols, header = true) => {
    const cells = (tag, label) => `<tr>${`<${tag}>${label}</${tag}>`.repeat(cols)}</tr>`;
    const head = header ? `<thead>${cells('th', 'Heading')}</thead>` : '';
    const bodyRows = header ? rows - 1 : rows;
    exec('insertHTML',
      `<table>${head}<tbody>${Array.from({ length: bodyRows }, () => cells('td', 'Cell')).join('')}</tbody></table><p><br></p>`);
  };

  // Table tools act on the cell the caret is in, then put the caret back in a cell.
  const currentCell = () => {
    const ed = edRef.current;
    const range = rangeRef.current;
    const node = range?.startContainer;
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    const cell = el?.closest?.('td,th');
    return cell && ed.contains(cell) ? cell : null;
  };
  const onTableOp = (op, arg) => {
    const cell = currentCell();
    if (!cell) return;
    const target = tableOps[op](cell, arg);
    const ed = edRef.current;
    ed.focus({ preventScroll: true });
    const sel = document.getSelection();
    sel.removeAllRanges();
    if (target) {
      const range = document.createRange();
      range.selectNodeContents(target);
      range.collapse(true);
      sel.addRange(range);
      rangeRef.current = range.cloneRange();
    } else {
      rangeRef.current = null;
      if (!ed.innerHTML.trim()) ed.innerHTML = '<p><br></p>';
    }
    emit();
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (!isSafeUrl(url)) { setLinkError('Use a full https:// address.'); return; }
    restore();
    if (document.getSelection()?.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(url)}">${esc(url)}</a>`);
    else document.execCommand('createLink', false, url);
    setLinkOpen(false);
    setLinkUrl('');
    emit();
  };

  const barId = `${id}-links`;
  return (
    <div className="rounded-[5px] border border-admin-border bg-admin-input focus-within:border-admin-accent-border">
      <EditorToolbar fmt={fmt} onCommand={onCommand} onStyle={onStyle} onEmoji={onEmoji} onTable={onTable} />
      {fmt.inTable && <TableTools header={fmt.header} align={fmt.columnAlign} onOp={onTableOp} />}
      {linkOpen && (
        <div className="flex flex-wrap items-start gap-2 border-b border-admin-border p-2"
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setLinkOpen(false); restore(); } }}>
          <div className="min-w-[14rem] flex-1">
            <input id={barId} aria-label="Link address" aria-invalid={Boolean(linkError)} autoFocus placeholder="https://"
              className={inputClass} value={linkUrl}
              onChange={(e) => { setLinkUrl(e.target.value); setLinkError(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } }} />
            {linkError && <p className="mt-1 text-xs text-admin-danger-text">{linkError}</p>}
          </div>
          <button type="button" className={smallButtonClass.solid} onClick={applyLink}>Apply</button>
          <button type="button" className={smallButtonClass.tertiary} onClick={() => { setLinkOpen(false); restore(); }}>Cancel</button>
        </div>
      )}
      <div
        id={id}
        ref={edRef}
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        data-placeholder="Write the content for this section…"
        data-empty={!text && !/<(ul|ol|table|blockquote|pre|h3|h4)/.test(value || '')}
        className="rte-surface min-h-[180px] px-6 py-5"
        onFocus={() => { try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* unsupported */ } }}
        onInput={emit}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
      />
      <div className="flex items-center justify-between gap-3 border-t border-admin-border px-3 py-1.5 text-xs text-admin-muted">
        <span aria-live="polite"><b className="font-semibold text-admin-body">{words}</b> {words === 1 ? 'word' : 'words'}</span>
        <span className="text-right">A bulleted list becomes a ticked panel on the page</span>
      </div>
    </div>
  );
}
