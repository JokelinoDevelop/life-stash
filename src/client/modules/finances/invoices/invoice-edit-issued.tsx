import { useTranslation } from "react-i18next";

import { useConfirm } from "@/components/app/confirm/confirm-context";
import { FormSkeleton } from "@/components/app/states";
import { formFieldOfError } from "@/lib/server-errors";
import { useConfig } from "@/lib/session";

import { FileList } from "../attachments/file-list";
import { InvoiceForm } from "./forms/invoice-form/invoice-form";
import {
  INVOICE_SERVER_FIELDS,
  invoiceFormToUpdateRequest,
  invoiceToFormValues,
} from "./forms/invoice-form/mapper";
import { useEditorContext } from "./invoice-dialog-data";
import { useStoreInvoicePdf } from "./invoice-document";
import { useUpdateInvoice } from "./invoices.mutations";
import type { InvoiceDetail } from "./invoices.queries";

const isFieldError = (error: Error) =>
  formFieldOfError(error, INVOICE_SERVER_FIELDS) !== null;

/**
 * Edits an invoice that is already sent (not paid or void): same editor as a draft, but it
 * keeps its number, and saving an itemised one draws the PDF again in place of the stored
 * file and downloads it, to send on. Saving closes the dialog, like every other form.
 */
export const EditIssued = ({
  invoice,
  number,
  onCancel,
  onClose,
}: {
  invoice: InvoiceDetail;
  number: string;
  /** Back to the invoice without saving. */
  onCancel: () => void;
  onClose: () => Promise<void>;
}) => {
  const { t } = useTranslation("finances");
  const confirm = useConfirm();
  const photos = useConfig().data?.photosEnabled === true;
  const context = useEditorContext(invoice.clientId);
  const update = useUpdateInvoice(isFieldError);
  const storePdf = useStoreInvoicePdf();

  if (context.isPending) {
    return <FormSkeleton fields={6} />;
  }

  return (
    <InvoiceForm
      clients={context.clients}
      defaultTermsDays={context.terms}
      defaultValues={invoiceToFormValues(invoice)}
      files={
        photos ? (
          <FileList
            owner={{ ownerId: invoice.id, ownerType: "finance_invoice" }}
          />
        ) : undefined
      }
      issuedNumber={number}
      onCancel={onCancel}
      onSubmit={async (values) => {
        const ok = await confirm({
          confirmLabel: t("invoices.editor.saveChanges"),
          description: t(
            values.mode === "itemised"
              ? "invoices.editIssuedDescription"
              : "invoices.editRecordedDescription"
          ),
          title: t("invoices.editIssuedTitle", { number }),
        });

        if (!ok) {
          return;
        }

        await update.mutateAsync({
          id: invoice.id,
          json: invoiceFormToUpdateRequest(values, false),
        });

        if (values.mode === "itemised") {
          await storePdf(
            { id: invoice.id, number },
            { download: true, replace: true }
          );
        }

        await onClose();
      }}
      profile={context.profile}
      projects={context.projects}
    />
  );
};
