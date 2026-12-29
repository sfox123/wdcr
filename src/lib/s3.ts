import "server-only";

import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { fileBucket, s3 } from "@/lib/aws";

export async function createUploadUrl(
  key: string,
  contentType: string,
): Promise<string> {
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: fileBucket,
      Key: key,
      ContentType: contentType,
      ServerSideEncryption: "AES256",
    }),
    { expiresIn: 300 },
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
