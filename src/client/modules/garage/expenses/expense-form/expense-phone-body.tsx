import { useTranslation } from "react-i18next";

import { AmountInput } from "@/components/form/amount-input";
import { FieldErrors } from "@/components/form/field-errors";
import { withForm } from "@/components/form/form-hook";
import { useFormat } from "@/lib/format";

import {
  CategoryPills,
  DateChips,
  NoteInput,
  PerLitre,
  ROW,
  ROW_LABEL,
  RowInput,
} from "./expense-phone-parts";
import { expenseFormDefaults } from "./mapper";

/** Shape-only defaults for `withForm`. */
const TEMPLATE = expenseFormDefaults({
  category: "fuel",
  currency: "EUR",
  today: "2000-01-01",
});

/**
 * Phone sheet for a car expense, laid out like Finances › Add transaction:
 * the amount centred, the category as one sideways row of tinted pills, then
 * one details box (Date, Odometer, Litres for fuel) and a note, so a fill-up
 * fits one screen with the keyboard up.
 */
export const ExpensePhoneBody = withForm({
  defaultValues: TEMPLATE,
  render: function ExpensePhoneBodyRender({ form }) {
    const { t } = useTranslation("garageExpenses");
    const { t: tc } = useTranslation();
    const format = useFormat();

    return (
      <div className="flex flex-col px-4 pt-1 pb-4">
        <div className="py-4">
          <form.Subscribe selector={(state) => state.values.currency}>
            {(currency) => (
              <form.Field name="amount">
                {(field) => (
                  <AmountInput
                    amount={field.state.value}
                    centered
                    currency={currency}
                    errors={field.state.meta.errors}
                    income={false}
                    invalid={
                      field.state.meta.isTouched && !field.state.meta.isValid
                    }
                    onAmountBlur={field.handleBlur}
                    onAmountChange={field.handleChange}
                    onCurrencyChange={(value) => {
                      form.setFieldValue("currency", value);
                    }}
                  />
                )}
              </form.Field>
            )}
          </form.Subscribe>
        </div>
        <form.Field name="category">
          {(field) => (
            <CategoryPills
              onChange={field.handleChange}
              value={field.state.value}
            />
          )}
        </form.Field>
        <div className="divide-divider mt-4 flex flex-col divide-y rounded-lg border">
          <div className={ROW}>
            <span className={ROW_LABEL}>{t("fields.date")}</span>
            <form.Field name="date">
              {(field) => (
                <DateChips
                  onBlur={field.handleBlur}
                  onChange={field.handleChange}
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>
          <form.Field name="odometer">
            {(field) => (
              <RowInput
                inputMode="numeric"
                invalid={
                  field.state.meta.isTouched && !field.state.meta.isValid
                }
                label={t("fields.odometerShort")}
                name="odometer"
                onBlur={field.handleBlur}
                onChange={field.handleChange}
                unit={tc(`units.${format.unit}`)}
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values}>
            {(values) =>
              values.category === "fuel" && (
                <form.Field name="quantity">
                  {(field) => (
                    <RowInput
                      hint={
                        <PerLitre
                          amount={values.amount}
                          currency={values.currency}
                          litres={field.state.value}
                        />
                      }
                      inputMode="decimal"
                      label={t("fields.litres")}
                      name="quantity"
                      onBlur={field.handleBlur}
                      onChange={field.handleChange}
                      unit="L"
                      value={field.state.value}
                    />
                  )}
                </form.Field>
              )
            }
          </form.Subscribe>
        </div>
        <form.Field name="odometer">
          {(field) => (
            <FieldErrors
              errors={field.state.meta.errors}
              show={field.state.meta.isTouched && !field.state.meta.isValid}
            />
          )}
        </form.Field>
        <form.Field name="notes">
          {(field) => (
            <NoteInput
              onBlur={field.handleBlur}
              onChange={field.handleChange}
              value={field.state.value}
            />
          )}
        </form.Field>
      </div>
    );
  },
});
