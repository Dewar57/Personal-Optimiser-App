import { useEffect, useRef, useState } from 'react';

export interface LeaveGuard {
  /** Does `go` at once, or asks first while something is not saved. */
  leave: (go: () => void) => void;
  /** The question is open. */
  isAsking: boolean;
  /** Back to the form, where it was. */
  stay: () => void;
  /** Closes the question and does nothing else. */
  close: () => void;
  /** Leaves now, whatever is typed. */
  goNow: () => void;
}

/**
 * Asks before a page with unsaved values is left (Kuba, 2026-12-28, for the
 * measuring form). Back, or a swipe on the iPhone, has changed the address by
 * the time the page hears of it. So the address of the form is put on top
 * again, before the app looks at it, and the form stays as it is.
 */
export function useLeaveGuard(isUnsaved: boolean): LeaveGuard {
  const [pending, setPending] = useState<{ go: () => void; scrollY?: number } | null>(null);
  const isLeaving = useRef(false);

  useEffect(() => {
    if (!isUnsaved) return;
    const { href } = window.location;
    const state: unknown = window.history.state;
    // Back also scrolls to where the other page was, so the place is noted before that.
    let { scrollY } = window;
    const onScroll = () => {
      if (window.location.href === href) scrollY = window.scrollY;
    };
    // `popstate` comes before `hashchange`, which the routes listen to.
    const onPopState = () => {
      if (isLeaving.current || window.location.href === href) return;
      window.history.pushState(state, '', href);
      setPending({
        go: () => {
          window.history.back();
        },
        scrollY,
      });
    };
    // Closing or reloading the tab: the browser asks in its own words, where it can.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isLeaving.current) event.preventDefault();
    };
    window.addEventListener('scroll', onScroll);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isUnsaved]);

  return {
    leave: (go) => {
      if (isUnsaved) setPending({ go });
      else go();
    },
    isAsking: pending !== null,
    stay: () => {
      setPending(null);
      const y = pending?.scrollY;
      // After the question has closed and given the focus back.
      if (y !== undefined) {
        requestAnimationFrame(() => {
          window.scrollTo(0, y);
        });
      }
    },
    close: () => {
      setPending(null);
    },
    goNow: () => {
      isLeaving.current = true;
      setPending(null);
      pending?.go();
    },
  };
}
