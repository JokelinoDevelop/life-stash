import type { InferRequestType } from "hono/client";

import type { api } from "@/lib/api";

import type { UnlockPasswordFormValues } from "./schema";

type UnlockPasswordBody = InferRequestType<
  typeof api.auth.unlock.password.$post
>["json"];

export const unlockPasswordFormToRequest = (
  values: UnlockPasswordFormValues
): UnlockPasswordBody => ({ password: values.password });
