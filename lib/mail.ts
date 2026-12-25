import { createTransport } from "nodemailer";
import { UserError } from "./http";

export const mailEnabled = () => Boolean(process.env.SMTP_URL);

/** Sends a plain email. In development without SMTP_URL, it is printed in the terminal instead. */
export async function sendMail(to: string, subject: string, text: string) {
  if (!mailEnabled()) {
    if (process.env.NODE_ENV === "production")
      throw new UserError("This site can't send email yet, so it can't send you a link.", 503);
    console.log(`\nEmail to ${to} (set SMTP_URL to send it)\n${subject}\n\n${text}\n`);
    return;
  }
  const mailer = createTransport({
    url: process.env.SMTP_URL,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  await mailer.sendMail({
    from: process.env.MAIL_FROM || "TaxAI <no-reply@localhost>",
    to: { name: "", address: to }, // as an object, so it is never read as a list of addresses
    subject,
    text,
  });
}
