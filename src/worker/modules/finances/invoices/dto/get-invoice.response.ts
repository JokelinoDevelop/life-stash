import type { InvoiceStatus } from "@shared/domain/finances/invoices";
import type { Currency } from "@shared/domain/money";

import type { InvoiceDetail } from "../invoices.service";

export interface GetInvoiceResponse {
  invoice: {
    id: string;
    /** Null while a draft. */
    number: string | null;
    clientId: string;
    clientName: string;
    projectId: string | null;
    projectName: string | null;
    issueDate: string;
    dueDate: string;
    periodStart: string | null;
    periodEnd: string | null;
    purchaseOrder: string | null;
    shippingMinor: number;
    showPayment: boolean;
    description: string | null;
    amountMinor: number;
    currency: Currency;
    notes: string | null;
    status: InvoiceStatus;
    daysOverdue: number;
    sentAt: string | null;
    issuedAt: string | null;
    /** When it was last changed after being issued. */
    editedAt: string | null;
    voidedAt: string | null;
    paidAt: string | null;
    createdAt: string;
    attachments: number;
    firstAttachedAt: string | null;
    itemised: boolean;
    lines: {
      id: string;
      description: string;
      quantityMilli: number;
      unit: string | null;
      unitPriceMinor: number;
      vatRateBp: number;
      amountMinor: number;
      vatMinor: number;
    }[];
    /** The income entry "mark paid" booked. */
    transaction: {
      id: string;
      date: string;
      amountMinor: number;
      currency: Currency;
    } | null;
  };
}

export const toGetInvoiceResponse = (
  detail: InvoiceDetail
): GetInvoiceResponse => ({
  invoice: {
    amountMinor: detail.amountMinor,
    attachments: detail.attachments,
    clientId: detail.clientId,
    clientName: detail.clientName,
    createdAt: detail.createdAt,
    currency: detail.currency,
    daysOverdue: detail.daysOverdue,
    description: detail.description,
    dueDate: detail.dueDate,
    editedAt: detail.editedAt,
    firstAttachedAt: detail.firstAttachedAt,
    id: detail.id,
    issueDate: detail.issueDate,
    issuedAt: detail.issuedAt,
    itemised: detail.itemised,
    lines: detail.lines.map((line) => ({
      amountMinor: line.amountMinor,
      description: line.description,
      id: line.id,
      quantityMilli: line.quantityMilli,
      unit: line.unit,
      unitPriceMinor: line.unitPriceMinor,
      vatMinor: line.vatMinor,
      vatRateBp: line.vatRateBp,
    })),
    notes: detail.notes,
    number: detail.number,
    paidAt: detail.paidAt,
    periodEnd: detail.periodEnd,
    periodStart: detail.periodStart,
    projectId: detail.projectId,
    projectName: detail.projectName,
    purchaseOrder: detail.purchaseOrder,
    sentAt: detail.sentAt,
    shippingMinor: detail.shippingMinor,
    showPayment: detail.showPayment,
    status: detail.displayStatus,
    voidedAt: detail.voidedAt,
    transaction:
      detail.transaction === null
        ? null
        : {
            amountMinor: detail.transaction.amountMinor,
            currency: detail.transaction.currency,
            date: detail.transaction.date,
            id: detail.transaction.id,
          },
  },
});
