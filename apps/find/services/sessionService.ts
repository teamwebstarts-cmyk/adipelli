/**
 * Session API client - separate file to avoid require cycles.
 * session.ts imports from apiConfig, so we can safely import Session here.
 */
import { Session } from "./session";

export const sessionService = new Session("session");
