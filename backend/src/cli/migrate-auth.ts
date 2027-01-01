import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { mysqlPool } from '../database/mysql-pool';

async function applyAuthMigration(): Promise<void> {
  const migration = await readFile(
    resolve(process.cwd(), 'database/migrations/001-user-sessions.sql'),
    'utf8',
  );
  await mysqlPool.query(migration);
  console.info('Migración de sesiones aplicada correctamente.');
}

async function main(): Promise<void> {
  try {
    await applyAuthMigration();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    console.error(`No se pudo aplicar la migración de sesiones: ${message}`);
    process.exitCode = 1;
  } finally {
    try {
    await mysqlPool.end();
    } catch (error: unknown) {
    console.error('No se pudo cerrar el pool MySQL correctamente:', error);
    process.exitCode = 1;
    }
  }
}

void main();
