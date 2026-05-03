# HabitBuilder API

Back-end for Lab 7: Express + TypeScript + Prisma + PostgreSQL with JWT-protected CRUD endpoints and Swagger docs.

## Local Docker Run

```bash
cp .env.example .env
npm install
docker compose up --build
```

API: `http://localhost:4000/api`  
Swagger UI: `http://localhost:4000/docs`

## Local App Run

In one terminal:

```bash
cd tum-web-lab7
docker compose up postgres
npm install
npm run prisma:deploy
npm run dev
```

In another terminal:

```bash
cd tum-web-lab6
npm install
npm run dev
```

The frontend defaults to `http://localhost:4000/api`. Override it with `VITE_API_BASE_URL` if needed.

## Useful Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/token`
- `GET /api/habits?limit=50&offset=0`
- `POST /api/habits`
- `PATCH /api/habits/:id`
- `DELETE /api/habits/:id`
- `PATCH /api/habits/reorder`
- `GET /api/completions?limit=100&offset=0`
- `PUT /api/habits/:habitId/completions/current`
- `DELETE /api/habits/:habitId/completions/current`
- `GET /api/data/export`
- `POST /api/data/import`

## JWT

Tokens include `sub`, `email`, `role`, `permissions`, `iat`, and `exp`. The default expiration is `1m` to match the lab demo requirement; change `JWT_EXPIRES_IN` for regular development.
