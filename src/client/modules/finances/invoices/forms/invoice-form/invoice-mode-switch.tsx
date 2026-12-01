import { useTranslation } from "react-i18next";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { InvoiceFormValues } from "./schema";

type Mode = InvoiceFormValues["mode"];

const isMode = (value: string | undefined): value is Mode =>
  value === "itemised" || value === "recorded";

/** Phones: written here or made elsewhere, the first choice, at the top of the sheet. */
export const InvoiceModeSwitch = ({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) => {
  const { t } = useTranslation("finances");

  return (
    <ToggleGroup
      aria-label={t("invoices.editor.modeLabel")}
      className="w-full"
      onValueChange={([next]) => {
        if (isMode(next)) {
          onChange(next);
        }
      }}
      size="segmented-block"
      spacing={0.5}
      value={[mode]}
      variant="segmented"
    >
      <ToggleGroupItem value="itemised">
        {t("invoices.editor.modeItemised")}
      </ToggleGroupItem>
      <ToggleGroupItem value="recorded">
        {t("invoices.editor.modeRecorded")}
      </ToggleGroupItem>
    </ToggleGroup>
  );
};
