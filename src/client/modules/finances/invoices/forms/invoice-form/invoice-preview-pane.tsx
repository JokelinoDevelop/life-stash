import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { BusinessProfile } from "../../../business-profile/business-profile.queries";
import { InvoicePreview } from "./invoice-preview";
import type { InvoiceClientOption } from "./mapper";
import { previewPdfData } from "./preview-data";
import type { InvoiceFormValues } from "./schema";

/** The preview's data, kept stable until the content changes (see `InvoicePreview`). */
export const PreviewPane = ({
  clients,
  nextNumber,
  profile,
  values,
  zoomable = false,
}: {
  clients: readonly InvoiceClientOption[];
  nextNumber: string | null;
  profile: BusinessProfile | null;
  values: InvoiceFormValues;
  zoomable?: boolean;
}) => {
  const { i18n } = useTranslation();
  const client = clients.find((row) => row.id === values.clientId);
  const fallback = i18n.language === "mk" ? "mk" : "en";

  const data = useMemo(
    () =>
      previewPdfData(values, {
        client,
        fallbackLanguage: fallback,
        issuer: profile,
        number: nextNumber,
      }),
    [values, client, fallback, profile, nextNumber]
  );

  return <InvoicePreview data={data} zoomable={zoomable} />;
};
