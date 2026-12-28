import { sendSnsEmail } from "@/lib/sns";

type Digest = {
  to: string[];
  subject: string;
  html: string;
};

export async function sendEmail(digest: Digest) {
  if (digest.to.length === 0) {
    throw new Error("no_email_recipients");
  }
  await sendSnsEmail(digest);
}
