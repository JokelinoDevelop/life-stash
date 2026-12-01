import { withForm } from "@/components/form/form-hook";

import type { BusinessProfile } from "../../../business-profile/business-profile.queries";
import { useSubmitLabels } from "./invoice-editor-parts";
import { PreviewPane } from "./invoice-preview-pane";
import { InvoicePreviewSheet } from "./invoice-preview-sheet";
import { INVOICE_FORM_TEMPLATE } from "./mapper";
import type { InvoiceClientOption } from "./mapper";

const NO_CLIENTS: readonly InvoiceClientOption[] = [];
const noNumber = (): string | null => null;
const noProfile = (): BusinessProfile | null => null;
const noop = (): void => undefined;
const noToggle = (_open: boolean): void => undefined;

/**
 * Phones: the preview in a sheet over the editor, drawn only while it is open, with the
 * editor's own submit (Issue & download / Save & download).
 */
export const InvoicePhonePreview = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: {
    clients: NO_CLIENTS,
    issued: false,
    nextNumber: noNumber(),
    onOpenChange: noToggle,
    onOpenPdf: noop,
    onSubmit: noop,
    open: false,
    profile: noProfile(),
  },
  render: function InvoicePhonePreviewRender({
    clients,
    form,
    issued,
    nextNumber,
    onOpenChange,
    onOpenPdf,
    onSubmit,
    open,
    profile,
  }) {
    const labels = useSubmitLabels("itemised", issued);

    return (
      <InvoicePreviewSheet
        onOpenChange={onOpenChange}
        onOpenPdf={onOpenPdf}
        onSubmit={onSubmit}
        open={open}
        submitLabel={labels.long}
      >
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <PreviewPane
              clients={clients}
              nextNumber={nextNumber}
              profile={profile}
              values={values}
              zoomable
            />
          )}
        </form.Subscribe>
      </InvoicePreviewSheet>
    );
  },
});
