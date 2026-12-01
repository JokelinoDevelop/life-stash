import { domainError } from "../../../core/errors";
import type { InvoiceInput } from "./invoice-types";
import type { InvoiceWithClient } from "./invoices.repository";

/** Fields that are yours alone: changing them is allowed on any issued invoice. */
const PRIVATE_FIELDS = new Set<string>(["notes"]);

/** True when the changes touch anything the client sees. */
const changesContent = (changes: Partial<InvoiceInput>): boolean =>
  Object.entries(changes).some(
    ([key, value]) => value !== undefined && !PRIVATE_FIELDS.has(key)
  );

/**
 * What an update may do to this invoice: edit a `draft`, edit a sent invoice in place
 * (`issued`), or only save its `notes`. Paid invoices are locked until marked unpaid, void
 * ones take notes only, and an issued invoice can't be issued again.
 */
export const editKind = (
  invoice: Pick<InvoiceWithClient, "status">,
  changes: Partial<InvoiceInput>,
  issuing: boolean
): "draft" | "issued" | "notes" => {
  if (invoice.status === "paid") {
    throw domainError("finances.invoice_already_paid");
  }

  if (invoice.status === "draft") {
    return "draft";
  }

  if (!issuing && !changesContent(changes)) {
    return "notes";
  }

  if (issuing || invoice.status === "void") {
    throw domainError("finances.invoice_issued");
  }

  return "issued";
};
