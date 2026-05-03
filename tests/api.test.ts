import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/prisma.js';

const runIntegration = Boolean(process.env.DATABASE_URL);
const describeIfDatabase = runIntegration ? describe : describe.skip;

describeIfDatabase('HabitBuilder API', () => {
  const app = createApp();

  beforeEach(async () => {
    await prisma.completion.deleteMany();
    await prisma.habit.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function register(email = 'test@example.com') {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ email, password: 'secret123' })
      .expect(201);

    return response.body as { token: string; user: { id: string; email: string } };
  }

  it('registers and logs in users', async () => {
    const created = await register();
    expect(created.token).toEqual(expect.any(String));
    expect(created.user.email).toBe('test@example.com');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'secret123' })
      .expect(200);

    expect(login.body.token).toEqual(expect.any(String));
  });

  it('requires JWT for habit routes', async () => {
    await request(app).get('/api/habits').expect(401);
  });

  it('creates, lists, updates, and soft-deletes habits for the current user', async () => {
    const { token } = await register();

    const created = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Drink water',
        description: 'Two liters',
        category: 'health',
        frequency: 'daily',
      })
      .expect(201);

    const habitId = created.body.habit.id as string;

    const list = await request(app)
      .get('/api/habits?limit=10&offset=0')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(list.body.total).toBe(1);
    expect(list.body.items[0].name).toBe('Drink water');

    await request(app)
      .patch(`/api/habits/${habitId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ liked: true })
      .expect(200);

    await request(app)
      .delete(`/api/habits/${habitId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const active = await request(app)
      .get('/api/habits')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(active.body.total).toBe(0);
  });

  it('marks and removes current completions', async () => {
    const { token } = await register();
    const created = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Read',
        category: 'learning',
        frequency: 'weekly',
      })
      .expect(201);

    const habitId = created.body.habit.id as string;

    await request(app)
      .put(`/api/habits/${habitId}/completions/current`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const completions = await request(app)
      .get('/api/completions')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(completions.body.total).toBe(1);

    await request(app)
      .delete(`/api/habits/${habitId}/completions/current`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  });
});
