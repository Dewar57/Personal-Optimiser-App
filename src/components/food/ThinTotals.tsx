import { useEffect, useRef, useState, type RefObject } from 'react';

interface Props {
  /** The large number; the line shows while it is above the screen. */
  below: RefObject<HTMLElement | null>;
  text: string;
}

/**
 * The totals of the day on one thin line below the clock (design step 2, §4).
 * It is always in the page, so that nothing moves when it shows; a tap goes
 * through it, and a screen reader, which has the numbers on the card, skips it.
 */
export function ThinTotals({ below, text }: Props) {
  const line = useRef<HTMLParagraphElement>(null);
  const [isShown, setIsShown] = useState(false);
  useEffect(() => {
    const number = below.current;
    // jsdom has no IntersectionObserver.
    if (number === null || line.current === null || typeof IntersectionObserver !== 'function') return;
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer?.disconnect();
      // The line stands right below the clock, whose height only CSS knows.
      const clock = line.current?.getBoundingClientRect().top ?? 0;
      observer = new IntersectionObserver(
        (entries) => {
          const last = entries.at(-1);
          // Not in view can also mean below the screen, on a very low window.
          if (last) setIsShown(!last.isIntersecting && last.boundingClientRect.top < clock);
        },
        { rootMargin: `-${String(Math.round(clock))}px 0px 0px 0px` },
      );
      observer.observe(number);
    };
    watch();
    // Turning the phone moves the clock.
    window.addEventListener('resize', watch);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', watch);
    };
  }, [below]);
  return (
    <p ref={line} className="thin-totals" aria-hidden="true" data-shown={isShown}>
      {text}
    </p>
  );
}
