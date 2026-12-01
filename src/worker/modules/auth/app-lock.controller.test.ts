import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { app } from "../../app";
import { sha256Hex } from "../../core/crypto";
import { createDb } from "../../core/db";
import type { Db } from "../../core/db";
import { hashPassword } from "../../core/password";
import { passkeys, sessions, users } from "../../db/schema/core";
import { createTestHousehold } from "../../test/households";
import { createTestD1 } from "../../test/sqlite-d1";

const ORIGIN = "http://localhost";
const PASSWORD = "correct horse battery";
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const IDLE_MINUTES = 5;

interface Env {
  DB: D1Database;
}

const send = async (
  env: Env,
  method: string,
  path: string,
  options: { cookie?: string; body?: unknown } = {}
) =>
  await app.request(
    `${ORIGIN}/api${path}`,
    {
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      headers: {
        "content-type": "application/json",
        cookie: options.cookie ?? "",
        origin: ORIGIN,
      },
      method,
    },
    env
  );

const addSession = async (
  db: Db,
  userId: string
): Promise<{ cookie: string; id: string }> => {
  const token = crypto.randomUUID();
  const id = await sha256Hex(token);
  await db.insert(sessions).values({
    expiresAt: new Date(Date.now() + 90 * DAY_MS).toISOString(),
    lastActiveAt: new Date().toISOString(),
    id,
    userId,
  });

  return { cookie: `ls_session=${token}`, id };
};

/** Pretends the app sat in the background for `minutes`. */
const goQuiet = async (db: Db, sessionId: string, minutes: number) => {
  await db
    .update(sessions)
    .set({
      lastActiveAt: new Date(Date.now() - minutes * MINUTE_MS).toISOString(),
    })
    .where(eq(sessions.id, sessionId));
};

describe("app lock", () => {
  let env: Env = { DB: createTestD1().d1 };
  let db = createDb(env.DB);
  let userId = "";
  let session = { cookie: "", id: "" };

  beforeEach(async () => {
    env = { DB: createTestD1().d1 };
    db = createDb(env.DB);
    await createTestHousehold(db, "Owner");
    const [user] = await db.select().from(users);
    userId = user?.id ?? "";
    await db
      .update(users)
      .set({
        email: "owner@example.com",
        passwordHash: await hashPassword(PASSWORD),
      })
      .where(eq(users.id, userId));
    session = await addSession(db, userId);
  });

  const addPasskey = async () => {
    await db.insert(passkeys).values({
      counter: 0,
      deviceName: "Phone",
      id: "credential-1",
      publicKey: "AAAA",
      userId,
    });
  };

  const enable = async () => {
    await addPasskey();

    const response = await send(env, "PUT", "/account/app-lock", {
      body: { enabled: true },
      cookie: session.cookie,
    });

    expect(response.status).toBe(200);
  };

  it("needs a passkey before it can be turned on", async () => {
    const response = await send(env, "PUT", "/account/app-lock", {
      body: { enabled: true },
      cookie: session.cookie,
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "account.app_lock_needs_passkey" },
    });
  });

  it("stays open while used and locks after a quiet spell", async () => {
    await enable();

    const open = await send(env, "GET", "/settings/preferences", {
      cookie: session.cookie,
    });

    expect(open.status).toBe(200);

    await goQuiet(db, session.id, IDLE_MINUTES + 1);

    const locked = await send(env, "GET", "/settings/preferences", {
      cookie: session.cookie,
    });

    expect(locked.status).toBe(423);

    const status = await send(env, "GET", "/auth/status", {
      cookie: session.cookie,
    });

    await expect(status.json()).resolves.toMatchObject({ locked: true });
  });

  it("never locks when it is off", async () => {
    await goQuiet(db, session.id, 60);

    const open = await send(env, "GET", "/settings/preferences", {
      cookie: session.cookie,
    });

    expect(open.status).toBe(200);
  });

  it("unlocks with the password and refuses a wrong one", async () => {
    await enable();
    await goQuiet(db, session.id, IDLE_MINUTES + 1);

    const wrong = await send(env, "POST", "/auth/unlock/password", {
      body: { password: "nope" },
      cookie: session.cookie,
    });

    expect(wrong.status).toBe(401);

    const right = await send(env, "POST", "/auth/unlock/password", {
      body: { password: PASSWORD },
      cookie: session.cookie,
    });

    expect(right.status).toBe(200);

    const open = await send(env, "GET", "/settings/preferences", {
      cookie: session.cookie,
    });

    expect(open.status).toBe(200);
  });

  it("offers only the user's own passkeys with fingerprint required", async () => {
    await enable();
    await goQuiet(db, session.id, IDLE_MINUTES + 1);

    const response = await send(env, "POST", "/auth/unlock/options", {
      cookie: session.cookie,
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      options: {
        allowCredentials: [{ id: "credential-1" }],
        userVerification: "required",
      },
    });
  });

  it("can't be turned off while locked", async () => {
    await enable();
    await goQuiet(db, session.id, IDLE_MINUTES + 1);

    const response = await send(env, "PUT", "/account/app-lock", {
      body: { enabled: false },
      cookie: session.cookie,
    });

    expect(response.status).toBe(423);
  });

  it("keeps the setting when signing in again on the same browser", async () => {
    await enable();
    const before = await db.select({ id: sessions.id }).from(sessions);

    const response = await send(env, "POST", "/auth/login/password", {
      body: { email: "owner@example.com", password: PASSWORD },
      cookie: session.cookie,
    });

    expect(response.status).toBe(200);

    const rows = await db
      .select({ id: sessions.id, lockEnabled: sessions.lockEnabled })
      .from(sessions);

    const added = rows.filter(
      (row) => !before.some((old) => old.id === row.id)
    );

    expect(rows.some((row) => row.id === session.id)).toBeFalsy();
    expect(added).toStrictEqual([{ id: added[0]?.id, lockEnabled: true }]);
  });

  it("needs a session", async () => {
    const response = await send(env, "POST", "/auth/unlock/options");

    expect(response.status).toBe(401);
  });
});
