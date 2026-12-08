import { CalendarX, Ellipsis } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useConfirm } from "@/components/app/confirm/confirm-context";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFormat } from "@/lib/format";

import { useClearPlannedSessions } from "../fitness.mutations";

export const CalendarDayMenu = ({ day }: { day: string }) => {
  const { t } = useTranslation("fitness");
  const confirm = useConfirm();
  const format = useFormat();
  const clear = useClearPlannedSessions();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("calendar.dayActions")}
        disabled={clear.isPending}
        render={<Button size="icon-compact" variant="ghost" />}
      >
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 max-w-[calc(100vw-1.5rem)]"
      >
        <DropdownMenuItem
          className="min-h-11 md:min-h-8"
          onClick={async () => {
            const ok = await confirm({
              confirmLabel: t("calendar.clearPlannedAction"),
              description: t("calendar.clearPlannedDescription", {
                date: format.date(day),
              }),
              title: t("calendar.clearPlannedTitle"),
              tone: "destructive",
            });

            if (ok) {
              clear.mutate(day);
            }
          }}
          variant="destructive"
        >
          <CalendarX />
          {t("calendar.clearPlanned")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
