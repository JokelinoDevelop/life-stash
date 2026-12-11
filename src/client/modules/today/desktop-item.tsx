import { Link } from "@tanstack/react-router";
import {
  Bell,
  Check,
  FileText,
  IdCard,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { Money } from "@/components/app/money";
import { useFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FinanceDialogLink } from "@/modules/finances/dialogs/finance-dialog-link";
import type { CarListItem } from "@/modules/garage/cars/car-row";
import { describeDue } from "@/modules/garage/cars/describe-due";
import { EntryDialogLink } from "@/modules/garage/entry-dialogs/entry-dialog-link";
import { completionEntry } from "@/modules/garage/reminders/completion-entry";

import { daysUntil } from "./today-groups";
import type { Item } from "./today-view";

const icons = {
  invoice: { Icon: FileText, tone: "bg-primary/10 text-primary" },
  service: { Icon: Wrench, tone: "bg-tint-amber/10 text-tint-amber" },
  insurance: { Icon: ShieldCheck, tone: "bg-tint-teal/10 text-tint-teal" },
  registration: { Icon: IdCard, tone: "bg-tint-blue/10 text-tint-blue" },
  other: { Icon: Bell, tone: "bg-muted text-muted-foreground" },
};

const rowClass =
  "flex min-w-0 flex-1 items-center gap-3 pl-4 py-3 focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-inset 2xl:pl-5";

const useInvoiceDue = (
  invoice: Extract<Item, { kind: "invoice" }>["invoice"] | null,
  today: string
) => {
  const { t } = useTranslation("finances");

  if (!invoice) {
    return { label: "", overdue: false };
  }

  const days = daysUntil(invoice.dueDate, today);

  if (days < 0 || invoice.status === "overdue") {
    return {
      label: t("invoices.daysLate", {
        count: Math.max(invoice.daysOverdue, -days),
      }),
      overdue: true,
    };
  }

  return {
    label:
      days > 0 ? t("overview.dueIn", { count: days }) : t("overview.dueToday"),
    overdue: false,
  };
};

const actionClass =
  "flex size-8 shrink-0 items-center justify-center rounded-lg border bg-card text-muted-foreground opacity-0 transition hover:text-primary hover:border-primary/40 group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100";

const ItemAction = ({ item }: { item: Item }) => {
  const { t } = useTranslation();
  const { t: tf } = useTranslation("finances");

  if (item.kind === "invoice") {
    const label = tf("invoices.markPaid");

    return (
      <FinanceDialogLink
        className={actionClass}
        title={label}
        aria-label={label}
        entry={{ dialog: "mark-paid", id: item.invoice.id }}
      >
        <Check className="size-4" />
      </FinanceDialogLink>
    );
  }

  const label = t("actions.markDoneOf", { title: item.reminder.title });

  return (
    <EntryDialogLink
      className={actionClass}
      title={label}
      aria-label={label}
      entry={completionEntry(item.reminder.carId, item.reminder)}
    >
      <Check className="size-4" />
    </EntryDialogLink>
  );
};

export const DesktopItem = ({
  item,
  cars,
  today,
}: {
  item: Item;
  cars: readonly CarListItem[];
  today: string;
}) => {
  const { t } = useTranslation();
  const { t: tt } = useTranslation("today");
  const format = useFormat();
  const invoice = item.kind === "invoice" ? item.invoice : null;
  const reminder = item.kind === "reminder" ? item.reminder : null;
  const due = useInvoiceDue(invoice, today);

  const { Icon, tone } = icons[reminder?.kind ?? "invoice"];

  const overdue = reminder ? reminder.status === "overdue" : due.overdue;

  const label = reminder ? describeDue(reminder, format, t) : due.label;

  const meta = invoice
    ? tt("invoiceMeta", { number: invoice.number })
    : cars.find((car) => car.id === reminder?.carId)?.name;

  const contents = (
    <>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          tone
        )}
      >
        <Icon aria-hidden="true" className="size-4.5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium wrap-anywhere">
          {invoice?.clientName ?? reminder?.title}
        </span>
        <span className="text-muted-foreground truncate text-xs">{meta}</span>
      </span>
      <span className="flex max-w-1/2 flex-col items-end text-right text-sm tabular-nums">
        {invoice && (
          <span className="font-medium">
            <Money
              amountMinor={invoice.amountMinor}
              currency={invoice.currency}
              variant="ledger"
            />
          </span>
        )}
        <span
          className={cn(
            "text-muted-foreground text-xs text-balance",
            overdue && "text-destructive"
          )}
        >
          {label}
        </span>
      </span>
    </>
  );

  return (
    <li className="group/row hover:bg-background flex items-center gap-2 pr-3 transition-colors">
      {item.kind === "invoice" ? (
        <FinanceDialogLink
          className={rowClass}
          entry={{ dialog: "invoice", id: item.invoice.id }}
        >
          {contents}
        </FinanceDialogLink>
      ) : (
        <Link
          className={rowClass}
          to="/garage/cars/$carId"
          params={{ carId: item.reminder.carId }}
          search={{ tab: "reminders" }}
        >
          {contents}
        </Link>
      )}
      <ItemAction item={item} />
    </li>
  );
};
