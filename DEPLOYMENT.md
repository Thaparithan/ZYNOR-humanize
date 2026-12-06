# Production Deployment Guide

ZYNOR HUMANIZE deploys the React SPA on **Firebase Hosting** and the Express API on **Google Cloud Run** (recommended) or **Firebase Cloud Functions v2**, backed by **Firebase Authentication** and **Cloud Firestore**.

---

## 1. Environment Separation

Maintain two isolated Firebase projects (see `.firebaserc.example`):
- `development`: local/staging testing with development credentials
- `production`: live customer environment with Secret Manager keys

Never deploy development secrets to production.

---

## 2. Deploy Firestore Rules & Composite Indexes

```bash
cp .firebaserc.example .firebaserc
# Edit .firebaserc with your actual project IDs

firebase use production
firebase deploy --only firestore:rules,firestore:indexes
```

---

## 3. Deploy Backend to Google Cloud Run (Recommended)

### Step A: Store Production Secrets in Google Secret Manager

```bash
# Generate fresh production secrets
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")

printf '{"v1":"%s"}' "$ENCRYPTION_KEY" | gcloud secrets create zynor-encryption-keys --data-file=-
printf '%s' "$SESSION_SECRET" | gcloud secrets create zynor-session-secret --data-file=-
```

### Step B: Build & Deploy Container (`backend/Dockerfile`)

```bash
gcloud run deploy zynor-humanize-api \
  --source ./backend \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,DATA_STORE_MODE=firestore,ACTIVE_ENCRYPTION_KEY_VERSION=v1,CORS_ORIGINS=https://your-domain.web.app,APP_PUBLIC_URL=https://your-domain.web.app,FIREBASE_PROJECT_ID=your-prod-project-id" \
  --set-secrets="ENCRYPTION_KEYS_JSON=zynor-encryption-keys:latest,SESSION_SIGNING_SECRET=zynor-session-secret:latest"
```

> Ensure the Cloud Run service account has IAM roles `Cloud Datastore User` (Firestore) and `Firebase Authentication Admin`.

---

## 4. Build & Deploy Frontend to Firebase Hosting

Set production Firebase Web App config in `frontend/.env.production`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-prod-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-prod-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-prod-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_API_BASE_URL=
```

*(Leaving `VITE_API_BASE_URL` empty routes `/api/**` through the same-origin Firebase Hosting rewrite configured in `firebase.json` to Cloud Run, keeping HTTP-only `SameSite=Strict` cookies first-party!)*

Build and deploy:

```bash
npm run build
firebase deploy --only hosting
```

---

## 5. Post-Deployment Verification

1. Verify `https://<your-domain>/api/v1/health` returns `{"status":"ok","database":{"mode":"firestore"}}`.
2. Verify HTTPS redirect and security headers (`Strict-Transport-Security`, `X-Frame-Options: DENY`).
3. Bootstrap the production owner admin account (`node backend/scripts/bootstrap-admin.js owner@zynortech.com`) and verify `/admin/login` → `/admin/verify` TOTP flow.
4. Register a standard test account, verify email, connect an OpenRouter `:free` key, and confirm live humanization, token telemetry, and document saving.
5. Configure Cloud Monitoring uptime check on `/api/v1/health` and error-rate alerts in Cloud Logging.
