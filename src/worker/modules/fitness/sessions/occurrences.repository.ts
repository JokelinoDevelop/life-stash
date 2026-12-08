import { addDays } from "@shared/domain/dates";
import {
  and,
  eq,
  exists,
  gte,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  or,
  sql,
} from "drizzle-orm";

import type { Db } from "../../../core/db";
import { fitnessSchedules, fitnessSessions } from "../../../db/schema/fitness";
import type { SessionRow } from "./sessions.repository";
import type { OccurrenceKey, OccurrencePatch } from "./sessions.types";

const occurrenceIndex = {
  target: [fitnessSessions.scheduleId, fitnessSessions.originalDate],
  targetWhere: isNotNull(fitnessSessions.scheduleId),
};

/** Writes weekly occurrences and clears the current user's plan. */
export class OccurrencesRepository {
  readonly #db: Db;
  readonly #householdId: string;
  readonly #userId: string;

  constructor(db: Db, householdId: string, userId: string) {
    this.#db = db;
    this.#householdId = householdId;
    this.#userId = userId;
  }

  #mySessions() {
    return and(
      eq(fitnessSessions.householdId, this.#householdId),
      eq(fitnessSessions.userId, this.#userId)
    );
  }

  #mySchedules() {
    return and(
      eq(fitnessSchedules.householdId, this.#householdId),
      eq(fitnessSchedules.userId, this.#userId)
    );
  }

  #insertOccurrence(
    { originalDate, scheduleId }: OccurrenceKey,
    patch: OccurrencePatch,
    now: string,
    removedAt: string | null
  ) {
    const inSchedule = and(
      lte(fitnessSchedules.startDate, originalDate),
      or(
        isNull(fitnessSchedules.endDate),
        gte(fitnessSchedules.endDate, originalDate)
      )
    );

    const savedOccurrence = this.#db
      .select({ id: fitnessSessions.id })
      .from(fitnessSessions)
      .where(
        and(
          this.#mySessions(),
          eq(fitnessSessions.scheduleId, scheduleId),
          eq(fitnessSessions.originalDate, originalDate)
        )
      );

    // Recheck the rule in the write. Removal can also act on a saved session
    // whose original date has since fallen outside the rule.
    const allowed =
      removedAt === null ? inSchedule : or(inSchedule, exists(savedOccurrence));

    return this.#db.insert(fitnessSessions).select(
      this.#db
        .select({
          createdAt: sql`${now}`.as("created_at"),
          date: sql`${patch.date ?? originalDate}`.as("date"),
          durationMinutes: sql`${patch.durationMinutes ?? null}`.as(
            "duration_minutes"
          ),
          householdId: fitnessSchedules.householdId,
          id: sql`${crypto.randomUUID()}`.as("id"),
          note: sql`${patch.note ?? null}`.as("note"),
          originalDate: sql`${originalDate}`.as("original_date"),
          removedAt: sql`${removedAt}`.as("removed_at"),
          scheduleId: fitnessSchedules.id,
          status: sql`${patch.status ?? "planned"}`.as("status"),
          title: sql`null`.as("title"),
          trainingId: fitnessSchedules.trainingId,
          updatedAt: sql`${now}`.as("updated_at"),
          userId: fitnessSchedules.userId,
        })
        .from(fitnessSchedules)
        .where(
          and(this.#mySchedules(), eq(fitnessSchedules.id, scheduleId), allowed)
        )
    );
  }

  async saveOccurrence(
    key: OccurrenceKey,
    patch: OccurrencePatch
  ): Promise<SessionRow | undefined> {
    const now = new Date().toISOString();

    const [row] = await this.#insertOccurrence(key, patch, now, null)
      .onConflictDoUpdate({
        ...occurrenceIndex,
        set: { ...patch, updatedAt: now },
        setWhere: and(this.#mySessions(), isNull(fitnessSessions.removedAt)),
      })
      .returning();

    return row;
  }

  /** An occurrence stays suppressed even if it had already been moved or skipped. */
  async removeOccurrence(key: OccurrenceKey): Promise<boolean> {
    const removedAt = new Date().toISOString();

    const [row] = await this.#insertOccurrence(key, {}, removedAt, removedAt)
      .onConflictDoUpdate({
        ...occurrenceIndex,
        set: { removedAt },
        setWhere: and(this.#mySessions(), ne(fitnessSessions.status, "done")),
      })
      .returning({ id: fitnessSessions.id });

    return row !== undefined;
  }

  /** Ends repeats and removes stored planned sessions in one D1 transaction. */
  async clearPlanned(from: string): Promise<void> {
    const planned = and(
      this.#mySessions(),
      eq(fitnessSessions.status, "planned"),
      isNull(fitnessSessions.removedAt),
      gte(fitnessSessions.date, from)
    );

    const movedFromBefore = and(
      isNotNull(fitnessSessions.scheduleId),
      lt(fitnessSessions.originalDate, from)
    );

    await this.#db.batch([
      this.#db
        .update(fitnessSchedules)
        .set({ endDate: addDays(from, -1) })
        .where(
          and(
            this.#mySchedules(),
            or(
              isNull(fitnessSchedules.endDate),
              gte(fitnessSchedules.endDate, from)
            )
          )
        ),
      // Keep the exception so a moved session cannot reappear on its original day.
      this.#db
        .update(fitnessSessions)
        .set({ removedAt: new Date().toISOString() })
        .where(and(planned, movedFromBefore)),
      this.#db.delete(fitnessSessions).where(planned),
    ]);
  }
}

export type OccurrencesRepositoryPort = Pick<
  OccurrencesRepository,
  "saveOccurrence" | "removeOccurrence" | "clearPlanned"
>;
