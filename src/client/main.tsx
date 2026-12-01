import "./styles.css";
import "./i18n";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app/app";
import { applyDensity, readDensity } from "./app/density";
import { RouteError } from "./components/app/route-error";
import { RoutePending } from "./components/app/route-pending";
import { ApiClientError } from "./lib/api";
import { markLocked } from "./lib/app-lock";
import { dialogAwareScrollRestoration } from "./lib/dialog-scroll";
import { finishLaunch } from "./lib/launch";
import {
  listenForBrowserTransitions,
  pageTransitionTypes,
} from "./lib/nav-transition";
import { routeTree } from "./routeTree.gen";

applyDensity(readDensity());

/** View transition types (needed to skip search-only navigations); implies the API itself. */
const supportsViewTransitionTypes = () =>
  CSS.supports("selector(:active-view-transition-type(a))");

listenForBrowserTransitions();

/** App lock: any request refused as locked brings up the lock screen. */
const onApiError = (error: Error) => {
  if (error instanceof ApiClientError && error.code === "locked") {
    markLocked(queryClient);
  }
};

const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({ onError: onApiError }),
  queryCache: new QueryCache({ onError: onApiError }),
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        !(
          error instanceof ApiClientError &&
          error.status >= 400 &&
          error.status < 500
        ) && failureCount < 1,
      // Offline, still try once (cached data or the service worker may answer)
      // and fail to the page's error state, instead of a skeleton that waits forever.
      networkMode: "offlineFirst",
      staleTime: 30_000,
    },
  },
});

const scroll = dialogAwareScrollRestoration();

/** A slow navigation shows the pending view after this long. */
const PENDING_MS = 800;
const FIRST_LOAD_PENDING_MS = 60_000;

const router = createRouter({
  context: { queryClient },
  defaultErrorComponent: RouteError,
  // Keep the current page up while the next loads (with the top progress bar);
  // only a slow load swaps in the pending view.
  defaultPendingComponent: RoutePending,
  defaultPendingMinMs: 300,
  // The first load sits under the launch screen (index.html), so it never
  // swaps in a pending view (which would then be held for its minimum time);
  // later loads use PENDING_MS.
  defaultPendingMs: FIRST_LOAD_PENDING_MS,
  defaultPreload: "intent",
  // A search-only change (opening a dialog) hands pages the same search object,
  // so they do not render again behind it.
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: 0,
  // Pages cross-fade when the path changes (see `::view-transition-*(page)` in
  // styles.css). Search-only changes (dialogs, tabs, filters) don't animate.
  // The router ignores `types` where transition types are unsupported and would
  // animate every change, so those browsers get no page transitions.
  defaultViewTransition: supportsViewTransitionTypes() && {
    types: pageTransitionTypes,
  },
  // Opening or closing a URL dialog leaves the page where it is.
  scrollRestoration: scroll.scrollRestoration,
  routeTree,
});

scroll.track(router);

/** Never keep the launch screen up for good (a failed script, a stuck request). */
const LAUNCH_FALLBACK_MS = 10_000;

// The first page (or the sign-in screen) has loaded: show it. Two frames, so
// it has painted under the launch screen before that fades.
const stopWatchingLaunch = router.subscribe("onResolved", () => {
  stopWatchingLaunch();
  router.update({ ...router.options, defaultPendingMs: PENDING_MS });
  requestAnimationFrame(() => {
    requestAnimationFrame(finishLaunch);
  });
});

setTimeout(finishLaunch, LAUNCH_FALLBACK_MS);

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.querySelector("#root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App queryClient={queryClient} router={router} />
    </StrictMode>
  );
}
