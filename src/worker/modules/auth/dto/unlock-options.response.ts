import type { PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";

export interface UnlockOptionsResponse {
  challengeId: string;
  options: PublicKeyCredentialRequestOptionsJSON;
}
