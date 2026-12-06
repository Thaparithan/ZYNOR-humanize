import { logger } from '../utils/logger.js';
import { sanitizeStringForLog } from '../utils/maskKey.js';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, req, res, _next) {
  const isAppError = err instanceof AppError;
  const status = isAppError ? err.status : 500;
  const code = isAppError ? err.code : 'INTERNAL_ERROR';

  logger.error(
    {
      status,
      code,
      path: req.originalUrl,
      method: req.method,
      uid: req.auth?.uid || null,
      errMessage: sanitizeStringForLog(err?.message || 'Unknown error'),
    },
    'API request failed'
  );

  // Never expose raw internal stack traces, provider secrets, or unhandled error details to clients
  const safeMessage =
    isAppError && err.expose
      ? sanitizeStringForLog(err.message)
      : 'An unexpected server error occurred. Please try again shortly.';

  const body = {
    code,
    message: safeMessage,
  };

  if (isAppError && err.details && status < 500) {
    body.details = err.details;
  }

  return res.status(status).json(body);
}
