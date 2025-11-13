import { Connection, Model, InferSchemaType } from "mongoose";
import { excercise } from "./excercise";
import { solution } from "./solution";
import { codeblock } from "./codeblock";
import { excerciseRequest } from "./excerciseRequest";
import { quiz } from "./quiz";
import { quizresponse } from "./quizResponse";
import { track } from "./track";
import { course } from "./course";
import { organization } from "./organization";
import { offering } from "./offering";
import { subscription } from "./subscription";
import { user } from "./user";
import { loginAttempt } from "./loginAttempt";
import { activityLogs } from "./activityLogs";
import { moduleModel } from "./module";
import { awards } from "./award";
import { project } from "./project";
import { projectTask } from "./projectTask";
import { projectSolution } from "./projectSolution";
import { projectSolutionPhase } from "./projectSolutionPhase";
import { batch } from "./batch";
import { batchEvent } from "./batchEvent";
import { escalation } from "./escalation";
import { performanceEvents } from "./performanceEvent";
import { form } from "./form";
import { task } from "./task";
import { milestone } from "./milestone";
import { formResponse } from "./response";
import { assignment } from "./assignment";



export class Models {
  readonly excercise;
  readonly solution;
  readonly codeblock;
  readonly excerciseRequest;
  readonly quiz;
  readonly quizResponse;
  readonly track;
  readonly course;
  readonly organization;
  readonly offering;
  readonly subscription;
  readonly user;
  readonly loginAttempt;
  readonly activityLogs;
  readonly moduleModel;
  readonly awards;
  readonly project;
  readonly projectTask;
  readonly projectSolution;
  readonly projectSolutionPhase;
  readonly batch;
  readonly batchEvent;
  readonly escalation;
  readonly performanceEvents;
  readonly form;
  readonly response;
  readonly task;
  readonly milestone;
  readonly formResponses;
  readonly assignment;



  constructor(readonly connection: Connection) {
    this.excercise = excercise(this.connection);
    this.solution = solution(this.connection);
    this.codeblock = codeblock(this.connection);
    this.excerciseRequest = excerciseRequest(this.connection);
    this.quiz = quiz(this.connection);
    this.quizResponse = quizresponse(this.connection);
    this.organization = organization(this.connection);
    this.offering = offering(this.connection);
    this.subscription = subscription(this.connection);
    this.track = track(this.connection);
    this.course = course(this.connection);
    this.user = user(this.connection);
    this.loginAttempt = loginAttempt(this.connection);
    this.activityLogs = activityLogs(this.connection);
    this.moduleModel = moduleModel(this.connection);
    this.awards = awards(this.connection);
    this.project = project(this.connection);
    this.projectTask = projectTask(this.connection);
    this.projectSolution = projectSolution(this.connection);
    this.projectSolutionPhase = projectSolutionPhase(this.connection);
    this.batch = batch(this.connection);
    this.batchEvent = batchEvent(this.connection);
    this.escalation = escalation(this.connection);
    this.performanceEvents = performanceEvents(this.connection);
    this.form = form(this.connection);
    this.response = formResponse(this.connection);
    this.task = task(this.connection);
    this.milestone = milestone(this.connection);
    this.formResponses = formResponse(this.connection);
    this.assignment = assignment(this.connection);


  }
}

export { InferSchemaType };
