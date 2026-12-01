import { createFileRoute, redirect } from "@tanstack/react-router";

import { setLocale } from "@/i18n";
import { authStatusQuery, preferencesQuery } from "@/lib/session";
import { AppGate } from "@/modules/auth/app-lock/app-gate";
import { financeDialogSearchFields } from "@/modules/finances/dialogs/finance-dialog-search";
import { fitnessDialogSearchFields } from "@/modules/fitness/dialogs/fitness-dialog-search";
import { entryDialogSearchSchema } from "@/modules/garage/entry-dialogs/entry-dialog-search";

export const Route = createFileRoute("/_app")({
  validateSearch: entryDialogSearchSchema
    .extend(financeDialogSearchFields)
    .extend(fitnessDialogSearchFields),
  beforeLoad: async ({ context, location }) => {
    // Both start at once (index.html preloads them before the scripts run);
    // preferences only matter once we know someone is signed in.
    context.queryClient.query(preferencesQuery).catch(() => {
      // Signed out: the redirect below handles it.
    });
    const status = await context.queryClient.query(authStatusQuery);

    if (status.setupRequired) {
      throw redirect({ to: "/setup" });
    }

    if (status.user === null) {
      throw redirect({ search: { redirect: location.href }, to: "/login" });
    }

    if (status.locked) {
      // The lock screen shows instead; data loads once it's unlocked.
      return;
    }

    const preferences = await context.queryClient.query(preferencesQuery);

    if (document.documentElement.lang !== preferences.locale) {
      await setLocale(preferences.locale);
    }
  },
  component: AppGate,
});
