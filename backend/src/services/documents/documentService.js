import { COLLECTIONS } from '../../config/constants.js';
import { notFound } from '../../utils/errors.js';

function countWords(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

export class DocumentService {
  constructor(dataStore) {
    this.dataStore = dataStore;
  }

  async create(uid, payload) {
    const now = new Date().toISOString();
    return this.dataStore.create(COLLECTIONS.DOCUMENTS, {
      uid,
      title: payload.title,
      originalText: payload.originalText,
      humanizedText: payload.humanizedText,
      style: payload.style,
      length: payload.length,
      language: payload.language,
      preserveMeaning: Boolean(payload.preserveMeaning),
      provider: payload.provider,
      model: payload.model,
      connectionId: payload.connectionId || null,
      wordCountOriginal: countWords(payload.originalText),
      wordCountOutput: countWords(payload.humanizedText),
      charCount: payload.humanizedText.length,
      createdAt: now,
      updatedAt: now,
    });
  }

  async list(uid, { limit = 100 } = {}) {
    const modelPrefs = await this.dataStore.get(COLLECTIONS.MODEL_PREFERENCES, uid);
    const retentionDays = modelPrefs?.documentRetentionDays ?? 90;

    const all = await this.dataStore.list(COLLECTIONS.DOCUMENTS, {
      where: [['uid', '==', uid]],
      orderBy: { field: 'createdAt', direction: 'desc' },
      limit,
    });

    if (retentionDays > 0) {
      const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
      const kept = [];
      for (const doc of all) {
        if (doc.createdAt && new Date(doc.createdAt).getTime() < cutoff) {
          await this.dataStore.delete(COLLECTIONS.DOCUMENTS, doc.id);
        } else {
          kept.push(doc);
        }
      }
      return { documents: kept, total: kept.length };
    }

    return { documents: all, total: all.length };
  }

  async update(uid, docId, patch) {
    const existing = await this.dataStore.get(COLLECTIONS.DOCUMENTS, docId);
    if (!existing || existing.uid !== uid) {
      throw notFound('Document not found.');
    }

    const updates = { updatedAt: new Date().toISOString() };
    if (patch.title !== undefined) updates.title = patch.title;
    if (patch.humanizedText !== undefined) {
      updates.humanizedText = patch.humanizedText;
      updates.wordCountOutput = countWords(patch.humanizedText);
      updates.charCount = patch.humanizedText.length;
    }

    return this.dataStore.update(COLLECTIONS.DOCUMENTS, docId, updates);
  }

  async delete(uid, docId) {
    const existing = await this.dataStore.get(COLLECTIONS.DOCUMENTS, docId);
    if (!existing || existing.uid !== uid) {
      throw notFound('Document not found.');
    }
    await this.dataStore.delete(COLLECTIONS.DOCUMENTS, docId);
    return { deleted: true };
  }
}
