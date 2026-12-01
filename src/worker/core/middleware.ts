import type { Context } from "hono";
import { createMiddleware } from "hono/factory";

import type { AppEnv, PublicEnv } from "./app-env";
import { Container } from "./container";
import { createDb } from "./db";
import { ApiError, unauthorized } from "./errors";
import { readSession } from "./session";

export const noStore = createMiddleware<PublicEnv>(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

export const withDb = createMiddleware<PublicEnv>(async (c, next) => {
  c.set("db", createDb(c.env.DB));

  await next();
});

const authenticate = async (
  c: Context<AppEnv>,
  options: { allowLocked: boolean }
): Promise<void> => {
  const auth = await readSession(c, c.var.db);

  if (!auth) {
    throw unauthorized();
  }

  if (auth.locked && !options.allowLocked) {
    throw new ApiError(423, "locked", "Unlock the app to continue");
  }

  c.set("auth", auth);
  c.set(
    "container",
    new Container({
      db: c.var.db,
      defer: (work) => {
        c.executionCtx.waitUntil(work);
      },
      env: c.env,
      householdId: auth.householdId,
      userId: auth.userId,
    })
  );
};

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  await authenticate(c, { allowLocked: false });
  await next();
});

/** Like `requireAuth`, but also lets a locked session through (only for unlocking). */
export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  await authenticate(c, { allowLocked: true });
  await next();
});

/** After `requireAuth`: only admins (they invite people and manage accounts). */
export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  if (!c.var.auth.isAdmin) {
    throw new ApiError(403, "forbidden");
  }

  await next();
});
