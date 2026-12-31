import React from 'react';
import { Link } from 'react-router-dom';
import { FaArrowLeft, FaExternalLinkAlt } from 'react-icons/fa';
import { fitImageSrcSet, fitImageUrl } from '../../lib/images';

// Titles longer than this get a smaller hero heading (see projectPage.css).
const LONG_TITLE = 40;

// Sticky top bar: transparent above the title, solid once the page has scrolled (see usePageScroll).
export function StickyTopBar({ eyebrow, preview }) {
  const back = (
    <>
      <FaArrowLeft className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">Back to Projects</span>
    </>
  );
  return (
    <div className="pj-top">
      <div className="pj-in">
        {preview ? (
          <span className="pj-back" aria-hidden="true">{back}</span>
        ) : (
          <Link to="/" state={{ scrollTo: 'projects' }} className="pj-back">{back}</Link>
        )}
        <span className="pj-eyebrow">{eyebrow}</span>
      </div>
    </div>
  );
}

// Primary link ("View project") and any additional links.
export function ProjectCtaButtons({ links, onClick }) {
  if (!links.length) return null;
  return (
    <div className="pj-cta">
      {links.map((link, i) => (
        <a key={`${i}-${link.url}`} href={link.url} target="_blank" rel="noreferrer noopener" className={`pj-btn${i ? ' alt' : ''}`}
          onClick={() => onClick?.(link)}>
          {link.label}
          <FaExternalLinkAlt className="h-3 w-3" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}

// Title (two lines at most), short description, tools, links, and the cover or video.
export function ProjectHero({ project, links, onLinkClick }) {
  const cover = project.thumbnail;
  const hasMedia = Boolean(cover || project.videoEmbedUrl || project.videoFileUrl);
  return (
    <header className="pj-hero">
      <div className="pj-in">
        <div className={`pj-herogrid${hasMedia ? '' : ' solo'}`}>
          <div className="min-w-0">
            <h1 title={project.title} data-long={project.title.length > LONG_TITLE ? '' : undefined}>{project.title}</h1>
            {project.description && <p className="pj-lead">{project.description}</p>}
            {project.tags.length > 0 && (
              <>
                <h2 className="sr-only">Technologies</h2>
                <ul className="pj-chips">
                  {project.tags.map((t) => <li key={t} className="pj-chip">{t}</li>)}
                </ul>
              </>
            )}
            <ProjectCtaButtons links={links} onClick={onLinkClick} />
          </div>
          {hasMedia && (
            <div className="pj-media">
              {cover && (
                <figure className="pj-shot">
                  <img src={fitImageUrl(cover, 1280)} srcSet={fitImageSrcSet(cover)} sizes="(min-width: 900px) 560px, 100vw"
                    alt={project.thumbnailAlt || `${project.title} cover`} fetchpriority="high" />
                </figure>
              )}
              {project.videoEmbedUrl && (
                <div className="pj-video">
                  <iframe title={`${project.title} video`} src={project.videoEmbedUrl} loading="lazy"
                    allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
                </div>
              )}
              {!project.videoEmbedUrl && project.videoFileUrl && (
                <video src={project.videoFileUrl} controls preload="metadata" className="pj-video" />
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
