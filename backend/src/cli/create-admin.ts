import 'dotenv/config';
import { createInterface } from 'node:readline';
import { StringDecoder } from 'node:string_decoder';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { hashPassword } from '../auth/password-hasher';
import { mysqlPool } from '../database/mysql-pool';

interface AdminRoleRow extends RowDataPacket {
  role_id: number;
}

interface ExistingUserRow extends RowDataPacket {
  user_id: number;
  status: 'activo' | 'inactivo' | 'bloqueado';
}

const adminInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
});

function prompt(question: string): Promise<string> {
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    readline.question(question, (answer) => {
      readline.close();
      resolve(answer);
    });
  });
}

function promptHidden(question: string): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    return Promise.reject(new Error('Ejecuta este comando desde una terminal interactiva.'));
  }

  const decoder = new StringDecoder('utf8');
  return new Promise((resolve, reject) => {
    let value = '';

    const cleanup = (): void => {
      input.off('data', onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write('\n');
    };

    const onData = (chunk: Buffer | string): void => {
      const characters = decoder.write(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      for (const character of characters) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Operación cancelada.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = Array.from(value).slice(0, -1).join('');
        } else if (character >= ' ') {
          value += character;
        }
      }
    };

    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();
    input.on('data', onData);
  });
}

async function createAdmin(): Promise<void> {
  const fullName = await prompt('Nombre del administrador: ');
  const email = await prompt('Correo electrónico: ');
  const [existingUsers] = await mysqlPool.execute<ExistingUserRow[]>(
    'SELECT user_id, status FROM users WHERE email = ? LIMIT 1',
    [email.trim().toLocaleLowerCase()],
  );
  const existingUser = existingUsers[0];
  if (existingUser) {
    if (existingUser.status !== 'activo') {
      throw new Error('La cuenta existe pero no está activa; revisa su estado en la base de datos.');
    }
    const confirmation = await prompt(
      'Ya existe una cuenta con ese correo. Escribe SI para restablecer su contraseña y asignarle ADMIN: ',
    );
    if (confirmation.trim().toLocaleUpperCase() !== 'SI') {
      throw new Error('Operación cancelada; la cuenta existente no se modificó.');
    }
  }

  const password = await promptHidden('Contraseña (mínimo 12 caracteres, entrada oculta): ');
  const passwordConfirmation = await promptHidden('Confirma la contraseña: ');
  if (password !== passwordConfirmation) {
    throw new Error('Las contraseñas no coinciden.');
  }

  const admin = adminInputSchema.parse({
    fullName,
    email: email.toLocaleLowerCase(),
    password,
  });
  const passwordHash = await hashPassword(admin.password);
  const connection = await mysqlPool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [roles] = await connection.execute<AdminRoleRow[]>(
      'SELECT role_id FROM roles WHERE code = ? AND is_active = 1 LIMIT 1',
      ['ADMIN'],
    );
    const adminRole = roles[0];
    if (!adminRole) {
      throw new Error('No existe el rol ADMIN. Ejecuta primero database/gustapan.sql.');
    }

    let userId: number;
    if (existingUser) {
      await connection.execute('DELETE FROM user_sessions WHERE user_id = ?', [
        existingUser.user_id,
      ]);
      await connection.execute<ResultSetHeader>(
        'UPDATE users SET full_name = ?, password_hash = ? WHERE user_id = ? AND status = ?',
        [admin.fullName, passwordHash, existingUser.user_id, 'activo'],
      );
      userId = existingUser.user_id;
    } else {
      const [userResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO users (full_name, email, password_hash, status)
         VALUES (?, ?, ?, 'activo')`,
        [admin.fullName, admin.email, passwordHash],
      );
      userId = userResult.insertId;
    }
    await connection.execute(
      'INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)',
      [userId, adminRole.role_id],
    );
    await connection.commit();
    transactionStarted = false;
  } catch (error: unknown) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError: unknown) {
        console.error('No se pudo revertir la creación del administrador:', rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }

  console.info(
    existingUser
      ? 'Cuenta actualizada como administradora. Ya puedes iniciar sesión en GUSTAPAN.'
      : 'Usuario administrador creado. Ya puedes iniciar sesión en GUSTAPAN.',
  );
}

async function main(): Promise<void> {
  try {
    await createAdmin();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    console.error(`No se pudo crear el administrador: ${message}`);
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
