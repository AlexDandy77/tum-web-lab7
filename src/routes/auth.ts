import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../errors.js';
import { authenticate, currentUserId, signUserToken } from '../middleware/auth.js';
import { loginSchema, registerSchema } from '../validation.js';
import { serializeUser } from '../utils/serialize.js';

export const authRouter = Router();

authRouter.post('/register', asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: 'USER',
      },
    });

    res.status(201).json({
      user: serializeUser(user),
      token: signUserToken(user),
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'A user with this email already exists');
    }
    throw error;
  }
}));

authRouter.post('/login', asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  res.json({
    user: serializeUser(user),
    token: signUserToken(user),
  });
}));

authRouter.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: currentUserId(req) } });
  if (!user) throw new HttpError(404, 'User not found');

  res.json({ user: serializeUser(user) });
}));
