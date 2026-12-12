# Installation & Deployment Guide — Atto-Lang CyberShield AI

## 1. Prerequisites
- Git (`git --version`)
- Node.js 20 LTS or newer (`node -v`)
- npm 10+ (`npm -v`)
- Optional: GitHub CLI (`gh`) for creating the private repository

## 2. Clone and Install Dependencies
```bash
git clone https://github.com/<your-github-username-or-org>/atto-lang-cybershield-ai.git
cd atto-lang-cybershield-ai
cp .env.example .env
npm install
```

## 3. Environment Variables (`.env.example`)
Only define non-secret placeholders in `.env.example`. Never commit populated `.env` files.

- `GEMINI_API_KEY`: Required in Phase 4+ for server-side Gemini AI Security Assistant routes.
- `APP_URL`: Public service URL for OAuth callbacks and self-referential links.

## 4. Run Locally
```bash
npm run dev
```
The Vite development server runs on `http://localhost:3000`.

## 5. Verification Commands
```bash
npm run lint   # TypeScript typecheck (tsc --noEmit)
npm run build  # Vite production bundle output to dist/
```

## 6. Pushing to a Private GitHub Repository (`atto-lang-cybershield-ai`)
```bash
git init
git add .
git commit -m "Phase 1: Atto-Lang CyberShield AI UI and documentation"
git branch -M main
gh repo create atto-lang-cybershield-ai --private --source=. --remote=origin --push
```

## 7. Cloud Run Deployment Notes (Phase 8 Target)
When the Node.js + Express backend and PostgreSQL database are added in Phases 2–8:
1. Build frontend assets with `npm run build`.
2. Start the server via `node server.ts` (or compiled JS) listening on `process.env.PORT || 3000`.
3. Configure managed PostgreSQL credentials and `GEMINI_API_KEY` via Google Cloud Secret Manager—never bake secrets into container images.
4. Custom domain mapping (`cybershield.softwaresolutionstechnology.com`) should be verified via Cloud Run domain mappings and DNS records before advertising live availability.
