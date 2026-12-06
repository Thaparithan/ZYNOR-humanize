# System Architecture — ZYNOR HUMANIZE v1.0.0

## Architectural Overview

ZYNOR HUMANIZE follows a strict **three-tier zero-trust BYOK architecture**:

1. **Client SPA (`frontend/`)**: React 19 + Vite 6 + Tailwind CSS. Never talks directly to AI provider APIs and never stores raw API keys in `localStorage`, `sessionStorage`, or bundled JavaScript.
2. **Trusted Backend API (`backend/`)**: Node.js 24 + Express.js REST API enforcing Firebase token verification, role & mandatory Admin 2FA verification, rate limiting, Zod validation, AES-256-GCM key vault encryption, Smart AI Routing, and provider adapter execution.
3. **Database & Auth (`firebase/`)**: Firebase Authentication (Email/Password, Google, Email Verification, Reset) + Cloud Firestore governed by zero-trust security rules (`firebase/firestore.rules`).

---

## Independent Backend Modules

| Module | Directory | Responsibility |
|---|---|---|
| Auth & 2FA | `backend/src/services/auth/` | RFC 6238 TOTP (`otpauth`), QR generation, scrypt-salted single-use recovery codes, HMAC-SHA256 signed session cookies |
| Encryption Vault | `backend/src/services/encryption/` | AES-256-GCM envelope encryption with versioned key rotation + AAD user/connection binding; ephemeral TTL `SessionKeyStore` |
| Provider Adapters | `backend/src/adapters/{base,openrouter,gemini,anthropic}/` | Unified `BaseProviderAdapter` contract normalizing outputs, usage metadata, pricing, and error classification |
| Key & Model Services | `backend/src/services/providers/` | Multi-key CRUD, duplicate fingerprinting, priority reordering, connection testing, TTL-cached dynamic model discovery |
| Smart AI Router | `backend/src/services/routing/` | Priority resolution, Free-Only & Paid-Consent gates, cooldown management, exponential backoff, `Idempotency-Key` deduplication |
| Humanizer Engine | `backend/src/services/humanizer/` | Prompt construction enforcing all 12 editorial preservation rules across 7 styles, 3 lengths, and multiple languages |
| Usage & Analytics | `backend/src/services/usage/` | Daily/weekly/monthly aggregations, per-provider/model/key attribution, OpenRouter `:free` daily request tracking |
| Documents | `backend/src/services/documents/` | User-isolated document history CRUD and automated retention enforcement |
| Admin & Audit | `backend/src/services/admin/` | Owner-only operational metrics, user suspension/reactivation, announcements, immutable `admin_logs` and `security_events` |
| Notifications | `backend/src/services/notifications/` | In-app notification inbox for key status, quota exhaustion, failover switches, security alerts, and announcements |

---

## Frontend Modularity

- **Design System (`frontend/src/components/ui/`, `frontend/src/styles/tokens.css`)**: Consistent black-and-purple palette (`#09090D`, `#111019`, `#171323`, `#211A30`, `#8B5CF6`, `#A78BFA`, `#C4B5FD`) with Light Mode CSS variable parity.
- **Route Code-Splitting (`frontend/src/App.jsx`)**: Public marketing pages load immediately while all App and Admin views use `React.lazy` + `Suspense` chunks.
- **Three Distinct Layouts**: `PublicLayout`, `AppLayout` (12 sidebar links + topbar Free-Only status & notification bell), and `AdminLayout` (separate owner-only control plane).
