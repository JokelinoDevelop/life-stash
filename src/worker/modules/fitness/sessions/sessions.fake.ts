// oxlint-disable sonarjs/shorthand-property-grouping -- conflicts with sort-keys in test fixtures
import { addDays } from "@shared/domain/dates";

import type { SchedulesRepositoryPort } from "../trainings/schedules.repository";
import type { OccurrencesRepositoryPort } from "./occurrences.repository";
import type {
  NewSession,
  SessionPatch,
  SessionRow,
  SessionsRepositoryPort,
} from "./sessions.repository";
import type { OccurrenceKey, OccurrencePatch } from "./sessions.types";

const STAMP = "2026-11-24T08:00:00.000Z";

export class FakeSessions
  implements SessionsRepositoryPort, OccurrencesRepositoryPort
{
  rows: SessionRow[] = [];
  readonly #schedules: Pick<
    SchedulesRepositoryPort,
    "findById" | "listOverlapping" | "close"
  >;

  constructor(
    schedules: Pick<
      SchedulesRepositoryPort,
      "findById" | "listOverlapping" | "close"
    >
  ) {
    this.#schedules = schedules;
  }

  async clearPlanned(from: string): Promise<void> {
    const schedules = await this.#schedules.listOverlapping(from, "9999-12-31");
    await Promise.all(
      schedules.map(async ({ id }) => {
        await this.#schedules.close(id, addDays(from, -1));
      })
    );

    this.rows = this.rows.filter((row) => {
      if (
        row.status !== "planned" ||
        row.date < from ||
        row.removedAt !== null
      ) {
        return true;
      }

      if (
        row.scheduleId !== null &&
        row.originalDate !== null &&
        row.originalDate < from
      ) {
        row.removedAt = STAMP;

        return true;
      }

      return false;
    });
  }

  async delete(id: string): Promise<void> {
    this.rows = this.rows.filter(
      (row) => row.id !== id || row.removedAt !== null
    );
    await Promise.resolve();
  }

  async findById(id: string): Promise<SessionRow | undefined> {
    return await Promise.resolve(this.rows.find((row) => row.id === id));
  }

  async findOccurrence(
    scheduleId: string,
    originalDate: string
  ): Promise<SessionRow | undefined> {
    return await Promise.resolve(
      this.rows.find(
        (row) =>
          row.originalDate === originalDate && row.scheduleId === scheduleId
      )
    );
  }

  async insert(values: NewSession): Promise<SessionRow> {
    const row: SessionRow = {
      createdAt: STAMP,
      date: values.date,
      durationMinutes: values.durationMinutes ?? null,
      householdId: "h1",
      id: crypto.randomUUID(),
      note: values.note ?? null,
      originalDate: values.originalDate ?? null,
      removedAt: null,
      scheduleId: values.scheduleId ?? null,
      status: values.status,
      title: values.title ?? null,
      trainingId: values.trainingId ?? null,
      updatedAt: STAMP,
      userId: "u1",
    };

    this.rows.push(row);

    return await Promise.resolve(row);
  }

  async lastNote(trainingId: string, before: string) {
    const [row] = this.rows
      .filter(
        (item) =>
          item.trainingId === trainingId &&
          item.status === "done" &&
          item.date < before &&
          item.note !== null
      )
      .toSorted((a, b) => b.date.localeCompare(a.date));

    return await Promise.resolve(
      row?.note === null || row === undefined
        ? undefined
        : { date: row.date, note: row.note }
    );
  }

  async listForRange(from: string, to: string): Promise<SessionRow[]> {
    const within = (date: string | null) =>
      date !== null && date >= from && date <= to;

    return await Promise.resolve(
      this.rows.filter(
        (row) =>
          within(row.date) ||
          (row.scheduleId !== null && within(row.originalDate))
      )
    );
  }

  async removeOccurrence({
    originalDate,
    scheduleId,
  }: OccurrenceKey): Promise<boolean> {
    const current = await this.findOccurrence(scheduleId, originalDate);

    if (current?.status === "done") {
      return false;
    }

    const schedule = await this.#schedules.findById(scheduleId);

    if (schedule === undefined) {
      return false;
    }

    const row =
      current ??
      (await this.insert({
        date: originalDate,
        originalDate,
        scheduleId,
        status: "planned",
        trainingId: schedule.trainingId,
      }));

    row.removedAt = STAMP;

    return true;
  }

  async reassignSchedule(
    fromId: string,
    toId: string,
    fromDate: string
  ): Promise<void> {
    for (const row of this.rows) {
      if (
        row.scheduleId === fromId &&
        row.originalDate !== null &&
        row.originalDate >= fromDate
      ) {
        row.scheduleId = toId;
      }
    }

    await Promise.resolve();
  }

  async saveOccurrence(
    { originalDate, scheduleId }: OccurrenceKey,
    patch: OccurrencePatch
  ): Promise<SessionRow | undefined> {
    const schedule = await this.#schedules.findById(scheduleId);

    if (
      schedule === undefined ||
      schedule.startDate > originalDate ||
      (schedule.endDate !== null && schedule.endDate < originalDate)
    ) {
      return undefined;
    }

    const current = await this.findOccurrence(scheduleId, originalDate);

    if (current !== undefined) {
      if (current.removedAt !== null) {
        return undefined;
      }

      await this.update(current.id, patch);

      return { ...current, ...patch };
    }

    return await this.insert({
      date: patch.date ?? originalDate,
      durationMinutes: patch.durationMinutes ?? null,
      note: patch.note ?? null,
      originalDate,
      scheduleId,
      status: patch.status ?? "planned",
      title: null,
      trainingId: schedule.trainingId,
    });
  }

  async update(id: string, patch: SessionPatch): Promise<boolean> {
    const row = await this.findById(id);

    if (row?.removedAt !== null) {
      return false;
    }

    Object.assign(row, patch);

    return true;
  }
}
