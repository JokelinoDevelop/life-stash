import { NO_RATES } from "@shared/domain/exchange";
import type { MoneyTotal } from "@shared/domain/money";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Money } from "@/components/app/money";
import { useFormat } from "@/lib/format";
import { cn } from "@/lib/utils";

import { headline } from "../overview/money-split";
import { financeSettingsQuery } from "../settings/finance-settings.queries";
import type { MonthSummary } from "./group-by-month";
import { netByCurrency } from "./group-by-month";

const monthFormats = new Map<string, Intl.DateTimeFormat>();

/** "November 2026" in the user's language. */
export const useMonthLabel = () => {
  const { i18n } = useTranslation();
  const locale = i18n.language === "mk" ? "mk-MK" : "en-GB";

  return (month: string, withYear = true): string => {
    const key = `${locale}:${withYear}`;
    let format = monthFormats.get(key);

    if (format === undefined) {
      format = new Intl.DateTimeFormat(
        locale,
        withYear
          ? { month: "long", timeZone: "UTC", year: "numeric" }
          : { month: "long", timeZone: "UTC" }
      );
      monthFormats.set(key, format);
    }

    const label = format.format(new Date(`${month}-01T00:00:00Z`));

    return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
  };
};

/** Amounts per currency with " · " between them. */
const Totals = ({
  sign,
  totals,
}: {
  sign: "+" | "−" | "±";
  totals: readonly MoneyTotal[];
}) => {
  if (totals.length === 0) {
    return <span>—</span>;
  }

  return (
    <span>
      {totals.map((total, index) => {
        let prefix: string = sign;

        if (sign === "±") {
          prefix = total.amountMinor < 0 ? "−" : "+";
        }

        return (
          <span
            className={cn(
              sign === "±" &&
                (total.amountMinor < 0 ? "text-destructive" : "text-foreground")
            )}
            key={total.currency}
          >
            {index > 0 && <span> · </span>}
            <Money
              amountMinor={total.amountMinor}
              currency={total.currency}
              sign={prefix === "+" ? "+" : "−"}
            />
          </span>
        );
      })}
    </span>
  );
};

/**
 * Phones: one figure for the month, the net in the main currency ("≈" when
 * other currencies were converted). Without every rate, the per-currency nets.
 */
const PhoneNet = ({ net }: { net: readonly MoneyTotal[] }) => {
  const format = useFormat();
  const rates = useQuery(financeSettingsQuery).data?.exchangeRates ?? NO_RATES;
  const figure = net.length > 1 ? headline(net, format.currency, rates) : null;

  if (figure?.converted !== true || figure.primary === null) {
    return <Totals sign="±" totals={net} />;
  }

  const { amountMinor, currency } = figure.primary;

  return (
    <span className={cn(amountMinor < 0 && "text-destructive")}>
      ≈{" "}
      <Money
        amountMinor={amountMinor}
        currency={currency}
        sign={amountMinor < 0 ? "−" : "+"}
      />
    </span>
  );
};

/** A month heading: name and count; desktop adds money in, out and net for the whole month. */
export const MonthBand = ({
  month,
  summary,
}: {
  month: string;
  summary: MonthSummary | undefined;
}) => {
  const { t } = useTranslation("finances");
  const label = useMonthLabel();
  const net = summary === undefined ? [] : netByCurrency(summary);

  return (
    <div className="md:bg-background md:border-divider flex items-baseline gap-x-3 gap-y-0.5 px-0.5 pb-2 text-sm max-md:flex-wrap md:h-8 md:items-center md:border-b md:px-5 md:pb-0 md:text-xs">
      <h2 className="text-subtle-foreground shrink-0 font-semibold whitespace-nowrap md:font-medium">
        {label(month)}
      </h2>
      {summary !== undefined && (
        <>
          <span className="text-muted-foreground hidden tabular-nums md:inline">
            {summary.entries}
          </span>
          <span className="flex-1" />
          <span className="text-muted-foreground hidden tabular-nums md:inline">
            {t("transactions.in")}{" "}
            <span className="text-success-foreground font-medium">
              <Totals sign="+" totals={summary.income} />
            </span>
          </span>
          <span className="text-muted-foreground hidden tabular-nums md:inline">
            {t("transactions.out")}{" "}
            <span className="text-foreground font-medium">
              <Totals sign="−" totals={summary.expense} />
            </span>
          </span>
          <span className="text-muted-foreground hidden text-right tabular-nums md:inline md:min-w-24">
            {t("transactions.net")}{" "}
            <span className="font-semibold">
              <Totals sign="±" totals={net} />
            </span>
          </span>
          {/* Phones: just the month's net, one figure (in and out are in the rows). */}
          <span className="text-muted-foreground flex items-baseline gap-1 text-xs tabular-nums md:hidden">
            {t("transactions.net")}{" "}
            <span className="text-sm font-semibold">
              <PhoneNet net={net} />
            </span>
          </span>
        </>
      )}
    </div>
  );
};
