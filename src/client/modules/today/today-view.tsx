import { REMINDER_HORIZONS } from "@shared/domain/reminders";
import type { ReminderHorizon } from "@shared/domain/reminders";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  ListRow,
  ListRowText,
  ListSection,
} from "@/components/app/list-section";
import { Money } from "@/components/app/money";
import { useIsDesktop } from "@/components/app/responsive-dialog";
import { ErrorState, LoadingState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FinanceDialogLink } from "@/modules/finances/dialogs/finance-dialog-link";
import { InvoiceStatusIcon } from "@/modules/finances/invoices/invoice-status-icon";
import { useInvoiceSwipe } from "@/modules/finances/invoices/use-invoice-swipe";
import { overviewQuery } from "@/modules/finances/overview/overview.queries";
import type { FinanceOverview } from "@/modules/finances/overview/overview.queries";
import { ToConfirm } from "@/modules/finances/overview/to-confirm";
import { fitnessOverviewQuery } from "@/modules/fitness/fitness.queries";
import type { FitnessOverview } from "@/modules/fitness/fitness.queries";
import { FitnessToday } from "@/modules/fitness/overview/fitness-today";
import type { CarListItem } from "@/modules/garage/cars/car-row";
import { carsQuery } from "@/modules/garage/cars/cars.queries";
import { householdOverviewQuery } from "@/modules/garage/household/household.queries";
import type {
  HouseholdOverview,
  HouseholdReminder,
} from "@/modules/garage/household/household.queries";
import { ReminderRow } from "@/modules/garage/household/reminder-groups";

import { AllClear } from "./all-clear";
import { DesktopItem } from "./desktop-item";
import { daysUntil, groupTodayItems, summarizeToday } from "./today-groups";
import type { TodayItem } from "./today-groups";
import { TodayStatTiles } from "./today-hero";
import { TodaySidebar } from "./today-sidebar";

type Waiting = FinanceOverview["waiting"][number];

export type Item = TodayItem<HouseholdReminder, Waiting>;

/** "Later" shows this many rows until "Show all". */
const LATER_PREVIEW = 3;

const UPCOMING_HORIZONS = REMINDER_HORIZONS.filter(
  (horizon) => horizon !== "overdue"
);

const InvoiceRow = ({
  invoice,
  today,
}: {
  invoice: Waiting;
  today: string;
}) => {
  const { t } = useTranslation("today");
  const { t: tf } = useTranslation("finances");
  const swipeFor = useInvoiceSwipe();
  const overdue = invoice.status === "overdue";
  const days = daysUntil(invoice.dueDate, today);

  const upcoming =
    days <= 0 ? tf("overview.dueToday") : tf("overview.dueIn", { count: days });

  const when = overdue
    ? tf("invoices.daysLate", { count: invoice.daysOverdue })
    : upcoming;

  const tone = overdue
    ? "text-destructive font-medium"
    : "text-muted-foreground";

  return (
    <ListRow
      className="py-1.5 md:py-0"
      render={
        <FinanceDialogLink entry={{ dialog: "invoice", id: invoice.id }} />
      }
      swipe={swipeFor(invoice)}
    >
      <InvoiceStatusIcon status={invoice.status} />
      {/* Phones: when it is due joins the meta line; the amount is the trailing figure. */}
      <ListRowText
        meta={
          <>
            {t("invoiceMeta", { number: invoice.number })}
            <span className="md:hidden">
              {" · "}
              <span className={cn("inline-block tabular-nums", tone)}>
                {when}
              </span>
            </span>
          </>
        }
        title={invoice.clientName}
        wrapMeta
      />
      <span
        className={cn("hidden shrink-0 text-sm tabular-nums md:inline", tone)}
      >
        {when}
      </span>
      <span className="block shrink-0 text-right font-medium tabular-nums md:w-24">
        <Money
          amountMinor={invoice.amountMinor}
          currency={invoice.currency}
          variant="ledger"
        />
      </span>
    </ListRow>
  );
};

const ItemRow = ({
  cars,
  item,
  today,
}: {
  cars: readonly CarListItem[];
  item: Item;
  today: string;
}) => {
  const desktop = useIsDesktop();

  if (desktop) {
    return <DesktopItem item={item} cars={cars} today={today} />;
  }

  return item.kind === "reminder" ? (
    <ReminderRow
      car={cars.find((car) => car.id === item.reminder.carId)}
      reminder={item.reminder}
    />
  ) : (
    <InvoiceRow invoice={item.invoice} today={today} />
  );
};

const itemKey = (item: Item): string =>
  item.kind === "reminder"
    ? `reminder-${item.reminder.id}`
    : `invoice-${item.invoice.id}`;

