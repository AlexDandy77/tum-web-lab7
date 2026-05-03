import { Router } from 'express';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../errors.js';
import { authenticate, currentUserId, requirePermission } from '../middleware/auth.js';
import { importSchema } from '../validation.js';
import { dateOnlyToUTCDate } from '../utils/dates.js';
import { serializeCompletion, serializeHabit } from '../utils/serialize.js';

export const dataRouter = Router();

dataRouter.use(authenticate);

dataRouter.get('/export', requirePermission('READ'), asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const [habits, completions] = await prisma.$transaction([
    prisma.habit.findMany({
      where: { userId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.completion.findMany({
      where: { habit: { userId } },
      orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
    }),
  ]);

  res.json({
    version: 1,
    exportedAt: new Date().toISOString(),
    habits: habits.map(serializeHabit),
    completions: completions.map(serializeCompletion),
  });
}));

dataRouter.post('/import', requirePermission('WRITE'), asyncHandler(async (req, res) => {
  const input = importSchema.parse(req.body);
  const userId = currentUserId(req);
  const validHabitIds = new Set(input.habits.map((habit) => habit.id));
  const completions = input.completions.filter((completion) => validHabitIds.has(completion.habitId));

  await prisma.$transaction(async (tx) => {
    await tx.completion.deleteMany({
      where: { habit: { userId } },
    });
    await tx.habit.deleteMany({
      where: { userId },
    });

    for (const [index, habit] of input.habits.entries()) {
      await tx.habit.create({
        data: {
          id: habit.id,
          userId,
          name: habit.name,
          description: habit.description,
          category: habit.category,
          frequency: habit.frequency,
          createdAt: dateOnlyToUTCDate(habit.createdAt),
          liked: habit.liked,
          archivedAt: habit.archivedAt ? dateOnlyToUTCDate(habit.archivedAt) : null,
          sortOrder: index,
        },
      });
    }

    for (const completion of completions) {
      await tx.completion.create({
        data: {
          id: completion.id,
          habitId: completion.habitId,
          completedAt: dateOnlyToUTCDate(completion.completedAt),
        },
      });
    }
  });

  res.status(201).json({
    imported: {
      habits: input.habits.length,
      completions: completions.length,
    },
  });
}));
