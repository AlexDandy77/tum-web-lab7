import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../errors.js';
import { authenticate, currentUserId, requirePermission } from '../middleware/auth.js';
import { completionQuerySchema } from '../validation.js';
import { currentISOWeekRange, dateOnlyToUTCDate, todayDateOnly } from '../utils/dates.js';
import { serializeCompletion } from '../utils/serialize.js';

export const completionsRouter = Router();

completionsRouter.use(authenticate);

completionsRouter.get('/completions', requirePermission('READ'), asyncHandler(async (req, res) => {
  const query = completionQuerySchema.parse(req.query);
  const where: Prisma.CompletionWhereInput = {
    habit: { userId: currentUserId(req) },
  };

  if (query.habitId) where.habitId = query.habitId;
  if (query.from || query.to) {
    where.completedAt = {
      ...(query.from ? { gte: dateOnlyToUTCDate(query.from) } : {}),
      ...(query.to ? { lte: dateOnlyToUTCDate(query.to) } : {}),
    };
  }

  const [total, completions] = await prisma.$transaction([
    prisma.completion.count({ where }),
    prisma.completion.findMany({
      where,
      orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
      take: query.limit,
      skip: query.offset,
    }),
  ]);

  res.json({
    items: completions.map(serializeCompletion),
    total,
    limit: query.limit,
    offset: query.offset,
  });
}));

completionsRouter.put('/habits/:habitId/completions/current', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const habitId = z.uuid().parse(req.params.habitId);
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId, archivedAt: null },
  });

  if (!habit) throw new HttpError(404, 'Habit not found');

  const today = todayDateOnly();
  const completedAt = dateOnlyToUTCDate(today);

  if (habit.frequency === 'weekly') {
    const week = currentISOWeekRange(today);
    const existing = await prisma.completion.findFirst({
      where: {
        habitId: habit.id,
        completedAt: {
          gte: dateOnlyToUTCDate(week.start),
          lte: dateOnlyToUTCDate(week.end),
        },
      },
      orderBy: { completedAt: 'desc' },
    });

    if (existing) {
      res.json({ completion: serializeCompletion(existing), created: false });
      return;
    }
  }

  const completion = await prisma.completion.upsert({
    where: {
      habitId_completedAt: {
        habitId: habit.id,
        completedAt,
      },
    },
    create: {
      habitId: habit.id,
      completedAt,
    },
    update: {},
  });

  res.status(201).json({ completion: serializeCompletion(completion), created: true });
}));

completionsRouter.delete('/habits/:habitId/completions/current', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const habitId = z.uuid().parse(req.params.habitId);
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId, archivedAt: null },
  });

  if (!habit) throw new HttpError(404, 'Habit not found');

  if (habit.frequency === 'daily') {
    await prisma.completion.deleteMany({
      where: {
        habitId: habit.id,
        completedAt: dateOnlyToUTCDate(todayDateOnly()),
      },
    });
  } else {
    const week = currentISOWeekRange();
    await prisma.completion.deleteMany({
      where: {
        habitId: habit.id,
        completedAt: {
          gte: dateOnlyToUTCDate(week.start),
          lte: dateOnlyToUTCDate(week.end),
        },
      },
    });
  }

  res.status(204).send();
}));
