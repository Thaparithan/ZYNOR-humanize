import crypto from 'crypto';
import { env } from '../../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit NIST-recommended GCM nonce

function deriveKeyBuffer(hexKey) {
  if (typeof hexKey !== 'string' || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error('Encryption key must be a 64-character hex string (256 bits).');
  }
  return Buffer.from(hexKey, 'hex');
}

export class KeyVaultService {
  constructor({ keys = env.encryptionKeys, activeVersion = env.ACTIVE_ENCRYPTION_KEY_VERSION } = {}) {
    this.keyMap = new Map();
    for (const [ver, hex] of Object.entries(keys)) {
      this.keyMap.set(ver, deriveKeyBuffer(hex));
    }
    if (!this.keyMap.has(activeVersion)) {
      throw new Error(`Active encryption key version "${activeVersion}" is missing from ENCRYPTION_KEYS_JSON.`);
    }
    this.activeVersion = activeVersion;
  }

  /**
   * Encrypts a secret string using AES-256-GCM with Additional Authenticated Data (AAD)
   * bound to the owning context (e.g., `${uid}:${connectionId}`) to prevent ciphertext swapping.
   */
  encrypt(plaintext, aadContext = 'zynor-global') {
    if (typeof plaintext !== 'string' || plaintext.length === 0) {
      throw new Error('Cannot encrypt empty secret.');
    }
    const key = this.keyMap.get(this.activeVersion);
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    cipher.setAAD(Buffer.from(aadContext, 'utf8'));

    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      keyVersion: this.activeVersion,
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
      ciphertext: encrypted.toString('base64'),
    };
  }

  decrypt(envelope, aadContext = 'zynor-global') {
    if (!envelope || !envelope.keyVersion || !envelope.iv || !envelope.authTag || !envelope.ciphertext) {
      throw new Error('Malformed encrypted credential envelope.');
    }
    const key = this.keyMap.get(envelope.keyVersion);
    if (!key) {
      throw new Error(`Unknown encryption key version: ${envelope.keyVersion}`);
    }

    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(envelope.iv, 'base64'));
    decipher.setAAD(Buffer.from(aadContext, 'utf8'));
    decipher.setAuthTag(Buffer.from(envelope.authTag, 'base64'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  /**
   * Re-encrypts an existing envelope under the current activeKeyVersion for zero-downtime key rotation.
   */
  rotate(envelope, aadContext = 'zynor-global') {
    if (envelope.keyVersion === this.activeVersion) return envelope;
    const plain = this.decrypt(envelope, aadContext);
    return this.encrypt(plain, aadContext);
  }
}

export const defaultKeyVault = new KeyVaultService();
