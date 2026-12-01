import { MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface FooterAction {
  id: string;
  icon?: ReactNode;
  label: string;
  onSelect: () => void;
  /** Hard to take back (Void): red, and last in a menu under a separator. */
  destructive?: boolean;
}

const menuItem = (action: FooterAction) => (
  <DropdownMenuItem
    key={action.id}
    onClick={() => {
      action.onSelect();
    }}
    variant={action.destructive === true ? "destructive" : "default"}
  >
    {action.icon}
    {action.label}
  </DropdownMenuItem>
);

/** The rarer actions as menu items, destructive ones last under a separator. */
const MenuActions = ({ actions }: { actions: FooterAction[] }) => {
  const safe = actions.filter((action) => action.destructive !== true);
  const destructive = actions.filter((action) => action.destructive === true);

  return (
    <>
      {safe.map((action) => menuItem(action))}
      {safe.length > 0 && destructive.length > 0 && <DropdownMenuSeparator />}
      {destructive.map((action) => menuItem(action))}
    </>
  );
};

/**
 * Phones: the main action full width (48px) with the rest in a "…" menu
 * beside it, like every sheet footer, instead of a wrapping row of buttons.
 */
export const PhoneFooter = ({
  primary,
  secondary,
}: {
  primary: FooterAction;
  secondary: FooterAction[];
}) => {
  const { t } = useTranslation();

  return (
    <div className="border-divider pb-safe-2.5 flex shrink-0 items-center gap-2 border-t px-3 pt-2.5">
      {secondary.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                aria-label={t("actions.more")}
                className="size-12"
                size="icon-compact"
                variant="outline"
              />
            }
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56" side="top">
            <MenuActions actions={secondary} />
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <Button
        onClick={() => {
          primary.onSelect();
        }}
        size="submit"
      >
        {primary.icon}
        {primary.label}
      </Button>
    </div>
  );
};

/** On desktop only the PDF buttons carry an icon. */
const WITH_ICON = new Set(["download", "regenerate"]);

const FooterButton = ({
  action,
  variant,
}: {
  action: FooterAction;
  variant: "default" | "ghost" | "outline";
}) => {
  const handleClick = () => {
    action.onSelect();
  };

  return (
    <Button onClick={handleClick} size="compact" variant={variant}>
      {WITH_ICON.has(action.id) && action.icon}
      {action.label}
    </Button>
  );
};

/** Shown as buttons on the left; every other quiet action goes under "…". */
const ALWAYS_BUTTON = new Set(["edit"]);

/**
 * Desktop, always one row: "…" (Regenerate PDF, Void and the like) and Edit on the left;
 * the PDF, Duplicate and the main action on the right. A lone quiet action stays a button
 * instead of a one-item menu.
 */
export const DesktopFooter = ({
  end,
  primary,
  start,
}: {
  end: FooterAction[];
  primary: FooterAction[];
  start: FooterAction[];
}) => {
  const { t } = useTranslation();
  const rare = start.filter((action) => !ALWAYS_BUTTON.has(action.id));
  const inMenu = rare.length > 1 ? rare : [];
  const menuIds = new Set(inMenu.map((action) => action.id));
  const buttons = start.filter((action) => !menuIds.has(action.id));

  return (
    <div className="border-divider flex shrink-0 items-center gap-2 border-t px-5 py-3">
      {inMenu.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                aria-label={t("actions.more")}
                size="icon-compact"
                variant="ghost"
              />
            }
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52" side="top">
            <MenuActions actions={inMenu} />
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {buttons.map((action) => (
        <FooterButton action={action} key={action.id} variant="ghost" />
      ))}
      <span className="flex-1" />
      {end.map((action) => (
        <FooterButton action={action} key={action.id} variant="outline" />
      ))}
      {primary.map((action, index) => (
        <FooterButton
          action={action}
          key={action.id}
          variant={index === primary.length - 1 ? "default" : "outline"}
        />
      ))}
    </div>
  );
};
