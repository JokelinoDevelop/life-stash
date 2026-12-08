import { z } from "zod";

import { isoDate } from "../../../../core/zod-primitives";

export const clearPlannedRequest = z.object({ from: isoDate });
