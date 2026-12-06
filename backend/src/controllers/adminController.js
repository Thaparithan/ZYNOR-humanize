import crypto from 'crypto';
import { COLLECTIONS, COOKIES, SUPPORTED_PROVIDERS } from '../config/constants.js';
import { env } from '../config/env.js';
import { verifyTotpCode } from '../services/auth/totpService.js';
import { generateRecoveryCodes, consumeRecoveryCode } from '../services/auth/recoveryCodeService.js';
import {
  createSignedSessionToken,
  cookieOptions,
} from '../services/auth/sessionTokenService.js';
import { badRequest, forbidden, notFound, tooManyRequests } from '../utils/errors.js';

const MAX_ADMIN_2FA_ATTEMPTS = 5;
const ADMIN_LOCKOUT_MS = 20 * 60 * 1000;

export function createAdminController({ dataStore, keyVault, auditService, notificationService }) {
  async function getAdminSessionTimeoutMins() {
    const settings = await dataStore.get(COLLECTIONS.SYSTEM_SETTINGS, 'platform');
    return settings?.adminSessionTimeoutMins || env.ADMIN_SESSION_TIMEOUT_MINS || 30;
  }

  return {
    initiateAdminAuth: async (req, res, next) => {
      try {
        const sec = await dataStore.get(COLLECTIONS.USER_SECURITY, req.auth.uid);
        if (!sec?.totpEnabled || !sec?.totpSecretEncrypted) {
          throw forbidden(
            'Admin TOTP 2FA is not provisioned. Run the owner bootstrap-admin script on the server.',
            'ADMIN_2FA_NOT_PROVISIONED'
          );
        }

        await auditService.recordSecurityEvent({
          uid: req.auth.uid,
          eventType: 'ADMIN_LOGIN_STEP1_OK',
          severity: 'info',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || '',
        });

        return res.json({ authorizedFor2FA: true });
      } catch (err) {
        return next(err);
      }
    },

    verifyAdmin2FA: async (req, res, next) => {
      try {
        const { code, isRecoveryCode, trustDevice } = req.validatedBody;
        const sec = await dataStore.get(COLLECTIONS.USER_SECURITY, req.auth.uid);
        if (!sec?.totpEnabled || !sec?.totpSecretEncrypted) {
          throw forbidden('Mandatory admin 2FA is not configured.', 'ADMIN_2FA_NOT_PROVISIONED');
        }

        if (sec.lockoutUntil && Date.now() < new Date(sec.lockoutUntil).getTime()) {
          throw tooManyRequests(
            'Admin verification temporarily locked due to repeated invalid codes.',
            'ADMIN_2FA_LOCKED'
          );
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
            failedAttempts >= MAX_ADMIN_2FA_ATTEMPTS
              ? new Date(Date.now() + ADMIN_LOCKOUT_MS).toISOString()
              : null;

          await dataStore.update(COLLECTIONS.USER_SECURITY, req.auth.uid, {
            failedAttempts,
            lockoutUntil,
          });

          await auditService.recordSecurityEvent({
            uid: req.auth.uid,
            eventType: 'ADMIN_2FA_FAILED',
            severity: 'high',
            ipAddress: req.ip,
            userAgent: req.headers['user-agent'] || '',
            metadata: { failedAttempts, lockedOut: Boolean(lockoutUntil) },
          });

          throw badRequest('Invalid administrator verification code.', 'INVALID_ADMIN_TOTP');
        }

        const timeoutMins = await getAdminSessionTimeoutMins();
        const trustedDevices = Array.isArray(sec.trustedDevices) ? [...sec.trustedDevices] : [];
        if (trustDevice) {
          const deviceId = crypto.randomBytes(16).toString('hex');
          trustedDevices.push({
            deviceId,
            userAgent: req.headers['user-agent'] || 'unknown',
            ipAddress: req.ip,
            trustedAt: new Date().toISOString(),
          });
          const trustToken = createSignedSessionToken(
            { uid: req.auth.uid, deviceId, scope: 'admin_trusted_device' },
            14 * 24 * 60 * 60
          );
          res.cookie(COOKIES.TRUSTED_ADMIN_DEVICE, trustToken, cookieOptions(14 * 24 * 60 * 60 * 1000));
        }

        await dataStore.update(COLLECTIONS.USER_SECURITY, req.auth.uid, {
          failedAttempts: 0,
          lockoutUntil: null,
          recoveryCodeHashes: updatedRecovery,
          trustedDevices: trustedDevices.slice(-10),
          lastAdminVerifiedAt: new Date().toISOString(),
        });

        const adminSessionToken = createSignedSessionToken(
          { uid: req.auth.uid, scope: 'admin_2fa' },
          timeoutMins * 60
        );
        res.cookie(COOKIES.ADMIN_2FA, adminSessionToken, cookieOptions(timeoutMins * 60 * 1000));

        await auditService.recordSecurityEvent({
          uid: req.auth.uid,
          eventType: isRecoveryCode ? 'ADMIN_2FA_RECOVERY_LOGIN' : 'ADMIN_2FA_VERIFIED',
          severity: isRecoveryCode ? 'medium' : 'info',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || '',
          metadata: { trustDevice },
        });

        return res.json({ verified: true, sessionTimeoutMins: timeoutMins });
      } catch (err) {
        return next(err);
      }
    },

    regenerateRecoveryCodes: async (req, res, next) => {
      try {
        const { plainCodes, hashedEntries } = generateRecoveryCodes(10);
        await dataStore.update(COLLECTIONS.USER_SECURITY, req.auth.uid, {
          recoveryCodeHashes: hashedEntries,
          updatedAt: new Date().toISOString(),
        });
        await auditService.recordAdminAction({
          adminUid: req.auth.uid,
          action: 'ADMIN_REGENERATE_RECOVERY_CODES',
          ipAddress: req.ip,
        });
        return res.json({ recoveryCodes: plainCodes });
      } catch (err) {
        return next(err);
      }
    },

    getDashboard: async (_req, res, next) => {
      try {
        const [users, docs, usage, routing] = await Promise.all([
          dataStore.list(COLLECTIONS.USERS),
          dataStore.list(COLLECTIONS.DOCUMENTS),
          dataStore.list(COLLECTIONS.USAGE_RECORDS),
          dataStore.list(COLLECTIONS.ROUTING_HISTORY),
        ]);

        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const activeUsers = users.filter(
          (u) => u.lastLoginAt && new Date(u.lastLoginAt).getTime() >= thirtyDaysAgo
        ).length;

        const totalTokens = usage.reduce((sum, r) => sum + (r.totalTokens || 0), 0);
        const totalRequests = routing.length || usage.length;
        const failovers = routing.filter((r) => r.failoverOccurred);
        const successfulFailovers = failovers.filter((r) => r.finalStatus === 'success').length;
        const failoverSuccessRate = failovers.length
          ? Math.round((successfulFailovers / failovers.length) * 100)
          : 100;

        const failedRequests = routing.filter((r) => r.finalStatus === 'failed').length;
        const systemErrorRate = routing.length
          ? Number(((failedRequests / routing.length) * 100).toFixed(1))
          : 0;

        const providerMap = {};
        for (const p of SUPPORTED_PROVIDERS) {
          providerMap[p] = { provider: p, requests: 0, totalTokens: 0 };
        }
        for (const u of usage) {
          if (!providerMap[u.provider]) {
            providerMap[u.provider] = { provider: u.provider, requests: 0, totalTokens: 0 };
          }
          providerMap[u.provider].requests += 1;
          providerMap[u.provider].totalTokens += u.totalTokens || 0;
        }

        return res.json({
          totalUsers: users.length,
          activeUsers,
          totalDocuments: docs.length,
          totalTokens,
          totalRequests,
          failoverSuccessRate,
          systemErrorRate,
          providerDistribution: Object.values(providerMap),
        });
      } catch (err) {
        return next(err);
      }
    },

    listUsers: async (req, res, next) => {
      try {
        const search = String(req.query.search || '').trim().toLowerCase();
        const users = await dataStore.list(COLLECTIONS.USERS, {
          orderBy: { field: 'createdAt', direction: 'desc' },
        });
        // Strictly return safe profile fields only (never security records or API keys)
        const filtered = users
          .filter((u) => {
            if (!search) return true;
            return (
              (u.fullName || '').toLowerCase().includes(search) ||
              (u.email || '').toLowerCase().includes(search)
            );
          })
          .map((u) => ({
            uid: u.uid,
            email: u.email,
            fullName: u.fullName,
            role: u.role,
            status: u.status,
            emailVerified: u.emailVerified,
            createdAt: u.createdAt,
            lastLoginAt: u.lastLoginAt,
          }));

        return res.json({ users: filtered });
      } catch (err) {
        return next(err);
      }
    },

    updateUserStatus: async (req, res, next) => {
      try {
        const targetUid = req.params.uid;
        const { status } = req.validatedBody;
        const target = await dataStore.get(COLLECTIONS.USERS, targetUid);
        if (!target) throw notFound('User not found.');
        if (target.role === 'admin') {
          throw forbidden('Cannot suspend or modify another administrator account.');
        }

        const updated = await dataStore.update(COLLECTIONS.USERS, targetUid, {
          status,
          updatedAt: new Date().toISOString(),
        });

        await auditService.recordAdminAction({
          adminUid: req.auth.uid,
          action: status === 'suspended' ? 'SUSPEND_USER' : 'REACTIVATE_USER',
          targetUid,
          details: { status },
          ipAddress: req.ip,
        });

        return res.json({ user: updated });
      } catch (err) {
        return next(err);
      }
    },

    getAdminUsage: async (_req, res, next) => {
      try {
        // NOTE: Only reads usage_records and non-secret metadata counts (NEVER api_connection_secrets)
        const [usage, connections] = await Promise.all([
          dataStore.list(COLLECTIONS.USAGE_RECORDS),
          dataStore.list(COLLECTIONS.API_CONNECTIONS),
        ]);

        const providerStats = {};
        for (const p of SUPPORTED_PROVIDERS) {
          providerStats[p] = {
            provider: p,
            requests: 0,
            totalTokens: 0,
            connectionCount: 0,
            healthy: true,
          };
        }

        for (const c of connections) {
          if (providerStats[c.provider]) {
            providerStats[c.provider].connectionCount += 1;
          }
        }

        const modelMap = new Map();
        for (const r of usage) {
          if (providerStats[r.provider]) {
            providerStats[r.provider].requests += 1;
            providerStats[r.provider].totalTokens += r.totalTokens || 0;
          }
          const key = `${r.provider}::${r.model}`;
          const prev = modelMap.get(key) || {
            provider: r.provider,
            model: r.model,
            requests: 0,
            totalTokens: 0,
          };
          prev.requests += 1;
          prev.totalTokens += r.totalTokens || 0;
          modelMap.set(key, prev);
        }

        const topModels = Array.from(modelMap.values())
          .sort((a, b) => b.requests - a.requests)
          .slice(0, 20);

        return res.json({
          providers: Object.values(providerStats),
          topModels,
        });
      } catch (err) {
        return next(err);
      }
    },

    getSystemHealth: async (_req, res, next) => {
      try {
        const [dbHealth, secEvents] = await Promise.all([
          dataStore.healthCheck().catch((e) => ({ status: 'error', detail: e.message })),
          dataStore.list(COLLECTIONS.SECURITY_EVENTS, {
            orderBy: { field: 'createdAt', direction: 'desc' },
            limit: 25,
          }),
        ]);

        const recentErrors = secEvents.filter((e) => e.severity === 'high' || e.severity === 'medium');

        return res.json({
          backend: {
            status: 'ok',
            uptimeSeconds: Math.round(process.uptime()),
            nodeVersion: process.version,
          },
          database: dbHealth,
          providers: { status: 'ok', registered: SUPPORTED_PROVIDERS },
          recentErrors,
        });
      } catch (err) {
        return next(err);
      }
    },

    getReports: async (_req, res, next) => {
      try {
        const [users, docs, usage, routing] = await Promise.all([
          dataStore.list(COLLECTIONS.USERS),
          dataStore.list(COLLECTIONS.DOCUMENTS),
          dataStore.list(COLLECTIONS.USAGE_RECORDS),
          dataStore.list(COLLECTIONS.ROUTING_HISTORY),
        ]);

        return res.json({
          generatedAt: new Date().toISOString(),
          platform: 'ZYNOR HUMANIZE v1.0.0',
          totals: {
            users: users.length,
            documents: docs.length,
            usageRecords: usage.length,
            totalTokens: usage.reduce((s, r) => s + (r.totalTokens || 0), 0),
            routingRequests: routing.length,
            failoverEvents: routing.filter((r) => r.failoverOccurred).length,
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    listAnnouncements: async (_req, res, next) => {
      try {
        const announcements = await dataStore.list(COLLECTIONS.ANNOUNCEMENTS, {
          orderBy: { field: 'createdAt', direction: 'desc' },
        });
        return res.json({ announcements });
      } catch (err) {
        return next(err);
      }
    },

    createAnnouncement: async (req, res, next) => {
      try {
        const { title, message, severity } = req.validatedBody;
        const announcement = await dataStore.create(COLLECTIONS.ANNOUNCEMENTS, {
          title,
          message,
          severity,
          createdBy: req.auth.uid,
          createdAt: new Date().toISOString(),
        });

        // Deliver in-app notification to active users
        const users = await dataStore.list(COLLECTIONS.USERS);
        await Promise.all(
          users.map((u) =>
            notificationService.notifyUser(u.uid, {
              type: 'announcement',
              severity,
              title,
              message,
              metadata: { announcementId: announcement.id },
            })
          )
        );

        await auditService.recordAdminAction({
          adminUid: req.auth.uid,
          action: 'PUBLISH_ANNOUNCEMENT',
          details: { announcementId: announcement.id, title },
          ipAddress: req.ip,
        });

        return res.status(201).json({ announcement });
      } catch (err) {
        return next(err);
      }
    },

    deleteAnnouncement: async (req, res, next) => {
      try {
        await dataStore.delete(COLLECTIONS.ANNOUNCEMENTS, req.params.id);
        await auditService.recordAdminAction({
          adminUid: req.auth.uid,
          action: 'DELETE_ANNOUNCEMENT',
          details: { announcementId: req.params.id },
          ipAddress: req.ip,
        });
        return res.json({ deleted: true });
      } catch (err) {
        return next(err);
      }
    },

    getSecurityLogs: async (_req, res, next) => {
      try {
        const [securityEvents, adminLogs] = await Promise.all([
          dataStore.list(COLLECTIONS.SECURITY_EVENTS, {
            orderBy: { field: 'createdAt', direction: 'desc' },
            limit: 100,
          }),
          dataStore.list(COLLECTIONS.ADMIN_LOGS, {
            orderBy: { field: 'createdAt', direction: 'desc' },
            limit: 100,
          }),
        ]);
        return res.json({ securityEvents, adminLogs });
      } catch (err) {
        return next(err);
      }
    },

    getSettings: async (_req, res, next) => {
      try {
        const settings = (await dataStore.get(COLLECTIONS.SYSTEM_SETTINGS, 'platform')) || {
          adminSessionTimeoutMins: env.ADMIN_SESSION_TIMEOUT_MINS,
          maxKeysPerFreeUser: 5,
          maintenanceMode: false,
        };
        return res.json({ settings });
      } catch (err) {
        return next(err);
      }
    },

    updateSettings: async (req, res, next) => {
      try {
        const updated = await dataStore.set(
          COLLECTIONS.SYSTEM_SETTINGS,
          'platform',
          {
            ...req.validatedBody,
            updatedBy: req.auth.uid,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        await auditService.recordAdminAction({
          adminUid: req.auth.uid,
          action: 'UPDATE_PLATFORM_SETTINGS',
          details: req.validatedBody,
          ipAddress: req.ip,
        });

        return res.json({ settings: updated });
      } catch (err) {
        return next(err);
      }
    },
  };
}
