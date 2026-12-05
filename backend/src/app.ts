import cors from 'cors';
import express from 'express';
import { environment } from './config/environment';
import { errorHandler } from './middleware/error-handler';
import { requireAuthentication } from './middleware/require-authentication';
import { authRouter } from './routes/auth.routes';
import { catalogRouter } from './routes/catalog.routes';
import { healthRouter } from './routes/health.routes';
import { inventoryRouter } from './routes/inventory.routes';

export const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin: environment.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/catalog', requireAuthentication, catalogRouter);
app.use('/api/inventory', requireAuthentication, inventoryRouter);
app.use(errorHandler);
