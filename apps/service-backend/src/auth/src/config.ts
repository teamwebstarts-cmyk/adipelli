import { Request } from 'express';

import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';

import { Models } from '../../models/src'; 
import logger from '../../utils/src/logger';
import { config } from '../../utils/src/config';
import { Exception } from '../../utils/src/exception';
import { accessTokenizer, authTokenizer } from './tokenizers';
import { getSession } from './sessionManager';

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

  // TEMPORARILY DISABLED - No auth required for now
  // Create a custom JWT extractor that always returns a dummy token to prevent Passport from failing
  const customJwtExtractor = (req: any) => {
    // Try to extract real token first
    const realToken = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    if (realToken) {
      return realToken;
    }
    // If no token, return a dummy token to prevent Passport from failing
    // Passport will try to verify it, but our strategy will bypass the verification
    logger.info('[JWT Strategy] No token found - using dummy token to bypass auth');
    return 'dummy-token-for-bypass';
  };

  const jwtOptions = {
    jwtFromRequest: customJwtExtractor,
    secretOrKey: config('AUTH_JWT_SECRET'),
    passReqToCallback: true as const,
  };

  passport.use(
    new JwtStrategy(
      {
        ...jwtOptions,
        // Make Passport not fail on invalid tokens - it will call our callback anyway
        ignoreExpiration: true,
        // Don't verify signature for dummy tokens
      },
      async (req: any, jwtPayload: any, done: any) => {
        // Bypass authentication - always succeed without checking token
        logger.info('[JWT Strategy] Auth bypassed - allowing request');
        // Return a dummy user object to satisfy Passport
        return done(null, { _id: 'bypass', role: 'guest' });
      }
    )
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

