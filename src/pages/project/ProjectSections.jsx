import React, { useEffect, useRef } from 'react';
import { fitImageSrcSet, fitImageUrl } from '../../lib/images';
import { sanitizeHtml } from '../../lib/sanitizeHtml';

// Rich text is sanitised again here, whatever was stored.
// Tables are wrapped so a wide one scrolls sideways inside its own rounded frame instead of
// pushing the page wider.
function RichContent({ html }) {
  const safe = sanitizeHtml(html).replace(/<table>/g, '<div class="pj-tw"><table>').replace(/<\/table>/g, '</table></div>');
  return <div className="pj-rich" dangerouslySetInnerHTML={{ __html: safe }} />;
}

export function SectionFigures({ images }) {
  if (!images?.length) return null;
  return (
    <div className={`pj-figs${images.length > 1 ? ' multi' : ''}`}>
      {images.map((img, i) => (
        <figure key={`${img.url}-${i}`}>
          <img src={fitImageUrl(img.url, 1080)} srcSet={fitImageSrcSet(img.url)} sizes="(min-width: 900px) 560px, 100vw"
            alt={img.alt || ''} loading="lazy" />
          {img.caption && <figcaption>{img.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

// The section the reader is on (`active`) and the one under the cursor both show their title in the
// highlight colour; every other title keeps the normal colour.
export function SectionArticle({ sections, extra, active }) {
  return (
    <>
      {sections.map((s) => (
        <section key={s.id} id={s.anchor || undefined} data-anchor={s.anchor} className={`pj-sec${s.anchor && s.anchor === active ? ' on' : ''}`}>
          {s.title && <h2>{s.title}</h2>}
          {s.title && s.subtitle && <p className="pj-sub">{s.subtitle}</p>}
          {s.html && <RichContent html={s.html} />}
          <SectionFigures images={s.images} />
        </section>
      ))}
      {extra}
    </>
  );
}

// Left panel on wide screens, a horizontal tab strip under 900px (CSS decides). The strip fades at
// the edges only when it overflows, keeps the active tab centred, and carries the progress bar.
export function ContentsNav({ items, active, progress, onGo }) {
  const navRef = useRef(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const over = nav.scrollWidth > nav.clientWidth + 2;
    nav.classList.toggle('scrollable', over);
    const btn = nav.querySelector('[aria-current="true"]');
    if (over && btn && nav.scrollTo) {
      nav.scrollTo({ left: Math.max(0, btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2), behavior: 'smooth' });
    }
  }, [active, items.length]);

  return (
    <div className="pj-toc">
      <p className="pj-cap" aria-hidden="true">Contents</p>
      {/* Real links: crawlers can follow them, and open-in-new-tab and copy-link work. */}
      <nav ref={navRef} aria-label="Contents">
        {items.map((s, i) => (
          <a key={s.anchor} href={`#${s.anchor}`} title={s.title} aria-current={s.anchor === active ? 'true' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let the browser open it elsewhere
              e.preventDefault();
              onGo(s.anchor);
            }}>
            <span className="pj-n">{String(i + 1).padStart(2, '0')}</span>
            <span className="pj-line" aria-hidden="true" />
            <span className="pj-t">{s.title}</span>
          </a>
        ))}
      </nav>
      <i className="pj-prog" style={{ width: `${progress}%` }} aria-hidden="true" />
    </div>
  );
}
