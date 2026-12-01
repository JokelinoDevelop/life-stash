import { z } from "zod";

export const unlockPasswordRequest = z.object({
  password: z.string().min(1).max(128),
});
