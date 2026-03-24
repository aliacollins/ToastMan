import { Resend } from "resend";
import nodemailer from "nodemailer";

export async function sendEmailAlert(
  to: string,
  subject: string,
  body: string
): Promise<void> {
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== "your-resend-api-key") {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: "Toastman <alerts@toastman.dev>",
      to,
      subject,
      html: body,
    });
  } else if (process.env.SMTP_HOST) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_USER || "toastman@localhost",
      to,
      subject,
      html: body,
    });
  } else {
    console.warn("No email provider configured. Skipping email alert.");
  }
}
