import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, FileText, Users } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FitText } from "@/components/app/fit-text";
import { todayIso } from "@/lib/partial-date";

import { invoicesQuery } from "./invoices/invoices.queries";

/** One of the module's pages as a tile: icon, name and (Invoices) the overdue count. */
const BrowseTile = ({
  badge,
  icon,
  label,
  to,
}: {
  badge?: number;
  icon: ReactNode;
  label: string;
  to: "/finances/transactions" | "/finances/invoices" | "/finances/clients";
}) => (
  <Link
    className="surface bg-card active:bg-accent relative flex min-h-16 flex-col items-start justify-between gap-2 rounded-lg border px-2.5 py-3 text-sm font-medium transition-colors"
    to={to}
  >
    <span
      aria-hidden="true"
      className="text-subtle-foreground flex [&_svg]:size-5"
    >
      {icon}
    </span>
    <FitText className="w-full">{label}</FitText>
    {badge !== undefined && badge > 0 && (
      <span className="bg-destructive absolute top-2.5 right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold text-white tabular-nums">
        {badge}
      </span>
    )}
  </Link>
);

/**
 * Phones only: Transactions, Invoices (with the overdue count) and Clients as
 * three tiles right under the hero, so the module's pages are one tap away
 * (the sidebar links them on desktop).
 */
export const FinanceBrowseLinks = () => {
  const { t } = useTranslation("finances");
  const year = Number(todayIso().slice(0, 4));
  const unpaid = useQuery(invoicesQuery({ status: "unpaid", year }));

  return (
    <nav
      aria-label={t("overview.browse")}
      className="grid grid-cols-3 gap-2 md:hidden"
    >
      <BrowseTile
        icon={<ArrowLeftRight />}
        label={t("nav.transactions")}
        to="/finances/transactions"
      />
      <BrowseTile
        badge={unpaid.data?.stats.overdueCount}
        icon={<FileText />}
        label={t("nav.invoices")}
        to="/finances/invoices"
      />
      <BrowseTile
        icon={<Users />}
        label={t("nav.clients")}
        to="/finances/clients"
      />
    </nav>
  );
};
