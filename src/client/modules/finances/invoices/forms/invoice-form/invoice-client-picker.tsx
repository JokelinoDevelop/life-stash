import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { FieldErrors } from "@/components/form/field-errors";
import { ResponsivePicker } from "@/components/form/responsive-picker";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

import { ClientMonogram } from "../../../clients/client-monogram";
import type { InvoiceClientOption } from "./mapper";

const FIELD_ID = "clientId";

/**
 * Phones: the invoice's client as a searchable list in its own sheet (a plain select has
 * no search and opens over the form).
 */
export const InvoiceClientPicker = ({
  clients,
  description,
  errors,
  invalid,
  onBlur,
  onChange,
  value,
}: {
  clients: readonly InvoiceClientOption[];
  description?: string;
  errors: unknown[];
  invalid: boolean;
  onBlur: () => void;
  onChange: (clientId: string) => void;
  value: string;
}) => {
  const { t } = useTranslation("finances");
  const [open, setOpen] = useState(false);
  const selected = clients.find((client) => client.id === value);
  const label = t("invoices.form.client");

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={FIELD_ID}>{label}</FieldLabel>
      <ResponsivePicker
        onOpenChange={(next) => {
          setOpen(next);

          if (!next) {
            onBlur();
          }
        }}
        open={open}
        renderTrigger={(props) => (
          <Button
            {...props}
            aria-invalid={invalid}
            className="w-full"
            data-empty={selected === undefined}
            id={FIELD_ID}
            type="button"
            variant="field"
          >
            {selected !== undefined && (
              <ClientMonogram name={selected.name} size="xs" />
            )}
            <span className="truncate">
              {selected?.name ?? t("invoices.form.pickClient")}
            </span>
            <ChevronDown className="ml-auto opacity-60" />
          </Button>
        )}
        title={label}
      >
        <Command>
          <CommandInput placeholder={label} />
          <CommandList>
            <CommandEmpty>—</CommandEmpty>
            <CommandGroup>
              {clients.map((client) => (
                <CommandItem
                  key={client.id}
                  onSelect={() => {
                    onChange(client.id);
                    setOpen(false);
                    onBlur();
                  }}
                  value={`${client.name} ${client.id}`}
                >
                  <ClientMonogram name={client.name} size="xs" />
                  {client.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </ResponsivePicker>
      {description !== undefined && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrors errors={errors} show={invalid} />
    </Field>
  );
};
