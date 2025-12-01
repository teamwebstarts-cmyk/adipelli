import passport from 'passport';

// TEMPORARILY DISABLED - No auth required for now
// Bypass authenticator - just pass through without checking auth
// This completely bypasses Passport authentication
const Authenticator = (req: any, res: any, next: any) => {
  // Skip authentication - allow all requests
  (req as any).user = { _id: 'bypass', role: 'guest' };
  (req as any).isAuthenticated = () => true;
  next();
};

export default Authenticator;
