import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, ChevronRight, FileText, Users } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import {
  ListRow,
  ListRowText,
  ListSection,
} from "@/components/app/list-section";
import { todayIso } from "@/lib/partial-date";

import { invoicesQuery } from "./invoices/invoices.queries";

const BrowseRow = ({
  badge,
  description,
  icon,
  label,
  to,
}: {
  badge?: number;
  description: string;
  icon: ReactNode;
  label: string;
  to: "/finances/transactions" | "/finances/invoices" | "/finances/clients";
}) => (
  <ListRow render={<Link to={to} />}>
    <span
      aria-hidden="true"
      className="bg-muted text-subtle-foreground flex size-8 shrink-0 items-center justify-center rounded-md border [&_svg]:size-4"
    >
      {icon}
    </span>
    <ListRowText meta={description} title={label} />
    {badge !== undefined && badge > 0 && (
      <span className="text-destructive text-sm font-medium tabular-nums">
        {badge}
      </span>
    )}
    <ChevronRight
      aria-hidden="true"
      className="text-muted-foreground/60 size-4 shrink-0"
    />
  </ListRow>
);

/** Phones only: Transactions, Invoices (with the overdue count) and Clients (the sidebar links them on desktop). */
export const FinanceBrowseLinks = () => {
  const { t } = useTranslation("finances");
  const year = Number(todayIso().slice(0, 4));
  const unpaid = useQuery(invoicesQuery({ status: "unpaid", year }));

  return (
    <div className="md:hidden" data-bleed="">
      <ListSection title={t("overview.browse")}>
        <BrowseRow
          description={t("overview.browseTransactions")}
          icon={<ArrowLeftRight />}
          label={t("nav.transactions")}
          to="/finances/transactions"
        />
        <BrowseRow
          badge={unpaid.data?.stats.overdueCount}
          description={t("overview.browseInvoices")}
          icon={<FileText />}
          label={t("nav.invoices")}
          to="/finances/invoices"
        />
        <BrowseRow
          description={t("overview.browseClients")}
          icon={<Users />}
          label={t("nav.clients")}
          to="/finances/clients"
        />
      </ListSection>
    </div>
  );
};
