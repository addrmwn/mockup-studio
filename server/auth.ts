import type { Request, Response, NextFunction } from 'express';

export interface AuthedRequest extends Request {
  /** Kept for route compatibility; always the single local user (1). */
  userId?: number;
}

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  req.userId = 1;
  next();
}
