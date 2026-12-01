import { VISIT_KINDS } from "@shared/domain/garage-kinds";
import { CURRENCIES } from "@shared/domain/money";
import { kmToDisplay } from "@shared/domain/units";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useIsDesktop } from "@/components/app/responsive-dialog";
import { DialogForm, FormSection } from "@/components/form/dialog-form";
import { FormDisclosure } from "@/components/form/form-disclosure";
import { FieldGroup } from "@/components/ui/field";
import { parseAmount } from "@/lib/form-schemas";
import { useFormat } from "@/lib/format";

import { ItemsEditor } from "./items-editor";
import type { VisitFormValues } from "./schema";
import { useVisitForm } from "./use-visit-form";

type VisitFormApi = ReturnType<typeof useVisitForm>;

/** Maintenance, repair, … (phones keep it under "More details": it rarely changes). */
const KindField = ({ form }: { form: VisitFormApi }) => {
  const { t } = useTranslation("garageVisits");

  return (
    <form.AppField name="kind">
      {(field) => (
        <field.SelectField
          label={t("form.kind")}
          options={VISIT_KINDS.map((kind) => ({
            label: t(`kinds.${kind}`),
            value: kind,
          }))}
        />
      )}
    </form.AppField>
  );
};

/** Shop, previous owner and notes: rarely needed, so behind "More details" (and the type, on phones). */
const MoreFields = ({
  form,
  withKind,
}: {
  form: VisitFormApi;
  withKind: boolean;
}) => {
  const { t } = useTranslation("garageVisits");
  const { t: tc } = useTranslation();

  return (
    <FieldGroup>
      {withKind && <KindField form={form} />}
      <form.AppField name="shop">
        {(field) => <field.TextField label={t("form.shop")} optional />}
      </form.AppField>
      <form.AppField name="byPreviousOwner">
        {(field) => (
          <field.SwitchField
            description={t("form.byPreviousOwnerHelp")}
            label={t("form.byPreviousOwner")}
          />
        )}
      </form.AppField>
      <form.AppField name="notes">
        {(field) => <field.TextareaField label={tc("fields.notes")} optional />}
      </form.AppField>
    </FieldGroup>
  );
};

/** The lines' known costs added up, shown in the total while it is blank. */
const linesSum = (costs: string[]): string => {
  const known = costs.flatMap((cost) => {
    const amount = parseAmount(cost);

    return amount === null ? [] : [amount];
  });

  return known.length === 0
    ? ""
    : String(
        Math.round(known.reduce((sum, cost) => sum + cost, 0) * 100) / 100
      );
};

/** Total (the lines' sum while blank) and currency. */
const CostSection = ({
  form,
  showPhotosHint,
}: {
  form: VisitFormApi;
  showPhotosHint: boolean;
}) => {
  const { t } = useTranslation("garageVisits");
  const { t: tc } = useTranslation();

  return (
    <FormSection>
      <FieldGroup>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <form.Subscribe
            selector={(state) =>
              linesSum(state.values.items.map((item) => item.cost))
            }
          >
            {(sum) => (
              <form.AppField name="total">
                {(field) => (
                  <field.TextField
                    description={t("form.totalHelp")}
                    inputMode="decimal"
                    label={t("form.total")}
                    optional
                    placeholder={sum === "" ? undefined : sum}
                  />
                )}
              </form.AppField>
            )}
          </form.Subscribe>
          <form.AppField name="currency">
            {(field) => (
              <field.SelectField
                label={tc("fields.currency")}
                options={CURRENCIES.map((code) => ({
                  label: code,
                  value: code,
                }))}
              />
            )}
          </form.AppField>
        </div>
        {showPhotosHint && (
          <p className="text-muted-foreground text-sm">
            {t("form.photosHint")}
          </p>
        )}
      </FieldGroup>
    </FormSection>
  );
};

/** What matters first (when, odometer, work done, cost); shop, previous owner and notes under "More details". */
export const VisitForm = ({
  defaultValues,
  lastOdometerKm = null,
  notice,
  onCancel,
  onSubmit,
  showPhotosHint,
}: {
  defaultValues: VisitFormValues;
  /** The car's latest reading, hinted in the empty odometer field. */
  lastOdometerKm?: number | null;
  /** A line above the fields, e.g. which reminder this completes. */
  notice?: ReactNode;
  onCancel: () => void;
  onSubmit: (values: VisitFormValues) => Promise<void>;
  showPhotosHint: boolean;
}) => {
  const { t } = useTranslation("garageVisits");
  const { t: tc } = useTranslation();
  const format = useFormat();
  const { unit } = format;
  const form = useVisitForm(defaultValues, onSubmit);
  const isDesktop = useIsDesktop();

  const odometerField = (
    <form.AppField name="odometer">
      {(field) => (
        <field.TextField
          inputMode="numeric"
          label={t("form.odometer")}
          optional
          placeholder={
            lastOdometerKm === null
              ? undefined
              : t("form.lastOdometer", {
                  value: format.number(kmToDisplay(lastOdometerKm, unit)),
                })
          }
          suffix={tc(`units.${unit}`)}
        />
      )}
    </form.AppField>
  );

  // Shop, previous owner and notes are rare; open when editing a visit that has them.
  const [more, setMore] = useState(
    defaultValues.shop !== "" ||
      defaultValues.byPreviousOwner ||
      defaultValues.notes !== ""
  );

  return (
    <DialogForm
      footer={
        <form.AppForm>
          <form.FormFooter onCancel={onCancel} />
        </form.AppForm>
      }
      onSubmit={() => {
        void form.handleSubmit();
      }}
    >
      {notice}
      {/* Phones: the work first, then when and at what reading side by side. */}
      {!isDesktop && (
        <FormSection>
          <ItemsEditor form={form} />
        </FormSection>
      )}
      <FormSection>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:gap-4">
            <form.AppField name="date">
              {(field) => <field.PartialDateField label={t("form.date")} />}
            </form.AppField>
            {!isDesktop && odometerField}
          </div>
          {isDesktop && (
            <div className="grid gap-4 sm:grid-cols-2">
              {odometerField}
              <KindField form={form} />
            </div>
          )}
        </FieldGroup>
      </FormSection>
      {isDesktop && (
        <FormSection>
          <ItemsEditor form={form} />
        </FormSection>
      )}
      <CostSection form={form} showPhotosHint={showPhotosHint} />
      <FormSection>
        <FormDisclosure
          label={t("form.moreDetails")}
          onOpenChange={setMore}
          open={more}
        >
          <MoreFields form={form} withKind={!isDesktop} />
        </FormDisclosure>
      </FormSection>
    </DialogForm>
  );
};
