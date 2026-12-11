import { useQuery } from "@tanstack/react-query";

import { overviewQuery } from "@/modules/finances/overview/overview.queries";
import { fitnessOverviewQuery } from "@/modules/fitness/fitness.queries";
import { plannedToday } from "@/modules/fitness/overview/planned-today";
import { householdOverviewQuery } from "@/modules/garage/household/household.queries";

/**
 * Things that need action now: overdue or due-soon reminders, late invoices, income to
 * confirm, and trainings still to do today.
 */
export interface TodayCount {
  count: number;
  overdue: boolean;
}

export const useTodayCount = (): TodayCount => {
  const household = useQuery(householdOverviewQuery);
  const finances = useQuery(overviewQuery());
  const fitness = useQuery(fitnessOverviewQuery);
  const reminders = household.data?.reminders ?? [];
  const waiting = finances.data?.waiting ?? [];

  const dueReminders = reminders.filter(
    (reminder) => reminder.status !== "upcoming"
  ).length;

  const lateInvoices = waiting.filter(
    (invoice) => invoice.status === "overdue"
  ).length;

  return {
    count:
      dueReminders +
      lateInvoices +
      (finances.data?.toConfirm.length ?? 0) +
      plannedToday(fitness.data),
    overdue:
      lateInvoices > 0 ||
      reminders.some((reminder) => reminder.status === "overdue"),
  };
};
