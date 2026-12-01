export interface StatusResponse {
  setupRequired: boolean;
  /** App lock: signed in, but a fingerprint or password is needed before anything else. */
  locked: boolean;
  /** App lock is on for this browser: it locks after this many quiet minutes; null when off. */
  lockAfterMinutes: number | null;
  user: { id: string; displayName: string; isAdmin: boolean } | null;
}
