import type { InvoiceFormValues } from "./schema";

/** The fields tucked under Details; an error on one of them opens it. */
const DETAIL_FIELDS = [
  "number",
  "period",
  "purchaseOrder",
  "projectId",
  "issueDate",
  "dueDate",
  "currency",
  "shipping",
] as const satisfies readonly (keyof InvoiceFormValues)[];

type FieldMeta = Partial<
  Record<keyof InvoiceFormValues, { errors: unknown[] } | undefined>
>;

export const detailsHaveErrors = (fieldMeta: FieldMeta): boolean =>
  DETAIL_FIELDS.some((name) => (fieldMeta[name]?.errors.length ?? 0) > 0);
