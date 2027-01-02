import "server-only";

import { PublishCommand } from "@aws-sdk/client-sns";
import { sns } from "@/lib/aws";

/** SNS refuses a subject with accents, line breaks or over 99 letters. */
export const plainSubject = (subject: string) =>
  subject
    .normalize("NFKD")
    .replace(/[^\x20-\x7e]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 99);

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
      Subject: plainSubject(subject),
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
