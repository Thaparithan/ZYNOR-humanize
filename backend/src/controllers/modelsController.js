import { COOKIES } from '../config/constants.js';
import { verifySignedSessionToken } from '../services/auth/sessionTokenService.js';

export function createModelsController({ modelCatalog, apiKeyService }) {
  return {
    list: async (req, res, next) => {
      try {
        const forceRefresh = req.query.refresh === 'true';
        const ephem = verifySignedSessionToken(req.cookies?.[COOKIES.EPHEMERAL_SESSION]);
        const sessionId = ephem?.uid === req.auth.uid ? ephem.sid : null;

        const connections = await apiKeyService.listConnections(req.auth.uid);
        const providerKeys = {};

        for (const conn of connections) {
          if (!conn.enabled || providerKeys[conn.provider]) continue;
          const secret = await apiKeyService.resolveSecret(req.auth.uid, conn, sessionId);
          if (secret) providerKeys[conn.provider] = secret;
        }

        const models = await modelCatalog.getAllModels({ providerKeys, forceRefresh });
        return res.json({ models });
      } catch (err) {
        return next(err);
      }
    },
  };
}
