import { addDays } from "@shared/domain/dates";
import { startOfIsoWeek } from "@shared/domain/fitness/schedule";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CarFront, Dumbbell, Wallet } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { StatusRing } from "@/components/app/status-ring";
import { useFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import { subtractTotals } from "@/modules/finances/overview/money-split";
import { NetBars } from "@/modules/finances/overview/net-bars";
import {
  filterOf,
  LAST_12_MONTHS,
} from "@/modules/finances/overview/overview-search";
import { overviewQuery } from "@/modules/finances/overview/overview.queries";
import type { FinanceOverview } from "@/modules/finances/overview/overview.queries";
import { useSummaryTotals } from "@/modules/finances/use-summary-totals";
import { calendarQuery } from "@/modules/fitness/fitness.queries";
import type { FitnessOverview } from "@/modules/fitness/fitness.queries";
import type { CarListItem } from "@/modules/garage/cars/car-row";

const modules = {
  finances: { to: "/finances", Icon: Wallet },
  fitness: { to: "/fitness", Icon: Dumbbell },
  garage: { to: "/garage", Icon: CarFront },
} as const;

const SummaryCard = ({
  name,
  children,
}: {
  name: keyof typeof modules;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  const { to, Icon } = modules[name];

  return (
    <section className="bg-card min-w-0 rounded-xl border p-5">
      <h2>
        <Link
          className="hover:text-primary mb-4 flex items-center gap-2 text-base font-semibold transition-colors"
          to={to}
        >
          <Icon className="text-muted-foreground size-4.5" />
          {t(`nav.${name}`)}
          <ArrowUpRight className="text-muted-foreground ml-auto size-4" />
        </Link>
      </h2>
      {children}
    </section>
  );
};

const FinanceCard = ({ finances }: { finances: FinanceOverview }) => {
  const { t } = useTranslation("today");
  const totals = useSummaryTotals();
  const format = useFormat();
  const { monthSoFar, today, receivables } = finances;
  const net = subtractTotals(monthSoFar.income, monthSoFar.expense);

  const year = useQuery(
    overviewQuery(filterOf({ range: LAST_12_MONTHS }, today))
  );

  const series = year.data?.cashflow;

  const chart =
    series?.find((entry) => entry.currency === format.currency) ?? series?.[0];

  return (
    <SummaryCard name="finances">
      <p className="text-muted-foreground text-xs">{t("net")}</p>
      <p className="mt-1 mb-4 text-2xl font-semibold tracking-tight wrap-anywhere tabular-nums">
        {net.length ? totals(net) : format.money(0, format.currency)}
      </p>
      {chart && chart.buckets.length > 0 && year.data && (
        <NetBars
          buckets={chart.buckets}
          currency={chart.currency}
          granularity={year.data.granularity}
          today={today}
        />
      )}
      <Link
        to="/finances/invoices"
        search={{ status: "unpaid" }}
        className="border-divider hover:text-primary mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm"
      >
        {t("unpaid")}
        <span className="font-semibold tabular-nums">
          {receivables.unpaid.length
            ? totals(receivables.unpaid)
            : format.money(0, format.currency)}
        </span>
      </Link>
    </SummaryCard>
  );
};

const TrainingWeek = ({ fitness }: { fitness: FitnessOverview }) => {
  const { t, i18n } = useTranslation("fitness");
  const { t: tt } = useTranslation("today");
  const from = startOfIsoWeek(fitness.today);
  const week = useQuery(calendarQuery(from, addDays(from, 6)));

  const weekday = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        weekday: "short",
        timeZone: "UTC",
      }),
    [i18n.language]
  );

  return (
    <SummaryCard name="fitness">
      <div className="text-muted-foreground flex flex-wrap justify-between gap-1 text-xs">
        <span>{t("overview.week")}</span>
        <span>
          {fitness.week.scheduled || fitness.week.done
            ? t("overview.weekValue", fitness.week)
            : tt("noSessions")}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, offset) => {
          const day = addDays(from, offset);

          const sessions =
            week.data?.entries.filter((entry) => entry.date === day) ?? [];

          const done = sessions.some((entry) => entry.status === "done");
          const planned = sessions.some((entry) => entry.status === "planned");
          const current = day === fitness.today;

          return (
            <Link
              key={day}
              to="/fitness"
              search={{ day }}
              aria-current={current ? "date" : undefined}
              className="hover:bg-accent flex min-w-0 flex-col items-center gap-1 rounded-lg py-1 text-xs"
            >
              <span className="text-muted-foreground">
                {weekday.format(new Date(day))}
              </span>
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full font-medium tabular-nums",
                  current && "bg-primary text-primary-foreground"
                )}
              >
                {Number(day.slice(-2))}
              </span>
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  planned && "border-primary border",
                  done && "bg-success"
                )}
              />
              <span className="sr-only">
                {sessions
                  .map((entry) => t(`status.${entry.status}`))
                  .join(", ")}
              </span>
            </Link>
          );
        })}
      </div>
    </SummaryCard>
  );
};

const GarageCard = ({ cars }: { cars: readonly CarListItem[] }) => {
  const { t } = useTranslation("garage");
  const { t: tt } = useTranslation("today");
  const format = useFormat();

  return (
    <SummaryCard name="garage">
      {cars.length === 0 && (
        <p className="text-muted-foreground text-sm">{tt("noCars")}</p>
      )}
      <ul className="divide-divider divide-y">
        {cars.map((car) => (
          <li key={car.id}>
            <Link
              className="hover:text-primary flex items-center gap-3 py-3 text-sm"
              params={{ carId: car.id }}
              to="/garage/cars/$carId"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{car.name}</p>
                {car.nextReminder && (
                  <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                    <StatusRing status={car.nextReminder.status} />
                    <span className="truncate">{car.nextReminder.title}</span>
                  </span>
                )}
              </div>
              <span className="text-subtle-foreground text-xs tabular-nums">
                {car.latestOdometerKm === null
                  ? t("cars.noOdometer")
                  : format.distance(car.latestOdometerKm)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SummaryCard>
  );
};

export const TodaySidebar = ({
  cars,
  finances,
  fitness,
}: {
  cars: readonly CarListItem[];
  finances: FinanceOverview;
  fitness?: FitnessOverview;
}) => (
  <aside className="grid min-w-0 gap-5">
    <FinanceCard finances={finances} />
    {fitness && <TrainingWeek fitness={fitness} />}
    <GarageCard cars={cars} />
  </aside>
);
