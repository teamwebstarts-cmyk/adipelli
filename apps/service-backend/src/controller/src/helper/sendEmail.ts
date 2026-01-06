import nodemailer from "nodemailer";
import logger from "../../../utils/src/logger";
import { Exception } from "../../../utils/src/exception";

export async function sendEmail(
  to: string,
  subject: string,
  text: string
): Promise<void> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || "587");
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const emailFrom = process.env.EMAIL_FROM || process.env.TO_EMAIL || smtpUser;

  if (!smtpHost || !smtpUser || !smtpPass) {
    logger.error("SMTP configuration is missing", {
      hasHost: !!smtpHost,
      hasUser: !!smtpUser,
      hasPass: !!smtpPass,
    });
    throw new Exception("SMTP configuration is incomplete", Exception.Type.InternalError);
  }

  // Create a transporter object using environment variables
  // Auto-detect settings based on host and port
  const isGmail = smtpHost?.includes('gmail.com');
  const isElasticEmail = smtpHost?.includes('elasticemail.com');
  const isZoho = smtpHost?.includes('zoho.com');
  
  // Configure transporter based on email service
  const transporterConfig: any = {
    host: smtpHost,
    port: smtpPort,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    connectionTimeout: 15000, // 15 seconds connection timeout
    greetingTimeout: 10000, // 10 seconds greeting timeout
    socketTimeout: 15000, // 15 seconds socket timeout
  };

  // Gmail SMTP settings
  if (isGmail) {
    if (smtpPort === 465) {
      // Port 465 uses SSL
      transporterConfig.secure = true;
      transporterConfig.requireTLS = false;
    } else if (smtpPort === 587) {
      // Port 587 uses TLS
      transporterConfig.secure = false;
      transporterConfig.requireTLS = true;
      transporterConfig.tls = {
        rejectUnauthorized: false, // Allow self-signed certificates if needed
      };
    }
  }
  // Zoho SMTP settings
  else if (isZoho) {
    if (smtpPort === 465) {
      // Port 465 uses SSL
      transporterConfig.secure = true;
      transporterConfig.requireTLS = false;
    } else if (smtpPort === 587) {
      // Port 587 uses TLS
      transporterConfig.secure = false;
      transporterConfig.requireTLS = true;
    }
  }
  // ElasticEmail settings (for port 2525)
  else if (isElasticEmail && smtpPort === 2525) {
    transporterConfig.secure = false;
    transporterConfig.requireTLS = false;
  }
  // Standard SMTP settings
  else {
    transporterConfig.secure = smtpPort === 465; // SSL for port 465
    transporterConfig.requireTLS = smtpPort === 587; // TLS for port 587
  }

  const transporter = nodemailer.createTransport(transporterConfig);

  try {
    logger.info(`Attempting to send email to ${to} via ${smtpHost}:${smtpPort}`);
    
    // Send the email with timeout
    const mailOptions = {
      from: emailFrom,
      to: to,
      subject: subject,
      text: text,
    };

    const info = await transporter.sendMail(mailOptions);
    
    logger.info(`Email sent successfully to ${to}`, { messageId: info.messageId });
  } catch (error: any) {
    logger.error(`Failed to send email to ${to}`, {
      error: error.message,
      code: error.code,
      host: smtpHost,
      port: smtpPort,
    });
    throw new Exception(
      `Failed to send email to ${to}: ${error.message || "Unknown error"}`,
      Exception.Type.InternalError
    );
  }
}
