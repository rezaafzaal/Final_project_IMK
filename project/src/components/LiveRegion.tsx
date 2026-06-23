// Global ARIA live regions for screen readers (TalkBack / VoiceOver). Visually
// hidden; mirrors whatever `announce()` / `narrate()` push out.

import { useLiveRegion } from '@/lib/hooks';

export function LiveRegion() {
  const { polite, assertive } = useLiveRegion();
  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
        {polite}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true" role="alert">
        {assertive}
      </div>
    </>
  );
}
