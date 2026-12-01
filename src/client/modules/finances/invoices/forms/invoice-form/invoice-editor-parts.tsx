import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, UserRound } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useFormDialog } from "@/components/app/form-dialog-context";
import { useIsDesktop } from "@/components/app/responsive-dialog";
import { FormNotice, FormSection } from "@/components/form/dialog-form";
import { FormDisclosure } from "@/components/form/form-disclosure";
import { withForm } from "@/components/form/form-hook";
import { Button } from "@/components/ui/button";

import {
  InvoiceContent,
  InvoiceNotesSection,
} from "./invoice-content-sections";
import {
  InvoiceClientSection,
  InvoiceDatesSection,
} from "./invoice-form-sections";
import { INVOICE_FORM_TEMPLATE, NO_PERIOD } from "./mapper";
import type { InvoiceClientOption, InvoiceProjectOption } from "./mapper";
import type { InvoiceFormValues } from "./schema";

type Mode = InvoiceFormValues["mode"];

const itemised = (): Mode => "itemised";

const NO_CLIENTS: readonly InvoiceClientOption[] = [];
const NO_PROJECTS: readonly InvoiceProjectOption[] = [];
const NO_UNITS: readonly string[] = [];
const noNumber = (): string | null => null;
const noFiles = (): ReactNode => null;
const defaultTerms = (_clientId: string): number => 30;
const noUnits = (_clientId: string): readonly string[] => NO_UNITS;
const noSwitch = (_mode: Mode): void => undefined;

/** The editor's fields: client, dates, then lines (itemised) or amount + files (recorded). */
export const InvoiceEditorBody = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: {
    clients: NO_CLIENTS,
    defaultVatRateBp: 0,
    files: noFiles(),
    hasProfile: true,
    issued: false,
    mode: itemised(),
    nextNumber: noNumber(),
    onSwitchMode: noSwitch,
    previousNumber: noNumber(),
    projects: NO_PROJECTS,
    termsOf: defaultTerms,
    unitsFor: noUnits,
    vatRegistered: false,
  },
  render: function InvoiceEditorBodyRender(props) {
    const { form, mode } = props;
    const { t } = useTranslation("finances");
    const dialog = useFormDialog();
    const navigate = useNavigate();
    const isDesktop = useIsDesktop();

    // Open when the invoice already uses one of the tucked-away fields.
    const [moreOpen, setMoreOpen] = useState(
      () =>
        form.state.values.purchaseOrder !== "" ||
        form.state.values.projectId !== NO_PERIOD
    );

    return (
      <>
        {mode === "itemised" && !props.hasProfile && (
          <FormNotice icon={<UserRound />}>
            {t("invoices.editor.noProfile")}{" "}
            <Link
              className="text-primary underline"
              hash="your-details"
              onClick={(event) => {
                if (dialog === null) {
                  return;
                }

                // Leaving closes the editor: ask before dropping what was typed.
                event.preventDefault();
                dialog.requestLeave(() => {
                  void navigate({
                    hash: "your-details",
                    to: "/settings/finances",
                  });
                });
              }}
              to="/settings/finances"
            >
              {t("invoices.editor.addDetails")}
            </Link>
          </FormNotice>
        )}
        {/* Desktop: client, number and dates, then the lines. Phones: the
            client, then the lines; the rest (all defaulted) under More details. */}
        <InvoiceClientSection
          clients={props.clients}
          form={form}
          nextNumber={props.nextNumber}
          numbered={!props.issued}
          part={isDesktop ? "all" : "client"}
          previousNumber={props.previousNumber}
          projects={props.projects}
        />
        {isDesktop && (
          <InvoiceDatesSection form={form} termsOf={props.termsOf} />
        )}
        <InvoiceContent
          defaultVatRateBp={props.defaultVatRateBp}
          form={form}
          mode={mode}
          unitsFor={props.unitsFor}
          vatRegistered={props.vatRegistered}
        />
        {!isDesktop && (
          <FormSection>
            <FormDisclosure
              label={t("invoices.editor.moreDetails")}
              onOpenChange={setMoreOpen}
              open={moreOpen}
            >
              {null}
            </FormDisclosure>
          </FormSection>
        )}
        {!isDesktop && moreOpen && (
          <>
            <InvoiceClientSection
              clients={props.clients}
              form={form}
              nextNumber={props.nextNumber}
              numbered={!props.issued}
              part="details"
              previousNumber={props.previousNumber}
              projects={props.projects}
            />
            <InvoiceDatesSection form={form} termsOf={props.termsOf} />
          </>
        )}
        <InvoiceNotesSection form={form} />
        {mode === "recorded" && props.files !== null && (
          <FormSection
            description={t("invoices.files.hint")}
            title={t("invoices.files.title")}
          >
            {props.files}
          </FormSection>
        )}
        {!props.issued && (
          <FormSection>
            <Button
              className="self-start"
              onClick={() => {
                props.onSwitchMode(
                  mode === "itemised" ? "recorded" : "itemised"
                );
              }}
              size="compact"
              type="button"
              variant="link"
            >
              {mode === "itemised"
                ? t("invoices.editor.recordInstead")
                : t("invoices.editor.writeInstead")}
            </Button>
          </FormSection>
        )}
      </>
    );
  },
});

