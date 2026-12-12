import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { assertAuthorized, type RbacAction } from './src/lib/rbac.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import type { UserRole } from './src/types/cybershield.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ROLES = new Set<UserRole>([
  'SST Super Admin',
  'Organization Admin',
  'Security Analyst',
  'Read-only Auditor',
  'Support Agent',
]);

const ALLOWED_ACTIONS = new Set<RbacAction>([
  'org:read',
  'org:update',
  'org:create',
  'members:read',
  'members:manage',
  'endpoints:read',
  'endpoints:write',
  'events:read',
  'events:acknowledge',
  'incidents:read',
  'incidents:create',
  'incidents:triage',
  'incidents:reopen_closed',
  'audit:read',
  'platform:manage_tenants',
]);

// Simple sliding-window in-memory rate limiter for /api/*
const requestBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimitApi(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const key = req.ip || 'unknown';
  const bucket = requestBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    requestBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > 120) {
    res.status(429).json({ error: 'Too many API requests. Please retry shortly.' });
    return;
  }
  next();
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Baseline security headers (omitting X-Frame-Options to preserve preview iframe embedding)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Strict same-origin / allowlisted origin CORS (no wildcard on authenticated routes)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigin = process.env['APP_URL'];
    if (origin && allowedOrigin && origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use('/api', rateLimitApi);

  // Public health check
  app.get('/api/v1/health', (_req, res) => {
    res.json({
      service: 'atto-lang-cybershield-ai',
      status: 'ok',
      phase: 2,
      timestamp: new Date().toISOString(),
    });
  });

  // Authenticated session introspection (cryptographic token verification)
  app.get('/api/v1/session/me', requireAuth, (req: AuthRequest, res) => {
    const user = req.user!;
    const isBootstrappedSuperAdmin =
      user.email === 'arunk9626@gmail.com' && user.email_verified === true;
    res.json({
      uid: user.uid,
      email: user.email ?? '',
      emailVerified: Boolean(user.email_verified),
      isBootstrappedSuperAdmin,
    });
  });

  // Server-enforced RBAC & tenant isolation check endpoint
  app.post('/api/v1/rbac/authorize', requireAuth, (req: AuthRequest, res) => {
    const { actorRole, actorOrgId, targetOrgId, action } = req.body ?? {};
    if (
      typeof actorRole !== 'string' ||
      !ALLOWED_ROLES.has(actorRole as UserRole) ||
      typeof actorOrgId !== 'string' ||
      typeof targetOrgId !== 'string' ||
      typeof action !== 'string' ||
      !ALLOWED_ACTIONS.has(action as RbacAction)
    ) {
      res.status(400).json({ error: 'Invalid authorization check payload.' });
      return;
    }

    try {
      assertAuthorized(actorRole as UserRole, actorOrgId, targetOrgId, action as RbacAction);
      res.json({ allowed: true, actorRole, targetOrgId, action });
    } catch (err) {
      res.status(403).json({
        allowed: false,
        error: err instanceof Error ? err.message : 'Forbidden',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Atto-Lang CyberShield AI server listening on port ${port}`);
  });
}

// Start HTTP server only when executed as entry script (not when imported by Vitest)
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  void startServer();
}
