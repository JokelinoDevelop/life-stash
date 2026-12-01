import { defaultDueDate } from "@shared/domain/finances/invoices";
import { useTranslation } from "react-i18next";

import { FormSection } from "@/components/form/dialog-form";
import { withForm } from "@/components/form/form-hook";

import { INVOICE_FORM_TEMPLATE } from "./mapper";

const defaultTerms = (_clientId: string): number => 30;

const COMMON_TERMS = [7, 14, 30];

/** Days offered under the due date's calendar: the usual terms plus the client's own. */
const dueQuickPicks = (terms: number): number[] =>
  [...new Set([...COMMON_TERMS, terms])]
    .filter((days) => days > 0)
    .toSorted((first, second) => first - second);

/** Issue and due dates; the due date follows the issue date by the client's terms. */
export const InvoiceDatesSection = withForm({
  defaultValues: INVOICE_FORM_TEMPLATE,
  props: { termsOf: defaultTerms },
  render: function InvoiceDatesSectionRender({ form, termsOf }) {
    const { t } = useTranslation("finances");

    return (
      <FormSection>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField
            listeners={{
              onChange: ({ value }) => {
                form.setFieldValue(
                  "dueDate",
                  defaultDueDate(value, termsOf(form.getFieldValue("clientId")))
                );
              },
            }}
            name="issueDate"
          >
            {(field) => (
              <field.DateField label={t("invoices.form.issueDate")} />
            )}
          </form.AppField>
          <form.Subscribe
            selector={(state) => ({
              clientId: state.values.clientId,
              issueDate: state.values.issueDate,
            })}
          >
            {({ clientId, issueDate }) => {
              const terms = termsOf(clientId);

              return (
                <form.AppField name="dueDate">
                  {(field) => (
                    <field.DateField
                      description={
                        terms === 0
                          ? t("invoices.form.dueHintNow")
                          : t("invoices.form.dueHint", { days: terms })
                      }
                      label={t("invoices.form.dueDate")}
                      quickPicks={dueQuickPicks(terms).map((days) => ({
                        label: t("invoices.form.dueIn", { days }),
                        value: defaultDueDate(issueDate, days),
                      }))}
                    />
                  )}
                </form.AppField>
              );
            }}
          </form.Subscribe>
        </div>
      </FormSection>
    );
  },
});
