import "server-only";

import { PublishCommand } from "@aws-sdk/client-sns";
import { sns } from "@/lib/aws";

export async function sendSnsEmail({
  subject,
  html,
}: {
  subject: string;
  html: string;
}) {
  const topicArn = process.env.AWS_SNS_TOPIC_ARN;
  if (!topicArn) {
    throw new Error("sns_topic_not_configured");
  }

  const message = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  await sns.send(
    new PublishCommand({
      TopicArn: topicArn,
      Subject: subject,
      Message: message,
    }),
  );
}
