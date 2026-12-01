// Runs before first paint (a blocking classic script, since the CSP forbids
// inline ones): applies the stored theme and UI size so the page never flashes
// light-then-dark or reflows from one size to the other. Keep in step with
// src/client/app/theme.tsx and src/client/app/density.ts.
{
  const root = document.documentElement;
  let theme = null;
  let density = null;

  try {
    theme = localStorage.getItem("lifestash.theme");
    density = localStorage.getItem("lifestash.density");
  } catch {
    // Storage unavailable: defaults apply.
  }

  const dark =
    theme === "dark" ||
    (theme !== "light" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  root.classList.toggle("dark", dark);
  root.dataset.density = density === "compact" ? "compact" : "comfortable";
  document
    .querySelector('meta[name="theme-color"]')
    // THEME_COLORS in src/client/app/theme-colors.ts (the phone canvas).
    ?.setAttribute("content", dark ? "#070709" : "#f2f2f4");
}

// Start the data the opened page needs while the app's scripts download, so
// it's ready when they arrive instead of starting after them (index.html
// preloads the account requests for every page). Only the module homes,
// without filters, whose requests have fixed URLs: keep each list in step
// with that route's loader. A wasted preload (signed out) is harmless.
{
  const PAGE_DATA = new Map([
    [
      "/",
      [
        "/api/garage/overview",
        "/api/garage/cars?includeArchived=false",
        "/api/fitness/overview",
        "/api/finances/overview",
      ],
    ],
    [
      "/garage",
      ["/api/garage/cars?includeArchived=false", "/api/garage/overview"],
    ],
    ["/finances", ["/api/finances/overview", "/api/finances/settings"]],
    ["/fitness", ["/api/fitness/overview"]],
  ]);

  const urls =
    window.location.search === ""
      ? (PAGE_DATA.get(window.location.pathname) ?? [])
      : [];

  for (const url of urls) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.crossOrigin = "anonymous";
    link.href = url;
    document.head.append(link);
  }
}
