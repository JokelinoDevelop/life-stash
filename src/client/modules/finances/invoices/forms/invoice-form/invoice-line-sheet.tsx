import { useSelector } from "@tanstack/react-form";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useEffect } from "react";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

import { withForm } from "@/components/form/form-hook";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerNested,
  DrawerTitle,
  useInsideDrawer,
} from "@/components/ui/drawer";

import { LineFields } from "./invoice-line-fields";
import { INVOICE_FORM_TEMPLATE } from "./mapper";

const NO_UNITS: readonly string[] = [];
const noop = (): void => undefined;
const noMove = (_by: number): void => undefined;

const LINE_FIELDS = [
  "description",
  "quantity",
  "unit",
  "unitPrice",
  "vatRate",
] as const;

const INPUTS = "input:not([type=hidden]):not([disabled])";

/** Return moves to the next field; on the last one it closes the sheet. */
const onEnter = (event: KeyboardEvent<HTMLDivElement>, done: () => void) => {
  if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) {
    return;
  }

  event.preventDefault();

  const inputs = [
    ...event.currentTarget.querySelectorAll<HTMLInputElement>(INPUTS),
  ];

  const next = inputs[inputs.indexOf(event.target) + 1];

  if (next === undefined) {
    done();
  } else {
    next.focus();
  }
};

/**
 * The line's fields mount with the sheet, after a failed submit already ran. Rendered
 * beside them, this marks them touched and checks again once they are there, so what's
 * wrong with the line shows as the sheet opens.
 */
const ShowLineErrors = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: { index: 0 },
  render: function ShowLineErrorsRender({ form, index }) {
    const attempted = useSelector(
      form.store,
      (state) => state.submissionAttempts > 0
    );

    useEffect(() => {
      if (!attempted) {
        return;
      }

      for (const name of LINE_FIELDS) {
        form.setFieldMeta(`lines[${index}].${name}`, (meta) => ({
          ...meta,
          isTouched: true,
        }));
      }

      void form.validate("submit");
    }, [attempted, form, index]);

    return null;
  },
});

/**
 * Phones: one line in its own sheet (nested in the invoice sheet). Tall, with the fields
 * at the top, so the keyboard covers only empty space; Done sits in the header for the
 * same reason. `index` is -1 once the line is gone.
 */
export const InvoiceLineSheet = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: {
    amount: "",
    count: 1,
    index: -1,
    onClose: noop,
    onMove: noMove,
    onRemove: noop,
    open: false,
    unitPicks: NO_UNITS,
    vatRegistered: false,
  },
  render: function InvoiceLineSheetRender({
    amount,
    count,
    form,
    index,
    onClose,
    onMove,
    onRemove,
    open,
    unitPicks,
    vatRegistered,
  }) {
    const { t } = useTranslation("finances");
    const { t: tc } = useTranslation();
    const Root = useInsideDrawer() ? DrawerNested : Drawer;
    const title = t("invoices.editor.lineTitle", { number: index + 1 });

    return (
      <Root
        onOpenChange={(next) => {
          if (!next) {
            onClose();
          }
        }}
        open={open && index >= 0}
        repositionInputs={false}
      >
        <DrawerContent className="h-[92dvh]" data-sheet-size="tall">
          <div className="flex items-center justify-between pr-2">
            <DrawerHeader align="start">
              <DrawerTitle>{title}</DrawerTitle>
              <DrawerDescription className="sr-only">{title}</DrawerDescription>
            </DrawerHeader>
            <Button onClick={onClose} type="button" variant="ghost">
              {tc("actions.done")}
            </Button>
          </div>
          {index >= 0 && (
            <div
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 pb-6"
              onKeyDown={(event) => {
                onEnter(event, onClose);
              }}
              role="presentation"
            >
              <ShowLineErrors form={form} index={index} />
              <LineFields
                form={form}
                index={index}
                stacked
                unitPicks={unitPicks}
                vatRegistered={vatRegistered}
              />
              <p className="flex justify-between pt-1 text-sm tabular-nums">
                <span className="text-muted-foreground">
                  {t("invoices.editor.amount")}
                </span>
                <span className="font-medium">{amount}</span>
              </p>
              {count > 1 && (
                <div className="border-divider flex items-center gap-1 border-t pt-2">
                  <Button
                    disabled={index === 0}
                    onClick={() => {
                      onMove(-1);
                    }}
                    type="button"
                    variant="ghost"
                  >
                    <ArrowUp />
                    {t("invoices.editor.moveUpShort")}
                  </Button>
                  <Button
                    disabled={index === count - 1}
                    onClick={() => {
                      onMove(1);
                    }}
                    type="button"
                    variant="ghost"
                  >
                    <ArrowDown />
                    {t("invoices.editor.moveDownShort")}
                  </Button>
                  <Button
                    className="ml-auto"
                    onClick={onRemove}
                    type="button"
                    variant="destructive"
                  >
                    <Trash2 />
                    {tc("actions.remove")}
                  </Button>
                </div>
              )}
            </div>
          )}
        </DrawerContent>
      </Root>
    );
  },
});
