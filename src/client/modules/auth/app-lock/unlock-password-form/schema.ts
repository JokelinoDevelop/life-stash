import { z } from "zod";

export const unlockPasswordFormSchema = z.object({
  password: z.string().min(1, "validation.required"),
});

export type UnlockPasswordFormValues = z.infer<typeof unlockPasswordFormSchema>;

export const unlockPasswordFormDefaults: UnlockPasswordFormValues = {
  password: "",
};
