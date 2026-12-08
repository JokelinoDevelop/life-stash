import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ListRow, ListSection } from "@/components/app/list-section";
import { LOADING_LAYOUTS } from "@/components/app/loading-layouts";
import { PageStack } from "@/components/app/page-header";
import { BodySkeleton } from "@/components/app/page-skeleton";
import { ErrorState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { FitnessDialogLink } from "../dialogs/fitness-dialog-link";
import { useFitnessDialog } from "../dialogs/use-fitness-dialog";
import { calendarQuery, fitnessOverviewQuery } from "../fitness.queries";
import { FitnessStats } from "../overview/fitness-stats";
import { SessionRow } from "../sessions/session-row";
import {
  calendarDayLabel,
  calendarRange,
  calendarWeeks,
} from "./calendar-dates";
import { CalendarDayMenu } from "./calendar-day-menu";
import { ComingUp } from "./coming-up";
import { FitnessCalendar } from "./fitness-calendar";
import { QuickAdd } from "./quick-add";

/** Week rows in the month grid → the CSS variable that splits the height between them. */
const WEEKS = {
  4: "[--weeks:4]",
  5: "[--weeks:5]",
  6: "[--weeks:6]",
} as const;

const useDayTitle = (day: string, today: string) => {
  const { t, i18n } = useTranslation("fitness");
  const label = calendarDayLabel(day, i18n.language);

  return {
    label,
    title:
      day === today
        ? t("calendar.today", {
            date: calendarDayLabel(day, i18n.language, false),
          })
        : label,
  };
};

/** Fitness home: the month calendar and the selected day's sessions. */
export const CalendarView = ({
  day,
  month,
  onDayChange,
  onMonthChange,
}: {
  day: string;
  month: string;
  onDayChange: (day: string) => void;
  onMonthChange: (month: string) => void;
}) => {
  const { t } = useTranslation("fitness");
  const addLabel = t("sessions.add");
  const range = calendarRange(month);
  const calendar = useQuery(calendarQuery(range.from, range.to));
  const overview = useQuery(fitnessOverviewQuery);
  const today = overview.data?.today ?? calendar.data?.today ?? day;
  const { label: dayLabel, title } = useDayTitle(day, today);
  const dialog = useFitnessDialog();

  if (calendar.isPending || overview.isPending) {
    return <BodySkeleton {...LOADING_LAYOUTS.fitness} />;
  }

  if (calendar.isError || overview.isError) {
    return (
      <ErrorState
        error={calendar.error ?? overview.error}
        onRetry={() => {
          void calendar.refetch();
          void overview.refetch();
        }}
      />
    );
  }

  const { entries } = calendar.data;
  const ofDay = entries.filter((entry) => entry.date === day);

  return (
    <PageStack>
      <FitnessStats className="max-md:order-last" overview={overview.data} />
      <div
        className="flex min-w-0 flex-col gap-5 md:gap-0 xl:grid xl:grid-cols-[minmax(0,1fr)_18rem]"
        data-bleed=""
      >
        <section
          className={cn(
            "surface bg-card md:border-divider min-w-0 rounded-lg border px-2 py-2 md:rounded-none md:border-0 md:border-b md:px-5 md:py-4 xl:border-b-0 xl:[--month-cell-h:max(6.75rem,calc((100dvh-17rem)/var(--weeks)))]",
            WEEKS[calendarWeeks(month)]
          )}
        >
          <FitnessCalendar
            entries={entries}
            month={month}
            onMonthChange={onMonthChange}
            onAdd={(date) => {
              void dialog.open({ date, dialog: "session" });
            }}
            onSelect={onDayChange}
            selected={day}
          />
        </section>
        <div className="xl:border-divider min-w-0 xl:relative xl:border-l">
          <div className="xl:absolute xl:inset-0 xl:overflow-y-auto">
            <ListSection
              action={
                <span className="flex shrink-0 items-center gap-1">
                  <Button
                    aria-label={addLabel}
                    nativeButton={false}
                    render={
                      <FitnessDialogLink
                        entry={{ date: day, dialog: "session" }}
                      />
                    }
                    size="icon-compact"
                    title={addLabel}
                    variant="ghost"
                  >
                    <Plus />
                  </Button>
                  <CalendarDayMenu day={day} />
                </span>
              }
              count={ofDay.length}
              title={title}
            >
              {ofDay.length === 0 ? (
                <ListRow className="text-muted-foreground gap-2 text-sm">
                  <CalendarDays className="size-4" />
                  {t("calendar.nothing")}
                </ListRow>
              ) : (
                ofDay.map((entry) => (
                  <SessionRow entry={entry} key={entry.key} today={today} />
                ))
              )}
              <QuickAdd day={day} dayLabel={dayLabel} today={today} />
            </ListSection>
            <ComingUp after={day} entries={entries} onSelect={onDayChange} />
          </div>
        </div>
      </div>
    </PageStack>
  );
};
