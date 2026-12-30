import React from 'react';
import { buttonClass } from '../ui';

// Sticky bar: Save changes (primary), Publish / Unpublish (secondary), Cancel (tertiary), save state on the right.
export default function EditorActionBar({ saving, unpublishing, isPublished, canPublish, dirty, stored, onPublish, onUnpublish, onCancel }) {
  const busy = saving || unpublishing;
  return (
    <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-t border-admin-subtle bg-admin-app px-4 py-3 md:mx-0 md:px-0">
      <button type="submit" className={buttonClass.solid} disabled={busy}>
        {saving ? 'Saving…' : 'Save changes'}
      </button>
      {isPublished ? (
        <button type="button" className={buttonClass.secondary} onClick={onUnpublish} disabled={busy}>
          {unpublishing ? 'Unpublishing…' : 'Unpublish'}
        </button>
      ) : (
        canPublish && (
          <button type="button" className={buttonClass.secondary} onClick={onPublish} disabled={busy}>
            Publish
          </button>
        )
      )}
      <button type="button" className={buttonClass.tertiary} onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      <p role="status" className="ml-auto flex items-center gap-2 text-xs text-admin-muted">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dirty ? 'bg-amber-300' : 'bg-admin-accent-bright'}`} />
        {dirty ? 'Unsaved changes' : stored ? 'All changes saved' : 'Not saved yet'}
      </p>
    </div>
  );
}
