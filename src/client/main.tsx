import "./styles.css";
import "./i18n";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app/app";
import { applyDensity, readDensity } from "./app/density";
import { RouteError } from "./components/app/route-error";
import { RoutePending } from "./components/app/route-pending";
import { ApiClientError } from "./lib/api";
import { dialogAwareScrollRestoration } from "./lib/dialog-scroll";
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

const queryClient = new QueryClient({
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

const router = createRouter({
  context: { queryClient },
  defaultErrorComponent: RouteError,
  // Keep the current page up while the next loads (with the top progress bar);
  // only a slow load swaps in the pending view.
  defaultPendingComponent: RoutePending,
  defaultPendingMinMs: 300,
  defaultPendingMs: 800,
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
