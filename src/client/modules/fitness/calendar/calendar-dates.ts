import { addDays, parseIsoDate } from "@shared/domain/dates";
import { startOfIsoWeek } from "@shared/domain/fitness/schedule";
import { format } from "date-fns";
import { enGB, mk } from "date-fns/locale";

export const calendarLocale = (language: string) =>
  language === "mk" ? mk : enGB;

const pad = (value: number) => String(value).padStart(2, "0");

/** A calendar `Date` (local midnight) as `YYYY-MM-DD`. */
export const isoOfLocal = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** `YYYY-MM-DD` as a local-midnight `Date` for the day picker. */
export const localOfIso = (iso: string): Date => {
  const { year, month, day } = parseIsoDate(iso);

  return new Date(year, month - 1, day);
};

export const calendarDayLabel = (
  iso: string,
  language: string,
  withWeekday = true
): string =>
  format(localOfIso(iso), withWeekday ? "EEE d MMM" : "d MMM", {
    locale: calendarLocale(language),
  });

/** The month grid always shows six weeks from the Monday on or before the 1st. */
const GRID_DAYS = 42;

/** The dates the calendar shows for a month (`YYYY-MM`). */
export const calendarRange = (month: string) => {
  const from = startOfIsoWeek(`${month}-01`);

  return { from, to: addDays(from, GRID_DAYS - 1) };
};

/** How many week rows the month grid shows (5 or 6; 4 for a February starting on a Monday). */
export const calendarWeeks = (month: string): 4 | 5 | 6 => {
  const first = localOfIso(`${month}-01`);
  const leading = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();

  const weeks = Math.ceil((leading + days) / 7);

  if (weeks <= 4) {
    return 4;
  }

  return weeks === 5 ? 5 : 6;
};
