export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'HabitBuilder API',
    version: '1.0.0',
    description: 'CRUD API for Lab 7 HabitBuilder with JWT auth, pagination, and import/export support.',
  },
  servers: [
    { url: 'http://localhost:4000/api', description: 'Local development' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['USER', 'ADMIN'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Habit: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          description: { type: 'string' },
          category: {
            type: 'string',
            enum: ['health', 'fitness', 'learning', 'mindfulness', 'productivity', 'social', 'other'],
          },
          frequency: { type: 'string', enum: ['daily', 'weekly'] },
          createdAt: { type: 'string', format: 'date' },
          liked: { type: 'boolean' },
          archivedAt: { type: 'string', nullable: true, format: 'date' },
        },
      },
      Completion: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          habitId: { type: 'string', format: 'uuid' },
          completedAt: { type: 'string', format: 'date' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          details: {},
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Created' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Authenticated' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Current user' },
          401: { description: 'Missing or invalid token' },
        },
      },
    },
    '/token': {
      post: {
        tags: ['Auth'],
        summary: 'Lab demo token endpoint',
        description: 'Returns a 1-minute JWT with role and permissions in the token payload.',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['USER', 'ADMIN'], default: 'USER' },
                  permissions: {
                    type: 'array',
                    items: { type: 'string', enum: ['READ', 'WRITE'] },
                  },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'JWT issued' } },
      },
    },
    '/habits': {
      get: {
        tags: ['Habits'],
        summary: 'List habits',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['completed', 'missed', 'favorites'] } },
          { name: 'includeArchived', in: 'query', schema: { type: 'boolean', default: false } },
        ],
        responses: { 200: { description: 'Paginated habits' } },
      },
      post: {
        tags: ['Habits'],
        summary: 'Create habit',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'category', 'frequency'],
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  category: { type: 'string' },
                  frequency: { type: 'string', enum: ['daily', 'weekly'] },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Created habit' } },
      },
    },
    '/habits/reorder': {
      patch: {
        tags: ['Habits'],
        summary: 'Reorder active habits',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fromId', 'toId'],
                properties: {
                  fromId: { type: 'string', format: 'uuid' },
                  toId: { type: 'string', format: 'uuid' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Reordered habits' } },
      },
    },
    '/habits/{id}': {
      patch: {
        tags: ['Habits'],
        summary: 'Update habit',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Updated habit' }, 404: { description: 'Not found' } },
      },
      delete: {
        tags: ['Habits'],
        summary: 'Soft-delete habit',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Archived habit' }, 404: { description: 'Not found' } },
      },
    },
    '/completions': {
      get: {
        tags: ['Completions'],
        summary: 'List completions',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'habitId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 100 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
        ],
        responses: { 200: { description: 'Paginated completions' } },
      },
    },
    '/habits/{habitId}/completions/current': {
      put: {
        tags: ['Completions'],
        summary: 'Mark current day/week complete',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'habitId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 201: { description: 'Marked complete' }, 404: { description: 'Habit not found' } },
      },
      delete: {
        tags: ['Completions'],
        summary: 'Remove current day/week completion',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'habitId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 204: { description: 'Completion removed' }, 404: { description: 'Habit not found' } },
      },
    },
    '/data/export': {
      get: {
        tags: ['Data'],
        summary: 'Export Lab 6 compatible data',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Export payload' } },
      },
    },
    '/data/import': {
      post: {
        tags: ['Data'],
        summary: 'Import Lab 6 compatible data',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Imported data' } },
      },
    },
  },
} as const;
