import { COLLECTIONS, COOKIES } from '../config/constants.js';
import { verifySignedSessionToken } from '../services/auth/sessionTokenService.js';
import { AppError } from '../utils/errors.js';

export function createHumanizerController({ humanizerService, dataStore }) {
  return {
    humanize: async (req, res, next) => {
      try {
        // Respect platform maintenance mode setting
        const settings = await dataStore.get(COLLECTIONS.SYSTEM_SETTINGS, 'platform');
        if (settings?.maintenanceMode) {
          throw new AppError(
            'ZYNOR HUMANIZE is temporarily in maintenance mode. Please try again shortly.',
            { status: 503, code: 'MAINTENANCE_MODE' }
          );
        }

        const ephem = verifySignedSessionToken(req.cookies?.[COOKIES.EPHEMERAL_SESSION]);
        const sessionId = ephem?.uid === req.auth.uid ? ephem.sid : null;
        const idempotencyKey = req.headers['idempotency-key']
          ? String(req.headers['idempotency-key']).slice(0, 128)
          : null;

        const result = await humanizerService.humanize({
          uid: req.auth.uid,
          sessionId,
          idempotencyKey,
          ...req.validatedBody,
        });

        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
