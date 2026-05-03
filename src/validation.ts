import { z } from 'zod';

export const categorySchema = z.enum([
  'health',
  'fitness',
  'learning',
  'mindfulness',
  'productivity',
  'social',
  'other',
]);

export const frequencySchema = z.enum(['daily', 'weekly']);
export const roleSchema = z.enum(['USER', 'ADMIN']);
export const permissionSchema = z.enum(['READ', 'WRITE']);

export const registerSchema = z.object({
  email: z.string().trim().email().max(255).toLowerCase(),
  password: z.string().min(6).max(100),
});

export const loginSchema = registerSchema;

export const tokenSchema = z.object({
  role: roleSchema.optional().default('USER'),
  permissions: z.array(permissionSchema).optional(),
});

export const habitCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().default(''),
  category: categorySchema,
  frequency: frequencySchema,
});

export const habitUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  category: categorySchema.optional(),
  frequency: frequencySchema.optional(),
  liked: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'At least one habit field must be provided.',
});

export const reorderSchema = z.object({
  fromId: z.uuid(),
  toId: z.uuid(),
});

export const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export const habitQuerySchema = paginationSchema.extend({
  category: categorySchema.optional(),
  search: z.string().trim().max(120).optional(),
  status: z.enum(['completed', 'missed', 'favorites']).optional(),
  includeArchived: z.coerce.boolean().optional().default(false),
});

export const completionQuerySchema = paginationSchema.extend({
  habitId: z.uuid().optional(),
  from: dateOnlySchema.optional(),
  to: dateOnlySchema.optional(),
});

export const importSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().optional(),
  habits: z.array(z.object({
    id: z.uuid(),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional().default(''),
    category: categorySchema,
    frequency: frequencySchema,
    createdAt: dateOnlySchema,
    liked: z.boolean().optional().default(false),
    archivedAt: dateOnlySchema.nullable().optional().default(null),
  })),
  completions: z.array(z.object({
    id: z.uuid(),
    habitId: z.uuid(),
    completedAt: dateOnlySchema,
  })),
});
