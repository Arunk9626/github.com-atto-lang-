# Atto-Lang CyberShield AI

**Company:** Software Solutions Technology (SST)  
**Tagline:** *Intelligent Cybersecurity. Smarter Protection.*  
**Platform:** Multi-tenant cybersecurity visibility, endpoint risk management, security event monitoring, and AI-assisted security operations platform.

> **Important Positioning:** Atto-Lang CyberShield AI **complements** existing antivirus, EDR, XDR, DLP, and SIEM products. It does not replace native endpoint security agents.

---

## Current Build Status: Phase 2 Complete (Auth, Multi-Tenant Persistence, RBAC & Backend API)

Phases 1 and 2 deliver the responsive React + TypeScript interface, Node.js + Express backend (`server.ts`) with cryptographic Firebase ID token verification, Firebase Authentication (Google Sign-In), hardened Cloud Firestore multi-tenant security rules (`firestore.rules`), PostgreSQL schema & Row Level Security reference migrations (`db/migrations/`), and automated tenant isolation tests.

### Implemented in Phases 1 & 2
- **Node.js / TypeScript Backend (`server.ts`)**: Versioned `/api/v1/*` routes (`/api/v1/health`, `/api/v1/session/me`, `/api/v1/rbac/authorize`), cryptographic Firebase ID token verification (`firebase-admin`), rate limiting, and baseline security headers
- **Authentication & Multi-Tenant Persistence**: Firebase Google Auth + Firestore collections scoped by `organization_id` and enforced by Eight-Pillar `firestore.rules` (zero-trust membership checks, split PII isolation, immutable audit logs)
- **PostgreSQL Reference Migrations (`db/migrations/`)**: `001_initial_schema.sql` (27 tables, UUID PKs, `timestamptz`, indexes) and `002_row_level_security.sql` (RLS policies enforcing `app.current_organization_id`)
- **Organization & User/Role Management**: Provision independent organizations, edit org profile, invite teammates by email, assign/update roles (`Organization Admin`, `Security Analyst`, `Read-only Auditor`, `Support Agent`), suspend members, and inspect immutable audit logs
- **Automated Tests (`npm test`)**: Multi-tenant isolation, RBAC permission matrix, Express auth boundaries, and `firestore.rules` structural verification

### Planned Phases (Remaining)
- **Phase 3:** Event ingestion REST API (`/api/v1/ingest/events`), vulnerability & risk snapshot persistence
- **Phase 4:** Vendor connectors framework and server-side Gemini AI Security Assistant
- **Phase 5:** `AttoEngineAdapter` (`MockAttoEngineAdapter` first, real AttoLang runtime only after verified spec/test compliance)
- **Phase 6:** Server-enforced 90-day UTC trial, configurable plans, entitlements, and webhook-verified payment provider
- **Phase 7:** Extended security hardening and full end-to-end test suite
- **Phase 8:** Private GitHub sync, documentation audit, and Google Cloud Run production deployment

---

## GitHub Repository & Installation Instructions

### 1. Create the Private GitHub Repository
Initialize and push this project to a **private** repository named `atto-lang-cybershield-ai`:

```bash
git init
git add .
git commit -m "Phase 1: Atto-Lang CyberShield AI responsive UI and demo architecture"
git branch -M main
gh repo create atto-lang-cybershield-ai --private --source=. --remote=origin --push
```

Or link an existing empty private GitHub repository:

```bash
git remote add origin https://github.com/<your-github-username-or-org>/atto-lang-cybershield-ai.git
git push -u origin main
```

### 2. Local Installation & Setup
Prerequisites: **Node.js 20+** and **npm 10+**.

```bash
git clone https://github.com/<your-github-username-or-org>/atto-lang-cybershield-ai.git
cd atto-lang-cybershield-ai
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 3. Typecheck & Production Build
```bash
npm run lint
npm run build
```

---

## Security & Secret Hygiene
- Never commit `.env`, API keys (`GEMINI_API_KEY`), database credentials, or vendor tokens.
- Keep `.env.example` free of real secrets.
- Full installation and architecture notes live in `docs/INSTALLATION.md` and `docs/ARCHITECTURE.md`.
