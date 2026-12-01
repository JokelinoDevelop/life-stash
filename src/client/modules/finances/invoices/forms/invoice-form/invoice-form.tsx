import { useSelector } from "@tanstack/react-form";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useIsDesktop } from "@/components/app/responsive-dialog";
import { DialogForm } from "@/components/form/dialog-form";

import type { BusinessProfile } from "../../../business-profile/business-profile.queries";
import { invoiceUnitPicks } from "../../../invoice-pdf/invoice-pdf-labels";
import { InvoiceEditorBody, InvoiceEditorFooter } from "./invoice-editor-parts";
import { InvoicePhonePreview } from "./invoice-phone-preview";
import { usePreviewFits } from "./invoice-preview";
import { PreviewPane } from "./invoice-preview-pane";
import { newInvoiceLine } from "./mapper";
import type { InvoiceClientOption, InvoiceProjectOption } from "./mapper";
import type { InvoiceFormValues } from "./schema";
import { useInvoiceForm } from "./use-invoice-form";
import { usePreviewTab } from "./use-preview-tab";
import { useSuggestedNumber } from "./use-suggested-number";

export type InvoiceMode = InvoiceFormValues["mode"];

export interface InvoiceFormProps {
  defaultValues: InvoiceFormValues;
  clients: readonly InvoiceClientOption[];
  /** Projects of every client; the form offers the chosen client's active ones. */
  projects: readonly InvoiceProjectOption[];
  defaultTermsDays: number;
  /** Your details (null until filled in); itemised invoices print them. */
  profile: BusinessProfile | null;
  /** The Files section of a recorded invoice (saved list, or files waiting to upload). */
  files?: ReactNode;
  footerStart?: ReactNode;
  /** Editing an invoice that is already issued: its number, which it keeps. */
  issuedNumber?: string;
  onCancel: () => void;
  /** Throws the API error on failure; field errors land on their input. */
  onSubmit: (values: InvoiceFormValues, issue: boolean) => Promise<void>;
  /** The dialog widens for the preview while itemised. */
  onModeChange?: (mode: InvoiceMode) => void;
}

/** The language a client's invoices are written in (the app's, until one is picked). */
const languageOf = (
  clients: readonly InvoiceClientOption[],
  clientId: string,
  i18n: { language: string }
) =>
  clients.find((row) => row.id === clientId)?.invoiceLanguage ??
  (i18n.language === "mk" ? "mk" : "en");

/** A client's payment terms in days (the default until one is picked). */
const termsFor =
  (clients: readonly InvoiceClientOption[], fallback: number) =>
  (clientId: string): number =>
    clients.find((client) => client.id === clientId)?.paymentTermsDays ??
    fallback;

/**
 * New / edit draft invoice (3.3). Itemised: client, dates, lines and a live A4 preview;
 * Save draft or Issue & download (⌘↵). "Record an invoice made elsewhere" switches to the
 * amount + files flow. The preview is drawn beside the form only when it fits; phones show
 * it in a sheet instead, and widths in between open it in a new tab.
 */
export const InvoiceForm = ({
  clients,
  defaultTermsDays,
  defaultValues,
  files,
  footerStart,
  issuedNumber,
  onCancel,
  onModeChange,
  onSubmit,
  profile,
  projects,
}: InvoiceFormProps) => {
  const { i18n } = useTranslation("finances");
  const previewFits = usePreviewFits();
  const isDesktop = useIsDesktop();
  const [previewOpen, setPreviewOpen] = useState(false);
  const vatRegistered = profile?.vatRegistered === true;
  const defaultVatRateBp = vatRegistered ? (profile?.defaultVatRateBp ?? 0) : 0;

  const termsOf = termsFor(clients, defaultTermsDays);

  const { form, submit } = useInvoiceForm(defaultValues, onSubmit);

  const { nextNumber, previousNumber } = useSuggestedNumber(
    useSelector(form.store, (state) => state.values.issueDate),
    issuedNumber
  );

  const switchMode = (mode: InvoiceMode) => {
    form.setFieldValue("mode", mode);

    if (mode === "itemised" && form.getFieldValue("lines").length === 0) {
      form.setFieldValue("lines", [newInvoiceLine(defaultVatRateBp)]);
    }

    onModeChange?.(mode);
  };

  const openPreviewTab = usePreviewTab({ clients, nextNumber, profile });

  const preview = async () => {
    if (isDesktop) {
      await openPreviewTab(form.state.values);
    } else {
      setPreviewOpen(true);
    }
  };

  return (
    <form.Subscribe selector={(state) => state.values.mode}>
      {(mode) => (
        <>
          <DialogForm
            aside={
              mode === "itemised" && previewFits ? (
                <form.Subscribe selector={(state) => state.values}>
                  {(values) => (
                    <PreviewPane
                      clients={clients}
                      nextNumber={nextNumber}
                      profile={profile}
                      values={values}
                    />
                  )}
                </form.Subscribe>
              ) : undefined
            }
            footer={
              <InvoiceEditorFooter
                footerStart={footerStart}
                form={form}
                issued={issuedNumber !== undefined}
                mode={mode}
                onCancel={onCancel}
                onPreview={preview}
                onSaveDraft={() => {
                  submit(false);
                }}
                vatRegistered={vatRegistered}
              />
            }
            onSubmit={() => {
              submit(true);
            }}
          >
            <InvoiceEditorBody
              clients={clients}
              defaultVatRateBp={defaultVatRateBp}
              files={files ?? null}
              form={form}
              hasProfile={profile !== null}
              issued={issuedNumber !== undefined}
              mode={mode}
              nextNumber={nextNumber}
              onSwitchMode={switchMode}
              previousNumber={previousNumber}
              projects={projects}
              termsOf={termsOf}
              unitsFor={(clientId) =>
                invoiceUnitPicks(i18n, languageOf(clients, clientId, i18n))
              }
              vatRegistered={vatRegistered}
            />
          </DialogForm>
          {!isDesktop && mode === "itemised" && (
            <InvoicePhonePreview
              clients={clients}
              form={form}
              issued={issuedNumber !== undefined}
              nextNumber={nextNumber}
              onOpenChange={setPreviewOpen}
              onOpenPdf={() => {
                void openPreviewTab(form.state.values);
              }}
              onSubmit={() => {
                setPreviewOpen(false);
                submit(true);
              }}
              open={previewOpen}
              profile={profile}
            />
          )}
        </>
      )}
    </form.Subscribe>
  );
};
