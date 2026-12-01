import { and, eq, gt, isNull, ne } from "drizzle-orm";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

import { sessions, users } from "../db/schema/core";
import type { AuthContext } from "./app-env";
import { randomToken, sha256Hex } from "./crypto";
import type { Db } from "./db";
import { unauthorized } from "./errors";

const SESSION_COOKIE = "ls_session";
const DAY_MS = 86_400_000;
const SESSION_DAYS = 90;
const REFRESH_WHEN_DAYS_LEFT = 60;
const MINUTE_MS = 60_000;

/** App lock: a session quiet for this long asks for a fingerprint or password again. */
export const APP_LOCK_IDLE_MINUTES = 5;

/** Activity is written at most this often, so open sessions don't write on every request. */
const ACTIVE_WRITE_EVERY_MS = MINUTE_MS;

const cookieOptions = (c: Context) => ({
  httpOnly: true,
  maxAge: SESSION_DAYS * 86_400,
  path: "/",
  sameSite: "Lax" as const,
  secure: new URL(c.req.url).protocol === "https:",
});

const expiryFromNow = () =>
  new Date(Date.now() + SESSION_DAYS * DAY_MS).toISOString();

/**
 * Signs in on this browser with a new session token. A session this browser already held is
 * removed, so signing in again (or confirming it's you) never leaves the old token valid.
 * Disabled accounts are refused here, so every sign-in path (password, passkey, recovery) stops.
 */
export const createSession = async (
  c: Context,
  db: Db,
  userId: string
): Promise<void> => {
  const [user] = await db
    .select({ disabledAt: users.disabledAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.disabledAt !== null) {
    throw unauthorized();
  }

  const previous = getCookie(c, SESSION_COOKIE);
  let lockEnabled = false;

  if (previous !== undefined && previous !== "") {
    // Signing in again on this browser keeps its app lock setting.
    const [old] = await db
      .delete(sessions)
      .where(eq(sessions.id, await sha256Hex(previous)))
      .returning({ lockEnabled: sessions.lockEnabled });

    lockEnabled = old?.lockEnabled ?? false;
  }

  const token = randomToken();
  await db.insert(sessions).values({
    expiresAt: expiryFromNow(),
    id: await sha256Hex(token),
    // A sign-in proves who it is, so it starts unlocked.
    lastActiveAt: new Date().toISOString(),
    lockEnabled,
    userId,
  });
  setCookie(c, SESSION_COOKIE, token, cookieOptions(c));
};

/** Resolves the current session, sliding its expiry when it gets old. */
export const readSession = async (
  c: Context,
  db: Db
): Promise<AuthContext | null> => {
  const token = getCookie(c, SESSION_COOKIE);

  if (token === undefined || token === "") {
    return null;
  }

  const sessionId = await sha256Hex(token);
  const nowIso = new Date().toISOString();

  const [row] = await db
    .select({
      createdAt: sessions.createdAt,
      expiresAt: sessions.expiresAt,
      householdId: users.householdId,
      isAdmin: users.isAdmin,
      lastActiveAt: sessions.lastActiveAt,
      lockEnabled: sessions.lockEnabled,
      userId: users.id,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.id, sessionId),
        gt(sessions.expiresAt, nowIso),
        isNull(users.disabledAt)
      )
    )
    .limit(1);

  if (!row) {
    return null;
  }

  const daysLeft = (Date.parse(row.expiresAt) - Date.now()) / DAY_MS;

  if (daysLeft < REFRESH_WHEN_DAYS_LEFT) {
    await db
      .update(sessions)
      .set({ expiresAt: expiryFromNow() })
      .where(eq(sessions.id, sessionId));
    setCookie(c, SESSION_COOKIE, token, cookieOptions(c));
  }

  const quietMs =
    row.lastActiveAt === null
      ? Number.POSITIVE_INFINITY
      : Date.now() - Date.parse(row.lastActiveAt);

  const locked = row.lockEnabled && quietMs > APP_LOCK_IDLE_MINUTES * MINUTE_MS;

  if (row.lockEnabled && !locked && quietMs > ACTIVE_WRITE_EVERY_MS) {
    await db
      .update(sessions)
      .set({ lastActiveAt: nowIso })
      .where(eq(sessions.id, sessionId));
  }

  // oxlint-disable-next-line sonarjs/shorthand-property-grouping -- conflicts with sort-keys
  return {
    householdId: row.householdId,
    isAdmin: row.isAdmin,
    lockEnabled: row.lockEnabled,
    locked,
    sessionCreatedAt: row.createdAt,
    sessionId,
    userId: row.userId,
  };
};

/** App lock: marks the session as just used, after a fingerprint or password check. */
export const unlockSession = async (
  db: Db,
  sessionId: string
): Promise<void> => {
  await db
    .update(sessions)
    .set({ lastActiveAt: new Date().toISOString() })
    .where(eq(sessions.id, sessionId));
};

/** Turns app lock on or off for this browser's session. */
export const setSessionLock = async (
  db: Db,
  sessionId: string,
  enabled: boolean
): Promise<void> => {
  await db
    .update(sessions)
    .set({ lastActiveAt: new Date().toISOString(), lockEnabled: enabled })
    .where(eq(sessions.id, sessionId));
};

/** Signs the user out everywhere except this browser (after changing how they sign in). */
export const endOtherSessions = async (
  db: Db,
  auth: { userId: string; sessionId: string }
): Promise<void> => {
  await db
    .delete(sessions)
    .where(
      and(eq(sessions.userId, auth.userId), ne(sessions.id, auth.sessionId))
    );
};

export const destroySession = async (c: Context, db: Db): Promise<void> => {
  const token = getCookie(c, SESSION_COOKIE);

  if (token !== undefined && token !== "") {
    await db.delete(sessions).where(eq(sessions.id, await sha256Hex(token)));
  }

  deleteCookie(c, SESSION_COOKIE, { path: "/" });
};
