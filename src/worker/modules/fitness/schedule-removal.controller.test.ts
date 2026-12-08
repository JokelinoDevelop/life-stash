// oxlint-disable sonarjs/shorthand-property-grouping -- conflicts with sort-keys in test fixtures
import { addDays, todayInTimeZone } from "@shared/domain/dates";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { app } from "../../app";
import { createDb } from "../../core/db";
import { createTestHousehold, createTestMember } from "../../test/households";
import { createTestD1 } from "../../test/sqlite-d1";
import { SessionsRepository } from "./sessions/sessions.repository";
import { SchedulesRepository } from "./trainings/schedules.repository";

const ORIGIN = "http://localhost";
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const today = todayInTimeZone("Europe/Skopje");
const day = (offset: number) => addDays(today, offset);

const entriesBody = z.object({
  entries: z.array(
    z.object({
      date: z.string(),
      id: z.string().nullable(),
      scheduleId: z.string().nullable(),
      status: z.string(),
    })
  ),
});

type JsonBody = Record<string, string | number | number[] | null>;

const statusOf = async (response: Promise<Response>) => {
  const result = await response;

  return result.status;
};

const setup = async () => {
  const env = { DB: createTestD1().d1 };
  const db = createDb(env.DB);
  const alice = await createTestHousehold(db, "alice");
  const carol = await createTestMember(db, alice.householdId, "carol");
  const bob = await createTestHousehold(db, "bob");

  const api =
    (cookie: string) => async (method: string, path: string, body?: JsonBody) =>
      await app.request(
        `${ORIGIN}/api/fitness${path}`,
        {
          body: body === undefined ? undefined : JSON.stringify(body),
          headers: {
            "content-type": "application/json",
            cookie,
            origin: ORIGIN,
          },
          method,
        },
        env
      );

  const mine = api(alice.cookie);

  const calendar = async (from: string, to: string) => {
    const response = await mine(
      "GET",
      `/sessions/calendar?from=${from}&to=${to}`
    );

    return entriesBody.parse(await response.json()).entries;
  };

  const training = await mine("POST", "/trainings", {
    description: null,
    durationMinutes: null,
    name: "Leg day",
    weekdays: EVERY_DAY,
  });

  const { id: trainingId } = z
    .object({ id: z.uuid() })
    .parse(await training.json());

  const [first] = await calendar(today, today);
  const scheduleId = z.uuid().parse(first?.scheduleId);

  return {
    bob: api(bob.cookie),
    calendar,
    carol: api(carol.cookie),
    mine,
    schedules: new SchedulesRepository(db, alice.householdId, alice.userId),
    sessions: new SessionsRepository(db, alice.householdId, alice.userId),
    scheduleId,
    trainingId,
  };
};

