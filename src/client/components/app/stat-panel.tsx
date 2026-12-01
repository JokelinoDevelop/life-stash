import type * as React from "react";

import { FitText } from "@/components/app/fit-text";
import { cn } from "@/lib/utils";

/** Figures side by side in one hairline panel (2 columns on phones, 4 on desktop). */
export const StatPanel = ({
  bleed = false,
  children,
  className,
}: {
  /** Desktop: full width with only a bottom hairline (top of a `PageStack`). */
  bleed?: boolean;
  children: React.ReactNode;
  className?: string;
}) => (
  <section
    className={cn(
      "surface bg-divider grid grid-cols-2 gap-px overflow-hidden rounded-lg border md:grid-cols-4",
      bleed &&
        "md:border-divider md:rounded-none md:border-0 md:border-b md:[&>*]:px-5 md:[&>*]:py-4",
      className
    )}
    data-bleed={bleed ? "" : undefined}
  >
    {children}
  </section>
);

export const Stat = ({
  hint,
  label,
  value,
}: {
  hint?: React.ReactNode;
  label: React.ReactNode;
  value: React.ReactNode;
}) => (
  <div className="bg-card flex min-w-0 flex-col gap-0.5 px-4 py-3">
    {/* Labels may wrap to two lines (long Macedonian labels); the figure shrinks to fit, never clips. */}
    <span className="text-muted-foreground line-clamp-2 text-xs font-medium md:line-clamp-1 md:text-sm">
      {label}
    </span>
    <FitText className="text-lg font-semibold tracking-tight tabular-nums">
      {value}
    </FitText>
    {hint !== undefined && (
      <span className="text-muted-foreground line-clamp-2 text-xs md:truncate">
        {hint}
      </span>
    )}
  </div>
);