const noop = (): void => undefined;

const noPreview = async (): Promise<void> => {
  await Promise.resolve();
};

/** The footer's labels: issuing a draft, or saving an invoice that is already issued. */
const useSubmitLabels = (mode: Mode, issued: boolean) => {
  const { t } = useTranslation("finances");

  if (issued) {
    return {
      long:
        mode === "itemised"
          ? t("invoices.editor.saveDownload")
          : t("invoices.editor.saveChanges"),
      short: mode === "itemised" ? t("invoices.editor.saveShort") : undefined,
    };
  }

  return {
    long:
      mode === "itemised"
        ? t("invoices.editor.issueDownload")
        : t("invoices.form.saveIssue"),
    short: mode === "itemised" ? t("invoices.issue") : undefined,
  };
};

/**
 * Save draft · Issue & download ⌘↵ (Save & issue when recorded); phones get Preview.
 * An issued invoice has no draft to save: just Save.
 */
export const InvoiceEditorFooter = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: {
    footerStart: noFiles(),
    issued: false,
    mode: itemised(),
    onCancel: noop,
    onPreview: noPreview,
    onSaveDraft: noop,
  },
  render: function InvoiceEditorFooterRender({
    footerStart,
    form,
    issued,
    mode,
    onCancel,
    onPreview,
    onSaveDraft,
  }) {
    const { t } = useTranslation("finances");
    const labels = useSubmitLabels(mode, issued);

    return (
      <form.AppForm>
        <form.FormFooter
          onCancel={onCancel}
          secondary={
            issued ? undefined : (
              <Button
                onClick={onSaveDraft}
                size="compact"
                type="button"
                variant="outline"
              >
                {/* Phones: the short label, so Delete, Preview, Draft and Issue fit one row. */}
                <span className="sm:hidden">
                  {t("invoices.form.saveDraftShort")}
                </span>
                <span className="max-sm:hidden">
                  {t("invoices.form.saveDraft")}
                </span>
              </Button>
            )
          }
          start={
            <span className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              {footerStart}
              {mode === "itemised" && (
                <>
                  {/* Phones: just the eye. */}
                  <Button
                    aria-label={t("invoices.editor.preview")}
                    className="sm:hidden"
                    onClick={() => {
                      void onPreview();
                    }}
                    size="icon-compact"
                    type="button"
                    variant="ghost"
                  >
                    <Eye />
                  </Button>
                  <Button
                    className="max-sm:hidden lg:hidden"
                    onClick={() => {
                      void onPreview();
                    }}
                    size="compact"
                    type="button"
                    variant="ghost"
                  >
                    <Eye />
                    {t("invoices.editor.preview")}
                  </Button>
                </>
              )}
            </span>
          }
          submitLabel={labels.long}
          submitLabelShort={labels.short}
        />
      </form.AppForm>
    );
  },
});
