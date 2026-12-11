/// <reference lib="dom" />
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const PAGES = [
  "/",
  "/garage",
  "/garage/history",
  "/finances",
  "/finances/transactions",
  "/finances/invoices",
  "/finances/clients",
  "/fitness",
  "/fitness/trainings",
  "/fitness/weight",
  "/settings",
  "/settings/finances",
  "/settings/users",
];

const CAR_TABS = ["overview", "timeline", "reminders", "details"];

/**
 * Elements that stick out past the screen edge without a scrolling or
 * clipping parent (a horizontal scroll strip is fine; the page moving
 * sideways is not). Runs in the page, so it is self-contained.
 */
const overflowing = async (page: Page): Promise<string[]> =>
  await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const offenders: string[] = [];

    for (const element of document.querySelectorAll("body *")) {
      const box = element.getBoundingClientRect();
      let clipped = false;

      for (
        let parent = element.parentElement;
        parent !== null && !clipped;
        parent = parent.parentElement
      ) {
        clipped = /auto|scroll|hidden|clip/u.test(
          getComputedStyle(parent).overflowX
        );
      }

      if (
        box.width > 0 &&
        (box.right > width + 1 || box.left < -1) &&
        !clipped
      ) {
        const text = (element.textContent ?? "").trim().slice(0, 40);
        offenders.push(`<${element.tagName.toLowerCase()}> "${text}"`);
      }
    }

    if (document.documentElement.scrollWidth > width) {
      offenders.unshift(
        `page is ${document.documentElement.scrollWidth}px wide on a ${width}px screen`
      );
    }

    return offenders.slice(0, 5);
  });

/** Loaded: a heading is up (car pages show the name in the hero) and no skeleton is left. */
const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.locator(":is(h1, h2):visible").first()).toBeVisible();
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
  // The launch screen (index.html) covers the page until it's ready.
  await expect(page.locator("#launch")).toHaveCount(0);
};

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the sign-in screen fits", async ({ page }) => {
    await open(page, "/login");
    expect(await overflowing(page)).toEqual([]);
  });
});

for (const path of PAGES) {
  test(`${path} fits`, async ({ page }) => {
    await open(page, path);
    expect(await overflowing(page)).toEqual([]);
  });
}

test("desktop Today combines the agenda, summaries and Quick add", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: /^Overdue/u })).toBeVisible();
  await expect(
    main.getByRole("link", { name: /^Unpaid invoices/u })
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: "Fitness", exact: true })
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: "Garage", exact: true })
  ).toBeVisible();
  expect(await overflowing(page)).toEqual([]);
  await main.getByRole("button", { name: "Quick add" }).click();
  await page.getByRole("button", { name: "Expense", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Add transaction" })
  ).toBeVisible();
});

test("Today jumps to overdue items from the summary", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("button", { name: /^\d+ Overdue$/u }).click();
  await expect(page.locator("#today-overdue")).toBeFocused();
});

test("phone overview can change the period without leaving Finances", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await open(page, "/finances");
  await page.getByRole("button", { name: "Period: All time" }).click();
  await page
    .getByRole("dialog")
    .getByText("Last 12 months", { exact: true })
    .click();
  await expect(page).toHaveURL(/range=12m/u);
  await expect(
    page.getByRole("button", { name: "Period: Last 12 months" })
  ).toBeVisible();
  expect(await overflowing(page)).toEqual([]);
});

test("Fitness keeps all seven calendar columns visible with a long workout name", async ({
  page,
}) => {
  const day = "2026-12-08";

  const workout =
    "Upper Body Strength and Conditioning With Extra Time for Mobility";

  const calendar = {
    entries: [
      {
        date: day,
        durationMinutes: null,
        id: null,
        key: "long-workout",
        name: workout,
        note: null,
        originalDate: day,
        scheduleId: null,
        status: "planned",
        trainingId: null,
      },
    ],
    today: day,
  };

  await page.route("**/api/fitness/sessions/calendar?*", async (route) => {
    await route.fulfill({ json: calendar });
  });

  const month = page.locator('[data-variant="month"]');

  const verify = async (width: number) => {
    await page.setViewportSize({ height: 900, width });
    await open(page, `/fitness?day=${day}`);
    await expect(
      page.getByRole("link", { name: new RegExp(workout, "u") })
    ).toBeVisible();
    await expect(
      month.getByRole("button", { name: /Upper Body Strength.*Planned/u })
    ).toBeVisible();
    await expect(
      month.getByRole("columnheader", { includeHidden: true })
    ).toHaveCount(7);
    expect(await overflowing(page)).toEqual([]);
    expect(
      await month.evaluate((element) => element.scrollWidth)
    ).toBeLessThanOrEqual(
      await month.evaluate((element) => element.clientWidth)
    );
  };

  await verify(390);
  await verify(820);
  await verify(1280);
});

for (const tab of CAR_TABS) {
  test(`car ${tab} tab fits`, async ({ page }) => {
    await open(page, "/garage");

    const car = await page
      .locator('main a[href*="/garage/cars/"]')
      .first()
      .getAttribute("href");

    expect(car, "the demo data has a car").not.toBeNull();
    await open(page, `${car}?tab=${tab}`);
    expect(await overflowing(page)).toEqual([]);
  });
}
