import { createHash, randomBytes } from 'node:crypto';
import { Response, Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { hashPassword, verifyPassword } from '../auth/password-hasher';
import { environment } from '../config/environment';
import { mysqlPool } from '../database/mysql-pool';
import { ApiError } from '../errors/api-error';
import { getSessionToken, SESSION_COOKIE_NAME } from '../middleware/require-authentication';

interface AuthenticatedUserRow extends RowDataPacket {
  id: string;
  email: string;
  fullName: string;
  status: 'activo' | 'inactivo' | 'bloqueado';
}

interface LoginUserRow extends AuthenticatedUserRow {
  passwordHash: string;
}

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

const sessionDurationMs = 8 * 60 * 60 * 1000;
const dummyPasswordHash = hashPassword(randomBytes(32).toString('base64url'));

export const authRouter = Router();

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'AUTH_RATE_LIMITED',
        message: 'Demasiados intentos. Espera unos minutos e inténtalo nuevamente.',
      },
    });
  },
});

function setSessionCookie(response: Response, token: string): void {
  response.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: environment.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/api',
    maxAge: sessionDurationMs,
  });
}

authRouter.post('/login', loginRateLimit, async (request, response) => {
  const credentials = loginSchema.parse(request.body);
  const [users] = await mysqlPool.execute<LoginUserRow[]>(
    `SELECT
       CAST(user_id AS CHAR) AS id,
       email,
       full_name AS fullName,
       password_hash AS passwordHash,
       status
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [credentials.email],
  );
  const user = users[0];
  const passwordMatches = await verifyPassword(
    credentials.password,
    user?.passwordHash ?? (await dummyPasswordHash),
  );

  if (!user || user.status !== 'activo' || !passwordMatches) {
    throw new ApiError(401, 'El correo o la contraseña no son válidos.', 'INVALID_CREDENTIALS');
  }

  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + sessionDurationMs);
  const previousToken = getSessionToken(request.headers.cookie);
  if (previousToken) {
    const previousTokenHash = createHash('sha256').update(previousToken).digest('hex');
    await mysqlPool.execute('DELETE FROM user_sessions WHERE session_token_hash = ?', [
      previousTokenHash,
    ]);
  }
  await mysqlPool.execute(
    'DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP(3)',
  );
  await mysqlPool.execute<ResultSetHeader>(
    'INSERT INTO user_sessions (user_id, session_token_hash, expires_at) VALUES (?, ?, ?)',
    [user.id, tokenHash, expiresAt],
  );

  setSessionCookie(response, token);
  response.json({
    user: { id: user.id, email: user.email, fullName: user.fullName },
  });
});

authRouter.get('/session', async (request, response) => {
  const token = getSessionToken(request.headers.cookie);
  if (!token) {
    throw new ApiError(401, 'Inicia sesión para continuar.', 'AUTHENTICATION_REQUIRED');
  }

  const tokenHash = createHash('sha256').update(token).digest('hex');
  const [users] = await mysqlPool.execute<AuthenticatedUserRow[]>(
    `SELECT
       CAST(u.user_id AS CHAR) AS id,
       u.email,
       u.full_name AS fullName,
       u.status
     FROM user_sessions AS s
     INNER JOIN users AS u ON u.user_id = s.user_id
     WHERE s.session_token_hash = ?
       AND s.expires_at > UTC_TIMESTAMP(3)
       AND u.status = 'activo'
     LIMIT 1`,
    [tokenHash],
  );
  const user = users[0];
  if (!user) {
    throw new ApiError(401, 'Tu sesión expiró. Inicia sesión nuevamente.', 'SESSION_EXPIRED');
  }

  response.json({ id: user.id, email: user.email, fullName: user.fullName });
});

authRouter.post('/logout', async (request, response) => {
  const token = getSessionToken(request.headers.cookie);

  if (token) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await mysqlPool.execute('DELETE FROM user_sessions WHERE session_token_hash = ?', [tokenHash]);
  }

  response.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: environment.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/api',
  });
  response.status(204).end();
});
