import logger from "../../../utils/src/logger";

/**
 * Send SMS (e.g. for OTP). Integrate Twilio or another provider via env vars.
 * For development, logs the message and returns successfully.
 */
export async function sendSms(to: string, message: string): Promise<void> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (accountSid && authToken && fromNumber) {
    try {
      const twilio = require("twilio");
      const client = twilio(accountSid, authToken);
      await client.messages.create({
        body: message,
        from: fromNumber,
        to: to,
      });
      logger.info(`SMS sent to ${to.replace(/\d(?=\d{4})/g, "*")}`);
    } catch (error: any) {
      logger.error(`Failed to send SMS to ${to}`, { error: error?.message });
      throw error;
    }
  } else {
    logger.info(`[SMS stub] To: ${to}, Message: ${message}`);
  }
}
