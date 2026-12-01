import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { TINT_TILE } from "./tint";
import type { Tint } from "./tint";

export interface CarOption {
  id: string;
  name: string;
}

/** One thing to add: a tinted icon over a short label, three to a row. */
export const Tile = ({
  icon,
  label,
  onSelect,
  tint,
}: {
  icon: ReactNode;
  label: string;
  onSelect: () => void;
  tint: Tint;
}) => (
  <li>
    <button
      className="bg-background active:bg-accent flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-xl px-1 text-center text-sm font-medium transition-colors"
      onClick={onSelect}
      type="button"
    >
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-lg [&_svg]:size-5",
          TINT_TILE[tint]
        )}
      >
        {icon}
      </span>
      <span className="line-clamp-2 leading-tight">{label}</span>
    </button>
  </li>
);

export const Group = ({
  action,
  children,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  title: string;
}) => (
  <section className="flex flex-col gap-2">
    <div className="flex min-h-6 items-center justify-between gap-2 px-1">
      <h3 className="text-muted-foreground text-xs font-medium">{title}</h3>
      {action}
    </div>
    <ul className="grid grid-cols-3 gap-2">{children}</ul>
  </section>
);

export const CarPicker = ({
  cars,
  current,
  onPick,
}: {
  cars: CarOption[];
  current: string | null;
  onPick: (car: string) => void;
}) => (
  <ul className="divide-divider divide-y">
    {cars.map((car) => (
      <li key={car.id}>
        <button
          className="active:bg-accent flex min-h-13 w-full items-center gap-3 px-4 text-left font-medium transition-colors"
          onClick={() => {
            onPick(car.id);
          }}
          type="button"
        >
          <span className="min-w-0 flex-1 truncate">{car.name}</span>
          {car.id === current && <Check className="text-primary size-4" />}
        </button>
      </li>
    ))}
  </ul>
);
