import "server-only";

import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { fileBucket, s3 } from "@/lib/aws";

/**
 * By default the SDK signs the checksum of an empty body into a link, and S3
 * then refuses every real file sent to it.
 */
const signer = new S3Client({
  region: s3.config.region,
  credentials: s3.config.credentials,
  requestChecksumCalculation: "WHEN_REQUIRED",
});

/**
 * A link that accepts one file of exactly this size. The browser must also
 * send the encryption header, because it is part of the signature.
 */
export async function createUploadUrl(
  key: string,
  contentType: string,
  size: number,
): Promise<string> {
  return getSignedUrl(
    signer,
    new PutObjectCommand({
      Bucket: fileBucket,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
      ServerSideEncryption: "AES256",
    }),
    {
      expiresIn: 300,
      // Otherwise it moves into the address, where S3 ignores it.
      unhoistableHeaders: new Set(["x-amz-server-side-encryption"]),
    },
  );
}

export async function createDownloadUrl(key: string): Promise<string> {
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: fileBucket,
      Key: key,
      ResponseContentDisposition: "attachment",
    }),
    { expiresIn: 300 },
  );
}
