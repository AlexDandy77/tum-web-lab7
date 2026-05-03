import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma.js';
import { config } from '../config.js';
import { asyncHandler, HttpError } from '../errors.js';
import { signDemoToken } from '../middleware/auth.js';
import { tokenSchema } from '../validation.js';

export const tokenRouter = Router();

tokenRouter.post('/', asyncHandler(async (req, res) => {
  if (!config.demoTokenEnabled) {
    throw new HttpError(404, 'Demo token endpoint is disabled');
  }

  const input = tokenSchema.parse(req.body ?? {});
  const email = `demo-${input.role.toLowerCase()}@habitbuilder.local`;
  const passwordHash = await bcrypt.hash('demo-password', 12);

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      role: input.role,
    },
    update: {
      role: input.role,
    },
  });

  res.json({
    token: signDemoToken(user, input.permissions),
    expiresIn: '1m',
    role: user.role,
    permissions: input.permissions ?? ['READ', 'WRITE'],
  });
}));
