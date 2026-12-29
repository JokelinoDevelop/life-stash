import { z } from "zod";

export const deleteUserParams = z.object({ userId: z.uuid() });
