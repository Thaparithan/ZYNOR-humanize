export class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', details = null, expose = true } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.expose = expose;
  }
}

export function badRequest(message, code = 'BAD_REQUEST', details = null) {
  return new AppError(message, { status: 400, code, details });
}

export function unauthorized(message = 'Authentication required.', code = 'UNAUTHORIZED') {
  return new AppError(message, { status: 401, code });
}

export function forbidden(message = 'You do not have permission to perform this action.', code = 'FORBIDDEN') {
  return new AppError(message, { status: 403, code });
}

export function notFound(message = 'Requested resource was not found.', code = 'NOT_FOUND') {
  return new AppError(message, { status: 404, code });
}

export function tooManyRequests(message = 'Too many requests. Please try again shortly.', code = 'RATE_LIMITED') {
  return new AppError(message, { status: 429, code });
}
