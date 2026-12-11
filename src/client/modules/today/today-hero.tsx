import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { todayIso } from "@/lib/partial-date";
import { cn } from "@/lib/utils";
import { useSummaryTotals } from "@/modules/finances/use-summary-totals";

import type { TodaySummary } from "./today-groups";

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** "Monday, 23 November" in the user's language. */
export const useTodayLabel = (): string => {
  const { i18n } = useTranslation();
  const locale = i18n.language === "mk" ? "mk-MK" : "en-GB";
  let format = dateFormats.get(locale);

  if (format === undefined) {
    format = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
      weekday: "long",
    });
    dateFormats.set(locale, format);
  }

  const label = format.format(new Date(`${todayIso()}T00:00:00Z`));

  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
};

const tileClass =
  "surface bg-card group relative flex min-w-0 flex-col items-start justify-center rounded-lg border px-3 py-3 text-left transition-colors enabled:hover:bg-accent enabled:active:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:px-5 md:py-4";

const TileArrow = () => (
  <ChevronRight
    aria-hidden="true"
    className="text-muted-foreground absolute top-3 right-2 size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 md:top-5 md:right-4"
  />
);

export const TodayStatTiles = ({ summary }: { summary: TodaySummary }) => {
  const { t } = useTranslation("today");
  const totals = useSummaryTotals();
  const { overdue, dueSoon, waiting } = summary;

  if (!overdue && !dueSoon && !waiting.length) {
    return null;
  }

  return (
    <div
      className={cn(
        "-mt-2 grid grid-cols-2 gap-2 md:mt-0 md:gap-3",
        waiting.length > 0 && "md:grid-cols-3"
      )}
    >
      {(["overdue", "next30"] as const).map((horizon) => {
        const count = horizon === "overdue" ? overdue : dueSoon;
        const urgent = horizon === "overdue" && count > 0;

        return (
          <button
            className={cn(
              tileClass,
              urgent && "bg-destructive/5 md:border-destructive/25"
            )}
            disabled={count === 0}
            key={horizon}
            onClick={() => {
              const heading = document.querySelector<HTMLElement>(
                `#today-${horizon}`
              );

              heading?.focus({ preventScroll: true });
              heading?.scrollIntoView({ block: "start" });
            }}
            type="button"
          >
            <span
              className={cn(
                "text-xl font-semibold tracking-tight tabular-nums md:text-2xl",
                urgent && "text-destructive"
              )}
            >
              {count}
            </span>
            <span className="text-subtle-foreground text-sm">
              {t(`horizons.${horizon}`)}
            </span>
            {count > 0 && <TileArrow />}
          </button>
        );
      })}
      {waiting.length > 0 && (
        <Link
          className={cn(
            tileClass,
            "hover:bg-accent active:bg-accent col-span-2 flex-row flex-wrap items-center justify-between gap-x-2 pr-8 md:col-span-1 md:flex-col md:items-start md:justify-center md:pr-10"
          )}
          search={{ status: "unpaid" }}
          to="/finances/invoices"
        >
          <span className="text-lg font-semibold tracking-tight wrap-anywhere tabular-nums md:text-2xl">
            {totals(waiting, { compact: true })}
          </span>
          <span className="text-subtle-foreground text-sm">
            {t("tiles.waiting")}
          </span>
          <TileArrow />
        </Link>
      )}
    </div>
  );
};
