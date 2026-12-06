#!/usr/bin/env node
/**
 * ZYNOR HUMANIZE — Secure Owner Admin Bootstrap CLI
 *
 * Provisions an owner administrator account ONLY from trusted server access:
 * 1. Assigns Firebase Auth custom claim { role: 'admin' }
 * 2. Sets Firestore users/{uid}.role = 'admin'
 * 3. Generates & encrypts mandatory TOTP 2FA secret + 10 single-use backup recovery codes
 *
 * Usage:
 *   node scripts/bootstrap-admin.js owner@zynortech.com
 */
import '../src/config/env.js';
import { getFirebaseAuth } from '../src/config/firebaseAdmin.js';
import { createDataStore } from '../src/repositories/dataStore.js';
import { defaultKeyVault } from '../src/services/encryption/keyVaultService.js';
import { generateTotpSecret } from '../src/services/auth/totpService.js';
import { generateRecoveryCodes } from '../src/services/auth/recoveryCodeService.js';
import { COLLECTIONS } from '../src/config/constants.js';

async function main() {
  const email = process.argv[2];
  if (!email || !email.includes('@')) {
    console.error('Usage: node scripts/bootstrap-admin.js <admin-email>');
    process.exit(1);
  }

  const fbAuth = getFirebaseAuth();
  if (!fbAuth) {
    console.error('Firebase Admin SDK is not configured. Set service account env variables first.');
    process.exit(1);
  }

  const userRecord = await fbAuth.getUserByEmail(email);
  await fbAuth.setCustomUserClaims(userRecord.uid, { role: 'admin' });

  const dataStore = createDataStore();
  const now = new Date().toISOString();

  await dataStore.set(
    COLLECTIONS.USERS,
    userRecord.uid,
    {
      uid: userRecord.uid,
      email: userRecord.email,
      fullName: userRecord.displayName || 'ZYNOR Owner Admin',
      role: 'admin',
      status: 'active',
      emailVerified: true,
      onboardingCompleted: true,
      updatedAt: now,
    },
    { merge: true }
  );

  const { base32, otpauthUrl } = generateTotpSecret(userRecord.email);
  const encrypted = defaultKeyVault.encrypt(base32, `${userRecord.uid}:totp`);
  const { plainCodes, hashedEntries } = generateRecoveryCodes(10);

  await dataStore.set(
    COLLECTIONS.USER_SECURITY,
    userRecord.uid,
    {
      uid: userRecord.uid,
      totpEnabled: true,
      totpSecretEncrypted: encrypted,
      recoveryCodeHashes: hashedEntries,
      failedAttempts: 0,
      lockoutUntil: null,
      updatedAt: now,
    },
    { merge: true }
  );

  console.log('\n=== ZYNOR HUMANIZE OWNER ADMIN PROVISIONED ===');
  console.log(`UID:            ${userRecord.uid}`);
  console.log(`Email:          ${userRecord.email}`);
  console.log(`TOTP Base32:    ${base32}`);
  console.log(`OTPAuth URI:    ${otpauthUrl}`);
  console.log('\nBackup Recovery Codes (save offline ONCE):');
  plainCodes.forEach((c) => console.log(`  - ${c}`));
  console.log('==============================================\n');
}

main().catch((err) => {
  console.error('Bootstrap failed:', err.message);
  process.exit(1);
});
