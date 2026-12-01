import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/app/app-shell";
import { authStatusQuery } from "@/lib/session";

import { AppLockScreen } from "./app-lock-screen";
import { useLockOnResume } from "./use-lock-on-resume";

/** The signed-in app, or the lock screen while app lock has the session locked. */
export const AppGate = () => {
  const status = useQuery(authStatusQuery);
  useLockOnResume(status.data?.lockAfterMinutes ?? null);

  return status.data?.locked === true ? <AppLockScreen /> : <AppShell />;
};
