import { z } from "zod";

import { authenticationResponseSchema } from "../webauthn-schemas";

export const unlockVerifyRequest = z.object({
  challengeId: z.uuid(),
  response: authenticationResponseSchema,
});
