import { Models } from '../../../models/src';
import { Request } from 'express';

// Note: loginAttempt and activityLogs models are not currently defined in the Models class
// These functions are kept as placeholders but will not work until the models are added

export async function loginAttempt(
  req: Request,
  userid: string,
  isSuccess: boolean,
  authType: string,
  orgid?: string,
  failureReason?: string,
) {
  // loginAttempt model does not exist - function disabled
  // TODO: Add loginAttempt model to Models class if needed
  return { message: 'Login attempt logging is not implemented' };
}

async function logActivity(
  user: any,
  models: Models,
  activity: string,
  values: Record<string, any>
) {
  // activityLogs model does not exist - function disabled
  // TODO: Add activityLogs model to Models class if needed
  return { message: 'Activity logging is not implemented' };
}

export async function logSolutionActivity(
  user: any,
  solution: any,
  activity: "solutionExecution" | "solutionCompletion",
  models: Models
) {
  return await logActivity(user, models, activity, {
    solutionId: solution._id,
    excerciseId: solution.excerciseId,
  });
}

export async function logLoginActivity(user: any, models: Models) {
  return await logActivity(user, models, "session", {});
}

export async function logSubscriptionActivity(
  user: any,
  subscriptionId: string,
  activity: "subscribed" | "cancelled",
  models: Models
) {
  return await logActivity(user, models, `subscription_${activity}`, {
    subscriptionId,
  });
}


