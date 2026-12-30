import { isSafeUrl } from './validation';

// Rich-text sections are stored and rendered as HTML, so everything goes through this allowlist
// on the way in (editor) and on the way out (public page). Nothing else survives.
const ALLOWED = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'ul', 'ol', 'li', 'a', 'h3', 'h4',
  'blockquote', 'pre', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);
// Dropped together with their contents.
const DROPPED = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math']);
// Browsers wrap lines in these; they are unwrapped into paragraphs.
const BLOCK_WRAPPERS = new Set(['div']);
const ALIASES = { strike: 's', del: 's', b: 'strong', i: 'em' };
// Alignment is the one style that survives, because the editor has align buttons.
const ALIGN = new Set(['left', 'right', 'center', 'justify']);
const ALIGNABLE = new Set(['p', 'h3', 'h4', 'blockquote', 'li', 'th', 'td']);

function cleanNode(node, doc) {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === 3) return;
    if (child.nodeType !== 1) {
      child.remove();
      return;
    }
    const tag = child.tagName.toLowerCase();
    if (DROPPED.has(tag)) {
      child.remove();
      return;
    }
    cleanNode(child, doc);

    const name = ALIASES[tag] || tag;
    if (BLOCK_WRAPPERS.has(tag)) {
      const p = doc.createElement('p');
      while (child.firstChild) p.appendChild(child.firstChild);
      child.replaceWith(p);
      return;
    }
    if (!ALLOWED.has(name)) {
      child.replaceWith(...child.childNodes);
      return;
    }

    const href = tag === 'a' ? child.getAttribute('href') : null;
    const check = tag === 'ul' && child.getAttribute('data-list') === 'check';
    const align = ALIGNABLE.has(name) && ALIGN.has(child.style?.textAlign) ? child.style.textAlign : '';
    let el = child;
    if (name !== tag) {
      el = doc.createElement(name);
      while (child.firstChild) el.appendChild(child.firstChild);
      child.replaceWith(el);
    }
    [...el.attributes].forEach((a) => el.removeAttribute(a.name));
    if (check) el.setAttribute('data-list', 'check');
    if (align) el.style.textAlign = align;
    if (name === 'a') {
      if (isSafeUrl(href)) {
        el.setAttribute('href', href);
        el.setAttribute('rel', 'noopener');
      } else {
        el.replaceWith(...el.childNodes);
      }
    }
  });
}

export function sanitizeHtml(html) {
  if (typeof html !== 'string' || !html) return '';
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  cleanNode(doc.body, doc);
  return doc.body.innerHTML;
}

// Plain text of some HTML, for word counts, emptiness checks and search descriptions.
export function htmlToText(html) {
  const doc = new DOMParser().parseFromString(`<body>${sanitizeHtml(html)}</body>`, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
