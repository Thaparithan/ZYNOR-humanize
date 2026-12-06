import crypto from 'crypto';

function hashSingleCode(code, salt) {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.scryptSync(normalized, salt, 32).toString('hex');
}

export function generateRecoveryCodes(count = 10) {
  const plainCodes = [];
  const hashedEntries = [];

  for (let i = 0; i < count; i += 1) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSingleCode(formatted, salt);
    plainCodes.push(formatted);
    hashedEntries.push({ salt, hash, used: false });
  }

  return { plainCodes, hashedEntries };
}

export function consumeRecoveryCode(hashedEntries = [], candidateCode) {
  if (!candidateCode || !Array.isArray(hashedEntries)) {
    return { valid: false, updatedEntries: hashedEntries };
  }

  for (let i = 0; i < hashedEntries.length; i += 1) {
    const entry = hashedEntries[i];
    if (entry.used) continue;
    const candidateHash = hashSingleCode(candidateCode, entry.salt);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(entry.hash, 'hex');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      const updatedEntries = hashedEntries.map((item, idx) =>
        idx === i ? { ...item, used: true, usedAt: new Date().toISOString() } : item
      );
      return { valid: true, updatedEntries };
    }
  }

  return { valid: false, updatedEntries: hashedEntries };
}
