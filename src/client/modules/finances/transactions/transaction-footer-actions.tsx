import { Copy, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useConfirm } from "@/components/app/confirm/confirm-context";
import { Button } from "@/components/ui/button";

import { useFinanceDialog } from "../dialogs/use-finance-dialog";
import { useDeleteTransaction } from "./transactions.mutations";

type Close = () => Promise<void>;

const DeleteButton = ({
  description,
  onClose,
  transactionId,
}: {
  description: string;
  onClose: Close;
  transactionId: string;
}) => {
  const { t } = useTranslation("finances");
  const { t: tc } = useTranslation();
  const confirm = useConfirm();
  const remove = useDeleteTransaction();

  return (
    <Button
      aria-label={tc("actions.delete")}
      onClick={async () => {
        const ok = await confirm({
          description: t("transactions.deleteDescription", { description }),
          title: t("transactions.deleteTitle"),
          tone: "destructive",
        });

        if (ok) {
          await remove.mutateAsync(transactionId);
          await onClose();
        }
      }}
      size="icon-compact"
      type="button"
      variant="ghost"
    >
      <Trash2 />
    </Button>
  );
};

/** Opens a copy of this entry dated today, in place of the edit form. */
const DuplicateButton = ({ transactionId }: { transactionId: string }) => {
  const { t } = useTranslation("finances");
  const dialog = useFinanceDialog();

  return (
    <Button
      aria-label={t("transactions.duplicate")}
      onClick={() => {
        void dialog.open(
          { dialog: "transaction", duplicate: transactionId },
          { replace: true }
        );
      }}
      size="icon-compact"
      type="button"
      variant="ghost"
    >
      <Copy />
    </Button>
  );
};

/** The edit sheet's footer start: Delete and Duplicate. */
export const TransactionFooterActions = ({
  description,
  onClose,
  transactionId,
}: {
  description: string;
  onClose: Close;
  transactionId: string;
}) => (
  <span className="flex items-center gap-0.5">
    <DeleteButton
      description={description}
      onClose={onClose}
      transactionId={transactionId}
    />
    <DuplicateButton transactionId={transactionId} />
  </span>
);
