import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { useAppForm } from "@/components/form/form-hook";
import { api, ApiClientError, unwrap } from "@/lib/api";
import { useErrorMessage } from "@/lib/errors";

import { unlockPasswordFormToRequest } from "./mapper";
import { unlockPasswordFormDefaults, unlockPasswordFormSchema } from "./schema";

/** App lock fallback: your password opens the app when the fingerprint won't. */
export const UnlockPasswordForm = ({
  onUnlocked,
}: {
  onUnlocked: () => Promise<void>;
}) => {
  const { t } = useTranslation("auth");
  const errorMessage = useErrorMessage();

  const form = useAppForm({
    defaultValues: unlockPasswordFormDefaults,
    onSubmit: async ({ value }) => {
      try {
        await unwrap(
          api.auth.unlock.password.$post({
            json: unlockPasswordFormToRequest(value),
          })
        );
      } catch (error) {
        toast.error(
          error instanceof ApiClientError && error.code === "unauthorized"
            ? t("lock.wrongPassword")
            : errorMessage(error)
        );

        return;
      }

      await onUnlocked();
    },
    validators: { onSubmit: unlockPasswordFormSchema },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="password">
        {(field) => (
          <field.TextField
            autoComplete="current-password"
            autoFocus
            label={t("fields.password")}
            type="password"
          />
        )}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton label={t("lock.unlock")} />
      </form.AppForm>
    </form>
  );
};
