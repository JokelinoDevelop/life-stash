import { useSelector } from "@tanstack/react-form";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { SwipeActions } from "@/components/app/swipe-actions";
import { FieldErrors } from "@/components/form/field-errors";
import { withForm } from "@/components/form/form-hook";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/lib/format";

import { InvoiceLineSheet } from "./invoice-line-sheet";
import {
  INVOICE_FORM_TEMPLATE,
  formLineTotals,
  newInvoiceLine,
} from "./mapper";
import { lineIssues } from "./schema";
import type { InvoiceFormLine } from "./schema";

const NO_UNITS: readonly string[] = [];

/** A line nothing was typed into yet (dropped again when its sheet closes). */
const isBlank = (line: InvoiceFormLine): boolean =>
  line.description.trim() === "" && line.unitPrice.trim() === "";

/** One line as a row: what it is, "10 h × €50.00", and its amount. Tap to edit. */
const LineSummary = ({
  amount,
  detail,
  invalid,
  line,
  onOpen,
}: {
  amount: string;
  detail: string;
  invalid: boolean;
  line: InvoiceFormLine;
  onOpen: () => void;
}) => {
  const { t } = useTranslation("finances");
  const named = line.description.trim() !== "";

  return (
    <button
      className="active:bg-accent bg-card flex min-h-13 w-full items-center gap-3 px-3.5 py-2 text-left"
      data-invalid={invalid}
      onClick={onOpen}
      type="button"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={
            named
              ? "truncate text-sm font-medium"
              : "text-muted-foreground truncate text-sm"
          }
        >
          {named ? line.description : t("invoices.editor.newLine")}
        </span>
        <span
          className={
            invalid
              ? "text-destructive truncate text-xs"
              : "text-muted-foreground truncate text-xs tabular-nums"
          }
        >
          {invalid ? t("invoices.editor.lineIncomplete") : detail}
        </span>
      </span>
      <span className="text-sm tabular-nums">{amount}</span>
      <ChevronRight
        aria-hidden="true"
        className="text-muted-foreground size-4 shrink-0"
      />
    </button>
  );
};

/**
 * Phones: the lines as compact rows in one box; a row opens its line in a sheet, swipes
 * left to remove, and "Add line" opens a new one straight away.
 */
export const InvoiceLinesPhone = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: { defaultVatRateBp: 0, unitPicks: NO_UNITS, vatRegistered: false },
  render: function InvoiceLinesPhoneRender({
    defaultVatRateBp,
    form,
    unitPicks,
    vatRegistered,
  }) {
    const { t } = useTranslation("finances");
    const { t: tc } = useTranslation();
    const format = useFormat();
    // The line in the sheet, by key: it keeps its sheet while it moves up or down.
    const [editing, setEditing] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const lines = useSelector(form.store, (state) => state.values.lines);
    const currency = useSelector(form.store, (state) => state.values.currency);

    const attempted = useSelector(
      form.store,
      (state) => state.submissionAttempts > 0
    );

    const priced = formLineTotals(lines, vatRegistered);
    const index = lines.findIndex((line) => line.key === editing);

    const amountOf = (at: number) =>
      format.money(priced.lines[at]?.amountMinor ?? 0, currency);

    const detailOf = (line: InvoiceFormLine, at: number) =>
      [
        [line.quantity.trim(), line.unit.trim()]
          .filter((part) => part !== "")
          .join(" "),
        format.money(priced.lines[at]?.unitPriceMinor ?? 0, currency),
      ].join(" × ");

    const edit = (key: string) => {
      setEditing(key);
      setOpen(true);
    };

    const remove = (at: number) => {
      void form.removeFieldValue("lines", at);
    };

    const close = () => {
      setOpen(false);

      const line = lines[index];

      if (line !== undefined && isBlank(line) && lines.length > 1) {
        remove(index);
      }
    };

    return (
      <div className="flex flex-col gap-3">
        <ol className="border-divider divide-divider divide-y overflow-hidden rounded-xl border">
          {lines.map((line, at) => (
            <li key={line.key}>
              <SwipeActions
                actions={
                  lines.length > 1
                    ? [
                        {
                          icon: <Trash2 />,
                          label: tc("actions.remove"),
                          onSelect: () => {
                            remove(at);
                          },
                          tone: "destructive",
                        },
                      ]
                    : []
                }
              >
                <LineSummary
                  amount={amountOf(at)}
                  detail={detailOf(line, at)}
                  invalid={attempted && lineIssues(line, at).length > 0}
                  line={line}
                  onOpen={() => {
                    edit(line.key);
                  }}
                />
              </SwipeActions>
            </li>
          ))}
        </ol>
        <form.Field mode="array" name="lines">
          {(field) => (
            <FieldErrors
              errors={field.state.meta.errors}
              show={field.state.meta.errors.length > 0}
            />
          )}
        </form.Field>
        <Button
          className="self-start"
          onClick={() => {
            const line = newInvoiceLine(defaultVatRateBp);
            form.pushFieldValue("lines", line);
            edit(line.key);
          }}
          size="compact"
          type="button"
          variant="outline"
        >
          <Plus />
          {t("invoices.editor.addLine")}
        </Button>
        <InvoiceLineSheet
          amount={amountOf(index)}
          count={lines.length}
          form={form}
          index={index}
          onClose={close}
          onMove={(by) => {
            form.moveFieldValues("lines", index, index + by);
          }}
          onRemove={() => {
            setOpen(false);
            remove(index);
          }}
          open={open}
          unitPicks={unitPicks}
          vatRegistered={vatRegistered}
        />
      </div>
    );
  },
});
