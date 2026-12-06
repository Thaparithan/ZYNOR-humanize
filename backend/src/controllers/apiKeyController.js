import { COOKIES } from '../config/constants.js';
import { verifySignedSessionToken } from '../services/auth/sessionTokenService.js';

function extractSessionId(req) {
  const token = req.cookies?.[COOKIES.EPHEMERAL_SESSION];
  const parsed = verifySignedSessionToken(token);
  if (parsed && parsed.uid === req.auth.uid && parsed.scope === 'ephemeral_session') {
    return parsed.sid;
  }
  return null;
}

export function createApiKeyController({ apiKeyService }) {
  return {
    list: async (req, res, next) => {
      try {
        const connections = await apiKeyService.listConnections(req.auth.uid);
        return res.json({ connections });
      } catch (err) {
        return next(err);
      }
    },

    create: async (req, res, next) => {
      try {
        const sessionId = extractSessionId(req);
        const connection = await apiKeyService.addConnection(req.auth.uid, req.validatedBody, sessionId);
        return res.status(201).json({ connection });
      } catch (err) {
        return next(err);
      }
    },

    update: async (req, res, next) => {
      try {
        const connection = await apiKeyService.updateConnection(
          req.auth.uid,
          req.params.id,
          req.validatedBody
        );
        return res.json({ connection });
      } catch (err) {
        return next(err);
      }
    },

    replaceSecret: async (req, res, next) => {
      try {
        const sessionId = extractSessionId(req);
        const connection = await apiKeyService.replaceSecret(
          req.auth.uid,
          req.params.id,
          req.validatedBody.apiKey,
          sessionId
        );
        return res.json({ connection });
      } catch (err) {
        return next(err);
      }
    },

    reorder: async (req, res, next) => {
      try {
        const connections = await apiKeyService.reorderConnections(
          req.auth.uid,
          req.validatedBody.orderedIds
        );
        return res.json({ connections });
      } catch (err) {
        return next(err);
      }
    },

    testRaw: async (req, res, next) => {
      try {
        const result = await apiKeyService.testRawKey(
          req.validatedBody.provider,
          req.validatedBody.apiKey
        );
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },

    testSaved: async (req, res, next) => {
      try {
        const sessionId = extractSessionId(req);
        const result = await apiKeyService.testSavedConnection(req.auth.uid, req.params.id, sessionId);
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },

    remove: async (req, res, next) => {
      try {
        const sessionId = extractSessionId(req);
        const result = await apiKeyService.deleteConnection(req.auth.uid, req.params.id, sessionId);
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },

    removeAll: async (req, res, next) => {
      try {
        const result = await apiKeyService.deleteAllConnections(req.auth.uid);
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
