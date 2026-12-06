import { COLLECTIONS } from '../../config/constants.js';

export class NotificationService {
  constructor(dataStore) {
    this.dataStore = dataStore;
  }

  async notifyUser(uid, { type, severity = 'info', title, message, metadata = {} }) {
    // Respect user notification preference except for critical security alerts
    if (type !== 'security_alert' && type !== 'announcement') {
      const prefs = await this.dataStore.get(COLLECTIONS.PROVIDER_PREFERENCES, uid);
      if (prefs && prefs.notificationsEnabled === false) {
        return null;
      }
    }

    return this.dataStore.create(COLLECTIONS.NOTIFICATIONS, {
      uid,
      type,
      severity,
      title,
      message,
      read: false,
      metadata,
      createdAt: new Date().toISOString(),
    });
  }

  async listForUser(uid, { unreadOnly = false, limit = 50 } = {}) {
    const where = [['uid', '==', uid]];
    if (unreadOnly) where.push(['read', '==', false]);
    const list = await this.dataStore.list(COLLECTIONS.NOTIFICATIONS, {
      where,
      orderBy: { field: 'createdAt', direction: 'desc' },
      limit,
    });
    const allUnread = unreadOnly
      ? list
      : await this.dataStore.list(COLLECTIONS.NOTIFICATIONS, {
          where: [
            ['uid', '==', uid],
            ['read', '==', false],
          ],
        });
    return { notifications: list, unreadCount: allUnread.length };
  }

  async markRead(uid, notificationId) {
    const item = await this.dataStore.get(COLLECTIONS.NOTIFICATIONS, notificationId);
    if (!item || item.uid !== uid) return null;
    return this.dataStore.update(COLLECTIONS.NOTIFICATIONS, notificationId, { read: true });
  }

  async markAllRead(uid) {
    const unread = await this.dataStore.list(COLLECTIONS.NOTIFICATIONS, {
      where: [
        ['uid', '==', uid],
        ['read', '==', false],
      ],
    });
    for (const item of unread) {
      await this.dataStore.update(COLLECTIONS.NOTIFICATIONS, item.id, { read: true });
    }
    return unread.length;
  }
}
