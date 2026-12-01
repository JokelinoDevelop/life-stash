import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { nextInvoiceNumberQuery } from "../../invoices.queries";

const YEAR = /^\d{4}/u;

/** The year of a `YYYY-MM-DD` issue date (this year while it isn't one yet). */
const issueYearOf = (issueDate: string): number =>
  Number(YEAR.exec(issueDate)?.[0] ?? new Date().getFullYear());

/**
 * The number the invoice will get: the one it was issued with, else the next free one for
 * the issue date's year (numbers count per year, so it follows the date as it's edited).
 */
export const useSuggestedNumber = (
  issueDate: string,
  issuedNumber: string | undefined
) => {
  const next = useQuery({
    ...nextInvoiceNumberQuery(issueYearOf(issueDate)),
    placeholderData: keepPreviousData,
  });

  return {
    nextNumber: issuedNumber ?? next.data?.number ?? null,
    previousNumber: next.data?.previous ?? null,
  };
};
