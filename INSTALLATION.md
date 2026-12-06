# Installation & Local Setup Guide

## Prerequisites

| Tool | Minimum Version | Purpose |
|---|---|---|
| Node.js | 20+ (verified on v24.18.0) | Frontend & Backend runtime |
| npm | 10+ (verified on v11.16.0) | Package management |
| Firebase CLI | 13+ (verified on v15.35.0) | Hosting, Firestore rules, Emulators |
| Java JDK (optional) | 21+ | Required only if running local Firebase Firestore Emulator |
| Docker (optional) | 24+ | Required only if building Cloud Run containers locally |

---

## 1. Install Dependencies

From the repository root:

```bash
npm run install:all
```

Or install independently:

```bash
npm --prefix frontend install
npm --prefix backend install
```

---

## 2. Configure Firebase Project

1. Open [Firebase Console](https://console.firebase.google.com/) and create separate projects for **Development** and **Production**.
2. Enable **Authentication** → Sign-in methods:
   - **Email/Password** (Enabled)
   - **Google** (Enabled)
3. Enable **Cloud Firestore** in Production Mode.
4. Register a **Web App** in Project Settings and copy the public client identifiers into `frontend/.env`.
5. In Project Settings → **Service Accounts**, generate a private key JSON for your backend (never commit this file).

---

## 3. Configure Environment Variables

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` and fill in your Firebase Web App config:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_API_BASE_URL=
```

> **Security Rule**: Never place secret provider API keys or private credentials in `frontend/.env`.

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`.

Generate a 256-bit encryption key and session signing secret:

```bash
node -e "console.log('ENCRYPTION_KEY:', require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('SESSION_SECRET:', require('crypto').randomBytes(32).toString('base64url'))"
```

Configure `backend/.env`:

```env
NODE_ENV=development
PORT=8080
CORS_ORIGINS=http://localhost:5173
DATA_STORE_MODE=firestore
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/serviceAccountKey.json
ACTIVE_ENCRYPTION_KEY_VERSION=v1
ENCRYPTION_KEYS_JSON={"v1":"<64-hex-chars>"}
SESSION_SIGNING_SECRET=<32+-random-chars>
```

---

## 4. Deploy Firestore Security Rules & Indexes

```bash
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes
```

---

## 5. Provision the Owner Administrator Account (Mandatory 2FA)

Users cannot promote themselves to administrator. After creating your owner account via `/register`, run the server-side bootstrap CLI:

```bash
npm run bootstrap:admin -- owner@zynortech.com
```

This assigns the Firebase Custom Claim `{ role: 'admin' }`, updates `users/{uid}`, encrypts a TOTP secret, and prints the `otpauth://` URI + 10 single-use backup recovery codes. Scan the URI in Google Authenticator, Authy, or 1Password before signing in at `/admin/login`.

---

## 6. Run Locally

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:8080)
npm run dev:backend

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```
