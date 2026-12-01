import type { Currency } from "@shared/domain/money";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Money } from "@/components/app/money";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useFormat } from "@/lib/format";

import { NetBars } from "./net-bars";
import type { OverviewSearch } from "./overview-search";
import type { FinanceOverview } from "./overview.queries";
import { usePeriodLabel } from "./period-labels";
import { usePeriodFigures } from "./use-period-figures";

/** Phone: the net card for the period with bars per month (5.1). Adding lives in the tab bar's +. */
export const OverviewMobileTop = ({
  overview,
  search,
}: {
  overview: FinanceOverview;
  search: OverviewSearch;
}) => {
  const { t } = useTranslation("finances");
  const format = useFormat();
  const periodLabel = usePeriodLabel();
  const { comparison, earned, net, spent } = usePeriodFigures(overview);
  const currency = net.primary?.currency ?? format.currency;

  // The bars never mix currencies: they show the headline's, or the one picked.
  const currencies = overview.cashflow.map((series) => series.currency);
  const [picked, setPicked] = useState<Currency | null>(null);
  const preferred = picked ?? currency;

  const barCurrency = currencies.includes(preferred)
    ? preferred
    : (currencies[0] ?? currency);

  const buckets =
    overview.cashflow.find((series) => series.currency === barCurrency)
      ?.buckets ?? [];

  return (
    <div className="flex flex-col gap-4 md:hidden">
      <section className="surface bg-card flex flex-col gap-1 rounded-lg border p-4">
        <div className="text-muted-foreground flex items-baseline justify-between gap-3 text-xs">
          <span className="truncate font-medium">
            {t("overview.netIn", { period: periodLabel(search) })}
          </span>
          <span className="truncate tabular-nums">{comparison}</span>
        </div>
        <span className="mt-0.5 text-4xl font-semibold tracking-tight">
          {net.primary === null ? (
            "—"
          ) : (
            <Money
              amountMinor={net.primary.amountMinor}
              currency={net.primary.currency}
            />
          )}
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {t("overview.in")}{" "}
          {earned.primary === null
            ? "—"
            : format.money(earned.primary.amountMinor, earned.primary.currency)}
          {"  ·  "}
          {t("overview.out")}{" "}
          {spent.primary === null
            ? "—"
            : format.money(spent.primary.amountMinor, spent.primary.currency)}
        </span>
        {currencies.length > 1 && (
          <ToggleGroup
            aria-label={t("overview.chartCurrency")}
            className="mt-2 self-start"
            onValueChange={([value]) => {
              const next = currencies.find((code) => code === value);

              if (next !== undefined) {
                setPicked(next);
              }
            }}
            size="segmented"
            spacing={0.5}
            value={[barCurrency]}
            variant="segmented"
          >
            {currencies.map((code) => (
              <ToggleGroupItem key={code} value={code}>
                {code}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
        {buckets.length > 0 && (
          <NetBars
            buckets={buckets}
            currency={barCurrency}
            granularity={overview.granularity}
            today={overview.today}
          />
        )}
      </section>
    </div>
  );
};
