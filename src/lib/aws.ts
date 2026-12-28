import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Client } from "@aws-sdk/client-s3";
import { SNSClient } from "@aws-sdk/client-sns";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

export const awsRegion = process.env.AWS_REGION ?? "us-east-1";

export const dynamo = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: awsRegion }),
);

export const s3 = new S3Client({ region: awsRegion });
export const sns = new SNSClient({ region: awsRegion });

export const dynamoTable = process.env.AWS_DYNAMODB_TABLE ?? "wdcr-hub";
export const fileBucket =
  process.env.AWS_S3_BUCKET ?? "wdcr-hub-files-923848131456";
