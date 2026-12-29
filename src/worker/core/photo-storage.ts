import { AwsClient } from "aws4fetch";

import type { Bindings } from "./env";
import { readStoragePage } from "./storage-versions";

export const UPLOAD_URL_TTL = 600;

export interface SignedUrlOptions {
  expiresInSeconds: number;
  /** Extra signed query parameters, e.g. `response-content-disposition`. */
  params?: Readonly<Record<string, string>>;
  /**
   * Headers the request must send exactly (signed), e.g. an upload's `content-type` and
   * `content-length`, so the file can't be swapped for another type or size.
   */
  headers?: Readonly<Record<string, string>>;
}

export interface PhotoStorage {
  purgeHouseholdPage: (householdId: string, limit: number) => Promise<boolean>;
  signedUrl: (
    method: "GET" | "PUT",
    key: string,
    options: SignedUrlOptions
  ) => Promise<string>;
  remove: (key: string) => Promise<void>;
}

interface B2Config {
  accessKeyId: string;
  bucket: string;
  endpoint: string;
  region: string;
  secretAccessKey: string;
}

const readB2Config = (env: Bindings): B2Config | null => {
  const config: B2Config = {
    accessKeyId: env.B2_KEY_ID ?? "",
    bucket: env.B2_BUCKET ?? "",
    endpoint: (env.B2_ENDPOINT ?? "").replace(/\/$/u, ""),
    region: env.B2_REGION ?? "",
    secretAccessKey: env.B2_APP_KEY ?? "",
  };

  return Object.values(config).every((value) => value !== "") ? config : null;
};

export const isPhotoStorageConfigured = (env: Bindings): boolean =>
  readB2Config(env) !== null;

/** Backblaze B2 through its S3-compatible API; null when not configured. */
export const photoStorageFor = (env: Bindings): PhotoStorage | null => {
  const config = readB2Config(env);

  if (!config) {
    return null;
  }

  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    region: config.region,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
  });

  const objectUrl = (key: string) => {
    const segments = key.split("/");

    // `.` and `..` would be resolved by the URL and reach outside the key's folder.
    if (segments.some((part) => part === "" || part === "." || part === "..")) {
      throw new Error("Invalid object key");
    }

    const path = segments.map(encodeURIComponent).join("/");

    return `${config.endpoint}/${config.bucket}/${path}`;
  };

  const remove = async (key: string, versionId: string | null = null) => {
    const url = new URL(objectUrl(key));

    if (versionId !== null) {
      url.searchParams.set("versionId", versionId);
    }

    const response = await client.fetch(url.toString(), { method: "DELETE" });

    if (!response.ok && response.status !== 404) {
      throw new Error(`B2 delete failed with ${response.status}`);
    }
  };

  return {
    purgeHouseholdPage: async (householdId, limit) => {
      const prefix = `${householdId}/`;
      const url = new URL(`${config.endpoint}/${config.bucket}/`);

      // Local Garage has no object versioning. B2 needs explicit version IDs.
      const versioned = !["127.0.0.1", "localhost", "[::1]"].includes(
        url.hostname
      );

      url.searchParams.set("prefix", prefix);
      url.searchParams.set("max-keys", String(limit));

      if (versioned) {
        url.searchParams.set("versions", "");
      } else {
        url.searchParams.set("list-type", "2");
      }

      const response = await client.fetch(url.toString());

      if (!response.ok) {
        throw new Error(`Storage listing failed with ${response.status}`);
      }

      const result = readStoragePage(await response.text(), prefix, versioned);
      await Promise.all(
        result.objects.map(async ({ key, versionId }) => {
          await remove(key, versionId);
        })
      );

      return !result.truncated;
    },
    remove: async (key) => {
      await remove(key);
    },
    signedUrl: async (
      method,
      key,
      { expiresInSeconds, headers, params = {} }
    ) => {
      const url = new URL(objectUrl(key));
      url.searchParams.set("X-Amz-Expires", String(expiresInSeconds));

      for (const [name, value] of Object.entries(params)) {
        url.searchParams.set(name, value);
      }

      const signed = await client.sign(url.toString(), {
        aws: { allHeaders: headers !== undefined, signQuery: true },
        headers,
        method,
      });

      return signed.url;
    },
  };
};
