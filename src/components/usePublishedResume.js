import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../lib/firebaseConfig';

// The resume published in the admin, or null while loading / when none is published.
export function usePublishedResume() {
  const [resume, setResume] = useState(null);
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    let cancelled = false;
    import('../services/publicResumeService')
      .then(({ fetchPublishedResume }) => fetchPublishedResume())
      .then((published) => {
        if (!cancelled) setResume(published);
      })
      .catch((err) => console.error('Failed to load resume', err));
    return () => {
      cancelled = true;
    };
  }, []);
  return resume;
}
