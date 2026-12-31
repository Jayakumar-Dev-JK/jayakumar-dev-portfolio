import React from 'react';
import { Link } from 'react-router-dom';
import { isPlaceholder, siteConfig } from '../../config/site';
import { usePublishedResume } from '../usePublishedResume';
import SocialLinks from '../socialLinks';
import './projectFooter.css';

const ArrowRight = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Download = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
);

// Shown at the end of every project page: a thank-you to the reader and one next step (contact).
// It is part of the page template, not of a project's editable sections.
export default function ProjectFooter({ contactHref = siteConfig.contact.href, resumeHref, className = '' }) {
  const published = usePublishedResume();
  const resume = [resumeHref, siteConfig.contact.resumeUrl, published?.url].find((url) => !isPlaceholder(url));
  const [pathname, hash] = contactHref.split('#');

  return (
    <footer className={`pf ${className}`.trim()} aria-labelledby="pf-title">
      <div className="pf-row">
        <div className="pf-text">
          <p className="pf-eyebrow">Thank you</p>
          <h2 id="pf-title" className="pf-title">Let's create something meaningful together.</h2>
          <p className="pf-lead">
            I enjoy turning complex challenges into intuitive digital experiences. If my design approach resonates with
            you, I'd love to connect, exchange ideas, or explore an opportunity to work together.
          </p>
        </div>
        <div className="pf-actions">
          <Link
            to={{ pathname: pathname || '/', hash: hash ? `#${hash}` : '' }}
            state={{ focus: siteConfig.contact.sectionId }}
            className="pf-btn pf-primary"
          >
            Get in touch
            <ArrowRight />
          </Link>
          {resume && (
            <a href={resume} download target="_blank" rel="noopener noreferrer" className="pf-btn pf-secondary">
              <Download />
              Download resume
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
      <div className="pf-bar">
        <SocialLinks className="pf-social" itemClassName="" linkClassName="pf-social-link" iconClassName="pf-social-icon" />
        <p className="pf-copy">© {new Date().getFullYear()} Jayakumar. All rights reserved.</p>
      </div>
    </footer>
  );
}
