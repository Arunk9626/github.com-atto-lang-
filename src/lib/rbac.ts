import type { UserRole } from '../types/cybershield.ts';

export type RbacAction =
  | 'org:read'
  | 'org:update'
  | 'org:create'
  | 'members:read'
  | 'members:manage'
  | 'endpoints:read'
  | 'endpoints:write'
  | 'events:read'
  | 'events:acknowledge'
  | 'incidents:read'
  | 'incidents:create'
  | 'incidents:triage'
  | 'incidents:reopen_closed'
  | 'audit:read'
  | 'platform:manage_tenants';

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<RbacAction>> = {
  'SST Super Admin': new Set<RbacAction>([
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
  ]),
  'Organization Admin': new Set<RbacAction>([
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
  ]),
  'Security Analyst': new Set<RbacAction>([
    'org:read',
    'members:read',
    'endpoints:read',
    'endpoints:write',
    'events:read',
    'events:acknowledge',
    'incidents:read',
    'incidents:create',
    'incidents:triage',
    'audit:read',
  ]),
  'Read-only Auditor': new Set<RbacAction>([
    'org:read',
    'members:read',
    'endpoints:read',
    'events:read',
    'incidents:read',
    'audit:read',
  ]),
  'Support Agent': new Set<RbacAction>([
    'org:read',
    'endpoints:read',
    'incidents:read',
  ]),
};

export function canPerformAction(role: UserRole, action: RbacAction): boolean {
  const allowed = ROLE_PERMISSIONS[role];
  return Boolean(allowed && allowed.has(action));
}

export class TenantIsolationError extends Error {
  readonly statusCode = 403;
  constructor(message = 'Cross-tenant access denied.') {
    super(message);
    this.name = 'TenantIsolationError';
  }
}

export function assertTenantAccess(
  actorRole: UserRole,
  actorOrgId: string,
  targetOrgId: string
): void {
  if (!targetOrgId || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetOrgId)) {
    throw new TenantIsolationError('Invalid organization identifier.');
  }
  if (actorRole === 'SST Super Admin') {
    return;
  }
  if (!actorOrgId || actorOrgId !== targetOrgId) {
    throw new TenantIsolationError(
      'Forbidden: Caller does not have access to the requested organization.'
    );
  }
}

export function assertAuthorized(
  actorRole: UserRole,
  actorOrgId: string,
  targetOrgId: string,
  action: RbacAction
): void {
  assertTenantAccess(actorRole, actorOrgId, targetOrgId);
  if (!canPerformAction(actorRole, action)) {
    throw new TenantIsolationError(
      `Forbidden: Role "${actorRole}" is not permitted to perform "${action}".`
    );
  }
}