const HorizonSection = ({
  cars,
  horizon,
  items,
  today,
}: {
  cars: readonly CarListItem[];
  horizon: ReminderHorizon;
  items: Item[];
  today: string;
}) => {
  const { t } = useTranslation("today");
  const { t: tc } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const capped = horizon === "later" && !showAll;
  const shown = capped ? items.slice(0, LATER_PREVIEW) : items;
  const hidden = items.length - shown.length;

  return (
    <ListSection
      count={items.length}
      title={
        <span
          className={cn(
            "focus-visible:ring-ring scroll-mt-16 rounded-sm focus-visible:ring-2",
            horizon === "overdue" && "text-destructive font-semibold"
          )}
          id={`today-${horizon}`}
          tabIndex={-1}
        >
          {t(`horizons.${horizon}`)}
        </span>
      }
    >
      {shown.map((item) => (
        <ItemRow cars={cars} item={item} key={itemKey(item)} today={today} />
      ))}
      {(hidden > 0 || showAll) && (
        <li className="flex min-h-11 items-center px-1.5 md:min-h-10 md:px-3.5">
          <Button
            onClick={() => {
              setShowAll((value) => !value);
            }}
            size="compact"
            variant="ghost"
          >
            {showAll
              ? tc("pagination.showLess")
              : tc("pagination.showAll", { count: items.length })}
          </Button>
        </li>
      )}
    </ListSection>
  );
};

const hasPlannedSession = (fitness: FitnessOverview | undefined) =>
  fitness?.todaySessions.some((entry) => entry.status === "planned") ?? false;

/** The Today lists once everything has loaded (fitness is left out if it failed). */
const TodayLists = ({
  cars,
  finances,
  fitness,
  household,
}: {
  cars: readonly CarListItem[];
  finances: FinanceOverview;
  fitness: FitnessOverview | undefined;
  household: HouseholdOverview;
}) => {
  const { today } = household;

  const groups = groupTodayItems(household.reminders, finances.waiting, today);

  const trainings = fitness?.todaySessions.length;

  const noTasks = finances.toConfirm.length === 0 && (trainings ?? 0) === 0;

  const desktop = useIsDesktop();

  // Only "Later" items: say so before listing them.
  const onlyLater = noTasks && groups.size === 1 && groups.has("later");

  // Today is for what still needs you: once today's trainings are all done or
  // skipped they move to the end instead of leading the page.
  const trainingsSettled = !hasPlannedSession(fitness);

  const trainingSection =
    fitness === undefined ? null : <FitnessToday overview={fitness} />;

  const overdue = groups.get("overdue");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.95fr)_minmax(17rem,1fr)] 2xl:gap-8">
      <div className="today-agenda flex min-w-0 flex-col gap-6">
        {!desktop && (
          <TodayStatTiles
            summary={summarizeToday(
              household.reminders,
              finances.waiting,
              today
            )}
          />
        )}
        {noTasks && groups.size === 0 && <AllClear />}
        {overdue && (
          <HorizonSection
            cars={cars}
            horizon="overdue"
            items={overdue}
            today={today}
          />
        )}
        {onlyLater && <AllClear compact />}
        {!trainingsSettled && trainingSection}
        <ToConfirm overview={finances} />
        {UPCOMING_HORIZONS.map((horizon) => {
          const items = groups.get(horizon) ?? [];

          return items.length === 0 ? null : (
            <HorizonSection
              cars={cars}
              horizon={horizon}
              items={items}
              key={horizon}
              today={today}
            />
          );
        })}
        {trainingsSettled && trainingSection}
      </div>
      {desktop && (
        <TodaySidebar cars={cars} finances={finances} fitness={fitness} />
      )}
    </div>
  );
};

/** Everything that needs you, across Garage, Finances and Fitness. */
export const TodayView = () => {
  const household = useQuery(householdOverviewQuery);
  const cars = useQuery(carsQuery(false));
  const finances = useQuery(overviewQuery());
  // Fitness is personal and optional here: a failure just leaves its rows out.
  const fitness = useQuery(fitnessOverviewQuery);

  if (
    household.isPending ||
    cars.isPending ||
    finances.isPending ||
    fitness.isPending
  ) {
    return <LoadingState />;
  }

  if (household.isError || cars.isError || finances.isError) {
    return (
      <ErrorState
        error={household.error ?? cars.error ?? finances.error}
        onRetry={() => {
          void household.refetch();
          void cars.refetch();
          void finances.refetch();
        }}
      />
    );
  }

  return (
    <TodayLists
      cars={cars.data.cars}
      finances={finances.data}
      fitness={fitness.data}
      household={household.data}
    />
  );
};
