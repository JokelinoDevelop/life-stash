import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import type { BusinessProfile } from "../../../business-profile/business-profile.queries";
import {
  RendererUnavailableError,
  openPendingTab,
  useInvoicePdfRenderer,
} from "../../../invoice-pdf/use-invoice-pdf";
import type { InvoiceClientOption } from "./mapper";
import { previewPdfData } from "./preview-data";
import type { InvoiceFormValues } from "./schema";

/** Opens the invoice as typed so far as a PDF in a new tab (to check, share or print). */
export const usePreviewTab = (context: {
  clients: readonly InvoiceClientOption[];
  nextNumber: string | null;
  profile: BusinessProfile | null;
}) => {
  const { i18n, t } = useTranslation("finances");
  const render = useInvoicePdfRenderer();

  return async (values: InvoiceFormValues): Promise<void> => {
    const tab = openPendingTab();

    try {
      tab.showBlob(
        await render(
          previewPdfData(values, {
            client: context.clients.find((row) => row.id === values.clientId),
            fallbackLanguage: i18n.language === "mk" ? "mk" : "en",
            issuer: context.profile,
            number: context.nextNumber,
          })
        )
      );
    } catch (error) {
      tab.close();
      console.error("Invoice preview failed", error);

      if (!(error instanceof RendererUnavailableError)) {
        toast.error(t("invoices.editor.previewFailed"));
      }
    }
  };
};
