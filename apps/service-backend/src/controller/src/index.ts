import express from "express";
import { router as excerciseRouter } from "./excercise";
import { router as codeblockRouter } from "./codeblock";
import { router as solutionRouter } from "./solution";
import { router as excerciseRequestRouterRouter } from "./excerciseRequest";
import { router as authRouter } from "./authenticate";
import { router as sessionRouter } from "./session";
import { router as gmailRouter } from "./gmail";
import { router as passwordResetRouter } from "./passwordReset";

import { router as quizRouter } from "./quiz";
import { router as partnerRouter } from "./partner";
import { router as organizationRouter } from "./organization";
import Authenticator from "../../middleware/src/authenticator";
import { json } from "../../middleware/src/middlewareFactory";
import { add as registerUser, router as userRouter } from "./user";
import { partnerAuthenticator } from "../../middleware/src/partner";
import { router as chatbotRouter } from './chatbot';
import { router as trackRouter} from './track';
import { router as courseRouter} from './course';
import { router as moduleRouter } from './module';
import { router as awardRouter } from './award';
import { router as subscriptionRouter } from './subscription';
import { router as settingsRouter} from './settings'
import { router as projectRouter} from './project'
import { router as projectRunRouter} from './projectRun'
import { router as batchEventRouter } from './batch';
import { setting } from "../../utils/src/setting";
import { yesno } from "../../utils/src/misc";
import { router as batchRouter } from "./batch";
import { router as escalationRouter } from "./escalation";
import { router as performanceEventRouter } from "./performanceEvent";
import { router as formRouter } from "./form";
import { router as responseRouter } from "./response";
import { router as taskRouter } from "./task";
import { router as milestoneRouter } from "./milestone";
import { router as assignmentRouter } from "./assignment";
import { router as attendanceRouter } from "./attendance";
import { router as gitController } from "./git";
import { router as messageSenderRouter } from "./messageSender";
import { router as progressRouter } from "./progress";
import { router as teamsRouter } from "./teams";
import { router as internPerformanceRouter } from "./internPerformance";
import { router as bugReportRouter } from "./bugReport";
import { router as screenshotsRouter } from "./screenshots";


const router = express.Router({ mergeParams: true });

// Public routes
router.use("/auth", authRouter);
router.use("/session", sessionRouter);
router.use("/password-reset", passwordResetRouter);
router.use("/partner/:partnerId", partnerAuthenticator, partnerRouter);
router.use("/chatbots", chatbotRouter);
router.use("/message-sender", messageSenderRouter);

// Self-registration route
router.post("/users", json(registerUser));

if (!yesno(setting("authentication.disable"))) {
  router.use(Authenticator);
}
// Protected user management routes
router.use("/users", userRouter);

// Protected routes
router.use("/track", trackRouter);
router.use("/gmail", gmailRouter);
router.use("/course", courseRouter);
router.use("/modules", moduleRouter);
router.use("/subscriptions", subscriptionRouter);
router.use("/organization", organizationRouter);
router.use("/quiz", quizRouter);
router.use("/excercises", excerciseRouter);
router.use("/codeblocks", codeblockRouter);
router.use("/excercise-requests", excerciseRequestRouterRouter);
router.use("/project", projectRouter);
router.use("/projectrun", projectRunRouter);
router.use("/solutions", solutionRouter);
router.use("/awards", awardRouter);
router.use("/settings", settingsRouter);

router.use("/batches", batchRouter);
router.use("/batches/:batchId/escalations", escalationRouter);
router.use("/performance-events", performanceEventRouter);
router.use("/form", formRouter);
router.use("/response", responseRouter);
router.use("/task", taskRouter);
router.use("/milestone", milestoneRouter);
router.use("/assignments", assignmentRouter);
router.use("/attendance", attendanceRouter);
router.use("/git", gitController);
router.use("/progress", progressRouter);
router.use("/teams", teamsRouter);
router.use("/intern-performance", internPerformanceRouter);
router.use("/bug-report", bugReportRouter);
router.use("/screenshots", screenshotsRouter);


export { router };
