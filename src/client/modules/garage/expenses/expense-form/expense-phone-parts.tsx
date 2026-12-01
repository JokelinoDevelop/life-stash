import { addDays } from "@shared/domain/dates";
import { EXPENSE_CATEGORIES } from "@shared/domain/garage-kinds";
import type { ExpenseCategory } from "@shared/domain/garage-kinds";
import type { Currency } from "@shared/domain/money";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/form/date-picker";
import { Button } from "@/components/ui/button";
import { parseAmount } from "@/lib/form-schemas";
import { useFormat } from "@/lib/format";
import { todayIso } from "@/lib/partial-date";
import { CATEGORY_TILE } from "@/modules/finances/transactions/forms/transaction-form/category-picker";

import { CategoryIcon } from "../expense-category";

/** A row in the details box: label left, control right (as in Add transaction). */
export const ROW = "flex min-h-12 items-center gap-3 px-3.5";
export const ROW_LABEL = "text-muted-foreground w-16 shrink-0 text-sm";

const ROW_INPUT =
  "placeholder:text-muted-foreground min-w-0 flex-1 border-0 bg-transparent p-0 text-right text-base tabular-nums outline-none";

/** The categories as one sideways row of pills with tinted icons. */
export const CategoryPills = ({
  onChange,
  value,
}: {
  onChange: (category: ExpenseCategory) => void;
  value: ExpenseCategory;
}) => {
  const { t } = useTranslation("garageExpenses");

  return (
    <fieldset className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4">
      <legend className="sr-only">{t("fields.category")}</legend>
      {EXPENSE_CATEGORIES.map((category) => (
        <button
          aria-pressed={value === category}
          className={CATEGORY_TILE}
          key={category}
          onClick={() => {
            onChange(category);
          }}
          type="button"
        >
          <CategoryIcon
            category={category}
            className="size-7 rounded-full max-md:size-7 max-md:rounded-full"
          />
          {t(`categories.${category}`)}
        </button>
      ))}
    </fieldset>
  );
};

/** Today / Yesterday chips and the calendar; another day takes Yesterday's place. */
export const DateChips = ({
  onBlur,
  onChange,
  value,
}: {
  onBlur: () => void;
  onChange: (date: string) => void;
  value: string;
}) => {
  const { t } = useTranslation("garageExpenses");
  const { t: tc } = useTranslation();
  const today = todayIso();
  const yesterday = addDays(today, -1);
  const quick = value === today || value === yesterday;

  return (
    <span className="ml-auto flex items-center gap-1.5">
      {(quick ? [today, yesterday] : [today]).map((day) => (
        <Button
          aria-pressed={value === day}
          key={day}
          onClick={() => {
            onChange(day);
          }}
          size="chip"
          type="button"
          variant="chip"
        >
          {day === today ? tc("date.today") : tc("date.yesterday")}
        </Button>
      ))}
      <DatePicker
        aria-label={t("fields.date")}
        onBlur={onBlur}
        onChange={onChange}
        quickDates={[today, yesterday]}
        value={value}
        variant="chip"
      />
    </span>
  );
};

/** A number typed in a details row, with its unit after it. */
export const RowInput = ({
  hint,
  inputMode,
  invalid = false,
  label,
  name,
  onBlur,
  onChange,
  unit,
  value,
}: {
  hint?: ReactNode;
  inputMode: "numeric" | "decimal";
  invalid?: boolean;
  label: string;
  name: string;
  onBlur: () => void;
  onChange: (value: string) => void;
  unit: string;
  value: string;
}) => {
  const { t } = useTranslation();

  return (
    <label className={ROW}>
      <span className={ROW_LABEL}>{label}</span>
      {hint}
      <input
        aria-invalid={invalid}
        autoComplete="off"
        className={ROW_INPUT}
        inputMode={inputMode}
        name={name}
        onBlur={onBlur}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        placeholder={t("fields.optional")}
        value={value}
      />
      <span className="text-muted-foreground text-sm">{unit}</span>
    </label>
  );
};

/** "MKD 78 / L" once both the amount and the litres are known. */
export const PerLitre = ({
  amount,
  currency,
  litres,
}: {
  amount: string;
  currency: Currency;
  litres: string;
}) => {
  const { t } = useTranslation("garageExpenses");
  const format = useFormat();
  const quantity = parseAmount(litres);
  const total = parseAmount(amount);

  if (quantity === null || quantity <= 0 || total === null || total <= 0) {
    return null;
  }

  const perLitreMinor = Math.round((total / quantity) * 100);

  return (
    <span className="text-muted-foreground truncate text-xs tabular-nums">
      {t("perLitre", { price: format.money(perLitreMinor, currency) })}
    </span>
  );
};

/** A free note under the details box, as in Add transaction. */
export const NoteInput = ({
  onBlur,
  onChange,
  value,
}: {
  onBlur: () => void;
  onChange: (value: string) => void;
  value: string;
}) => {
  const { t } = useTranslation("garageExpenses");

  return (
    <textarea
      aria-label={t("fields.notes")}
      className="placeholder:text-muted-foreground mt-3 h-11 w-full resize-none border-0 bg-transparent p-0 text-base outline-none"
      name="notes"
      onBlur={onBlur}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      placeholder={t("notePlaceholder")}
      value={value}
    />
  );
};
