import { Request, Response, NextFunction } from 'express';
import { ApiErrorResponse } from '../types';
import { logger } from '../utils/logger';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction
) {
  logger.error('Unhandled server error:', err);

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'An unexpected internal error occurred.';
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const retryable = err.retryable !== undefined ? err.retryable : true;

  res.status(statusCode).json({
    error: {
      code,
      message,
      retryable,
    },
  });
}
