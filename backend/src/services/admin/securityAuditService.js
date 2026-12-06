import { COLLECTIONS } from '../../config/constants.js';

export class SecurityAuditService {
  constructor(dataStore) {
    this.dataStore = dataStore;
  }

  async recordSecurityEvent({ uid = null, eventType, severity = 'info', ipAddress = '', userAgent = '', metadata = {} }) {
    return this.dataStore.create(COLLECTIONS.SECURITY_EVENTS, {
      uid,
      eventType,
      severity,
      ipAddress,
      userAgent,
      metadata,
      createdAt: new Date().toISOString(),
    });
  }

  async recordAdminAction({ adminUid, action, targetUid = null, details = {}, ipAddress = '' }) {
    return this.dataStore.create(COLLECTIONS.ADMIN_LOGS, {
      adminUid,
      action,
      targetUid,
      details,
      ipAddress,
      createdAt: new Date().toISOString(),
    });
  }
}
