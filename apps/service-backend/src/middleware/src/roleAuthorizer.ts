import { Request, Response, NextFunction } from "express";
import { Exception } from "../../utils/src/exception";

export function RoleBasedAuthorizer(...roles: string[]) {
  return function (req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user as { role: string };
      if (!user) throw new Exception("Unauthenticated request", Exception.Type.AuthFailed);
      if (!roles.includes(user.role)) {
        throw new Exception("Not authorized for this action", Exception.Type.AuthFailed);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
} 