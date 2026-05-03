import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import type { Role, User } from '@prisma/client';
import { config } from '../config.js';
import { HttpError } from '../errors.js';

export type Permission = 'READ' | 'WRITE';

export interface AuthUser {
  sub: string;
  email?: string;
  role: Role;
  permissions: Permission[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function permissionsForRole(role: Role): Permission[] {
  if (role === 'ADMIN') return ['READ', 'WRITE'];
  return ['READ', 'WRITE'];
}

export function signUserToken(user: User): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      permissions: permissionsForRole(user.role),
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn } as SignOptions,
  );
}

export function signDemoToken(user: User, permissions?: Permission[]): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      permissions: permissions ?? permissionsForRole(user.role),
    },
    config.jwtSecret,
    { expiresIn: '1m' },
  );
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization');
  const [, token] = header?.match(/^Bearer\s+(.+)$/i) ?? [];

  if (!token) {
    next(new HttpError(401, 'Missing bearer token'));
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    if (!decoded.sub || typeof decoded.sub !== 'string') {
      throw new HttpError(401, 'Invalid token subject');
    }

    req.user = {
      sub: decoded.sub,
      email: typeof decoded.email === 'string' ? decoded.email : undefined,
      role: decoded.role === 'ADMIN' ? 'ADMIN' : 'USER',
      permissions: Array.isArray(decoded.permissions)
        ? decoded.permissions.filter((item): item is Permission => item === 'READ' || item === 'WRITE')
        : permissionsForRole(decoded.role === 'ADMIN' ? 'ADMIN' : 'USER'),
    };
    next();
  } catch (error) {
    if (error instanceof HttpError) {
      next(error);
      return;
    }
    next(new HttpError(401, 'Invalid or expired token'));
  }
}

export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new HttpError(401, 'Missing authenticated user'));
      return;
    }

    if (!req.user.permissions.includes(permission)) {
      next(new HttpError(403, `Missing ${permission} permission`));
      return;
    }

    next();
  };
}

export function currentUserId(req: Request): string {
  if (!req.user) throw new HttpError(401, 'Missing authenticated user');
  return req.user.sub;
}
