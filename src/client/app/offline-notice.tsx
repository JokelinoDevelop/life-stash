import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const OFFLINE_TOAST_ID = "offline";

/**
 * While the device is offline, one toast that stays says so (pages show what
 * they already loaded, or their error with Retry); it goes when the
 * connection comes back.
 */
export const OfflineNotice = () => {
  const { t } = useTranslation();

  useEffect(() => {
    const show = () => {
      toast.warning(t("offline.notice"), {
        duration: Number.POSITIVE_INFINITY,
        id: OFFLINE_TOAST_ID,
      });
    };

    const hide = () => {
      toast.dismiss(OFFLINE_TOAST_ID);
    };

    if (!navigator.onLine) {
      show();
    }

    window.addEventListener("offline", show);
    window.addEventListener("online", hide);

    return () => {
      window.removeEventListener("offline", show);
      window.removeEventListener("online", hide);
    };
  }, [t]);

  return null;
};
