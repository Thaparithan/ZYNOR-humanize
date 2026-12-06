import { COLLECTIONS, COOKIES } from '../config/constants.js';
import { getFirebaseAuth } from '../config/firebaseAdmin.js';
import { badRequest } from '../utils/errors.js';

export function createUserController({ dataStore, sessionKeyStore, notificationService, auditService }) {
  return {
    updateProfile: async (req, res, next) => {
      try {
        const { fullName, avatarUrl } = req.validatedBody;
        const updated = await dataStore.update(COLLECTIONS.USERS, req.auth.uid, {
          fullName,
          avatarUrl: avatarUrl || '',
          updatedAt: new Date().toISOString(),
        });
        return res.json({ user: updated });
      } catch (err) {
        return next(err);
      }
    },

    completeOnboarding: async (req, res, next) => {
      try {
        const updated = await dataStore.update(COLLECTIONS.USERS, req.auth.uid, {
          onboardingCompleted: true,
          updatedAt: new Date().toISOString(),
        });
        return res.json({ user: updated });
      } catch (err) {
        return next(err);
      }
    },

    getPreferences: async (req, res, next) => {
      try {
        const [providerPreferences, modelPreferences] = await Promise.all([
          dataStore.get(COLLECTIONS.PROVIDER_PREFERENCES, req.auth.uid),
          dataStore.get(COLLECTIONS.MODEL_PREFERENCES, req.auth.uid),
        ]);
        return res.json({
          providerPreferences: providerPreferences || {
            freeOnlyMode: true,
            allowPaidFallback: false,
            autoFailover: true,
            notificationsEnabled: true,
            maxFailoverAttempts: 4,
          },
          modelPreferences: modelPreferences || {
            defaultStyle: 'Professional',
            defaultLanguage: 'English',
            defaultLength: 'Similar',
            preserveMeaningDefault: true,
            documentRetentionDays: 90,
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    updatePreferences: async (req, res, next) => {
      try {
        const { providerPreferences, modelPreferences } = req.validatedBody;
        const now = new Date().toISOString();

        let savedProviderPrefs = await dataStore.get(COLLECTIONS.PROVIDER_PREFERENCES, req.auth.uid);
        if (providerPreferences) {
          // Enforce explicit user consent whenever enabling Paid Model Fallback (Section 17)
          const enablingPaid =
            providerPreferences.allowPaidFallback === true && !savedProviderPrefs?.allowPaidFallback;
          if (enablingPaid && !providerPreferences.paidConsentConfirmed) {
            throw badRequest(
              'Explicit user consent is required to enable paid model fallback.',
              'PAID_CONSENT_REQUIRED'
            );
          }

          const patch = {
            uid: req.auth.uid,
            ...(savedProviderPrefs || {
              freeOnlyMode: true,
              allowPaidFallback: false,
              autoFailover: true,
              notificationsEnabled: true,
              maxFailoverAttempts: 4,
            }),
            ...providerPreferences,
            updatedAt: now,
          };
          delete patch.paidConsentConfirmed;

          if (patch.freeOnlyMode) {
            patch.allowPaidFallback = false;
          }
          if (enablingPaid) {
            patch.paidConsentAt = now;
            await auditService.recordSecurityEvent({
              uid: req.auth.uid,
              eventType: 'PAID_MODEL_FALLBACK_AUTHORIZED',
              severity: 'info',
              ipAddress: req.ip,
            });
          }

          savedProviderPrefs = await dataStore.set(COLLECTIONS.PROVIDER_PREFERENCES, req.auth.uid, patch, {
            merge: true,
          });
        }

        let savedModelPrefs = await dataStore.get(COLLECTIONS.MODEL_PREFERENCES, req.auth.uid);
        if (modelPreferences) {
          savedModelPrefs = await dataStore.set(
            COLLECTIONS.MODEL_PREFERENCES,
            req.auth.uid,
            {
              uid: req.auth.uid,
              ...(savedModelPrefs || {}),
              ...modelPreferences,
              updatedAt: now,
            },
            { merge: true }
          );
        }

        return res.json({
          providerPreferences: savedProviderPrefs,
          modelPreferences: savedModelPrefs,
        });
      } catch (err) {
        return next(err);
      }
    },

    listNotifications: async (req, res, next) => {
      try {
        const unreadOnly = req.query.unreadOnly === 'true';
        const data = await notificationService.listForUser(req.auth.uid, { unreadOnly });
        return res.json(data);
      } catch (err) {
        return next(err);
      }
    },

    markNotificationRead: async (req, res, next) => {
      try {
        const updated = await notificationService.markRead(req.auth.uid, req.params.id);
        return res.json({ notification: updated });
      } catch (err) {
        return next(err);
      }
    },

    markAllNotificationsRead: async (req, res, next) => {
      try {
        const count = await notificationService.markAllRead(req.auth.uid);
        return res.json({ marked: count });
      } catch (err) {
        return next(err);
      }
    },

    deleteAccount: async (req, res, next) => {
      try {
        const uid = req.auth.uid;
        sessionKeyStore.clearAllForUser(uid);

        // Purge every user-owned collection & encrypted API secrets
        await Promise.all([
          dataStore.deleteWhere(COLLECTIONS.API_CONNECTIONS, [['uid', '==', uid]]),
          dataStore.deleteWhere(COLLECTIONS.API_CONNECTION_SECRETS, [['uid', '==', uid]]),
          dataStore.deleteWhere(COLLECTIONS.DOCUMENTS, [['uid', '==', uid]]),
          dataStore.deleteWhere(COLLECTIONS.USAGE_RECORDS, [['uid', '==', uid]]),
          dataStore.deleteWhere(COLLECTIONS.ROUTING_HISTORY, [['uid', '==', uid]]),
          dataStore.deleteWhere(COLLECTIONS.NOTIFICATIONS, [['uid', '==', uid]]),
          dataStore.delete(COLLECTIONS.PROVIDER_PREFERENCES, uid),
          dataStore.delete(COLLECTIONS.MODEL_PREFERENCES, uid),
          dataStore.delete(COLLECTIONS.USER_SECURITY, uid),
          dataStore.delete(COLLECTIONS.SUBSCRIPTIONS, uid),
          dataStore.delete(COLLECTIONS.USERS, uid),
        ]);

        const fbAuth = getFirebaseAuth();
        if (fbAuth) {
          await fbAuth.deleteUser(uid).catch(() => {});
        }

        await auditService.recordSecurityEvent({
          uid,
          eventType: 'USER_ACCOUNT_DELETED',
          severity: 'info',
          ipAddress: req.ip,
        });

        res.clearCookie(COOKIES.USER_2FA, { path: '/' });
        res.clearCookie(COOKIES.ADMIN_2FA, { path: '/' });
        res.clearCookie(COOKIES.EPHEMERAL_SESSION, { path: '/' });

        return res.json({ deleted: true });
      } catch (err) {
        return next(err);
      }
    },
  };
}
