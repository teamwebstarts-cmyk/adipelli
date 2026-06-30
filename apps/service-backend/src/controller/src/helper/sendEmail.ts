import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import logger from "../../../utils/src/logger";
import { Exception } from "../../../utils/src/exception";

const USER_FACING_EMAIL_ERROR =
  "Unable to send email right now. Please try again in a few minutes.";

function buildTransporterConfig(
  smtpHost: string,
  smtpPort: number,
  smtpUser: string,
  smtpPass: string
): SMTPTransport.Options {
  const isGmail = smtpHost.includes("gmail.com");
  const isElasticEmail = smtpHost.includes("elasticemail.com");
  const isZoho = smtpHost.includes("zoho.com");

  const config: SMTPTransport.Options = {
    host: smtpHost,
    port: smtpPort,
    auth: { user: smtpUser, pass: smtpPass },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  };

  if (isGmail) {
    if (smtpPort === 465) {
      config.secure = true;
      config.requireTLS = false;
    } else if (smtpPort === 587) {
      config.secure = false;
      config.requireTLS = true;
      config.tls = { rejectUnauthorized: false };
    }
  } else if (isZoho) {
    if (smtpPort === 465) {
      config.secure = true;
      config.requireTLS = false;
    } else if (smtpPort === 587) {
      config.secure = false;
      config.requireTLS = true;
    }
  } else if (isElasticEmail && smtpPort === 2525) {
    config.secure = false;
    config.requireTLS = false;
  } else {
    config.secure = smtpPort === 465;
    config.requireTLS = smtpPort === 587;
  }

  return config;
}

function portsToTry(configuredPort: number): number[] {
  // ponytail: Hostinger often blocks 465 locally; auto-fallback to 587 before giving up
  if (configuredPort === 465) return [465, 587];
  return [configuredPort];
}

function isRetryableSmtpError(error: { code?: string; message?: string }): boolean {
  const code = String(error.code || "").toUpperCase();
  const message = String(error.message || "").toLowerCase();
  return (
    code === "ETIMEDOUT" ||
    code === "ECONNREFUSED" ||
    code === "ESOCKET" ||
    message.includes("timeout") ||
    message.includes("connect")
  );
}

async function deliverViaSmtp(
  smtpHost: string,
  port: number,
  smtpUser: string,
  smtpPass: string,
  emailFrom: string,
  to: string,
  subject: string,
  text: string
): Promise<void> {
  const transporter = nodemailer.createTransport(
    buildTransporterConfig(smtpHost, port, smtpUser, smtpPass)
  );

  logger.info(`Attempting to send email to ${to} via ${smtpHost}:${port}`);

  const info = await transporter.sendMail({
    from: emailFrom,
    to,
    subject,
    text,
  });

  logger.info(`Email sent successfully to ${to}`, { messageId: info.messageId, port });
}

export async function sendEmail(
  to: string,
  subject: string,
  text: string
): Promise<void> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const emailFrom = process.env.EMAIL_FROM || process.env.TO_EMAIL || smtpUser;

  if (process.env.SMTP_DEV_LOG_ONLY === "1") {
    // ponytail: explicit dev bypass — OTP lands in server logs; never set in production
    logger.warn("[SMTP_DEV_LOG_ONLY] Skipping send", { to, subject, text });
    return;
  }

  if (!smtpHost || !smtpUser || !smtpPass) {
    logger.error("SMTP configuration is missing", {
      hasHost: !!smtpHost,
      hasUser: !!smtpUser,
      hasPass: !!smtpPass,
    });
    throw new Exception("SMTP configuration is incomplete", Exception.Type.InternalError);
  }

  let lastError: { code?: string; message?: string } | null = null;

  for (const port of portsToTry(smtpPort)) {
    try {
      await deliverViaSmtp(
        smtpHost,
        port,
        smtpUser,
        smtpPass,
        emailFrom!,
        to,
        subject,
        text
      );
      return;
    } catch (error: any) {
      lastError = error;
      logger.error(`Failed to send email to ${to} on port ${port}`, {
        error: error.message,
        code: error.code,
        host: smtpHost,
        port,
      });
      if (!isRetryableSmtpError(error)) break;
    }
  }

  const isNonProd = process.env.NODE_ENV !== "production";
  if (isNonProd && lastError && isRetryableSmtpError(lastError)) {
    // ponytail: dev-only fallback when SMTP is unreachable; upgrade path = fix SMTP_* env
    logger.warn("[dev] SMTP unreachable — logging email body to console instead of sending", {
      to,
      subject,
      text,
    });
    return;
  }

  throw new Exception(USER_FACING_EMAIL_ERROR, Exception.Type.InternalError);
}
