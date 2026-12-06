import { Router } from 'express';
import { COLLECTIONS } from '../config/constants.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter, adminAuthLimiter, humanizeLimiter } from '../middleware/rateLimiter.js';
import {
  registerProfileSchema,
  updateProfileSchema,
  totpCodeSchema,
  addApiKeySchema,
  testRawKeySchema,
  updateApiKeySchema,
  replaceSecretSchema,
  reorderKeysSchema,
  updatePreferencesSchema,
  humanizeRequestSchema,
  createDocumentSchema,
  updateDocumentSchema,
  updateUserStatusSchema,
  announcementSchema,
  adminSettingsSchema,
} from '../validators/schemas.js';

export function createV1Router({
  dataStore,
  authMiddleware,
  controllers: { auth, user, apiKeys, models, humanizer, usage, documents, admin },
}) {
  const router = Router();
  const {
    requireAuth,
    requireVerifiedEmail,
    requireUser2FAIfEnabled,
    requireAdminClaim,
    requireAdmin2FA,
  } = authMiddleware;

  const userGuard = [requireAuth, requireVerifiedEmail, requireUser2FAIfEnabled];
  const adminGuard = [requireAuth, requireAdminClaim, requireAdmin2FA];

  // Public health & legal endpoints
  router.get('/health', async (_req, res) => {
    const db = await dataStore.healthCheck().catch((e) => ({ status: 'error', message: e.message }));
    res.json({
      service: 'zynor-humanize-api',
      version: '1.0.0',
      status: db.status === 'ok' ? 'ok' : 'degraded',
      database: db,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/public/legal', async (_req, res, next) => {
    try {
      const legal = await dataStore.get(COLLECTIONS.SYSTEM_SETTINGS, 'public');
      return res.json({
        privacyPolicy: legal?.privacyPolicy || null,
        termsOfService: legal?.termsOfService || null,
      });
    } catch (err) {
      return next(err);
    }
  });

  // Authentication & User 2FA
  router.post(
    '/auth/register-profile',
    authLimiter,
    requireAuth,
    validateBody(registerProfileSchema),
    auth.registerProfile
  );
  router.get('/auth/me', requireAuth, auth.me);
  router.post('/auth/session-sync', authLimiter, requireAuth, auth.sessionSync);
  router.post('/auth/logout', auth.logout);
  router.post('/auth/2fa/setup', authLimiter, ...userGuard, auth.setupUser2FA);
  router.post('/auth/2fa/enable', authLimiter, ...userGuard, validateBody(totpCodeSchema), auth.enableUser2FA);
  router.post('/auth/2fa/verify', authLimiter, requireAuth, validateBody(totpCodeSchema), auth.verifyUser2FA);
  router.post('/auth/2fa/disable', authLimiter, ...userGuard, auth.disableUser2FA);

  // User profile, onboarding, preferences & notifications
  router.patch('/user/profile', ...userGuard, validateBody(updateProfileSchema), user.updateProfile);
  router.post('/user/onboarding/complete', requireAuth, user.completeOnboarding);
  router.delete('/user/account', ...userGuard, user.deleteAccount);

  router.get('/preferences', ...userGuard, user.getPreferences);
  router.put('/preferences', ...userGuard, validateBody(updatePreferencesSchema), user.updatePreferences);

  router.get('/notifications', ...userGuard, user.listNotifications);
  router.patch('/notifications/:id/read', ...userGuard, user.markNotificationRead);
  router.post('/notifications/read-all', ...userGuard, user.markAllNotificationsRead);

  // Multiple API Keys Management
  router.get('/api-keys', ...userGuard, apiKeys.list);
  router.post('/api-keys', ...userGuard, validateBody(addApiKeySchema), apiKeys.create);
  router.post('/api-keys/test-raw', ...userGuard, validateBody(testRawKeySchema), apiKeys.testRaw);
  router.put('/api-keys/reorder', ...userGuard, validateBody(reorderKeysSchema), apiKeys.reorder);
  router.patch('/api-keys/:id', ...userGuard, validateBody(updateApiKeySchema), apiKeys.update);
  router.put('/api-keys/:id/secret', ...userGuard, validateBody(replaceSecretSchema), apiKeys.replaceSecret);
  router.post('/api-keys/:id/test', ...userGuard, apiKeys.testSaved);
  router.delete('/api-keys/:id', ...userGuard, apiKeys.remove);
  router.delete('/api-keys', ...userGuard, apiKeys.removeAll);

  // AI Model Discovery
  router.get('/models', ...userGuard, models.list);

  // Humanizer Studio (exclusively via Smart AI Router)
  router.post('/humanize', humanizeLimiter, ...userGuard, validateBody(humanizeRequestSchema), humanizer.humanize);

  // Token Usage & Failover Routing History
  router.get('/usage', ...userGuard, usage.getUsage);
  router.get('/routing-history', ...userGuard, usage.getRoutingHistory);

  // Document History
  router.get('/documents', ...userGuard, documents.list);
  router.post('/documents', ...userGuard, validateBody(createDocumentSchema), documents.create);
  router.patch('/documents/:id', ...userGuard, validateBody(updateDocumentSchema), documents.update);
  router.delete('/documents/:id', ...userGuard, documents.remove);

  // Owner Admin Auth (Step 1 + Mandatory Step 2 TOTP)
  router.post('/admin/auth/initiate', adminAuthLimiter, requireAuth, requireAdminClaim, admin.initiateAdminAuth);
  router.post(
    '/admin/auth/verify-2fa',
    adminAuthLimiter,
    requireAuth,
    requireAdminClaim,
    validateBody(totpCodeSchema),
    admin.verifyAdmin2FA
  );
  router.post('/admin/auth/regenerate-recovery-codes', ...adminGuard, admin.regenerateRecoveryCodes);

  // Protected Owner Admin Endpoints (strictly require Admin claim + verified Admin 2FA session)
  router.get('/admin/dashboard', ...adminGuard, admin.getDashboard);
  router.get('/admin/users', ...adminGuard, admin.listUsers);
  router.patch('/admin/users/:uid/status', ...adminGuard, validateBody(updateUserStatusSchema), admin.updateUserStatus);
  router.get('/admin/usage', ...adminGuard, admin.getAdminUsage);
  router.get('/admin/system', ...adminGuard, admin.getSystemHealth);
  router.get('/admin/reports', ...adminGuard, admin.getReports);
  router.get('/admin/announcements', ...adminGuard, admin.listAnnouncements);
  router.post('/admin/announcements', ...adminGuard, validateBody(announcementSchema), admin.createAnnouncement);
  router.delete('/admin/announcements/:id', ...adminGuard, admin.deleteAnnouncement);
  router.get('/admin/security-logs', ...adminGuard, admin.getSecurityLogs);
  router.get('/admin/settings', ...adminGuard, admin.getSettings);
  router.put('/admin/settings', ...adminGuard, validateBody(adminSettingsSchema), admin.updateSettings);

  return router;
}
