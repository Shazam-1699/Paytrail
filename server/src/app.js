import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { env, isProduction } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  // Render and Vercel sit behind a proxy; needed for correct client IPs.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: env.clientUrl.split(',').map((url) => url.trim()) }));
  app.use(morgan(isProduction ? 'combined' : 'dev'));

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
