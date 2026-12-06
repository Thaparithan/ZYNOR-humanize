# ZYNOR HUMANIZE v1.0.0

> **Your Platform. Your API. Your Intelligence.**
> *MULTI-PROVIDER AI | MULTI API KEYS | SMART ROUTING | BYOK*
> **Powered by ZYNOR TECH**

**ZYNOR HUMANIZE** is a commercial-grade Bring-Your-Own-API-Key (BYOK) AI writing improvement SaaS platform. It helps students, professionals, and content creators transform awkward, stiff, or repetitive drafts into clear, natural, and engaging prose while preserving original meaning—without relying on a shared company AI key or promising AI detector bypass.

---

## Core Capabilities

- **Bring Your Own API Key (BYOK)**: Connect multiple API keys across **OpenRouter** (primary), **Google Gemini**, and **Anthropic Claude**. Users manage their own quotas and pay providers directly.
- **Smart AI Routing Engine**: Drag-and-drop priority routing with safe automatic failover across rate limits (`429`), free quota exhaustion, provider outages (`5xx`), model unavailability, and invalid keys (`401`/`403`), backed by cooldowns, exponential backoff, and `Idempotency-Key` duplicate protection.
- **Free-Only Protection by Default**: `FREE MODE ONLY` is enabled by default and `ALLOW PAID MODEL FALLBACK` is disabled by default until explicit user consent is confirmed.
- **Humanizer Studio**: Responsive two-column writing studio supporting 7 writing styles, 3 length targets, multilingual output (English, Tamil, Sinhala, and more), meaning preservation, live token & cost telemetry, and real-time failover banners.
- **Enterprise-Grade Security**: AES-256-GCM versioned server-side key encryption + optional Session-Only ephemeral key mode, Firebase Authentication with email verification, optional user TOTP 2FA, mandatory owner-only Admin TOTP 2FA with backup recovery codes, zero-trust Firestore security rules, and Pino log redaction.
- **Complete SaaS Modules**: Public marketing site, Onboarding, 12-step API Learning Centre, Providers, Multi-Key Manager, Live Model Discovery, Usage Monitor, Routing History, Document History, Profile, Settings, Notifications, Help, and Owner Admin Console (33 routes total).

---

## Repository Layout

```text
ZYNOR-HUMANIZE/
├── frontend/                  # React 19 + Vite 6 + Tailwind CSS SPA
├── backend/                   # Node.js 24 + Express REST API, Smart AI Router & Adapters
├── firebase/                  # Cloud Firestore zero-trust security rules & composite indexes
├── firebase.json              # Firebase Hosting + Cloud Run rewrites + Emulator config
└── *.md                       # Complete technical documentation suite
```

---

## Quick Start

```bash
# 1. Install all dependencies
npm run install:all

# 2. Configure environment files
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env

# 3. Start backend (http://localhost:8080) and frontend (http://localhost:5173)
npm run dev:backend
npm run dev:frontend

# 4. Run full automated test suites and production build
npm run test:backend
npm run test:frontend
npm run build
```

---

## Documentation Index

- [INSTALLATION.md](./INSTALLATION.md) — Local environment setup, Firebase configuration, and admin bootstrap
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Frontend, backend, provider adapter, and security architecture
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — All 13+ Cloud Firestore collections, indexes, and zero-trust rules
- [API_INTEGRATION.md](./API_INTEGRATION.md) — OpenRouter, Google Gemini, and Anthropic adapter specifications & REST endpoints
- [SMART_ROUTING.md](./SMART_ROUTING.md) — Priority routing, error classification, cooldowns, idempotency, and failover safeguards
- [SECURITY.md](./SECURITY.md) — BYOK encryption vault, TOTP 2FA, RBAC, redaction, and security checklist
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Firebase Hosting, Google Cloud Run, Firestore rules, and production checklist
- [TESTING.md](./TESTING.md) — Automated test coverage and manual QA verification matrix
- [DEVELOPMENT_PROGRESS.md](./DEVELOPMENT_PROGRESS.md) — Complete 12-phase delivery tracker and acceptance criteria
