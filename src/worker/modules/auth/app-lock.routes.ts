import { count, eq } from "drizzle-orm";
import { Hono } from "hono";

import type { AppEnv } from "../../core/app-env";
import { badRequest, domainError } from "../../core/errors";
import { requireAuth, requireSession } from "../../core/middleware";
import {
  APP_LOCK_IDLE_MINUTES,
  setSessionLock,
  unlockSession,
} from "../../core/session";
import { validate } from "../../core/validate";
import { passkeys } from "../../db/schema/core";
import { consumeChallenge, storeChallenge } from "./challenges";
import type { GetAppLockResponse } from "./dto/get-app-lock.response";
import type { UnlockOptionsResponse } from "./dto/unlock-options.response";
import { unlockPasswordRequest } from "./dto/unlock-password.request";
import type { UnlockPasswordResponse } from "./dto/unlock-password.response";
import { unlockVerifyRequest } from "./dto/unlock-verify.request";
import type { UnlockVerifyResponse } from "./dto/unlock-verify.response";
import { updateAppLockRequest } from "./dto/update-app-lock.request";
import type { UpdateAppLockResponse } from "./dto/update-app-lock.response";
import { unlockOptions, verifyAuthentication } from "./passkeys.service";
import { verifyOwnPassword } from "./password.service";
import { relyingPartyFor } from "./relying-party";

/**
 * Unlocking a locked session (app lock), with a fingerprint-checked passkey or the password.
 * These answer while the session is locked. Mounted under `/api/auth`.
 */
export const unlockRoutes = new Hono<AppEnv>()
  .use("/unlock/*", requireSession)
  .post("/unlock/options", async (c) => {
    const { userId } = c.var.auth;

    const options = await unlockOptions(
      c.var.db,
      relyingPartyFor(c.req.url),
      userId
    );

    const challengeId = await storeChallenge(c.var.db, {
      challenge: options.challenge,
      purpose: "unlock",
      userId,
    });

    const body: UnlockOptionsResponse = { challengeId, options };

    return c.json(body);
  })
  .post("/unlock/verify", validate("json", unlockVerifyRequest), async (c) => {
    const { challengeId, response } = c.req.valid("json");
    const { userId, sessionId } = c.var.auth;
    const stored = await consumeChallenge(c.var.db, challengeId, "unlock");

    if (stored.userId !== userId) {
      throw badRequest();
    }

    const owner = await verifyAuthentication(
      c.var.db,
      relyingPartyFor(c.req.url),
      response,
      { expectedChallenge: stored.challenge, requireUserVerification: true }
    );

    // Someone else's passkey on this device must not open this account.
    if (owner !== userId) {
      throw badRequest();
    }

    await unlockSession(c.var.db, sessionId);
    const body: UnlockVerifyResponse = { ok: true };

    return c.json(body);
  })
  .post(
    "/unlock/password",
    validate("json", unlockPasswordRequest),
    async (c) => {
      const { userId, sessionId } = c.var.auth;
      await verifyOwnPassword(c.var.db, userId, c.req.valid("json").password);
      await unlockSession(c.var.db, sessionId);
      const body: UnlockPasswordResponse = { ok: true };

      return c.json(body);
    }
  );

/** Turning app lock on or off for this browser. Mounted under `/api/account`. */
export const accountAppLockRoutes = new Hono<AppEnv>()
  .use("/app-lock", requireAuth)
  .get("/app-lock", (c) => {
    const body: GetAppLockResponse = {
      enabled: c.var.auth.lockEnabled,
      idleMinutes: APP_LOCK_IDLE_MINUTES,
    };

    return c.json(body);
  })
  .put("/app-lock", validate("json", updateAppLockRequest), async (c) => {
    const { enabled } = c.req.valid("json");

    if (enabled) {
      const [row] = await c.var.db
        .select({ total: count() })
        .from(passkeys)
        .where(eq(passkeys.userId, c.var.auth.userId));

      if ((row?.total ?? 0) === 0) {
        throw domainError("account.app_lock_needs_passkey");
      }
    }

    await setSessionLock(c.var.db, c.var.auth.sessionId, enabled);
    const body: UpdateAppLockResponse = { enabled };

    return c.json(body);
  });
