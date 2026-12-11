import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCommandMenu } from "@/components/app/command-menu-context";
import { HouseholdName } from "@/components/app/household-name";
import { PageHeader } from "@/components/app/page-header";
import { PageSkeleton } from "@/components/app/page-skeleton";
import { QuickAdd } from "@/components/app/quick-add";
import { useIsDesktop } from "@/components/app/responsive-dialog";
import { Button } from "@/components/ui/button";
import { cached, warm } from "@/lib/warm";
import { overviewQuery } from "@/modules/finances/overview/overview.queries";
import { fitnessOverviewQuery } from "@/modules/fitness/fitness.queries";
import { carsQuery } from "@/modules/garage/cars/cars.queries";
import { householdOverviewQuery } from "@/modules/garage/household/household.queries";
import { useTodayLabel } from "@/modules/today/today-hero";
import { TodayView } from "@/modules/today/today-view";

const TodayPage = () => {
  const { t } = useTranslation("today");
  const { t: tc } = useTranslation("command");
  const { open: handleOpenMenu } = useCommandMenu();
  const date = useTodayLabel();

  const desktop = useIsDesktop();

  if (desktop) {
    return (
      <div className="bg-background min-h-[calc(100dvh-var(--spacing)*4-2px)] rounded-lg">
        <div className="mx-auto max-w-screen-2xl px-6 py-7 xl:px-10 xl:py-9">
          <header className="mb-7 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                {t("title")}
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">{date}</p>
            </div>
            <QuickAdd desktop />
          </header>
          <TodayView />
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        actions={
          <Button
            aria-label={tc("search")}
            className="md:hidden"
            onClick={handleOpenMenu}
            size="icon-compact"
            variant="ghost"
          >
            <Search />
          </Button>
        }
        eyebrow={date}
        account
        mobileTop={<HouseholdName className="-ml-1" />}
        title={t("title")}
      />
      <TodayView />
    </>
  );
};

export const Route = createFileRoute("/_app/")({
  loader: async ({ context: { queryClient } }) => {
    await warm(
      queryClient.query(cached(householdOverviewQuery)),
      queryClient.query(cached(carsQuery(false))),
      queryClient.query(cached(overviewQuery())),
      queryClient.query(cached(fitnessOverviewQuery))
    );
  },
  pendingComponent: () => <PageSkeleton eyebrow rows={4} sections={2} />,
  component: TodayPage,
});
