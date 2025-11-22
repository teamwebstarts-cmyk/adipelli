import nodemailer from "nodemailer";
import { config } from "../../../utils/src/config";
import logger from "../../../utils/src/logger";
import { Exception } from "../../../utils/src/exception";

export async function sendEmail(
  to: string,
  subject: string,
  text: string
): Promise<void> {
  // Create a transporter object using environment variables
  const transporter = nodemailer.createTransport({
    host: config("SMTP_HOST"),
    port: parseInt(config("SMTP_PORT") || "587"),
    secure: config("SMTP_PORT") === "465", // true for port 465, false for other ports
    auth: {
      user: config("SMTP_USER"),
      pass: config("SMTP_PASS"),
    },
  });

  try {
    // Send the email
    await transporter.sendMail({
      from: config("EMAIL_FROM"),
      to: to, // List of receivers
      subject: subject, // Subject line
      text: text, // Plain text body
    });

    logger.info(`Email sent to ${to}`);
  } catch (error) {
    throw new Exception(`Failed to send email to ${to}`, error);
  }
}
