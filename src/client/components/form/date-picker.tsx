import {
  addDays,
  isIsoDate,
  parseIsoDate,
  parseTypedDate,
} from "@shared/domain/dates";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { enGB, mk } from "react-day-picker/locale";
import { useTranslation } from "react-i18next";

import { useIsDesktop } from "@/components/app/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useFormat } from "@/lib/format";
import { todayIso } from "@/lib/partial-date";
import { cn } from "@/lib/utils";

import { PickerSheet } from "./picker-sheet";

const FIRST_YEAR = 1950;
const YEARS_AHEAD = 10;

/** Local midnight of an ISO date, which is what the calendar works in. */
const isoToDate = (iso: string): Date | undefined => {
  if (!isIsoDate(iso)) {
    return undefined;
  }

  const { year, month, day } = parseIsoDate(iso);

  return new Date(year, month - 1, day);
};

const dateToIso = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
};

/** "Today", "Yesterday" or the formatted date. */
/** Today / Yesterday, else the date; `short` drops this year's year ("02.11") for chips. */
const useDateLabel = () => {
  const { t } = useTranslation();
  const format = useFormat();

  return (iso: string, short = false): string => {
    const today = todayIso();

    if (iso === today) {
      return t("date.today");
    }

    if (iso === addDays(today, -1)) {
      return t("date.yesterday");
    }

    return short && iso.slice(0, 4) === today.slice(0, 4)
      ? format.shortDate(iso)
      : format.date(iso);
  };
};

const TypedDateInput = ({ onPick }: { onPick: (iso: string) => void }) => {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);

  return (
    <Input
      aria-invalid={invalid}
      aria-label={t("date.type")}
      className="h-8 w-full"
      onChange={(event) => {
        setText(event.target.value);
        setInvalid(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter") {
          return;
        }

        // Enter picks the typed date; it must not submit the form behind.
        event.preventDefault();
        event.stopPropagation();
        const iso = parseTypedDate(text);

        if (iso === null) {
          setInvalid(true);
        } else {
          onPick(iso);
        }
      }}
      placeholder={t("date.typePlaceholder")}
      value={text}
    />
  );
};

/** A quick pick in the footer ("Today", "Yesterday"), pressed when it is the chosen date. */
const QuickPick = ({
  active,
  label,
  onPick,
}: {
  active: boolean;
  label: string;
  onPick: () => void;
}) => (
  <Button
    aria-pressed={active}
    onClick={onPick}
    size="sm"
    type="button"
    variant="chip"
  >
    {label}
  </Button>
);

export interface DateQuickPick {
  label: string;
  /** `YYYY-MM-DD`. */
  value: string;
}

export interface DatePickerProps {
  /** `YYYY-MM-DD`, or "" for no date. */
  value: string;
  onChange: (value: string) => void;
  /** Called when the picker closes, so the field counts as touched. */
  onBlur?: () => void;
  id?: string;
  invalid?: boolean;
  /** Offer "Clear" (for optional dates). */
  clearable?: boolean;
  placeholder?: string;
  /** `field`: full-width like an input. `chip`: a small inline button. */
  variant?: "field" | "chip";
  /**
   * Dates that chips beside the picker already offer (Today, Yesterday): while one of
   * them is chosen the picker shows just its calendar icon, so the label isn't repeated.
   */
  quickDates?: readonly string[];
  /** Quick picks under the calendar instead of Today / Yesterday (e.g. "+14 days" for a due date). */
  quickPicks?: readonly DateQuickPick[];
  "aria-label"?: string;
}

