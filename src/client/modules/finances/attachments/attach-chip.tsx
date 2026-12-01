import { Paperclip } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { MAX_PDF_BYTES } from "./attachments.queries";

const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

/** The compact way to add files (a transaction's receipt): a chip that opens the file picker. */
export const AttachChip = ({
  disabled,
  onFiles,
}: {
  disabled: boolean;
  onFiles: (files: File[]) => void;
}) => {
  const { t } = useTranslation("finances");
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        accept={ACCEPT}
        className="sr-only"
        multiple
        onChange={(event) => {
          const fitting = [...(event.target.files ?? [])].filter((file) => {
            if (file.size > MAX_PDF_BYTES) {
              toast.error(t("invoices.files.tooBig", { name: file.name }));

              return false;
            }

            return true;
          });

          event.target.value = "";

          if (fitting.length > 0) {
            onFiles(fitting);
          }
        }}
        ref={input}
        tabIndex={-1}
        type="file"
      />
      <Button
        className="self-end md:self-start"
        data-empty
        disabled={disabled}
        onClick={() => input.current?.click()}
        size="chip"
        type="button"
        variant="field"
      >
        <Paperclip />
        {t("receipts.attach")}
      </Button>
    </>
  );
};
