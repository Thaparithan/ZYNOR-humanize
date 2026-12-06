import { getFirebaseAuth } from '../config/firebaseAdmin.js';
import { COLLECTIONS, COOKIES } from '../config/constants.js';
import { verifySignedSessionToken } from '../services/auth/sessionTokenService.js';
import { forbidden, unauthorized } from '../utils/errors.js';

export function createAuthMiddleware({ dataStore, tokenVerifier = null }) {
  async function verifyBearer(token) {
    if (tokenVerifier) {
      return tokenVerifier(token);
    }
    const fbAuth = getFirebaseAuth();
    if (!fbAuth) {
      throw unauthorized('Authentication service is not configured on the backend.');
    }
    return fbAuth.verifyIdToken(token, true);
  }

  const requireAuth = async (req, _res, next) => {
    try {
      const header = req.headers.authorization || '';
      if (!header.startsWith('Bearer ')) {
        return next(unauthorized('Missing Bearer authentication token.'));
      }
      const token = header.slice(7).trim();
      if (!token) {
        return next(unauthorized('Invalid authentication token.'));
      }

      const decoded = await verifyBearer(token);
      if (!decoded || !decoded.uid) {
        return next(unauthorized('Invalid or expired session token.'));
      }

      const userRecord = await dataStore.get(COLLECTIONS.USERS, decoded.uid);
      if (userRecord && userRecord.status === 'suspended') {
        return next(forbidden('Your account has been suspended.', 'ACCOUNT_SUSPENDED'));
      }

      req.auth = {
        uid: decoded.uid,
        email: decoded.email || userRecord?.email || '',
        emailVerified: Boolean(decoded.email_verified || userRecord?.emailVerified),
        claimRole: decoded.role || 'user',
        token: decoded,
      };
      req.userRecord = userRecord;
      return next();
    } catch (err) {
      if (err.status) return next(err);
      return next(unauthorized('Invalid or expired authentication token.'));
    }
  };

  const requireVerifiedEmail = (req, _res, next) => {
    if (!req.auth?.emailVerified) {
      return next(
        forbidden('Please verify your email address before accessing this resource.', 'EMAIL_NOT_VERIFIED')
      );
    }
    return next();
  };

  const requireUser2FAIfEnabled = async (req, _res, next) => {
    try {
      const sec = await dataStore.get(COLLECTIONS.USER_SECURITY, req.auth.uid);
      if (!sec?.totpEnabled) return next();

      const cookieVal = req.cookies?.[COOKIES.USER_2FA];
      const verified = verifySignedSessionToken(cookieVal);
      if (!verified || verified.uid !== req.auth.uid || verified.scope !== 'user_2fa') {
        return next(
          forbidden('Two-factor verification required for this session.', 'USER_2FA_REQUIRED')
        );
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };

  const requireAdminClaim = async (req, _res, next) => {
    try {
      const userRecord = req.userRecord || (await dataStore.get(COLLECTIONS.USERS, req.auth.uid));
      const isClaimAdmin = req.auth?.claimRole === 'admin';
      const isDocAdmin = userRecord?.role === 'admin';

      if (!isClaimAdmin || !isDocAdmin) {
        await dataStore.create(COLLECTIONS.SECURITY_EVENTS, {
          uid: req.auth?.uid || 'unknown',
          eventType: 'ADMIN_UNAUTHORIZED_ACCESS_ATTEMPT',
          severity: 'high',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || '',
          metadata: { path: req.originalUrl },
          createdAt: new Date().toISOString(),
        });
        return next(forbidden('Owner administrator privileges are required.', 'ADMIN_FORBIDDEN'));
      }

      req.userRecord = userRecord;
      return next();
    } catch (err) {
      return next(err);
    }
  };

  const requireAdmin2FA = async (req, _res, next) => {
    try {
      const cookieVal = req.cookies?.[COOKIES.ADMIN_2FA];
      const session = verifySignedSessionToken(cookieVal);
      if (!session || session.uid !== req.auth.uid || session.scope !== 'admin_2fa') {
        return next(
          forbidden('Mandatory administrator 2FA verification is required.', 'ADMIN_2FA_REQUIRED')
        );
      }
      req.adminSession = session;
      return next();
    } catch (err) {
      return next(err);
    }
  };

  return {
    requireAuth,
    requireVerifiedEmail,
    requireUser2FAIfEnabled,
    requireAdminClaim,
    requireAdmin2FA,
  };
}