/** Typed entry, the calendar and Today / Yesterday / Clear: the same in a popover or a sheet. */
const PickerPanel = ({
  autoFocusCalendar,
  clearable,
  onPick,
  quickPicks,
  value,
}: {
  autoFocusCalendar: boolean;
  clearable: boolean;
  onPick: (iso: string) => void;
  quickPicks?: readonly DateQuickPick[];
  value: string;
}) => {
  const { t, i18n } = useTranslation();
  const selected = isoToDate(value);
  const today = todayIso();

  const picks = quickPicks ?? [
    { label: t("date.today"), value: today },
    { label: t("date.yesterday"), value: addDays(today, -1) },
  ];

  return (
    <>
      {/* Typing a date is for keyboards; phones pick on the calendar. */}
      {autoFocusCalendar && (
        <div className="border-divider border-b p-2">
          <TypedDateInput onPick={onPick} />
        </div>
      )}
      <Calendar
        autoFocus={autoFocusCalendar}
        captionLayout="dropdown"
        defaultMonth={selected ?? isoToDate(today)}
        endMonth={new Date(Number(today.slice(0, 4)) + YEARS_AHEAD, 11)}
        locale={i18n.language === "mk" ? mk : enGB}
        mode="single"
        onSelect={(date) => {
          if (date !== undefined) {
            onPick(dateToIso(date));
          }
        }}
        selected={selected}
        startMonth={new Date(FIRST_YEAR, 0)}
        variant="popover"
      />
      <div className="border-divider flex flex-wrap items-center gap-1 border-t p-2">
        {picks.map((pick) => (
          <QuickPick
            active={value === pick.value}
            key={pick.value}
            label={pick.label}
            onPick={() => {
              onPick(pick.value);
            }}
          />
        ))}
        {clearable && (
          <Button
            className="ml-auto"
            disabled={value === ""}
            onClick={() => {
              onPick("");
            }}
            size="xs"
            type="button"
            variant="ghost"
          >
            {t("date.clear")}
          </Button>
        )}
      </div>
    </>
  );
};

/** shadcn date picker: a button that opens a calendar with Today / Yesterday and typed entry. */
export const DatePicker = ({
  value,
  onChange,
  onBlur,
  id,
  invalid = false,
  clearable = false,
  placeholder,
  variant = "field",
  quickDates,
  quickPicks,
  "aria-label": ariaLabel,
}: DatePickerProps) => {
  const { t } = useTranslation();
  const label = useDateLabel();
  const isDesktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const empty = !isIsoDate(value);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);

    if (!next) {
      onBlur?.();
    }
  };

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
    onBlur?.();
  };

  const text = empty
    ? (placeholder ?? t("date.pick"))
    : label(value, variant === "chip");

  const triggerProps = {
    "aria-invalid": invalid,
    "aria-label": ariaLabel,
    className: cn(variant === "field" && "w-full"),
    "data-empty": empty,
    size: variant === "chip" ? ("chip" as const) : ("default" as const),
    type: "button" as const,
    variant: "field" as const,
    id,
  };

  const iconOnly = quickDates?.includes(value) === true;

  const triggerContent = (
    <>
      <CalendarDays />
      {iconOnly ? (
        <span className="sr-only">{text}</span>
      ) : (
        <span className="truncate tabular-nums">{text}</span>
      )}
    </>
  );

  const panel = (
    <PickerPanel
      autoFocusCalendar={isDesktop}
      clearable={clearable}
      onPick={pick}
      quickPicks={quickPicks}
      value={value}
    />
  );

  // Phones: the same calendar in its own bottom sheet (nested in a form sheet).
  if (!isDesktop) {
    return (
      <>
        <Button
          {...triggerProps}
          onClick={() => {
            setOpen(true);
          }}
        >
          {triggerContent}
        </Button>
        <PickerSheet
          onOpenChange={handleOpenChange}
          open={open}
          title={ariaLabel ?? t("date.pick")}
        >
          {panel}
        </PickerSheet>
      </>
    );
  }

  return (
    <Popover onOpenChange={handleOpenChange} open={open}>
      <PopoverTrigger render={<Button {...triggerProps} />}>
        {triggerContent}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[18.5rem]"
        collisionPadding={8}
        variant="bare"
      >
        {panel}
      </PopoverContent>
    </Popover>
  );
};
