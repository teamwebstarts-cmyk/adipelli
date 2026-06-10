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
  const clientID = process.env.GOOGLE_WEB_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_WEB_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;

  if (!clientID || !clientSecret) {
    logger.warn(`[Auth] Skipping Google strategy "${name}" because GOOGLE_WEB_CLIENT_ID/GOOGLE_WEB_CLIENT_SECRET are not configured.`);
    return;
  }

  passport.use(
    name,
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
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
  const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: config('AUTH_JWT_SECRET'),
    passReqToCallback: true as const,
  };

  passport.use(
    'jwt',
    new JwtStrategy(
      jwtOptions,
      async (req: any, jwtPayload: any, done: any) => {
        try {
          // The jwtPayload from Passport contains { data: "encrypted_string" }
          // We need to decrypt it using accessTokenizer to get the actual payload
          const { accessTokenizer } = await import('./tokenizers');

          // Extract the token from the request to decrypt it
          const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
          if (!token) {
            logger.warn('[JWT Strategy] No token found in request');
            return done(null, false);
          }

          // Verify and decrypt the token using accessTokenizer
          // This will decrypt the encrypted data field and return { sessionId: "..." }
          const accessPayload = accessTokenizer.verify(token);
          const { sessionId } = accessPayload as { sessionId: string };

          if (!sessionId) {
            logger.warn('[JWT Strategy] No sessionId in decrypted token payload');
            return done(null, false);
          }

          // Get the session from session store
          const { getSession } = await import('./sessionManager');
          let session = await getSession(sessionId);

          if (!session) {
            const SessionModel = models.session;
            const mongoSession = SessionModel
              ? await SessionModel.findOne({ jwtId: sessionId }).lean()
              : null;

            if (mongoSession?.userId) {
              const User = models.user;
              const user = await User.findById(mongoSession.userId);
              if (user) {
                const plainUser = user && typeof user.toObject === "function" ? user.toObject() : user;
                const expireAt = new Date();
                expireAt.setHours(expireAt.getHours() + 24);
                const { restoreSession } = await import("./sessionManager");
                const restored = {
                  sessionId,
                  userId: String(mongoSession.userId),
                  accessProfile: { role: plainUser.role },
                  device: {
                    ip: (req.ip as string) || "",
                    userAgent: req.headers["user-agent"] || "",
                  },
                  expireAt,
                  createdAt: mongoSession.lastSeenAt ? new Date(mongoSession.lastSeenAt) : new Date(),
                  user: plainUser,
                };
                restoreSession(restored);
                session = restored;
                logger.info("[JWT Strategy] Restored session from database after restart:", sessionId);
              }
            }
          }

          if (!session) {
            logger.warn('[JWT Strategy] Session not found or expired:', sessionId);
            return done(null, false);
          }

          // Attach user from session to request
          // Also attach sessionId to user object for easier access in logout
          if (session.user) {
            const userWithSession = { ...session.user, sessionId };
            req.user = userWithSession;
            return done(null, userWithSession);
          }

          // Fallback: get user from database if not in session
          const User = models.user;
          const user = await User.findById(session.userId);

          if (!user) {
            logger.warn('[JWT Strategy] User not found:', session.userId);
            return done(null, false);
          }

          const plainUser = user && typeof user.toObject === 'function' ? user.toObject() : user;
          // Attach sessionId to user object
          const userWithSession = { ...plainUser, sessionId };
          req.user = userWithSession;
          return done(null, userWithSession);
        } catch (err: any) {
          logger.error('[JWT Strategy] Error during authentication:', err);
          return done(err, false);
        }
      }
    )
  );

  passport.use(
    'jwt-read',
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: config('AUTH_JWT_SECRET'),
      },
      async (payload, done) => {
        try {
          // IMPORTANT: no session lookup here
          const User = models.user;
          const user = await User.findById(payload.userId || payload.sub).lean();

          if (!user) return done(null, false);
          return done(null, user);
        } catch (err) {
          return done(err, false);
        }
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

