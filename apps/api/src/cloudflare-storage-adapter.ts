import type {
  BlobStoreAdapter,
  DatabaseAdapter,
  StorageAdapter,
} from "./storage-contract";
import { createWorkerS3BlobStore } from "./worker-s3-blob-store";

/** Native Worker bindings are mentioned only at this platform boundary. */
export type CloudflareStorageBindings = {
  DB: DatabaseAdapter;
  RESOURCES?: BlobStoreAdapter;
  EDGE_EVER_S3_ENDPOINT?: string;
  EDGE_EVER_S3_REGION?: string;
  EDGE_EVER_S3_BUCKET?: string;
  EDGE_EVER_S3_ACCESS_KEY_ID?: string;
  EDGE_EVER_S3_SECRET_ACCESS_KEY?: string;
  EDGE_EVER_S3_FORCE_PATH_STYLE?: string;
};

const createS3ResourcesFromEnv = (
  bindings: CloudflareStorageBindings,
): BlobStoreAdapter | undefined => {
  const endpoint = bindings.EDGE_EVER_S3_ENDPOINT?.trim().replace(/\/+$/, "");
  const region = bindings.EDGE_EVER_S3_REGION?.trim();
  const bucket = bindings.EDGE_EVER_S3_BUCKET?.trim();
  const accessKeyId = bindings.EDGE_EVER_S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = bindings.EDGE_EVER_S3_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
    return undefined;
  }
  return createWorkerS3BlobStore({
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
    forcePathStyle: bindings.EDGE_EVER_S3_FORCE_PATH_STYLE?.trim().toLowerCase() !== "false",
    objectPrefix: "",
  });
};

/**
 * Adapts native Cloudflare bindings to the storage surface consumed by the
 * application. No route or service should construct this shape directly.
 */
export const createCloudflareStorageAdapter = (
  bindings: CloudflareStorageBindings,
): StorageAdapter => {
  const s3Resources = bindings.RESOURCES ? undefined : createS3ResourcesFromEnv(bindings);
  return {
    db: bindings.DB,
    resources: (bindings.RESOURCES ?? s3Resources) as BlobStoreAdapter,
    diagnostics: {
      database: "d1",
      resources: s3Resources ? "s3" : "r2",
      migrationTable: "d1_migrations",
    },
  };
};
