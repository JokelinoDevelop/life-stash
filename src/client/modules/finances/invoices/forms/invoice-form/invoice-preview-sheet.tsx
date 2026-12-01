import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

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

/**
 * Phones: the invoice preview in its own sheet over the editor, so checking it never
 * leaves the app. The primary button issues (or saves) straight from here; the PDF can
 * still be opened in a tab to share or print.
 */
export const InvoicePreviewSheet = ({
  children,
  onOpenChange,
  onOpenPdf,
  onSubmit,
  open,
  submitLabel,
}: {
  /** The drawn preview (rendered only while open). */
  children: ReactNode;
  onOpenChange: (open: boolean) => void;
  onOpenPdf: () => void;
  onSubmit: () => void;
  open: boolean;
  submitLabel: string;
}) => {
  const { t } = useTranslation("finances");
  const { t: tc } = useTranslation();
  const Root = useInsideDrawer() ? DrawerNested : Drawer;
  const title = t("invoices.editor.preview");

  return (
    <Root onOpenChange={onOpenChange} open={open}>
      <DrawerContent className="h-[96dvh]" data-sheet-size="full">
        <div className="flex items-center justify-between pr-2">
          <DrawerHeader align="start">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription className="sr-only">
              {t("invoices.editor.previewLabel")}
            </DrawerDescription>
          </DrawerHeader>
          <Button
            onClick={() => {
              onOpenChange(false);
            }}
            type="button"
            variant="ghost"
          >
            {tc("actions.done")}
          </Button>
        </div>
        {open && children}
        <div className="border-divider pb-safe-2.5 flex shrink-0 items-center gap-2 border-t px-3 pt-2.5">
          <Button
            aria-label={t("invoices.editor.openPdf")}
            onClick={onOpenPdf}
            size="icon-compact"
            type="button"
            variant="ghost"
          >
            <ExternalLink />
          </Button>
          <Button onClick={onSubmit} size="submit" type="button">
            {submitLabel}
          </Button>
        </div>
      </DrawerContent>
    </Root>
  );
};
