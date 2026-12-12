import { describe, expect, it } from 'vitest';
import {
  assertAuthorized,
  assertTenantAccess,
  canPerformAction,
  TenantIsolationError,
} from '../src/lib/rbac.ts';
import { createApp } from '../server.ts';

describe('Multi-Tenant Isolation & RBAC Enforcement', () => {
  it('blocks an Organization Admin from reading or modifying another organization ID', () => {
    expect(() =>
      assertTenantAccess('Organization Admin', 'org-alpha', 'org-beta')
    ).toThrow(TenantIsolationError);
  });

  it('blocks a Security Analyst from cross-tenant incident triage even when modifying targetOrgId', () => {
    expect(() =>
      assertAuthorized('Security Analyst', 'org-alpha', 'org-beta', 'incidents:triage')
    ).toThrow(TenantIsolationError);
  });

  it('allows an Organization Admin to access and update their own organization', () => {
    expect(() =>
      assertAuthorized('Organization Admin', 'org-alpha', 'org-alpha', 'org:update')
    ).not.toThrow();
  });

  it('allows SST Super Admin cross-tenant governance across organizations', () => {
    expect(() =>
      assertAuthorized('SST Super Admin', 'org-sst', 'org-beta', 'platform:manage_tenants')
    ).not.toThrow();
  });

  it('enforces Read-only Auditor cannot mutate events, incidents, or members', () => {
    expect(canPerformAction('Read-only Auditor', 'audit:read')).toBe(true);
    expect(canPerformAction('Read-only Auditor', 'incidents:read')).toBe(true);
    expect(canPerformAction('Read-only Auditor', 'events:acknowledge')).toBe(false);
    expect(canPerformAction('Read-only Auditor', 'incidents:triage')).toBe(false);
    expect(canPerformAction('Read-only Auditor', 'members:manage')).toBe(false);
  });

  it('prevents Security Analyst from reopening Closed incidents or managing users', () => {
    expect(canPerformAction('Security Analyst', 'incidents:triage')).toBe(true);
    expect(canPerformAction('Security Analyst', 'incidents:reopen_closed')).toBe(false);
    expect(canPerformAction('Security Analyst', 'members:manage')).toBe(false);
  });

  it('restricts Support Agent to narrowly scoped read permissions only', () => {
    expect(canPerformAction('Support Agent', 'incidents:read')).toBe(true);
    expect(canPerformAction('Support Agent', 'endpoints:read')).toBe(true);
    expect(canPerformAction('Support Agent', 'events:acknowledge')).toBe(false);
    expect(canPerformAction('Support Agent', 'audit:read')).toBe(false);
    expect(canPerformAction('Support Agent', 'members:manage')).toBe(false);
  });

  it('rejects malformed or injection-style organization IDs', () => {
    expect(() =>
      assertTenantAccess('SST Super Admin', 'org-sst', '../etc/passwd')
    ).toThrow(TenantIsolationError);
    expect(() =>
      assertTenantAccess('Organization Admin', 'org-alpha', 'org-alpha; DROP TABLE endpoints;')
    ).toThrow(TenantIsolationError);
  });
});

describe('Express Backend API Security Boundaries', () => {
  it('exposes public health endpoint without leaking internal secrets', async () => {
    const app = createApp();
    const server = app.listen(0);
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as Record<string, unknown>;
      expect(body.service).toBe('atto-lang-cybershield-ai');
      expect(body.status).toBe('ok');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    } finally {
      server.close();
    }
  });

  it('rejects unauthenticated requests to /api/v1/session/me and /api/v1/rbac/authorize with 401', async () => {
    const app = createApp();
    const server = app.listen(0);
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;

    try {
      const sessionRes = await fetch(`http://127.0.0.1:${port}/api/v1/session/me`);
      expect(sessionRes.status).toBe(401);

      const rbacRes = await fetch(`http://127.0.0.1:${port}/api/v1/rbac/authorize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorRole: 'Organization Admin',
          actorOrgId: 'org-a',
          targetOrgId: 'org-b',
          action: 'org:read',
        }),
      });
      expect(rbacRes.status).toBe(401);
    } finally {
      server.close();
    }
  });
});
