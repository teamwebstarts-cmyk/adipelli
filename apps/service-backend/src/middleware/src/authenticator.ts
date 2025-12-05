import passport from 'passport';

// Authenticator middleware - uses JWT strategy to authenticate requests
const Authenticator = passport.authenticate('jwt', { session: false });

export default Authenticator;
