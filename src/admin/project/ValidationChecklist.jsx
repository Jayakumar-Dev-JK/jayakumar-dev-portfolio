import React from 'react';
import { FaCheck, FaExclamationCircle, FaLightbulb } from 'react-icons/fa';
import { Icon } from '../ui';

// Project-details problems only. Clicking an item focuses the field it refers to.
export default function ValidationChecklist({ blocking, suggestions, onGo }) {
  const ok = blocking.length === 0;
  return (
    <section id="validation-checklist" tabIndex={-1} aria-labelledby="checklist-heading" className="mt-5 rounded-lg border border-admin-subtle p-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent">
      <h3 id="checklist-heading" className="text-sm font-medium text-admin-label">
        {ok ? 'Ready to publish' : `To fix before publishing (${blocking.length})`}
      </h3>
      {ok ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-admin-accent-text">
          <Icon as={FaCheck} size={12} /> Every project detail is in place.
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {blocking.map((p) => (
            <li key={p.key}>
              <button type="button" onClick={() => onGo(p.field)} className="flex w-full items-start gap-2 rounded text-left text-sm text-red-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent">
                <span className="mt-0.5 shrink-0"><Icon as={FaExclamationCircle} size={12} /></span>
                {p.message}
              </button>
            </li>
          ))}
        </ul>
      )}
      {suggestions.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-admin-subtle pt-3">
          {suggestions.map((p) => (
            <li key={p.key}>
              <button type="button" onClick={() => onGo(p.field)} className="flex w-full items-start gap-2 rounded text-left text-sm text-admin-warn-text hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent">
                <span className="mt-0.5 shrink-0"><Icon as={FaLightbulb} size={12} /></span>
                Suggestion: {p.message}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-admin-muted">Only project details are checked. Sections are never checked: their headings, images, anchors and links are all optional.</p>
    </section>
  );
}
