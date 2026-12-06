# Cloud Firestore Database Schema

All 13+ collections are governed by zero-trust security rules in `firebase/firestore.rules` and composite indexes in `firebase/firestore.indexes.json`.

| Collection | Ownership | Client Read | Client Write | Purpose & Key Fields |
|---|---|---|---|---|
| `users` | `uid` | Own / Admin | Own non-privileged fields only (`role` & `status` immutable) | `uid`, `email`, `fullName`, `avatarUrl`, `role`, `status`, `emailVerified`, `onboardingCompleted`, `createdAt`, `lastLoginAt` |
| `user_security` | `uid` | **Denied** | **Denied** (Server-only) | `uid`, `totpEnabled`, `totpSecretEncrypted`, `recoveryCodeHashes[]`, `failedAttempts`, `lockoutUntil`, `trustedDevices[]` |
| `api_connections` | `uid` | Own only | **Denied** (Server-only) | `id`, `uid`, `provider`, `nickname`, `maskedKey`, `keyFingerprint`, `storageMode`, `selectedModel`, `modelIsFree`, `priority`, `enabled`, `status`, `cooldownUntil`, `lastUsedAt`, `createdAt` |
| `api_connection_secrets` | `uid` | **Denied** | **Denied** (Server-only Vault) | `connectionId`, `uid`, `keyVersion`, `iv`, `authTag`, `ciphertext`, `createdAt`, `rotatedAt` |
| `provider_preferences` | `uid` | Own only | **Denied** (Server-only) | `uid`, `freeOnlyMode` (`true`), `allowPaidFallback` (`false`), `paidConsentAt`, `autoFailover`, `notificationsEnabled`, `maxFailoverAttempts` |
| `model_preferences` | `uid` | Own only | **Denied** (Server-only) | `uid`, `favoriteModels[]`, `blockedModels[]`, `defaultStyle`, `defaultLanguage`, `defaultLength`, `preserveMeaningDefault`, `documentRetentionDays` |
| `documents` | `uid` | Own only | **Denied** (Server-only) | `id`, `uid`, `title`, `originalText`, `humanizedText`, `style`, `length`, `language`, `preserveMeaning`, `provider`, `model`, `connectionId`, `wordCountOriginal`, `wordCountOutput`, `charCount`, `createdAt` |
| `usage_records` | `uid` | Own only | **Denied** (Server-only) | `id`, `uid`, `requestId`, `connectionId`, `connectionNickname`, `provider`, `model`, `isFreeModel`, `inputTokens`, `outputTokens`, `totalTokens`, `usageReliable`, `estimatedCostUsd`, `pricingSource`, `wordsProcessed`, `quotaNote`, `dateBucket`, `createdAt` |
| `routing_history` | `uid` | Own only | **Denied** (Server-only) | `id`, `requestId`, `uid`, `idempotencyKey`, `finalStatus`, `successfulProvider`, `successfulModel`, `totalAttempts`, `failoverOccurred`, `attempts[]`, `inputTokens`, `outputTokens`, `estimatedCostUsd`, `createdAt` |
| `subscriptions` | `uid` | Own / Admin | **Denied** (Server-only) | `uid`, `tier` (`free`/`pro`/`premium`), `status`, `stripeCustomerId`, `limits`, `updatedAt` |
| `notifications` | `uid` | Own only | **Denied** (Server-only) | `id`, `uid`, `type`, `severity`, `title`, `message`, `read`, `metadata`, `createdAt` |
| `system_settings` | Platform | `public` doc only | **Denied** (Admin API only) | `platform` (`adminSessionTimeoutMins`, `maxKeysPerFreeUser`, `maintenanceMode`), `public` (editable legal docs) |
| `announcements` | Platform | Via API | **Denied** (Admin API only) | `id`, `title`, `message`, `severity`, `createdBy`, `createdAt` |
| `admin_logs` | Admin | **Denied** | **Denied** (Server-only) | `id`, `adminUid`, `action`, `targetUid`, `details`, `ipAddress`, `createdAt` |
| `security_events` | System | **Denied** | **Denied** (Server-only) | `id`, `uid`, `eventType`, `severity`, `ipAddress`, `userAgent`, `metadata`, `createdAt` |

---

## Composite Indexes (`firebase/firestore.indexes.json`)
- `api_connections`: `(uid ASC, priority ASC)`
- `documents`: `(uid ASC, createdAt DESC)`
- `usage_records`: `(uid ASC, createdAt DESC)` and `(uid ASC, connectionId ASC, createdAt DESC)`
- `routing_history`: `(uid ASC, createdAt DESC)`
- `notifications`: `(uid ASC, createdAt DESC)` and `(uid ASC, read ASC, createdAt DESC)`
