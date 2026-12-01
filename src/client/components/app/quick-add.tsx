import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Dumbbell,
  Fuel,
  FileText,
  Plus,
  Scale,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useFinanceDialog } from "@/modules/finances/dialogs/use-finance-dialog";
import { useFitnessDialog } from "@/modules/fitness/dialogs/use-fitness-dialog";
import { carsQuery } from "@/modules/garage/cars/cars.queries";
import { useEntryDialog } from "@/modules/garage/entry-dialogs/use-entry-dialog";

import { CarPicker, Group, Tile } from "./quick-add-parts";
import type { CarOption } from "./quick-add-parts";

type CarEntry = "service" | "expense";

/** The car Quick add logs for, remembered between visits (per device). */
const LAST_CAR_KEY = "lifestash.quickAddCar";

const readLastCar = (): string | null => {
  try {
    return localStorage.getItem(LAST_CAR_KEY);
  } catch {
    return null;
  }
};

const storeLastCar = (id: string) => {
  try {
    localStorage.setItem(LAST_CAR_KEY, id);
  } catch {
    // Storage can be unavailable (private mode); the choice lasts this session.
  }
};

/** The first step: what to add, grouped by module. Car entries only with a car. */
const WhatToAdd = ({
  car,
  hasSeveralCars,
  onCarEntry,
  onChangeCar,
  onClose,
}: {
  car: CarOption | null;
  hasSeveralCars: boolean;
  onCarEntry: (dialog: CarEntry) => void;
  onChangeCar: () => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const financeDialog = useFinanceDialog();
  const fitnessDialog = useFitnessDialog();

  return (
    <div className="flex flex-col gap-5 px-4">
      <Group title={t("quickAdd.money")}>
        <Tile
          icon={<ArrowUpRight />}
          label={t("quickAdd.expense")}
          onSelect={() => {
            onClose();
            void financeDialog.open({
              dialog: "transaction",
              entryKind: "expense",
            });
          }}
          tint="orange"
        />
        <Tile
          icon={<ArrowDownLeft />}
          label={t("quickAdd.income")}
          onSelect={() => {
            onClose();
            void financeDialog.open({
              dialog: "transaction",
              entryKind: "income",
            });
          }}
          tint="green"
        />
        <Tile
          icon={<FileText />}
          label={t("quickAdd.invoice")}
          onSelect={() => {
            onClose();
            void financeDialog.open({ dialog: "invoice" });
          }}
          tint="blue"
        />
      </Group>
      {car !== null && (
        <Group
          action={
            hasSeveralCars ? (
              <button
                className="text-primary relative flex items-center gap-0.5 text-xs font-medium after:absolute after:-inset-x-2 after:-inset-y-3"
                onClick={onChangeCar}
                type="button"
              >
                {car.name}
                <ChevronDown className="size-3.5" />
              </button>
            ) : (
              <span className="text-muted-foreground truncate text-xs">
                {car.name}
              </span>
            )
          }
          title={t("quickAdd.car")}
        >
          <Tile
            icon={<Fuel />}
            label={t("quickAdd.carExpense")}
            onSelect={() => {
              onCarEntry("expense");
            }}
            tint="amber"
          />
          <Tile
            icon={<Wrench />}
            label={t("quickAdd.service")}
            onSelect={() => {
              onCarEntry("service");
            }}
            tint="slate"
          />
        </Group>
      )}
      <Group title={t("quickAdd.fitness")}>
        <Tile
          icon={<Dumbbell />}
          label={t("quickAdd.session")}
          onSelect={() => {
            onClose();
            void fitnessDialog.open({ dialog: "session" });
          }}
          tint="purple"
        />
        <Tile
          icon={<Scale />}
          label={t("quickAdd.weight")}
          onSelect={() => {
            onClose();
            void fitnessDialog.open({ dialog: "weight" });
          }}
          tint="teal"
        />
      </Group>
    </div>
  );
};

/**
 * The tab bar's middle button: a bottom sheet of tiles to log the common
 * things from any screen, grouped Money · Car · Fitness. Car entries go to
 * the car whose page you're on, or else the one used last (changed from the
 * Car group's heading), so they open in one tap.
 */
export const QuickAdd = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [pickingCar, setPickingCar] = useState(false);
  const [carId, setCarId] = useState<string | null>(readLastCar);
  // A car chosen in this sheet wins over the page's car until the sheet closes.
  const [picked, setPicked] = useState<string | null>(null);
  const cars = useQuery(carsQuery(false));
  const entryDialog = useEntryDialog();

  const active = (cars.data?.cars ?? []).filter(
    (car) => car.archivedAt === null
  );

  // On a car's page, car entries are for that car; elsewhere, the one used last.
  const { carId: pageCarId } = useParams({ strict: false });

  const preferred = [picked, pageCarId, carId];

  const car =
    preferred
      .map((id) => active.find((option) => option.id === id))
      .find((option) => option !== undefined) ??
    active[0] ??
    null;

  const close = () => {
    setOpen(false);
  };

  const openCarEntry = (dialog: CarEntry) => {
    if (car === null) {
      return;
    }

    storeLastCar(car.id);
    close();
    void entryDialog.open({ car: car.id, dialog });
  };

  return (
    <Drawer
      onOpenChange={(next) => {
        setOpen(next);

        if (!next) {
          setPickingCar(false);
          setPicked(null);
        }
      }}
      open={open}
    >
      <button
        aria-label={t("nav.quickAdd")}
        className="bg-primary text-primary-foreground shadow-primary/30 flex size-12 shrink-0 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95"
        onClick={() => {
          setOpen(true);
        }}
        type="button"
      >
        <Plus className="size-6" strokeWidth={2} />
      </button>
      <DrawerContent>
        <div className="pb-safe-4 flex flex-col">
          <div className="flex min-h-12 items-center gap-1 px-2 pt-2">
            {pickingCar && (
              <button
                aria-label={t("actions.back")}
                className="text-muted-foreground flex size-11 items-center justify-center rounded-md"
                onClick={() => {
                  setPickingCar(false);
                }}
                type="button"
              >
                <ArrowLeft className="size-5" />
              </button>
            )}
            <div className="px-2">
              <DrawerTitle>
                {pickingCar ? t("nav.pickCar") : t("nav.quickAdd")}
              </DrawerTitle>
            </div>
          </div>
          {pickingCar ? (
            <CarPicker
              cars={active}
              current={car?.id ?? null}
              onPick={(id) => {
                setCarId(id);
                setPicked(id);
                storeLastCar(id);
                setPickingCar(false);
              }}
            />
          ) : (
            <WhatToAdd
              car={car}
              hasSeveralCars={active.length > 1}
              onCarEntry={openCarEntry}
              onChangeCar={() => {
                setPickingCar(true);
              }}
              onClose={close}
            />
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
};
