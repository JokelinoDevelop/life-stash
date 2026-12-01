import { z } from "zod";

export const updateAppLockRequest = z.object({
  enabled: z.boolean(),
});
