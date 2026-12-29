import { describe, expect, it } from "vitest";

import { readStoragePage } from "./storage-versions";

describe("Household storage cleanup", () => {
  it("includes old versions and delete markers, preserving their IDs", () => {
    const xml = `<ListVersionsResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
      <IsTruncated>true</IsTruncated>
      <Version><Key>home/file.jpg</Key><VersionId>001</VersionId></Version>
      <DeleteMarker><Key>home/file.jpg</Key><VersionId>002</VersionId></DeleteMarker>
    </ListVersionsResult>`;

    expect(readStoragePage(xml, "home/", true)).toStrictEqual({
      objects: [
        { key: "home/file.jpg", versionId: "001" },
        { key: "home/file.jpg", versionId: "002" },
      ],
      truncated: true,
    });
  });

  it("rejects a different household and unexpected storage responses", () => {
    const xml = `<ListVersionsResult><IsTruncated>false</IsTruncated>
      <Version><Key>home2/file.jpg</Key><VersionId>003</VersionId></Version>
    </ListVersionsResult>`;

    expect(() => readStoragePage(xml, "home/", true)).toThrow("outside");
    expect(() => readStoragePage("<Error/>", "home/", true)).toThrow(
      "ListVersionsResult"
    );
  });

  it("lists unversioned files on local Garage", () => {
    const xml = `<ListBucketResult><IsTruncated>false</IsTruncated>
      <Contents><Key>home/file.jpg</Key></Contents></ListBucketResult>`;

    expect(readStoragePage(xml, "home/", false)).toStrictEqual({
      objects: [{ key: "home/file.jpg", versionId: null }],
      truncated: false,
    });
  });
});
