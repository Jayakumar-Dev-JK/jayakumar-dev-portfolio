import React, { useEffect, useState } from 'react';
import { ProjectDetails } from '../../pages/ProjectPage';
import { readDraftPreview, watchDraftPreview } from './previewChannel';

// Opened by the editor's "Preview page" button in its own browser tab. Shows the public project
// page built from the editor's current values, unsaved included, and follows them as they change.
export default function DraftPreviewPage() {
  const [draft, setDraft] = useState(readDraftPreview);

  useEffect(() => watchDraftPreview(setDraft), []);
  useEffect(() => {
    const previous = document.title;
    document.title = draft?.project?.title ? `Preview · ${draft.project.title}` : 'Preview';
    return () => {
      document.title = previous;
    };
  }, [draft?.project?.title]);

  if (!draft?.project) {
    return (
      <p className="p-10 text-center text-sm text-admin-muted" role="status">
        Nothing to preview yet. Open a project in the admin and use its "Preview page" button.
      </p>
    );
  }
  return (
    <div className="bg-slate-900">
      <p className="flex flex-wrap items-center gap-2 border-b border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-300">
        <span className="rounded-full bg-teal-400/10 px-2 py-0.5 text-xs font-semibold text-teal-200">
          {draft.published ? 'Published' : 'Draft'}
        </span>
        Live preview of your unsaved edits. It updates as you type. Not public, and nothing here is saved.
      </p>
      <ProjectDetails project={draft.project} categories={draft.categories || []} preview />
    </div>
  );
}
