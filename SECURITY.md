# Security Architecture & Hardening Checklist

ZYNOR HUMANIZE implements defense-in-depth across client, transport, API, credential storage, database, and administration layers.

---

## 1. BYOK Credential Protection

- **AES-256-GCM Envelope Encryption** (`KeyVaultService`): Every remembered API key is encrypted server-side with a unique 96-bit random IV, authentication tag, and Additional Authenticated Data (`${uid}:${connectionId}`) preventing cross-user ciphertext transplantation.
- **Versioned Key Rotation**: Supports multiple active/legacy keys via `ENCRYPTION_KEYS_JSON` (`v1`, `v2`, ...) and opportunistically re-encrypts envelopes upon read when `ACTIVE_ENCRYPTION_KEY_VERSION` advances.
- **Isolated Secret Vault**: Encrypted envelopes reside strictly in `api_connection_secrets`, completely separated from `api_connections` metadata and denied to all client SDK reads/writes in `firebase/firestore.rules`.
- **Session-Only Key Mode**: Optional ephemeral storage (`SessionKeyStore`) holds keys strictly in server RAM bound to a signed HTTP-only cookie (`zynor_esess`) with TTL expiration and immediate purge on logout.
- **Zero Client Exposure**: Full API keys are never returned after save, never stored in `localStorage` or `sessionStorage`, never embedded in `VITE_*` bundles, and never accessible to platform administrators.

---

## 2. Authentication, RBAC & Mandatory Admin 2FA

- **Firebase Auth Token Verification**: Backend verifies Bearer ID tokens via Firebase Admin SDK (`verifyIdToken(token, true)` checking revocation).
- **Email Verification & Suspension Enforcement**: Unverified and suspended accounts are rejected server-side.
- **Optional User TOTP 2FA**: RFC 6238 authenticator codes + 10 scrypt-salted single-use recovery codes + brute-force lockout (5 attempts → 15 min lockout).
- **Mandatory Owner-Only Admin 2FA**:
  - Owner admin role cannot be self-assigned via client or Firestore; provisioned exclusively via `backend/scripts/bootstrap-admin.js`.
  - Every `/api/v1/admin/*` route verifies BOTH Firebase custom claim `role === 'admin'`, Firestore `users/{uid}.role === 'admin'`, AND a valid HMAC-SHA256 signed HTTP-only `zynor_a2fa` cookie issued after TOTP or single-use recovery verification.
  - Failed attempts trigger lockout, security event logging, and audit records.

---

## 3. Transport, Input & Logging Hardening

- **Helmet Security Headers** & Firebase Hosting HSTS / `X-Frame-Options: DENY` / `nosniff`.
- **Strict CORS** allowlist via `CORS_ORIGINS` with `credentials: true`.
- **Rate Limiting**: Tiered limiters for global traffic, auth endpoints, admin login, and Humanizer Studio.
- **Zod Validation & Input Size Caps**: Strict schema validation + 150 KB JSON body cap + `MAX_INPUT_CHARS` enforcement.
- **Sensitive Log Redaction**: Pino logger redacts `authorization`, `cookie`, `apiKey`, `totpSecret`, `ciphertext`, and `recoveryCodes`, backed by regex key redaction (`sanitizeStringForLog`).

---

## Production Security Checklist

- [ ] Separate Firebase dev and prod projects configured
- [ ] `NODE_ENV=production` and `DATA_STORE_MODE=firestore` verified
- [ ] Cryptographically random 256-bit `ENCRYPTION_KEYS_JSON` and `SESSION_SIGNING_SECRET` stored in Google Cloud Secret Manager
- [ ] `firebase/firestore.rules` deployed and verified
- [ ] Owner admin provisioned via `bootstrap-admin.js` and backup recovery codes stored offline
- [ ] `CORS_ORIGINS` restricted strictly to production HTTPS domain(s)
- [ ] Zero secrets present in Git history or `frontend/dist`
