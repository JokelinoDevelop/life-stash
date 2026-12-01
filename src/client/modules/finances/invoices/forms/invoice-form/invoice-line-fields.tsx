import { useTranslation } from "react-i18next";

import { withForm } from "@/components/form/form-hook";
import { Button } from "@/components/ui/button";

import { INVOICE_FORM_TEMPLATE } from "./mapper";

/** The `<datalist>` of unit suggestions (desktop types over them). */
export const UNITS_LIST = "invoice-line-units";

const NO_UNITS: readonly string[] = [];

const INLINE_GRID =
  "grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:grid-cols-[5rem_5.5rem_minmax(0,1fr)]";

const INLINE_GRID_VAT =
  "grid grid-cols-2 gap-3 sm:grid-cols-[5rem_5.5rem_minmax(0,1fr)_4.5rem]";

/** Phones: the unit suggestions as chips (a datalist is hard to find on a phone keyboard). */
const UnitChips = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: { index: 0, unitPicks: NO_UNITS },
  render: function UnitChipsRender({ form, index, unitPicks }) {
    const { t } = useTranslation("finances");

    return (
      <form.Subscribe
        selector={(state) => state.values.lines[index]?.unit ?? ""}
      >
        {(unit) => (
          <fieldset className="col-span-2 -mt-1 flex flex-wrap gap-1.5">
            <legend className="sr-only">{t("invoices.editor.unit")}</legend>
            {unitPicks.map((pick) => (
              <Button
                aria-pressed={unit.trim() === pick}
                key={pick}
                onClick={() => {
                  form.setFieldValue(
                    `lines[${index}].unit`,
                    unit.trim() === pick ? "" : pick
                  );
                }}
                size="chip"
                type="button"
                variant="chip"
              >
                {pick}
              </Button>
            ))}
          </fieldset>
        )}
      </form.Subscribe>
    );
  },
});

/**
 * One line's fields: description; quantity, unit, unit price and VAT (when registered).
 * `stacked` is the phone line sheet: two columns, unit chips, and a keyboard that moves
 * on with Return.
 */
export const LineFields = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: {
    index: 0,
    stacked: false,
    unitPicks: NO_UNITS,
    vatRegistered: false,
  },
  render: function LineFieldsRender({
    form,
    index,
    stacked,
    unitPicks,
    vatRegistered,
  }) {
    const { t } = useTranslation("finances");
    const next = stacked ? "next" : undefined;
    const inlineGrid = vatRegistered ? INLINE_GRID_VAT : INLINE_GRID;

    return (
      <>
        <form.AppField name={`lines[${index}].description`}>
          {(field) => (
            <field.TextField
              enterKeyHint={next}
              label={t("invoices.editor.description")}
            />
          )}
        </form.AppField>
        <div className={stacked ? "grid grid-cols-2 gap-3" : inlineGrid}>
          <form.AppField name={`lines[${index}].quantity`}>
            {(field) => (
              <field.TextField
                enterKeyHint={next}
                inputMode="decimal"
                label={t("invoices.editor.quantity")}
              />
            )}
          </form.AppField>
          <form.AppField name={`lines[${index}].unit`}>
            {(field) => (
              <field.TextField
                enterKeyHint={next}
                label={t("invoices.editor.unit")}
                list={stacked ? undefined : UNITS_LIST}
                optional
              />
            )}
          </form.AppField>
          {stacked && unitPicks.length > 0 && (
            <UnitChips form={form} index={index} unitPicks={unitPicks} />
          )}
          <div className={stacked && !vatRegistered ? "col-span-2" : undefined}>
            <form.AppField name={`lines[${index}].unitPrice`}>
              {(field) => (
                <field.TextField
                  enterKeyHint={stacked && !vatRegistered ? "done" : next}
                  inputMode="decimal"
                  label={t("invoices.editor.unitPrice")}
                />
              )}
            </form.AppField>
          </div>
          {vatRegistered && (
            <form.AppField name={`lines[${index}].vatRate`}>
              {(field) => (
                <field.TextField
                  enterKeyHint={stacked ? "done" : undefined}
                  inputMode="decimal"
                  label={t("invoices.editor.vatRate")}
                  suffix="%"
                />
              )}
            </form.AppField>
          )}
        </div>
      </>
    );
  },
});
