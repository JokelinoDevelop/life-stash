import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { FormSection } from "@/components/form/dialog-form";
import { withForm } from "@/components/form/form-hook";
import { useFormat } from "@/lib/format";
import { cn } from "@/lib/utils";

import { detailsHaveErrors } from "./details-fields";
import { InvoiceDatesSection } from "./invoice-dates-section";
import { InvoiceClientSection } from "./invoice-form-sections";
import { InvoiceMoneyFields } from "./invoice-lines-editor";
import {
  INVOICE_FORM_TEMPLATE,
  NO_PERIOD,
  formLineTotals,
  parseShipping,
} from "./mapper";
import type { InvoiceClientOption, InvoiceProjectOption } from "./mapper";
import type { InvoiceFormValues } from "./schema";

type Mode = InvoiceFormValues["mode"];

const noNumber = (): string | null => null;
const noToggle = (_open: boolean): void => undefined;

/**
 * Phones: the row that opens the defaulted fields (number, dates, purchase order, currency).
 * It shows what they are set to, so most invoices never need it opened.
 */
const InvoiceDetailsToggle = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: { nextNumber: noNumber(), onOpenChange: noToggle, open: false },
  render: function InvoiceDetailsToggleRender({
    form,
    nextNumber,
    onOpenChange,
    open,
  }) {
    const { t } = useTranslation("finances");
    const format = useFormat();

    return (
      <form.Subscribe
        selector={(state) => ({
          dueDate: state.values.dueDate,
          issueDate: state.values.issueDate,
          number: state.values.number.trim(),
        })}
      >
        {({ dueDate, issueDate, number }) => (
          <button
            aria-expanded={open}
            className="active:bg-accent flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left"
            onClick={() => {
              onOpenChange(!open);
            }}
            type="button"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">
                {t("invoices.editor.details")}
              </span>
              <span className="text-muted-foreground truncate text-xs tabular-nums">
                {[
                  number === "" ? nextNumber : number,
                  format.date(issueDate),
                  t("invoices.editor.dueOn", { date: format.date(dueDate) }),
                ]
                  .filter((part) => part !== null)
                  .join(" · ")}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "text-muted-foreground size-4 shrink-0 transition-transform",
                open && "rotate-180"
              )}
            />
          </button>
        )}
      </form.Subscribe>
    );
  },
});

const NO_CLIENTS: readonly InvoiceClientOption[] = [];
const NO_PROJECTS: readonly InvoiceProjectOption[] = [];
const defaultTerms = (_clientId: string): number => 30;
const itemised = (): Mode => "itemised";

/**
 * Phones: Details and what it opens (number, period, purchase order, project, dates,
 * currency and shipping), as one block so no hairlines split the row from its fields.
 * Open from the start when the invoice already uses a tucked-away field, and whenever
 * one of them has an error.
 */
export const InvoicePhoneDetails = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: {
    clients: NO_CLIENTS,
    issued: false,
    mode: itemised(),
    nextNumber: noNumber(),
    previousNumber: noNumber(),
    projects: NO_PROJECTS,
    termsOf: defaultTerms,
  },
  render: function InvoicePhoneDetailsRender(props) {
    const { form } = props;

    const [wanted, setWanted] = useState(
      () =>
        form.state.values.purchaseOrder !== "" ||
        form.state.values.projectId !== NO_PERIOD ||
        form.state.values.shipping !== ""
    );

    return (
      <form.Subscribe selector={(state) => detailsHaveErrors(state.fieldMeta)}>
        {(invalid) => (
          <div>
            <InvoiceDetailsToggle
              form={form}
              nextNumber={props.nextNumber}
              onOpenChange={setWanted}
              open={wanted || invalid}
            />
            {(wanted || invalid) && (
              <div className="animate-fade">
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
                {props.mode === "itemised" && (
                  <FormSection>
                    <InvoiceMoneyFields form={form} />
                  </FormSection>
                )}
              </div>
            )}
          </div>
        )}
      </form.Subscribe>
    );
  },
});

/** Phones: the running total, pinned above the footer's buttons. */
export const InvoiceFooterTotal = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: { vatRegistered: false },
  render: function InvoiceFooterTotalRender({ form, vatRegistered }) {
    const { t } = useTranslation("finances");
    const format = useFormat();

    return (
      <form.Subscribe
        selector={(state) => ({
          currency: state.values.currency,
          lines: state.values.lines,
          shipping: state.values.shipping,
        })}
      >
        {({ currency, lines, shipping }) => (
          <p className="flex items-baseline justify-between px-4 pt-2.5 text-sm md:hidden">
            <span className="text-muted-foreground">
              {t("invoices.editor.total")}
            </span>
            <span className="font-semibold tabular-nums">
              {format.money(
                formLineTotals(lines, vatRegistered, parseShipping(shipping))
                  .totals.totalMinor,
                currency
              )}
            </span>
          </p>
        )}
      </form.Subscribe>
    );
  },
});
