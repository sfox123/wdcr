import "server-only";

import { PublishCommand } from "@aws-sdk/client-sns";
import { sns } from "@/lib/aws";

/**
 * Sends through the SNS topic. SNS mails every confirmed subscriber unless
 * their subscription has a filter on `recipient`, so each person needs one:
 * {"recipient": ["their@address"]}
 */
export async function sendEmail({
  to,
  subject,
  text,
}: {
  to: string[];
  subject: string;
  text: string;
}) {
  if (to.length === 0) throw new Error("no_email_recipients");
  const topicArn = process.env.AWS_SNS_TOPIC_ARN;
  if (!topicArn) throw new Error("sns_topic_not_configured");

  await sns.send(
    new PublishCommand({
      TopicArn: topicArn,
      Subject: subject,
      Message: text,
      MessageAttributes: {
        recipient: {
          DataType: "String.Array",
          StringValue: JSON.stringify(to.map((email) => email.toLowerCase())),
        },
      },
    }),
  );
}
