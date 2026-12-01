export interface GetAppLockResponse {
  /** App lock is on for this browser. */
  enabled: boolean;
  /** Minutes in the background before the app asks again. */
  idleMinutes: number;
}
