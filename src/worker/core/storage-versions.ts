import { XMLParser } from "fast-xml-parser";
import { SyntaxValidator } from "fast-xml-validator";
import { z } from "zod";

const parser = new XMLParser({
  isArray: (name) => ["Version", "DeleteMarker", "Contents"].includes(name),
  parseTagValue: false,
  processEntities: false,
});

const entry = z.object({
  Key: z.string().min(1),
  VersionId: z.string().min(1),
});

const page = z.object({ IsTruncated: z.enum(["true", "false"]) });

const parsePage = (xml: string, versioned: boolean) => {
  SyntaxValidator.validate(xml);

  const data: unknown = parser.parse(xml);

  if (!versioned) {
    const { ListBucketResult } = z
      .object({
        ListBucketResult: page.extend({
          Contents: z.array(entry.pick({ Key: true })).default([]),
        }),
      })
      .parse(data);

    return {
      truncated: ListBucketResult.IsTruncated === "true",
      objects: ListBucketResult.Contents.map(({ Key }) => ({
        key: Key,
        versionId: null,
      })),
    };
  }

  const { ListVersionsResult } = z
    .object({
      ListVersionsResult: page.extend({
        Version: z.array(entry).default([]),
        DeleteMarker: z.array(entry).default([]),
      }),
    })
    .parse(data);

  return {
    truncated: ListVersionsResult.IsTruncated === "true",
    objects: [
      ...ListVersionsResult.Version,
      ...ListVersionsResult.DeleteMarker,
    ].map(({ Key, VersionId }) => ({ key: Key, versionId: VersionId })),
  };
};

export const readStoragePage = (
  xml: string,
  prefix: string,
  versioned: boolean
) => {
  const result = parsePage(xml, versioned);

  if (result.objects.some(({ key }) => !key.startsWith(prefix))) {
    throw new Error("Storage returned a key outside the deleted household");
  }

  return result;
};
