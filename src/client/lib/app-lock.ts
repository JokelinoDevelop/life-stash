import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "./query-keys";
import type { authStatusQuery } from "./session";

type AuthStatus = Awaited<
  ReturnType<NonNullable<(typeof authStatusQuery)["queryFn"]>>
>;

/** Shows the lock screen now (the server already refuses requests until it's unlocked). */
export const markLocked = (queryClient: QueryClient): void => {
  queryClient.setQueryData<AuthStatus>(queryKeys.authStatus, (status) =>
    status === undefined || status.user === null
      ? status
      : { ...status, locked: true }
  );
};
