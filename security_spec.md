# Security Specification & Payload-First TDD (`Atto-Lang CyberShield AI`)

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every endpoint, security event, incident, incident comment, member record, and audit log lives under `/organizations/{orgId}` and carries `organization_id == orgId`. A member of Org A can never read, list, create, update, or delete records in Org B.
2. **Master Gate Membership Check**: Access to any subcollection under `/organizations/{orgId}` requires an active membership document at `/organizations/{orgId}/members/$(request.auth.uid)` with `status == 'Active'` (or verified Super Admin status).
3. **RBAC Role Enforcement**:
   - `Read-only Auditor` and `Support Agent` cannot create, modify, or delete endpoints, events, incidents, comments, or members.
   - `Security Analyst` can triage events and incidents, but cannot modify organization settings, manage users/roles, or reopen `Closed` incidents.
   - `Organization Admin` manages their own organization's settings, members, and all operational records.
   - `SST Super Admin` (bootstrapped via verified email `arunk9626@gmail.com` or `admins/{uid}`) has cross-tenant administrative governance.
4. **PII Isolation**: User email addresses are isolated in `/users/{userId}/private/info` and `/organizations/{orgId}/members/{memberUid}` (never world-readable via `isSignedIn()`).
5. **Immutable Audit Trail**: `/organizations/{orgId}/audit_logs/{logId}` allows append-only creation with `actorUid == request.auth.uid` and `occurredAt == request.time`; updates and deletes are unconditionally denied.
6. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string field enforces explicit `.size()` bounds, and `createdAt`/`updatedAt`/`occurredAt` enforce server `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read/IDOR**: Org A member requests `GET /organizations/org-b/endpoints/ep-b1`. Expected: `PERMISSION_DENIED`.
2. **Cross-Tenant List Scraping**: Org A member executes `LIST /organizations/org-b/incidents`. Expected: `PERMISSION_DENIED`.
3. **Cross-Tenant Incident Forgery**: Org A member writes `/organizations/org-b/incidents/inc-forged` with `organization_id: "org-b"`. Expected: `PERMISSION_DENIED`.
4. **Self-Assigned Super Admin / Role Escalation**: User creates `/users/{uid}/org_links/org-a` or `/organizations/org-a/members/{uid}` setting `role: "SST Super Admin"` or upgrading from `Read-only Auditor` to `Organization Admin`. Expected: `PERMISSION_DENIED`.
5. **Shadow Update / Ghost Field Injection**: Analyst updates an incident with `{ status: "Investigating", updatedAt: request.time, isVerifiedOverride: true }`. Expected: `PERMISSION_DENIED` (rejected by `affectedKeys().hasOnly(...)` and `hasOnly` schema check).
6. **Auditor Write Bypass**: `Read-only Auditor` attempts `acknowledge` update on `/organizations/org-a/security_events/evt-1`. Expected: `PERMISSION_DENIED`.
7. **Terminal State Reopen by Analyst**: `Security Analyst` attempts to transition an incident from `Closed` back to `Open`. Expected: `PERMISSION_DENIED`.
8. **Audit Log Tampering**: `Organization Admin` attempts `UPDATE` or `DELETE` on `/organizations/org-a/audit_logs/log-1`. Expected: `PERMISSION_DENIED`.
9. **Identity Spoofing in Comments / Logs**: User posts an incident comment or audit log with `authorUid: "someone-else"`. Expected: `PERMISSION_DENIED`.
10. **Unverified Email Spoofing**: Token has `email: "arunk9626@gmail.com"` with `email_verified: false`. Expected: `PERMISSION_DENIED`.
11. **Resource / ID Poisoning**: User attempts to create `/organizations/{200-char-junk-id}` or write a `50KB` hostname string. Expected: `PERMISSION_DENIED`.
12. **PII Blanket Read**: Signed-in User B attempts `GET /users/user-a/private/info`. Expected: `PERMISSION_DENIED`.
