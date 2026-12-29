import { asc, eq, sql } from "drizzle-orm";

import type { Db } from "../../core/db";
import type { PhotoStorage } from "../../core/photo-storage";
import { pendingFileDeletes } from "../../db/schema/core";

// Keep Worker subrequests bounded, even with a large backlog.
const FILES_PER_RUN = 32;
const HOUSEHOLDS_PER_RUN = 4;

export const drainFileDeletes = async (
  db: Db,
  storage: Pick<PhotoStorage, "purgeHouseholdPage"> | null
): Promise<void> => {
  if (!storage) {
    return;
  }

  const jobs = await db
    .select()
    .from(pendingFileDeletes)
    .orderBy(asc(pendingFileDeletes.verifyAfter))
    .limit(HOUSEHOLDS_PER_RUN);

  await Promise.all(
    jobs.map(async ({ householdId, verifyAfter }) => {
      const matches = eq(pendingFileDeletes.householdId, householdId);
      // A signed upload can still finish after deletion. Sweep again after it expires.
      const canFinish = Date.now() / 1000 >= verifyAfter;

      try {
        const complete = await storage.purgeHouseholdPage(
          householdId,
          Math.floor(FILES_PER_RUN / jobs.length)
        );

        if (complete && canFinish) {
          await db.delete(pendingFileDeletes).where(matches);

          return;
        }
      } catch (error) {
        console.warn("Household file deletion failed, will retry", error);
      }

      if (canFinish) {
        await db
          .update(pendingFileDeletes)
          .set({ verifyAfter: sql`unixepoch()` })
          .where(matches);
      }
    })
  );
};
