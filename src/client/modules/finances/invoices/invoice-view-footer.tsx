import { Ban, Copy, Download, Pencil, RefreshCw, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useIsDesktop } from "@/components/app/responsive-dialog";

import { useFinanceDialog } from "../dialogs/use-finance-dialog";
import { useDownloadInvoicePdf } from "./invoice-document";
import { DesktopFooter, PhoneFooter } from "./invoice-footer-parts";
import type { FooterAction } from "./invoice-footer-parts";
import type { InvoiceDetail } from "./invoices.queries";
import { useInvoiceActions } from "./use-invoice-actions";

type PlacedAction = FooterAction & { show: boolean; place: "start" | "end" };

/** The shown actions, split by where the desktop footer puts them. */
const byPlace = (actions: PlacedAction[]) => {
  const start: FooterAction[] = [];
  const end: FooterAction[] = [];

  for (const action of actions) {
    if (action.show) {
      (action.place === "start" ? start : end).push(action);
    }
  }

  return { end, start };
};

/**
 * Footer actions by status: edit / void / mark paid (sent), mark unpaid (paid), un-void
 * (void), duplicate (all); itemised: download and regenerate the PDF.
 */
export const ViewFooter = ({
  invoice,
  onClose,
  onEdit,
}: {
  invoice: InvoiceDetail;
  onClose: () => Promise<void>;
  /** Opens the editor for a sent invoice; absent when it can't be edited. */
  onEdit?: () => void;
}) => {
  const { t } = useTranslation("finances");
  const { t: tc } = useTranslation();
  const dialog = useFinanceDialog();
  const actions = useInvoiceActions();
  const download = useDownloadInvoicePdf();
  const isDesktop = useIsDesktop();
  const unpaid = invoice.status === "sent" || invoice.status === "overdue";

  const duplicate: FooterAction = {
    icon: <Copy />,
    id: "duplicate",
    label: t("invoices.duplicate"),
    onSelect: () => {
      void dialog.open({ dialog: "invoice", duplicate: invoice.id });
    },
  };

  const markPaid: FooterAction = {
    id: "paid",
    label: t("invoices.markPaid"),
    onSelect: () => {
      void dialog.open({ dialog: "mark-paid", id: invoice.id });
    },
  };

  // `start`: quiet buttons on the left on desktop; `end`: beside Duplicate.
  const extras: (FooterAction & { show: boolean; place: "start" | "end" })[] = [
    {
      icon: <Pencil />,
      id: "edit",
      label: tc("actions.edit"),
      onSelect: () => {
        onEdit?.();
      },
      place: "start",
      show: onEdit !== undefined,
    },
    {
      destructive: true,
      icon: <Ban />,
      id: "void",
      label: t("invoices.void"),
      onSelect: () => {
        void (async () => {
          if (await actions.markVoid(invoice)) {
            await onClose();
          }
        })();
      },
      place: "start",
      show: unpaid,
    },
    {
      icon: <Undo2 />,
      id: "unvoid",
      label: t("invoices.unvoid"),
      onSelect: () => {
        void actions.unvoid(invoice);
      },
      place: "start",
      show: invoice.status === "void",
    },
    {
      icon: <RefreshCw />,
      id: "regenerate",
      label: t("invoices.regeneratePdf"),
      onSelect: () => {
        void actions.regeneratePdf(invoice);
      },
      place: "start",
      show: actions.canRegeneratePdf(invoice),
    },
    {
      icon: <Download />,
      id: "download",
      label: t("invoices.downloadPdf"),
      onSelect: () => {
        void download(invoice);
      },
      place: "end",
      show: invoice.itemised,
    },
    {
      icon: <Undo2 />,
      id: "unpaid",
      label: t("invoices.unpaidConfirm"),
      onSelect: () => {
        void actions.markUnpaid(invoice);
      },
      place: "end",
      show: invoice.status === "paid",
    },
  ];

  const { end, start } = byPlace(extras);

  if (!isDesktop) {
    return (
      <PhoneFooter
        primary={unpaid ? markPaid : duplicate}
        secondary={unpaid ? [...start, ...end, duplicate] : [...start, ...end]}
      />
    );
  }

  return (
    <DesktopFooter
      end={end}
      primary={unpaid ? [duplicate, markPaid] : [duplicate]}
      start={start}
    />
  );
};
