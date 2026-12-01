import { useLayoutEffect, useRef } from "react";
import type * as React from "react";

import { cn } from "@/lib/utils";

const noCleanup = () => {
  // Nothing was observed.
};

/** Never shrink below this share of the normal size (keeps 15px-ish figures legible). */
const MIN_SCALE = 0.62;

/**
 * One line that shrinks its font until it fits its box instead of clipping or
 * ending in "…". For figures, where a cut-off digit is wrong information.
 * Re-measures when the box or the content changes size (animated numbers too).
 */
export const FitText = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;

    if (box === null || content === null) {
      return noCleanup;
    }

    const fit = () => {
      content.style.fontSize = "";
      const available = box.clientWidth;
      const needed = content.scrollWidth;

      if (needed > available && available > 0) {
        const scale = Math.max(MIN_SCALE, available / needed);
        content.style.fontSize = `${scale}em`;
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(content);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <span
      className={cn("block min-w-0 overflow-hidden", className)}
      ref={outer}
    >
      <span className="inline-block whitespace-nowrap" ref={inner}>
        {children}
      </span>
    </span>
  );
};
