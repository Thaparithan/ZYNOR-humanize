import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { COLLECTIONS } from '../../config/constants.js';
import { maskApiKey } from '../../utils/maskKey.js';
import { badRequest, notFound } from '../../utils/errors.js';

function fingerprintKey(provider, apiKey) {
  return crypto.createHash('sha256').update(`${provider}:${apiKey.trim()}`).digest('hex');
}

export class ApiKeyService {
  constructor({ dataStore, keyVault, sessionKeyStore, adapterRegistry, modelCatalog, notificationService }) {
    this.dataStore = dataStore;
    this.keyVault = keyVault;
    this.sessionKeyStore = sessionKeyStore;
    this.adapterRegistry = adapterRegistry;
    this.modelCatalog = modelCatalog;
    this.notificationService = notificationService;
  }

  async listConnections(uid) {
    const rows = await this.dataStore.list(COLLECTIONS.API_CONNECTIONS, {
      where: [['uid', '==', uid]],
      orderBy: { field: 'priority', direction: 'asc' },
    });
    // Strictly never return fingerprints or raw keys
    return rows.map(({ keyFingerprint: _fp, ...safe }) => safe);
  }

  async addConnection(uid, { provider, nickname, apiKey, selectedModel, modelIsFree, storageMode = 'vault' }, sessionId = null) {
    const existing = await this.dataStore.list(COLLECTIONS.API_CONNECTIONS, {
      where: [['uid', '==', uid]],
    });

    // Platform free-tier limit check
    const sub = await this.dataStore.get(COLLECTIONS.SUBSCRIPTIONS, uid);
    const settings = await this.dataStore.get(COLLECTIONS.SYSTEM_SETTINGS, 'platform');
    const maxKeys = sub?.limits?.maxApiKeys || settings?.maxKeysPerFreeUser || 20;
    if (existing.length >= maxKeys) {
      throw badRequest(
        `You have reached the maximum of ${maxKeys} connected API keys for your plan.`,
        'API_KEY_LIMIT_REACHED'
      );
    }

    const fp = fingerprintKey(provider, apiKey);
    if (existing.some((c) => c.keyFingerprint === fp && c.selectedModel === selectedModel)) {
      throw badRequest(
        'This exact API key and model combination is already connected.',
        'DUPLICATE_API_CONNECTION'
      );
    }

    const connectionId = uuidv4();
    const now = new Date().toISOString();
    const resolvedIsFree = this.modelCatalog.inferModelIsFree(provider, selectedModel, modelIsFree);

    if (storageMode === 'session') {
      if (!sessionId) {
        throw badRequest('Active browser session required for session-only key storage.');
      }
      this.sessionKeyStore.set(sessionId, uid, connectionId, apiKey.trim());
    } else {
      const envelope = this.keyVault.encrypt(apiKey.trim(), `${uid}:${connectionId}`);
      await this.dataStore.set(COLLECTIONS.API_CONNECTION_SECRETS, connectionId, {
        connectionId,
        uid,
        ...envelope,
        createdAt: now,
        rotatedAt: now,
      });
    }

    const nextPriority =
      existing.length > 0 ? Math.max(...existing.map((e) => Number(e.priority || 0))) + 1 : 1;

    const record = await this.dataStore.set(COLLECTIONS.API_CONNECTIONS, connectionId, {
      id: connectionId,
      uid,
      provider,
      nickname,
      maskedKey: maskApiKey(apiKey),
      keyFingerprint: fp,
      storageMode,
      selectedModel,
      modelIsFree: resolvedIsFree,
      priority: nextPriority,
      enabled: true,
      status: 'connected',
      cooldownUntil: null,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    await this.notificationService.notifyUser(uid, {
      type: 'api_connection_added',
      severity: 'success',
      title: 'API Connection Added',
      message: `${nickname} (${provider}) connected and encrypted securely.`,
      metadata: { connectionId, provider },
    });

    const { keyFingerprint: _fp, ...safe } = record;
    return safe;
  }

  async resolveSecret(uid, connection, sessionId = null) {
    if (connection.storageMode === 'session') {
      const key = this.sessionKeyStore.get(sessionId, uid, connection.id);
      if (!key) return null;
      return key;
    }

    const secretDoc = await this.dataStore.get(COLLECTIONS.API_CONNECTION_SECRETS, connection.id);
    if (!secretDoc || secretDoc.uid !== uid) return null;

    // Opportunistic transparent key rotation if active KEK version advanced
    const decrypted = this.keyVault.decrypt(secretDoc, `${uid}:${connection.id}`);
    if (secretDoc.keyVersion !== this.keyVault.activeVersion) {
      const rotated = this.keyVault.encrypt(decrypted, `${uid}:${connection.id}`);
      await this.dataStore.update(COLLECTIONS.API_CONNECTION_SECRETS, connection.id, {
        ...rotated,
        rotatedAt: new Date().toISOString(),
      });
    }
    return decrypted;
  }

  async updateConnection(uid, connectionId, patch) {
    const existing = await this.dataStore.get(COLLECTIONS.API_CONNECTIONS, connectionId);
    if (!existing || existing.uid !== uid) {
      throw notFound('API connection not found.');
    }

    const updates = { updatedAt: new Date().toISOString() };
    if (patch.nickname !== undefined) updates.nickname = patch.nickname;
    if (patch.enabled !== undefined) updates.enabled = Boolean(patch.enabled);
    if (patch.selectedModel !== undefined) {
      updates.selectedModel = patch.selectedModel;
      updates.modelIsFree = this.modelCatalog.inferModelIsFree(
        existing.provider,
        patch.selectedModel,
        patch.modelIsFree
      );
      if (existing.status === 'cooldown') updates.status = 'connected';
      updates.cooldownUntil = null;
    }

    const updated = await this.dataStore.update(COLLECTIONS.API_CONNECTIONS, connectionId, updates);
    const { keyFingerprint: _fp, ...safe } = updated;
    return safe;
  }

  async replaceSecret(uid, connectionId, newApiKey, sessionId = null) {
    const existing = await this.dataStore.get(COLLECTIONS.API_CONNECTIONS, connectionId);
    if (!existing || existing.uid !== uid) {
      throw notFound('API connection not found.');
    }

    const now = new Date().toISOString();
    if (existing.storageMode === 'session') {
      if (!sessionId) throw badRequest('Active session required for session-only key.');
      this.sessionKeyStore.set(sessionId, uid, connectionId, newApiKey.trim());
    } else {
      const envelope = this.keyVault.encrypt(newApiKey.trim(), `${uid}:${connectionId}`);
      await this.dataStore.set(COLLECTIONS.API_CONNECTION_SECRETS, connectionId, {
        connectionId,
        uid,
        ...envelope,
        createdAt: existing.createdAt || now,
        rotatedAt: now,
      });
    }

    const updated = await this.dataStore.update(COLLECTIONS.API_CONNECTIONS, connectionId, {
      maskedKey: maskApiKey(newApiKey),
      keyFingerprint: fingerprintKey(existing.provider, newApiKey),
      status: 'connected',
      cooldownUntil: null,
      updatedAt: now,
    });

    const { keyFingerprint: _fp, ...safe } = updated;
    return safe;
  }

  async reorderConnections(uid, orderedIds) {
    const existing = await this.dataStore.list(COLLECTIONS.API_CONNECTIONS, {
      where: [['uid', '==', uid]],
    });
    const ownedSet = new Set(existing.map((e) => e.id));
    const validIds = orderedIds.filter((id) => ownedSet.has(id));
    const now = new Date().toISOString();

    for (let i = 0; i < validIds.length; i += 1) {
      await this.dataStore.update(COLLECTIONS.API_CONNECTIONS, validIds[i], {
        priority: i + 1,
        updatedAt: now,
      });
    }
    return this.listConnections(uid);
  }

  async testRawKey(provider, apiKey) {
    const adapter = this.adapterRegistry.get(provider);
    return adapter.validateConnection(apiKey.trim());
  }

  async testSavedConnection(uid, connectionId, sessionId = null) {
    const existing = await this.dataStore.get(COLLECTIONS.API_CONNECTIONS, connectionId);
    if (!existing || existing.uid !== uid) {
      throw notFound('API connection not found.');
    }

    const rawKey = await this.resolveSecret(uid, existing, sessionId);
    if (!rawKey) {
      return {
        valid: false,
        message: 'Session-only key has expired or is missing. Please re-enter the key.',
      };
    }

    const adapter = this.adapterRegistry.get(existing.provider);
    const result = await adapter.validateConnection(rawKey);
    await this.dataStore.update(COLLECTIONS.API_CONNECTIONS, connectionId, {
      status: result.valid ? 'connected' : 'invalid',
      cooldownUntil: result.valid ? null : existing.cooldownUntil,
      updatedAt: new Date().toISOString(),
    });

    await this.notificationService.notifyUser(uid, {
      type: result.valid ? 'api_connection_ok' : 'api_connection_failed',
      severity: result.valid ? 'success' : 'error',
      title: result.valid ? 'Connection Test Succeeded' : 'Connection Test Failed',
      message: `${existing.nickname}: ${result.message}`,
      metadata: { connectionId },
    });

    return result;
  }

  async deleteConnection(uid, connectionId, sessionId = null) {
    const existing = await this.dataStore.get(COLLECTIONS.API_CONNECTIONS, connectionId);
    if (!existing || existing.uid !== uid) {
      throw notFound('API connection not found.');
    }

    this.sessionKeyStore.delete(sessionId, uid, connectionId);
    await Promise.all([
      this.dataStore.delete(COLLECTIONS.API_CONNECTION_SECRETS, connectionId),
      this.dataStore.delete(COLLECTIONS.API_CONNECTIONS, connectionId),
    ]);
    return { deleted: true };
  }

  async deleteAllConnections(uid) {
    this.sessionKeyStore.clearAllForUser(uid);
    await Promise.all([
      this.dataStore.deleteWhere(COLLECTIONS.API_CONNECTION_SECRETS, [['uid', '==', uid]]),
      this.dataStore.deleteWhere(COLLECTIONS.API_CONNECTIONS, [['uid', '==', uid]]),
    ]);
    return { deletedAll: true };
  }
}
