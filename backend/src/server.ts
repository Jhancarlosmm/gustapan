import 'dotenv/config';
import { app } from './app';
import { environment } from './config/environment';
import { mysqlPool } from './database/mysql-pool';

async function startServer(): Promise<void> {
  try {
    await mysqlPool.query('SELECT 1');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    console.error(`No se pudo conectar con MySQL: ${message}`);
    await mysqlPool.end();
    process.exitCode = 1;
    return;
  }

  const server = app.listen(environment.API_PORT, environment.API_HOST, () => {
    console.info(`API GUSTAPAN disponible en http://${environment.API_HOST}:${environment.API_PORT}`);
    console.info(`Base de datos conectada: ${environment.DB_NAME}`);
  });

  const shutdown = (): void => {
    server.close(() => {
      void mysqlPool.end().catch((error: unknown) => {
        console.error('No se pudo cerrar el pool MySQL correctamente:', error);
        process.exitCode = 1;
      });
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

void startServer();
