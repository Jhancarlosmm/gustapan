import { Router } from 'express';
import { mysqlPool } from '../database/mysql-pool';

export const healthRouter = Router();

healthRouter.get('/', async (_request, response) => {
  await mysqlPool.query('SELECT 1');
  response.json({ status: 'ok', database: 'connected' });
});
