import 'dotenv/config';

function csv(value: string | undefined): string[] {
  return value
    ? value.split(',').map((item) => item.trim()).filter(Boolean)
    : [];
}

const port = Number(process.env.PORT ?? 4000);
const defaultCorsOrigins = [
  `http://localhost:${port}`,
  `http://127.0.0.1:${port}`,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://alexdandy77.github.io',
];
const configuredCorsOrigins = csv(process.env.CORS_ORIGINS);

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1m',
  demoTokenEnabled:
    process.env.NODE_ENV !== 'production' || process.env.DEMO_TOKEN_ENABLED === 'true',
  corsOrigins: [...new Set([...defaultCorsOrigins, ...configuredCorsOrigins])],
};