describe("fitness schedule removal", () => {
  it("removes one recurring session, even after editing or moving it", async () => {
    const { calendar, mine, scheduleId } = await setup();
    const moved = { date: day(5), originalDate: day(1), scheduleId };
    const saved = await mine("PUT", "/sessions/occurrence", moved);
    const { id } = z.object({ id: z.uuid() }).parse(await saved.json());

    const occurrence = (date: string) =>
      `/sessions/occurrence?scheduleId=${scheduleId}&originalDate=${date}`;

    const removals = await Promise.all([
      mine("DELETE", occurrence(today)),
      mine("DELETE", occurrence(day(1))),
    ]);

    expect(removals.map(({ status }) => status)).toStrictEqual([200, 200]);
    const retry = await statusOf(mine("DELETE", occurrence(today)));

    const staleRequests = await Promise.all([
      statusOf(mine("GET", occurrence(today))),
      statusOf(mine("PATCH", `/sessions/${id}`, { status: "done" })),
      statusOf(mine("PUT", "/sessions/occurrence", moved)),
    ]);

    const remaining = await calendar(today, day(5));

    expect(retry).toBe(200);
    expect(staleRequests).toStrictEqual([404, 404, 404]);
    expect(remaining.map(({ date }) => date)).toStrictEqual([
      day(2),
      day(3),
      day(4),
      day(5),
    ]);
  });

  it("clears planned sessions by current date and keeps completed, skipped and earlier sessions", async () => {
    const { calendar, mine, scheduleId, trainingId } = await setup();

    const occurrence = async (originalDate: string, changes: JsonBody) =>
      await mine("PUT", "/sessions/occurrence", {
        originalDate,
        scheduleId,
        ...changes,
      });

    const done = await occurrence(day(4), { status: "done" });
    const skipped = await occurrence(day(5), { status: "skipped" });
    const moved = await occurrence(day(1), { date: day(8) });
    const edited = await occurrence(day(3), { note: "Planned with a note" });
    const beforeCutoff = await occurrence(day(6), { date: today });

    const planned = await mine("POST", "/sessions", {
      date: day(7),
      durationMinutes: null,
      note: null,
      status: "planned",
      title: null,
      trainingId,
    });

    expect(
      [done, skipped, moved, edited, beforeCutoff, planned].map(
        ({ status }) => status
      )
    ).toStrictEqual([200, 200, 200, 200, 200, 201]);

    const clear = async () =>
      await statusOf(mine("POST", "/sessions/clear-planned", { from: day(3) }));

    const firstClear = await clear();
    const retry = await clear();
    const remaining = await calendar(today, day(12));

    expect([firstClear, retry]).toStrictEqual([200, 200]);
    expect(remaining.map(({ date, status }) => [date, status])).toStrictEqual([
      [today, "planned"],
      [today, "planned"],
      [day(2), "planned"],
      [day(4), "done"],
      [day(5), "skipped"],
    ]);
    await expect(calendar(day(90), day(99))).resolves.toStrictEqual([]);
    const trainings = await mine("GET", "/trainings");

    await expect(trainings.json()).resolves.toMatchObject({
      trainings: [expect.objectContaining({ archived: false, id: trainingId })],
    });
  });

  it("lets a training repeat again after clearing from today", async () => {
    const { calendar, mine, trainingId } = await setup();

    await expect(
      statusOf(mine("POST", "/sessions/clear-planned", { from: today }))
    ).resolves.toBe(200);
    await expect(calendar(today, day(14))).resolves.toStrictEqual([]);
    await expect(
      statusOf(mine("PATCH", `/trainings/${trainingId}`, { weekdays: [1, 4] }))
    ).resolves.toBe(200);
    await expect(calendar(day(90), day(99))).resolves.not.toHaveLength(0);
  });

  it("keeps the cutoff when an earlier schedule edit finishes closing the rule", async () => {
    const { calendar, mine, scheduleId, schedules } = await setup();

    await expect(
      statusOf(mine("POST", "/sessions/clear-planned", { from: day(1) }))
    ).resolves.toBe(200);
    await schedules.close(scheduleId, day(10));

    await expect(calendar(day(1), day(10))).resolves.toStrictEqual([]);
  });

  it("rejects an in-flight update after removal wins", async () => {
    const { mine, scheduleId, sessions } = await setup();

    const saved = await mine("PUT", "/sessions/occurrence", {
      originalDate: today,
      scheduleId,
    });

    const { id } = z.object({ id: z.uuid() }).parse(await saved.json());
    const path = `/sessions/occurrence?scheduleId=${scheduleId}&originalDate=${today}`;

    await expect(statusOf(mine("DELETE", path))).resolves.toBe(200);
    await expect(sessions.update(id, { status: "done" })).resolves.toBeFalsy();
    await expect(sessions.update(id, {})).resolves.toBeFalsy();
  });

  it("protects completed occurrences and keeps both removal actions scoped to the signed-in user", async () => {
    const { bob, calendar, carol, mine, scheduleId } = await setup();

    const done = await mine("PUT", "/sessions/occurrence", {
      originalDate: today,
      scheduleId,
      status: "done",
    });

    const path = `/sessions/occurrence?scheduleId=${scheduleId}&originalDate=${today}`;

    const responses = await Promise.all([
      mine("DELETE", path),
      bob("DELETE", path),
      carol("DELETE", path),
      bob("POST", "/sessions/clear-planned", { from: today }),
      carol("POST", "/sessions/clear-planned", { from: today }),
    ]);

    const remaining = await calendar(today, day(1));

    expect(done.status).toBe(200);
    expect(responses.map(({ status }) => status)).toStrictEqual([
      409, 404, 404, 200, 200,
    ]);
    expect(remaining.map(({ status }) => status)).toStrictEqual([
      "done",
      "planned",
    ]);
  });
});
