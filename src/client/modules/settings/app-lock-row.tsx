import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { api, unwrap } from "@/lib/api";
import { unlockWithPasskey } from "@/lib/passkeys";
import { queryKeys } from "@/lib/query-keys";
import { usePasskeyErrorMessage } from "@/modules/auth/use-passkey-error";

import { RowValueSkeleton, SettingsRow } from "./settings-section";
import { appLockQuery, passkeysQuery } from "./settings.queries";

/**
 * "Fingerprint to open" on this browser. Turning it on asks for the fingerprint first, so it
 * is never switched on where it can't be unlocked.
 */
export const AppLockRow = () => {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const errorMessage = usePasskeyErrorMessage();
  const appLock = useQuery(appLockQuery);
  const passkeys = useQuery(passkeysQuery);
  const hasPasskey = (passkeys.data?.passkeys.length ?? 0) > 0;

  const toggle = useMutation({
    mutationFn: async (enabled: boolean) => {
      if (enabled) {
        await unlockWithPasskey();
      }

      return await unwrap(api.account["app-lock"].$put({ json: { enabled } }));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
    onSuccess: async ({ enabled }) => {
      toast.success(
        enabled ? t("security.appLockOn") : t("security.appLockOff")
      );
      await queryClient.invalidateQueries({ queryKey: queryKeys.appLock });
      await queryClient.invalidateQueries({ queryKey: queryKeys.authStatus });
    },
  });

  let description = t("security.appLockHint", {
    count: appLock.data?.idleMinutes ?? 0,
  });

  if (passkeys.data !== undefined && !hasPasskey) {
    description = t("security.appLockNeedsPasskey");
  }

  return (
    <SettingsRow
      description={description}
      htmlFor="app-lock"
      label={t("security.appLock")}
    >
      {appLock.data === undefined ? (
        <RowValueSkeleton />
      ) : (
        <Switch
          checked={appLock.data.enabled}
          disabled={toggle.isPending || (!hasPasskey && !appLock.data.enabled)}
          id="app-lock"
          onCheckedChange={(checked) => {
            toggle.mutate(checked);
          }}
        />
      )}
    </SettingsRow>
  );
};
