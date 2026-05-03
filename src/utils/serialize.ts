import type { Completion, Habit, User } from '@prisma/client';
import { toDateOnlyString } from './dates.js';

export function serializeUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeHabit(habit: Habit) {
  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    category: habit.category,
    frequency: habit.frequency,
    createdAt: toDateOnlyString(habit.createdAt),
    liked: habit.liked,
    archivedAt: toDateOnlyString(habit.archivedAt),
  };
}

export function serializeCompletion(completion: Completion) {
  return {
    id: completion.id,
    habitId: completion.habitId,
    completedAt: toDateOnlyString(completion.completedAt),
  };
}
