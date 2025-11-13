import { Request } from 'express';

import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';

import { Models } from '../../models/src'; 
import Crypt from '../../utils/src/crypt'; 
import logger from '../../utils/src/logger';
import { config } from '../../utils/src/config';
import { Exception } from '../../utils/src/exception';
import { accessTokenizer, authTokenizer } from './tokenizers';
import { getSession } from './sessionManager';

const crypt = new Crypt();

export function addLocalStrategy(checkUser: (req: Request, username: string, password: string) => Promise<any>) {
  passport.use(
    'local',
    new LocalStrategy(
      {
        usernameField: 'username',
        passwordField: 'password',
        passReqToCallback: true, 
      },
      async (req, username, password, done) => {
        try {
          
          const user = await checkUser(req, username, password); 
          
          if (!user) {
            return done(null, false, { message: 'Incorrect credentials.' });
          }
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
}

export function addGoogleStrategy(name: string, callbackUrl: string) {
  passport.use(
    name,
    new GoogleStrategy(
      {
        clientID: '121760455325-qhscmk8i4isha2mggiegskg2uptm7673.apps.googleusercontent.com',
        clientSecret: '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',
        callbackURL: callbackUrl,
      },

      async (accessToken, refreshToken, profile, done) => {
        try {
          const user = {
            userId: profile.id,
            email: profile.emails?.[0]?.value || '',
            displayName: profile.displayName,
            profilePicture: profile._json.picture,
            role: 'student',
            authType: 'google',
            orgId: 'solveit' //Any orgId for now as it's required in auth payload
          };

          // Log the user information
          logger.info('User Info:', user);

          // Generate authToken1 with user object
          const authToken = authTokenizer.generate(user);
          
          // Pass the user object and authToken to the callback
          return done(null, { user, authToken });
        } catch (err) {
          return done(err);
        }
      }
    )
  );
}


export function addJWTStrategy(models: Models) {
  const User = models.user;

  const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: config('AUTH_JWT_SECRET'),
  };

  passport.use(
    new JwtStrategy(jwtOptions, async (jwtPayload, done) => {
      try {
        // Decrypt the JWT payload
        const payload = accessTokenizer.decrypt(jwtPayload.data);

        // Extract sessionId from token
        const { sessionId } = payload;

        // If sessionId is not in the token, reject the authentication
        if (!sessionId) {
          return done(null, false, { message: 'Invalid session: Missing session ID' });
        }

        // Get the session from the store (non-async for compatibility)
        const session = await getSession(sessionId);
        if (!session) {
          return done(null, false, { 
            message: 'Session expired or logged out'
          });
        }

        // Fetch user details from session
        const user = session.user;

        if (!user) {
          return done(null, false, { message: 'User not found' });
        }

        // Attach session info to user object
        const userWithSession = {
          ...user,
          sessionId: session.sessionId,
          accessProfile: session.accessProfile
        };

        return done(null, userWithSession);
      } catch (err) {
        logger.error('JWT Strategy: Authentication error', err.message);
        done(new Exception('Passport JWT strategy', err));
        return done(err);
      }
    })
  );
}

const configurePassport = (models: Models) => {
  const User = models.user;

  addJWTStrategy(models);

  passport.serializeUser((user: any, done) => {
    done(null, user._id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      // Safely convert MongoDB document to plain JavaScript object
      done(null, user ? (user && typeof user.toObject === 'function' ? user.toObject() : user) : null);
    } catch (err) {
      done(err);
    }
  });
};

export default configurePassport;

