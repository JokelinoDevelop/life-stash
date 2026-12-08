import { z } from "zod";

import { isoDate } from "../../../../core/zod-primitives";

export const removeOccurrenceQuery = z.object({
  originalDate: isoDate,
  scheduleId: z.uuid(),
});
