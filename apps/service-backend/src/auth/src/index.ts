import passport from 'passport';
import { Models } from "../../models/src";
import configurePassport from './config';

// Function to initialize Passport and configure it
export const initialize = (models: Models) => {
  // Configure Passport.js with the models
  configurePassport(models);
};
