import { v4 as uuidv4 } from 'uuid';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { env } from '../config/env.js';

function clone(val) {
  if (val === undefined) return undefined;
  return JSON.parse(JSON.stringify(val));
}

export class InMemoryDataStore {
  constructor() {
    this.mode = 'memory';
    this.collections = new Map();
  }

  _col(name) {
    if (!this.collections.has(name)) {
      this.collections.set(name, new Map());
    }
    return this.collections.get(name);
  }

  async get(collection, id) {
    const doc = this._col(collection).get(id);
    return doc ? clone(doc) : null;
  }

  async set(collection, id, data, { merge = false } = {}) {
    const docId = id || uuidv4();
    const col = this._col(collection);
    const existing = merge ? col.get(docId) || {} : {};
    const record = { ...existing, ...clone(data), id: docId };
    col.set(docId, record);
    return clone(record);
  }

  async create(collection, data, customId = null) {
    const docId = customId || uuidv4();
    return this.set(collection, docId, data, { merge: false });
  }

  async update(collection, id, patch) {
    const col = this._col(collection);
    const existing = col.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...clone(patch), id };
    col.set(id, updated);
    return clone(updated);
  }

  async delete(collection, id) {
    return this._col(collection).delete(id);
  }

  async list(collection, { where = [], orderBy = null, limit = null } = {}) {
    let rows = Array.from(this._col(collection).values()).map((r) => clone(r));

    for (const [field, op, value] of where) {
      rows = rows.filter((row) => {
        const v = row[field];
        if (op === '==') return v === value;
        if (op === '!=') return v !== value;
        if (op === '>=') return v >= value;
        if (op === '<=') return v <= value;
        if (op === '>') return v > value;
        if (op === '<') return v < value;
        return true;
      });
    }

    if (orderBy) {
      const { field, direction = 'asc' } = orderBy;
      const mult = direction.toLowerCase() === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const av = a[field] ?? '';
        const bv = b[field] ?? '';
        if (av < bv) return -1 * mult;
        if (av > bv) return 1 * mult;
        return 0;
      });
    }

    if (limit && limit > 0) {
      rows = rows.slice(0, limit);
    }

    return rows;
  }

  async deleteWhere(collection, where = []) {
    const matching = await this.list(collection, { where });
    const col = this._col(collection);
    for (const item of matching) {
      col.delete(item.id);
    }
    return matching.length;
  }

  async healthCheck() {
    return { status: 'ok', mode: 'memory' };
  }
}

export class FirestoreDataStore {
  constructor(db) {
    this.mode = 'firestore';
    this.db = db;
  }

  async get(collection, id) {
    const snap = await this.db.collection(collection).doc(id).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
  }

  async set(collection, id, data, { merge = false } = {}) {
    const docId = id || this.db.collection(collection).doc().id;
    const payload = { ...data, id: docId };
    await this.db.collection(collection).doc(docId).set(payload, { merge });
    const snap = await this.db.collection(collection).doc(docId).get();
    return { id: snap.id, ...snap.data() };
  }

  async create(collection, data, customId = null) {
    const ref = customId ? this.db.collection(collection).doc(customId) : this.db.collection(collection).doc();
    const payload = { ...data, id: ref.id };
    await ref.set(payload);
    return payload;
  }

  async update(collection, id, patch) {
    const ref = this.db.collection(collection).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;
    await ref.set(patch, { merge: true });
    const updated = await ref.get();
    return { id: updated.id, ...updated.data() };
  }

  async delete(collection, id) {
    await this.db.collection(collection).doc(id).delete();
    return true;
  }

  async list(collection, { where = [], orderBy = null, limit = null } = {}) {
    let query = this.db.collection(collection);
    for (const [field, op, value] of where) {
      query = query.where(field, op, value);
    }
    if (orderBy) {
      query = query.orderBy(orderBy.field, orderBy.direction || 'asc');
    }
    if (limit && limit > 0) {
      query = query.limit(limit);
    }
    const snap = await query.get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  async deleteWhere(collection, where = []) {
    const items = await this.list(collection, { where });
    const batchSize = 400;
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = this.db.batch();
      for (const item of items.slice(i, i + batchSize)) {
        batch.delete(this.db.collection(collection).doc(item.id));
      }
      await batch.commit();
    }
    return items.length;
  }

  async healthCheck() {
    await this.db.collection('system_settings').doc('health_probe').get();
    return { status: 'ok', mode: 'firestore' };
  }
}

export function createDataStore(overrideMode = null) {
  const mode = overrideMode || env.DATA_STORE_MODE;
  if (mode === 'memory') {
    if (env.isProduction) {
      throw new Error('InMemoryDataStore is forbidden in production.');
    }
    return new InMemoryDataStore();
  }

  const db = getFirestoreDb();
  if (db) {
    return new FirestoreDataStore(db);
  }

  if (env.isProduction) {
    throw new Error('Firestore Admin SDK is unavailable in production.');
  }
  return new InMemoryDataStore();
}
