import { createHash } from 'node:crypto';
import { RequestHandler } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { mysqlPool } from '../database/mysql-pool';
import { ApiError } from '../errors/api-error';

export const SESSION_COOKIE_NAME = 'gustapan_session';

interface SessionRow extends RowDataPacket {
  session_token_hash: string;
}

export function getSessionToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(';')) {
    const [name, ...valueParts] = part.trim().split('=');
    if (name === SESSION_COOKIE_NAME) {
      const value = valueParts.join('=');
      return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
    }
  }
  return null;
}

export const requireAuthentication: RequestHandler = async (request, _response, next) => {
  const token = getSessionToken(request.headers.cookie);
  if (!token) {
    throw new ApiError(401, 'Inicia sesión para continuar.', 'AUTHENTICATION_REQUIRED');
  }

  const tokenHash = createHash('sha256').update(token).digest('hex');
  const [sessions] = await mysqlPool.execute<SessionRow[]>(
    `SELECT s.session_token_hash
     FROM user_sessions AS s
     INNER JOIN users AS u ON u.user_id = s.user_id
     WHERE s.session_token_hash = ?
       AND s.expires_at > UTC_TIMESTAMP(3)
       AND u.status = 'activo'
     LIMIT 1`,
    [tokenHash],
  );
  if (!sessions[0]) {
    throw new ApiError(401, 'Tu sesión expiró. Inicia sesión nuevamente.', 'SESSION_EXPIRED');
  }

  next();
};
