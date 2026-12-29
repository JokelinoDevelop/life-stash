import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { app } from "../../app";
import { createDb } from "../../core/db";
import {
  authChallenges,
  households,
  invites,
  pendingFileDeletes,
  photos,
  sessions,
  userPreferences,
  users,
} from "../../db/schema/core";
import { fitnessWeightEntries } from "../../db/schema/fitness";
import { createTestHousehold, createTestMember } from "../../test/households";
import { createTestD1 } from "../../test/sqlite-d1";
import { drainFileDeletes } from "./file-cleanup";

const setup = async () => {
  const env = { DB: createTestD1().d1 };
  const db = createDb(env.DB);
  const admin = await createTestHousehold(db, "Admin");
  const member = await createTestHousehold(db, "Guest");
  await db
    .update(users)
    .set({ isAdmin: true })
    .where(eq(users.id, admin.userId));
  await db.insert(photos).values(
    [admin, member].map((person) => ({
      contentType: "image/jpeg",
      householdId: person.householdId,
      objectKey: `${person.householdId}/photo.jpg`,
      ownerId: crypto.randomUUID(),
      ownerType: "car" as const,
      sizeBytes: 100,
    }))
  );

  const remove = async (id: string, cookie = admin.cookie) =>
    await app.request(
      `http://localhost/api/admin/users/${id}`,
      {
        headers: { cookie, origin: "http://localhost" },
        method: "DELETE",
      },
      env
    );

  return { admin, db, member, remove };
};

describe("Delete account", () => {
  it("rejects non-admin, self and stale-session deletions", async () => {
    const { admin, db, member, remove } = await setup();
    await expect(remove(admin.userId, member.cookie)).resolves.toMatchObject({
      status: 403,
    });
    await expect(remove(admin.userId)).resolves.toMatchObject({ status: 400 });
    await db.update(sessions).set({ createdAt: new Date(0).toISOString() });
    const response = await remove(member.userId);
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "reauth_required" },
    });
    await expect(db.select().from(users)).resolves.toHaveLength(2);
  });

  it("deletes a disabled sole member and queues only their household files", async () => {
    const { admin, db, member, remove } = await setup();
    const { userId } = member;
    await db
      .update(users)
      .set({ disabledAt: new Date().toISOString() })
      .where(eq(users.id, userId));
    await db.insert(invites).values({
      createdByUserId: admin.userId,
      expiresAt: "2030-01-01",
      tokenHash: "hash",
      usedAt: "2026-01-01",
      usedByUserId: userId,
    });
    await db.insert(authChallenges).values({
      challenge: "test",
      expiresAt: "2030-01-01",
      purpose: "unlock",
      userId,
    });

    await expect(remove(userId)).resolves.toMatchObject({ status: 200 });

    await expect(db.select().from(households)).resolves.toMatchObject([
      { id: admin.householdId },
    ]);
    await expect(db.select().from(photos)).resolves.toMatchObject([
      { householdId: admin.householdId },
    ]);
    await expect(db.select().from(invites)).resolves.toStrictEqual([]);
    await expect(db.select().from(authChallenges)).resolves.toStrictEqual([]);
  });

  it("keeps failed file deletes for retry and clears successful ones", async () => {
    const { db, member, remove } = await setup();
    await remove(member.userId);
    await expect(remove(member.userId)).resolves.toMatchObject({ status: 404 });
    const remaining = new Set([member.householdId]);

    const storage = {
      purgeHouseholdPage: async (id: string) => {
        if (!remaining.delete(id)) {
          throw new Error("Storage unavailable");
        }

        return await Promise.resolve(true);
      },
    };

    await drainFileDeletes(db, storage);
    expect(remaining.size).toBe(0);
    await expect(db.select().from(pendingFileDeletes)).resolves.toMatchObject([
      { householdId: member.householdId },
    ]);

    await db.update(pendingFileDeletes).set({ verifyAfter: 0 });
    await drainFileDeletes(db, storage);
    await expect(db.select().from(pendingFileDeletes)).resolves.toHaveLength(1);
    remaining.add(member.householdId);
    await drainFileDeletes(db, storage);
    await expect(db.select().from(pendingFileDeletes)).resolves.toStrictEqual(
      []
    );
  });

  it("removes an active member's personal data while preserving other members and shared files", async () => {
    const { db, member, remove } = await setup();
    const { householdId, userId } = member;
    const other = await createTestMember(db, householdId, "Other");
    await db.insert(fitnessWeightEntries).values(
      [member, other].map((person) => ({
        date: "2026-01-01",
        householdId: member.householdId,
        userId: person.userId,
        weightGrams: 70_000,
      }))
    );

    await remove(userId);
    await expect(
      db.select().from(sessions).where(eq(sessions.userId, userId))
    ).resolves.toStrictEqual([]);
    await expect(
      db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId))
    ).resolves.toStrictEqual([]);
    await expect(db.select().from(fitnessWeightEntries)).resolves.toMatchObject(
      [{ userId: other.userId }]
    );
    await expect(db.select().from(photos)).resolves.toHaveLength(2);
    await expect(db.select().from(pendingFileDeletes)).resolves.toStrictEqual(
      []
    );
  });
});
