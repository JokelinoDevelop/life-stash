import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { markLocked } from "@/lib/app-lock";
import { queryKeys } from "@/lib/query-keys";

const MINUTE_MS = 60_000;

/**
 * App lock: coming back after `lockAfterMinutes` in the background shows the lock screen
 * at once (no flash of the app), then asks the server, which has the final say.
 */
export const useLockOnResume = (lockAfterMinutes: number | null) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    let hiddenAt: number | null = null;

    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();

        return;
      }

      const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
      hiddenAt = null;

      if (lockAfterMinutes !== null && away >= lockAfterMinutes * MINUTE_MS) {
        markLocked(queryClient);
      }

      if (lockAfterMinutes !== null) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.authStatus });
      }
    };

    document.addEventListener("visibilitychange", onChange);

    return () => {
      document.removeEventListener("visibilitychange", onChange);
    };
  }, [lockAfterMinutes, queryClient]);
};
