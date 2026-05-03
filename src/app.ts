import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { config } from './config.js';
import { errorHandler, HttpError, notFoundHandler } from './errors.js';
import { openApiDocument } from './openapi.js';
import { authRouter } from './routes/auth.js';
import { completionsRouter } from './routes/completions.js';
import { dataRouter } from './routes/data.js';
import { habitsRouter } from './routes/habits.js';
import { tokenRouter } from './routes/token.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, `CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
  app.get('/openapi.json', (_req, res) => {
    res.json(openApiDocument);
  });

  app.use('/api/auth', authRouter);
  app.use('/api/token', tokenRouter);
  app.use('/api/habits', habitsRouter);
  app.use('/api/data', dataRouter);
  app.use('/api', completionsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
