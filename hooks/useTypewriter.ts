'use client';

import { useEffect, useRef, useState } from 'react';

const commonPrefixLength = (a: string, b: string): number => {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (i < max && a[i] === b[i]) i += 1;
  return i;
};

interface TypewriterOptions {
  /** Per-character delay while typing forward. */
  typeMs?: number;
  /** Per-tick delay while backspacing a correction. */
  deleteMs?: number;
  /** When false the value snaps in without animating. */
  enabled?: boolean;
}

/**
 * Reveal `target` the way a person types it.
 *
 * When the target changes to something that is not an extension of what is
 * already shown — a corrected name, say — the hook backspaces to the common
 * prefix first and then types the new ending, so a fix reads as a fix
 * rather than as a value teleporting.
 */
export function useTypewriter(target: string, options: TypewriterOptions = {}): string {
  const { typeMs = 26, deleteMs = 12, enabled = true } = options;
  const [shown, setShown] = useState(enabled ? '' : target);
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useEffect(() => {
    if (!enabled) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    if (shownRef.current === target) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let last = Date.now();

    const step = () => {
      if (cancelled) return;
      const current = shownRef.current;
      if (current === target) return;

      // Advance by elapsed time rather than one character per tick. Browsers
      // clamp timers to ~1s in a hidden tab, so a per-tick animation would
      // fall minutes behind the conversation while the user is on another
      // tab and then crawl to catch up. This snaps straight to where it
      // should be instead.
      const now = Date.now();
      const elapsed = now - last;
      last = now;

      const common = commonPrefixLength(current, target);
      let next: string;
      let delay: number;
      if (current.length > common) {
        // Backspace — corrections read as quick fixes.
        const remove = Math.max(2, Math.floor(elapsed / deleteMs));
        next = current.slice(0, Math.max(common, current.length - remove));
        delay = deleteMs;
      } else {
        const add = Math.max(1, Math.floor(elapsed / typeMs));
        next = target.slice(0, Math.min(target.length, current.length + add));
        delay = typeMs;
      }
      shownRef.current = next;
      setShown(next);
      timer = setTimeout(step, delay);
    };

    timer = setTimeout(step, typeMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [target, enabled, typeMs, deleteMs]);

  return shown;
}
