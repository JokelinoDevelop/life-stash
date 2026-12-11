import { format } from "date-fns";
import { createContext, use, useMemo } from "react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";

import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { todayIso } from "@/lib/partial-date";
import { cn } from "@/lib/utils";

import type { SessionStatus } from "../sessions/session-status";
import { calendarLocale, isoOfLocal, localOfIso } from "./calendar-dates";

interface DayItem {
  name: string;
  status: SessionStatus;
}

interface DayContext {
  items: ReadonlyMap<string, DayItem[]>;
  /** Double-clicking a day adds a session on it. */
  onAdd: (day: string) => void;
}

const DayCells = createContext<DayContext>({
  items: new Map(),
  onAdd: () => {
    // No calendar mounted.
  },
});

/** Status as a mark: filled when it happened (done, missed), a ring when it's ahead or skipped. */
const MARK: Record<SessionStatus, string> = {
  done: "bg-success",
  missed: "bg-destructive",
  planned: "border-primary border",
  skipped: "border-muted-foreground border",
};

/** How far the month / year dropdowns reach. */
const YEARS_BACK = 5;
const YEARS_AHEAD = 3;

const DOT: Record<SessionStatus, string> = {
  done: "group-data-[selected=true]/day:bg-primary-foreground",
  missed: "group-data-[selected=true]/day:bg-primary-foreground",
  planned: "group-data-[selected=true]/day:border-primary-foreground",
  skipped: "group-data-[selected=true]/day:border-primary-foreground/60",
};

const MAX_DOTS = 3;
const MAX_NAMES = 3;

/** Phones: up to three status dots under the number. */
const Dots = ({ items }: { items: readonly DayItem[] }) => (
  <span
    aria-hidden="true"
    className="flex h-1.5 items-center gap-0.5 xl:@xl/month:hidden"
  >
    {items.slice(0, MAX_DOTS).map((item, index) => (
      <span
        className={cn(
          "size-1.5 rounded-full",
          MARK[item.status],
          DOT[item.status]
        )}
        // Dots of the same status are interchangeable.
        // oxlint-disable-next-line react/no-array-index-key
        key={`${item.status}-${index}`}
      />
    ))}
  </span>
);

/** Desktop: the day's sessions by name, each with its status mark; "+2" when more. */
const Names = ({ items }: { items: readonly DayItem[] }) => {
  const { t } = useTranslation("fitness");
  const hidden = items.length - MAX_NAMES;

  return (
    <span
      aria-hidden="true"
      className="hidden min-w-0 flex-col gap-0.5 !opacity-100 xl:@xl/month:flex"
    >
      {items.slice(0, MAX_NAMES).map((item, index) => (
        <span
          className={cn(
            "bg-background text-foreground in-data-[outside=true]:text-muted-foreground flex min-w-0 items-center gap-1 rounded-sm px-1 py-0.5 text-xs font-normal",
            item.status === "skipped" && "text-muted-foreground line-through",
            item.status === "missed" && "text-destructive"
          )}
          // Names can repeat on one day; order is stable.
          // oxlint-disable-next-line react/no-array-index-key
          key={`${item.name}-${index}`}
        >
          <span
            className={cn("size-1.5 shrink-0 rounded-full", MARK[item.status])}
          />
          <span className="truncate">{item.name}</span>
        </span>
      ))}
      {hidden > 0 && (
        <span className="text-muted-foreground px-1 text-xs font-normal">
          {t("calendar.more", { count: hidden })}
        </span>
      )}
    </span>
  );
};

/** A day cell: the number, then the day's sessions (dots on phones, names on desktop). */
const FitnessDayButton = (props: ComponentProps<typeof CalendarDayButton>) => {
  const { t } = useTranslation("fitness");
  const { children, day } = props;
  const { items: byDay, onAdd } = use(DayCells);
  const iso = isoOfLocal(day.date);
  const items = byDay.get(iso) ?? [];

  return (
    <CalendarDayButton
      {...props}
      aria-label={[
        props["aria-label"] ?? iso,
        ...items.map((item) =>
          [item.name, t(`status.${item.status}`)].join(" · ")
        ),
      ].join(", ")}
      onDoubleClick={() => {
        onAdd(iso);
      }}
    >
      <span className="xl:@xl/month:px-0.5 xl:@xl/month:text-sm xl:@xl/month:!opacity-100">
        {children}
      </span>
      <Dots items={items} />
      <Names items={items} />
    </CalendarDayButton>
  );
};

/** The month grid (Monday first) with each day's sessions; picking a day selects it. */
export const FitnessCalendar = ({
  entries,
  month,
  onAdd,
  onMonthChange,
  onSelect,
  selected,
}: {
  entries: readonly (DayItem & { date: string })[];
  month: string;
  onAdd: (day: string) => void;
  onMonthChange: (month: string) => void;
  onSelect: (day: string) => void;
  selected: string;
}) => {
  const { i18n, t } = useTranslation("fitness");
  const locale = calendarLocale(i18n.language);
  const thisYear = Number(todayIso().slice(0, 4));

  const items = useMemo(() => {
    const byDay = new Map<string, DayItem[]>();

    for (const entry of entries) {
      byDay.set(entry.date, [
        ...(byDay.get(entry.date) ?? []),
        { name: entry.name, status: entry.status },
      ]);
    }

    return byDay;
  }, [entries]);

  const cells = useMemo(() => ({ items, onAdd }), [items, onAdd]);

  return (
    <DayCells value={cells}>
      <Calendar
        captionLayout="dropdown"
        components={{ DayButton: FitnessDayButton }}
        endMonth={new Date(thisYear + YEARS_AHEAD, 11)}
        formatters={{
          formatMonthDropdown: (date) => format(date, "LLLL", { locale }),
        }}
        locale={locale}
        mode="single"
        month={localOfIso(`${month}-01`)}
        onMonthChange={(date) => {
          onMonthChange(isoOfLocal(date).slice(0, 7));
        }}
        onSelect={(date) => {
          if (date !== undefined) {
            onSelect(isoOfLocal(date));
          }
        }}
        required
        selected={localOfIso(selected)}
        variant="month"
        startMonth={new Date(thisYear - YEARS_BACK, 0)}
        weekStartsOn={1}
      />
      {entries.length > 0 && (
        <ul className="text-muted-foreground flex flex-wrap justify-center gap-x-4 gap-y-1 px-1 pt-2 pb-1 text-xs xl:hidden">
          {(["planned", "done", "missed", "skipped"] as const).map((status) =>
            entries.some((entry) => entry.status === status) ? (
              <li className="flex items-center gap-1.5" key={status}>
                <span
                  aria-hidden="true"
                  className={cn("size-2 rounded-full", MARK[status])}
                />
                {t(`status.${status}`)}
              </li>
            ) : null
          )}
        </ul>
      )}
    </DayCells>
  );
};
