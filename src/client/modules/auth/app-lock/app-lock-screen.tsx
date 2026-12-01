import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Fingerprint, Loader2 } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { unlockWithPasskey } from "@/lib/passkeys";
import { useSignOut } from "@/lib/use-sign-out";

import { AuthLayout } from "../auth-layout";
import { usePasskeyErrorMessage } from "../use-passkey-error";
import { UnlockPasswordForm } from "./unlock-password-form/unlock-password-form";

/**
 * App lock: shown instead of the app while the session is locked. Asks for the fingerprint
 * right away (where the browser allows it without a tap), with the password as a fallback.
 */
export const AppLockScreen = () => {
  const { t } = useTranslation("auth");
  const queryClient = useQueryClient();
  const router = useRouter();
  const errorMessage = usePasskeyErrorMessage();
  const signOut = useSignOut();
  const [busy, setBusy] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const asked = useRef(false);

  const onUnlocked = async () => {
    await queryClient.invalidateQueries();
    await router.invalidate();
  };

  const unlock = async ({ quiet }: { quiet: boolean }) => {
    setBusy(true);

    try {
      await unlockWithPasskey();
    } catch (error) {
      setBusy(false);

      // The automatic prompt fails quietly (no tap yet, or the browser wants one).
      if (!quiet) {
        toast.error(errorMessage(error));
      }

      return;
    }

    setBusy(false);
    await onUnlocked();
  };

  const askOnce = useEffectEvent(() => {
    if (asked.current) {
      return;
    }

    asked.current = true;
    void unlock({ quiet: true });
  });

  useEffect(() => {
    askOnce();
  }, []);

  return (
    <AuthLayout description={t("lock.description")} title={t("lock.title")}>
      <div className="flex flex-col gap-4">
        {usePassword ? (
          <UnlockPasswordForm onUnlocked={onUnlocked} />
        ) : (
          <Button
            disabled={busy}
            onClick={() => {
              void unlock({ quiet: false });
            }}
            size="block"
          >
            {busy ? <Loader2 className="animate-spin" /> : <Fingerprint />}
            {busy ? t("login.working") : t("lock.unlock")}
          </Button>
        )}
        <Button
          onClick={() => {
            setUsePassword((value) => !value);
          }}
          variant="link"
        >
          {usePassword ? t("lock.useFingerprint") : t("lock.usePassword")}
        </Button>
        <Button onClick={signOut} variant="link">
          {t("signOut")}
        </Button>
      </div>
    </AuthLayout>
  );
};
