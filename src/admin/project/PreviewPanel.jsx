import React, { useState } from 'react';
import { LuCheck, LuExternalLink, LuEye, LuLink } from 'react-icons/lu';
import { ProjectCard } from '../../components/projects';
import { Icon, SegmentedControl, smallButtonClass, useToast } from '../ui';
import { SeoPanel } from '../SeoPanel';
import ValidationChecklist from './ValidationChecklist';

const TABS = [
  { value: 'card', label: 'Card' },
  { value: 'search', label: 'Search' },
];

// Right column: Card / Search previews (Search first), three page actions (preview in a new tab,
// view the live page, copy its link) and the validation checklist.
export default function PreviewPanel({ preview, seoInput, type, validation, liveSlug, pageAddress, popup, onPreviewPage, onOpenPopup, onGo }) {
  const [tab, setTab] = useState('search');
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageAddress);
      setCopied(true);
      toast.show({ text: 'Page link copied.', tone: 'success' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.show({ tone: 'error', text: 'Could not copy. Select the address in the Project details tab instead.' });
    }
  };
  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl ariaLabel="Preview" value={tab} onChange={setTab} options={TABS} />
      </div>

      {tab === 'card' && (
        <div>
          <p className="mb-3 text-xs text-admin-muted">How the card looks on the portfolio.</p>
          <ul><ProjectCard project={preview} onOpen={onOpenPopup} /></ul>
        </div>
      )}
      {tab === 'search' && <SeoPanel input={seoInput} type={type} />}

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Page actions">
        <button type="button" className={smallButtonClass.secondary} onClick={onPreviewPage}>
          <Icon as={LuEye} size={13} />
          {popup ? 'Preview popup' : 'Preview page'}
          {!popup && <span className="sr-only"> (opens in a new tab)</span>}
        </button>
        {liveSlug && !popup ? (
          <a href={`/projects/${liveSlug}`} target="_blank" rel="noreferrer noopener" className={smallButtonClass.secondary}>
            <Icon as={LuExternalLink} size={13} />
            View live page
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <button type="button" className={smallButtonClass.secondary} disabled
            title={popup ? 'Popup posts have no page of their own.' : 'Publish the project to view its live page.'}>
            <Icon as={LuExternalLink} size={13} />View live page
          </button>
        )}
        <button type="button" className={smallButtonClass.secondary} onClick={copyLink} disabled={popup || !pageAddress}
          title={popup ? 'Popup posts have no page of their own.' : 'Copy the public address of this page'}>
          <Icon as={copied ? LuCheck : LuLink} size={13} />
          {copied ? 'Copied' : 'Copy page link'}
        </button>
      </div>

      <ValidationChecklist blocking={validation.blocking} suggestions={validation.suggestions} onGo={onGo} />
    </div>
  );
}
