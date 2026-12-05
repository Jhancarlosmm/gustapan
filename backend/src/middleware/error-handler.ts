import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../errors/api-error';

interface DatabaseError extends Error {
  code: string;
  errno?: number;
}

function isDatabaseError(error: unknown): error is DatabaseError {
  return (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string'
  );
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ApiError) {
    response.status(error.statusCode).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Los datos enviados no son válidos.',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (isDatabaseError(error)) {
    if (error.code === 'ER_DUP_ENTRY') {
      response.status(409).json({
        error: { code: 'DUPLICATE_VALUE', message: 'El valor ya existe.' },
      });
      return;
    }

    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      response.status(409).json({
        error: {
          code: 'RELATED_RECORDS_EXIST',
          message: 'No se puede eliminar el registro porque tiene datos relacionados.',
        },
      });
      return;
    }
  }

  console.error('Error no controlado en API:', error);
  response.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error interno.' },
  });
};
