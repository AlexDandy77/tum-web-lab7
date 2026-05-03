import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../errors.js';
import { authenticate, currentUserId, requirePermission } from '../middleware/auth.js';
import {
  habitCreateSchema,
  habitQuerySchema,
  habitUpdateSchema,
  reorderSchema,
} from '../validation.js';
import { currentISOWeekRange, dateOnlyToUTCDate, todayDateOnly } from '../utils/dates.js';
import { serializeHabit } from '../utils/serialize.js';

export const habitsRouter = Router();

habitsRouter.use(authenticate);

function buildHabitWhere(userId: string, query: ReturnType<typeof habitQuerySchema.parse>) {
  const today = dateOnlyToUTCDate(todayDateOnly());
  const week = currentISOWeekRange();
  const where: Prisma.HabitWhereInput = { userId };

  if (!query.includeArchived) where.archivedAt = null;
  if (query.category) where.category = query.category;
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }
  if (query.status === 'favorites') where.liked = true;

  if (query.status === 'completed') {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { frequency: 'daily', completions: { some: { completedAt: today } } },
          {
            frequency: 'weekly',
            completions: {
              some: {
                completedAt: {
                  gte: dateOnlyToUTCDate(week.start),
                  lte: dateOnlyToUTCDate(week.end),
                },
              },
            },
          },
        ],
      },
    ];
  }

  if (query.status === 'missed') {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { frequency: 'daily', completions: { none: { completedAt: today } } },
          {
            frequency: 'weekly',
            completions: {
              none: {
                completedAt: {
                  gte: dateOnlyToUTCDate(week.start),
                  lte: dateOnlyToUTCDate(week.end),
                },
              },
            },
          },
        ],
      },
    ];
  }

  return where;
}

habitsRouter.get('/', requirePermission('READ'), asyncHandler(async (req, res) => {
  const query = habitQuerySchema.parse(req.query);
  const where = buildHabitWhere(currentUserId(req), query);

  const [total, habits] = await prisma.$transaction([
    prisma.habit.count({ where }),
    prisma.habit.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: query.limit,
      skip: query.offset,
    }),
  ]);

  res.json({
    items: habits.map(serializeHabit),
    total,
    limit: query.limit,
    offset: query.offset,
  });
}));

habitsRouter.post('/', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const input = habitCreateSchema.parse(req.body);
  const userId = currentUserId(req);
  const maxSort = await prisma.habit.aggregate({
    where: { userId },
    _max: { sortOrder: true },
  });

  const habit = await prisma.habit.create({
    data: {
      ...input,
      userId,
      sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
    },
  });

  res.status(201).json({ habit: serializeHabit(habit) });
}));

habitsRouter.patch('/reorder', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const input = reorderSchema.parse(req.body);
  const userId = currentUserId(req);

  const habits = await prisma.habit.findMany({
    where: { userId, archivedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
  const fromIdx = habits.findIndex((habit) => habit.id === input.fromId);
  const toIdx = habits.findIndex((habit) => habit.id === input.toId);

  if (fromIdx === -1 || toIdx === -1) {
    throw new HttpError(404, 'Habit to reorder was not found');
  }

  if (fromIdx !== toIdx) {
    const [moved] = habits.splice(fromIdx, 1);
    if (!moved) throw new HttpError(404, 'Habit to reorder was not found');
    habits.splice(toIdx, 0, moved);

    await prisma.$transaction(
      habits.map((habit, index) =>
        prisma.habit.update({
          where: { id: habit.id },
          data: { sortOrder: index },
        }),
      ),
    );
  }

  const reordered = await prisma.habit.findMany({
    where: { userId, archivedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });

  res.json({ habits: reordered.map(serializeHabit) });
}));

habitsRouter.patch('/:id', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const input = habitUpdateSchema.parse(req.body);
  const userId = currentUserId(req);
  const id = z.uuid().parse(req.params.id);
  const existing = await prisma.habit.findFirst({
    where: { id, userId },
  });

  if (!existing) throw new HttpError(404, 'Habit not found');

  const habit = await prisma.habit.update({
    where: { id: existing.id },
    data: input,
  });

  res.json({ habit: serializeHabit(habit) });
}));

habitsRouter.delete('/:id', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const id = z.uuid().parse(req.params.id);
  const existing = await prisma.habit.findFirst({
    where: { id, userId },
  });

  if (!existing) throw new HttpError(404, 'Habit not found');

  const habit = await prisma.habit.update({
    where: { id: existing.id },
    data: { archivedAt: dateOnlyToUTCDate(todayDateOnly()) },
  });

  res.json({ habit: serializeHabit(habit) });
}));
