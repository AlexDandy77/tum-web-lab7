import { createApp } from './app.js';
import { config } from './config.js';
import { prisma } from './prisma.js';

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`HabitBuilder API listening on http://localhost:${config.port}`);
  console.log(`Swagger UI available at http://localhost:${config.port}/docs`);
});

async function shutdown(signal: string) {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
