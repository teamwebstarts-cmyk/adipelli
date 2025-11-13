import { Request, Response, NextFunction } from 'express';
import passport from 'passport';

const Authenticator = passport.authenticate('jwt', { session: false });

export default Authenticator;
