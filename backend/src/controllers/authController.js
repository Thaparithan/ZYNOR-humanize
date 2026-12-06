import { v4 as uuidv4 } from 'uuid';
import { COLLECTIONS, COOKIES } from '../config/constants.js';
import {
  generateTotpSecret,
  generateTotpQrDataUrl,
  verifyTotpCode,
} from '../services/auth/totpService.js';
import { generateRecoveryCodes, consumeRecoveryCode } from '../services/auth/recoveryCodeService.js';
import {
  createSignedSessionToken,
  verifySignedSessionToken,
  cookieOptions,
} from '../services/auth/sessionTokenService.js';
import { badRequest, tooManyRequests } from '../utils/errors.js';

const MAX_2FA_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export function createAuthController({ dataStore, keyVault, sessionKeyStore, auditService, notificationService }) {
  async function ensureDefaultUserDocs(uid, { email, fullName, emailVerified, role = 'user' }) {
    const now = new Date().toISOString();
    let user = await dataStore.get(COLLECTIONS.USERS, uid);
    if (!user) {
      user = await dataStore.set(COLLECTIONS.USERS, uid, {
        uid,
        email,
        fullName: fullName || email.split('@')[0] || 'User',
        avatarUrl: '',
        role: role === 'admin' ? 'admin' : 'user', // Never trusts client input for role
        status: 'active',
        emailVerified: Boolean(emailVerified),
        onboardingCompleted: false,
        acceptedTermsAt: now,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      });
    } else {
      user = await dataStore.update(COLLECTIONS.USERS, uid, {
        emailVerified: Boolean(emailVerified || user.emailVerified),
        lastLoginAt: now,
        updatedAt: now,
      });
    }

    // Default Free-Only & Paid-Blocked safety preferences (Sections 16 & 17)
    const providerPrefs = await dataStore.get(COLLECTIONS.PROVIDER_PREFERENCES, uid);
    if (!providerPrefs) {
      await dataStore.set(COLLECTIONS.PROVIDER_PREFERENCES, uid, {
        uid,
        freeOnlyMode: true,
        allowPaidFallback: false,
        paidConsentAt: null,
        autoFailover: true,
        notificationsEnabled: true,
        maxFailoverAttempts: 4,
        updatedAt: now,
      });
    }

    const modelPrefs = await dataStore.get(COLLECTIONS.MODEL_PREFERENCES, uid);
    if (!modelPrefs) {
      await dataStore.set(COLLECTIONS.MODEL_PREFERENCES, uid, {
        uid,
        favoriteModels: [],
        blockedModels: [],
        defaultStyle: 'Professional',
        defaultLanguage: 'English',
        defaultLength: 'Similar',
        preserveMeaningDefault: true,
        documentRetentionDays: 90,
        updatedAt: now,
      });
    }

    const subscription = await dataStore.get(COLLECTIONS.SUBSCRIPTIONS, uid);
    if (!subscription) {
      await dataStore.set(COLLECTIONS.SUBSCRIPTIONS, uid, {
        uid,
        tier: 'free',
        status: 'active',
        stripeCustomerId: null,
        limits: { maxApiKeys: 5 },
        updatedAt: now,
      });
    }

    return user;
  }

  return {
    registerProfile: async (req, res, next) => {
      try {
        const { fullName } = req.validatedBody;
        const user = await ensureDefaultUserDocs(req.auth.uid, {
          email: req.auth.email,
          fullName,
          emailVerified: req.auth.emailVerified,
          role: req.auth.claimRole === 'admin' ? 'admin' : 'user',
        });

        await auditService.recordSecurityEvent({
          uid: req.auth.uid,
          eventType: 'USER_REGISTERED',
          severity: 'info',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || '',
        });

        return res.status(201).json({ user });
      } catch (err) {
        return next(err);
      }
    },

    me: async (req, res, next) => {
      try {
        const user = await ensureDefaultUserDocs(req.auth.uid, {
          email: req.auth.email,
          fullName: req.auth.token?.name || req.auth.email?.split('@')[0],
          emailVerified: req.auth.emailVerified,
          role: req.auth.claimRole === 'admin' ? 'admin' : 'user',
        });

        // Issue ephemeral session cookie if absent (used strictly for Session-Only API keys)
        if (!verifySignedSessionToken(req.cookies?.[COOKIES.EPHEMERAL_SESSION])) {
          const eToken = createSignedSessionToken(
            { sid: uuidv4(), uid: req.auth.uid, scope: 'ephemeral_session' },
            4 * 60 * 60
          );
          res.cookie(COOKIES.EPHEMERAL_SESSION, eToken, cookieOptions(4 * 60 * 60 * 1000));
        }

        const sec = await dataStore.get(COLLECTIONS.USER_SECURITY, req.auth.uid);
        const u2fa = verifySignedSessionToken(req.cookies?.[COOKIES.USER_2FA]);
        const a2fa = verifySignedSessionToken(req.cookies?.[COOKIES.ADMIN_2FA]);

        return res.json({
          user,
          security: {
            twoFactorEnabled: Boolean(sec?.totpEnabled),
            twoFactorVerified: Boolean(
              !sec?.totpEnabled || (u2fa && u2fa.uid === req.auth.uid && u2fa.scope === 'user_2fa')
            ),
            adminTwoFactorVerified: Boolean(
              user.role === 'admin' && a2fa && a2fa.uid === req.auth.uid && a2fa.scope === 'admin_2fa'
            ),
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    sessionSync: async (req, res, next) => {
      try {
        await dataStore.update(COLLECTIONS.USERS, req.auth.uid, {
          lastLoginAt: new Date().toISOString(),
          emailVerified: Boolean(req.auth.emailVerified),
        });
        await auditService.recordSecurityEvent({
          uid: req.auth.uid,
          eventType: 'USER_LOGIN',
          severity: 'info',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || '',
        });
        return res.json({ ok: true });
      } catch (err) {
        return next(err);
      }
    },

    logout: async (req, res, next) => {
      try {
        const ephem = verifySignedSessionToken(req.cookies?.[COOKIES.EPHEMERAL_SESSION]);
        if (ephem?.sid && ephem?.uid) {
          sessionKeyStore.clearUserSession(ephem.sid, ephem.uid);
        }
        res.clearCookie(COOKIES.USER_2FA, { path: '/' });
        res.clearCookie(COOKIES.ADMIN_2FA, { path: '/' });
        res.clearCookie(COOKIES.EPHEMERAL_SESSION, { path: '/' });
        return res.json({ ok: true });
      } catch (err) {
        return next(err);
      }
    },

    setupUser2FA: async (req, res, next) => {
      try {
        const { base32, otpauthUrl } = generateTotpSecret(req.auth.email);
        const qrCodeDataUrl = await generateTotpQrDataUrl(otpauthUrl);
        const encryptedPending = keyVault.encrypt(base32, `${req.auth.uid}:totp`);

        await dataStore.set(
          COLLECTIONS.USER_SECURITY,
          req.auth.uid,
          {
            uid: req.auth.uid,
            pendingTotpSecretEncrypted: encryptedPending,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        return res.json({
          qrCodeDataUrl,
          manualSecret: base32,
        });
      } catch (err) {
        return next(err);
      }
    },

    enableUser2FA: async (req, res, next) => {
      try {
        const { code } = req.validatedBody;
        const sec = await dataStore.get(COLLECTIONS.USER_SECURITY, req.auth.uid);
        if (!sec?.pendingTotpSecretEncrypted) {
          throw badRequest('Start 2FA setup first before verifying a code.');
        }

        const secret = keyVault.decrypt(sec.pendingTotpSecretEncrypted, `${req.auth.uid}:totp`);
        if (!verifyTotpCode(secret, code)) {
          throw badRequest('Invalid 6-digit authenticator code.', 'INVALID_TOTP');
        }

        const { plainCodes, hashedEntries } = generateRecoveryCodes(10);
        await dataStore.set(
          COLLECTIONS.USER_SECURITY,
          req.auth.uid,
          {
            uid: req.auth.uid,
            totpEnabled: true,
            totpSecretEncrypted: sec.pendingTotpSecretEncrypted,
            pendingTotpSecretEncrypted: null,
            recoveryCodeHashes: hashedEntries,
            failedAttempts: 0,
            lockoutUntil: null,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        const sessionCookie = createSignedSessionToken(
          { uid: req.auth.uid, scope: 'user_2fa' },
          12 * 60 * 60
        );
        res.cookie(COOKIES.USER_2FA, sessionCookie, cookieOptions(12 * 60 * 60 * 1000));

        await auditService.recordSecurityEvent({
          uid: req.auth.uid,
          eventType: 'USER_2FA_ENABLED',
          severity: 'info',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || '',
        });

        await notificationService.notifyUser(req.auth.uid, {
          type: 'security_alert',
          severity: 'success',
          title: 'Two-Factor Authentication Enabled',
          message: 'Your ZYNOR HUMANIZE account is now protected with TOTP 2FA.',
        });

        return res.json({ enabled: true, recoveryCodes: plainCodes });
      } catch (err) {
        return next(err);
      }
    },

    verifyUser2FA: async (req, res, next) => {
      try {
        const { code, isRecoveryCode } = req.validatedBody;
        const sec = await dataStore.get(COLLECTIONS.USER_SECURITY, req.auth.uid);
        if (!sec?.totpEnabled || !sec.totpSecretEncrypted) {
          return res.json({ verified: true });
        }

        if (sec.lockoutUntil && Date.now() < new Date(sec.lockoutUntil).getTime()) {
          throw tooManyRequests('Too many failed verification attempts. Try again later.', 'TWO_FA_LOCKED');
        }

        let valid = false;
        let updatedRecovery = sec.recoveryCodeHashes || [];

        if (isRecoveryCode) {
          const result = consumeRecoveryCode(updatedRecovery, code);
          valid = result.valid;
          updatedRecovery = result.updatedEntries;
        } else {
          const secret = keyVault.decrypt(sec.totpSecretEncrypted, `${req.auth.uid}:totp`);
          valid = verifyTotpCode(secret, code);
        }

        if (!valid) {
          const failedAttempts = (sec.failedAttempts || 0) + 1;
          const lockoutUntil =
            failedAttempts >= MAX_2FA_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null;
          await dataStore.update(COLLECTIONS.USER_SECURITY, req.auth.uid, {
            failedAttempts,
            lockoutUntil,
          });
          await auditService.recordSecurityEvent({
            uid: req.auth.uid,
            eventType: 'USER_2FA_FAILED',
            severity: lockoutUntil ? 'high' : 'medium',
            ipAddress: req.ip,
            userAgent: req.headers['user-agent'] || '',
          });
          throw badRequest('Invalid verification code.', 'INVALID_TOTP');
        }

        await dataStore.update(COLLECTIONS.USER_SECURITY, req.auth.uid, {
          failedAttempts: 0,
          lockoutUntil: null,
          recoveryCodeHashes: updatedRecovery,
          updatedAt: new Date().toISOString(),
        });

        const sessionCookie = createSignedSessionToken(
          { uid: req.auth.uid, scope: 'user_2fa' },
          12 * 60 * 60
        );
        res.cookie(COOKIES.USER_2FA, sessionCookie, cookieOptions(12 * 60 * 60 * 1000));

        return res.json({ verified: true });
      } catch (err) {
        return next(err);
      }
    },

    disableUser2FA: async (req, res, next) => {
      try {
        const user = await dataStore.get(COLLECTIONS.USERS, req.auth.uid);
        if (user?.role === 'admin') {
          throw badRequest('Mandatory 2FA cannot be disabled on administrator accounts.');
        }

        await dataStore.set(
          COLLECTIONS.USER_SECURITY,
          req.auth.uid,
          {
            uid: req.auth.uid,
            totpEnabled: false,
            totpSecretEncrypted: null,
            recoveryCodeHashes: [],
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        res.clearCookie(COOKIES.USER_2FA, { path: '/' });

        await auditService.recordSecurityEvent({
          uid: req.auth.uid,
          eventType: 'USER_2FA_DISABLED',
          severity: 'medium',
          ipAddress: req.ip,
        });

        return res.json({ enabled: false });
      } catch (err) {
        return next(err);
      }
    },
  };
}
