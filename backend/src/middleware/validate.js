import { badRequest } from '../utils/errors.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return next(
        badRequest(
          first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Invalid request payload.',
          'VALIDATION_ERROR',
          parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
        )
      );
    }
    req.validatedBody = parsed.data;
    return next();
  };
}
