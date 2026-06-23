import { useCallback, useRef, useState } from 'react';

export interface TapConfig {
  /** Fired on the first tap — narrate the element's label. */
  hear: () => void;
  /** Fired when the same element is tapped twice within the window. */
  confirm: () => void;
}

/**
 * Touch-to-Hear interaction model (README "Pola Interaksi"):
 *   - first tap on an element  → highlight + read label (error prevention)
 *   - second tap within ~650ms → execute the action
 *
 * One hook instance manages a group of elements where only a single element is
 * "focused" (highlighted) at a time — exactly like the design prototypes.
 */
export function useTouchToHear(windowMs = 650) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const last = useRef<{ id: string; t: number } | null>(null);

  const tap = useCallback(
    (id: string, cfg: TapConfig) => {
      const now = Date.now();
      const prev = last.current;
      if (prev && prev.id === id && now - prev.t < windowMs) {
        last.current = null;
        setFocusedId(id);
        cfg.confirm();
      } else {
        last.current = { id, t: now };
        setFocusedId(id);
        cfg.hear();
      }
    },
    [windowMs],
  );

  const clear = useCallback(() => {
    last.current = null;
    setFocusedId(null);
  }, []);

  return { focusedId, tap, clear };
}
