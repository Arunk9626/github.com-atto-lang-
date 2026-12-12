import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEMO_ENDPOINTS,
  DEMO_EVENT_TRENDS,
  DEMO_INCIDENTS,
  DEMO_RISK_FACTORS,
  DEMO_SECURITY_EVENTS,
  DEMO_VULNERABILITIES,
} from '../data/demoFixtures';
import { auth, db } from '../lib/firebase';
import type {
  AuditLogEntry,
  DashboardSnapshot,
  Endpoint,
  Incident,
  IncidentComment,
  IncidentStatus,
  Organization,
  OrganizationInvitation,
  OrgMember,
  SecurityEvent,
  SeverityLevel,
  UserRole,
  VulnerabilityRecord,
} from '../types/cybershield';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'arunk9626@gmail.com';

class FirestoreCyberShieldService {
  async syncAuthenticatedUser(user: User): Promise<{ isSuperAdmin: boolean }> {
    const uid = user.uid;
    const displayName = (user.displayName || user.email || 'Operator').slice(0, 120);
    const email = (user.email || '').slice(0, 254);

    try {
      const publicRef = doc(db, 'users', uid);
      const existingPublic = await getDoc(publicRef);
      if (!existingPublic.exists()) {
        await setDoc(publicRef, {
          uid,
          displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(publicRef, {
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }

    if (email) {
      try {
        const privateRef = doc(db, 'users', uid, 'private', 'info');
        const existingPrivate = await getDoc(privateRef);
        if (!existingPrivate.exists()) {
          await setDoc(privateRef, {
            uid,
            email,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(privateRef, {
            email,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
      }
    }

    let isSuperAdmin =
      Boolean(user.emailVerified) && email.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
    if (!isSuperAdmin) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        isSuperAdmin = adminSnap.exists();
      } catch {
        isSuperAdmin = false;
      }
    }

    return { isSuperAdmin };
  }

  async listUserOrganizations(
    uid: string,
    isSuperAdmin: boolean
  ): Promise<Array<{ organization: Organization; role: UserRole }>> {
    if (isSuperAdmin) {
      const path = 'organizations';
      try {
        const q = query(collection(db, path), limit(50));
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            organization: {
              id: d.id,
              name: String(data.name),
              industry: String(data.industry),
              planName: data.planName,
              endpointLimit: Number(data.endpointLimit),
              trialStatus: data.trialStatus,
              trialDaysRemaining: Number(data.trialDaysRemaining),
              isDemo: Boolean(data.isDemo),
              ownerUid: String(data.ownerUid),
            },
            role: 'SST Super Admin' as UserRole,
          };
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }

    const linksPath = `users/${uid}/org_links`;
    try {
      const q = query(collection(db, linksPath), limit(25));
      const linksSnap = await getDocs(q);
      const results: Array<{ organization: Organization; role: UserRole }> = [];

      for (const linkDoc of linksSnap.docs) {
        const link = linkDoc.data();
        if (link.status !== 'Active') continue;
        const orgSnap = await getDoc(doc(db, 'organizations', linkDoc.id));
        if (orgSnap.exists()) {
          const data = orgSnap.data();
          results.push({
            organization: {
              id: orgSnap.id,
              name: String(data.name),
              industry: String(data.industry),
              planName: data.planName,
              endpointLimit: Number(data.endpointLimit),
              trialStatus: data.trialStatus,
              trialDaysRemaining: Number(data.trialDaysRemaining),
              isDemo: Boolean(data.isDemo),
              ownerUid: String(data.ownerUid),
            },
            role: link.role as UserRole,
          });
        }
      }
      return results;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, linksPath);
    }
  }

  async createOrganization(
    user: User,
    payload: { name: string; industry: string; isDemo: boolean }
  ): Promise<string> {
    const orgId = `org_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const uid = user.uid;
    const email = (user.email || 'user@example.com').slice(0, 254);
    const displayName = (user.displayName || email).slice(0, 120);
    const cleanName = payload.name.trim().slice(0, 140);
    const cleanIndustry = payload.industry.trim().slice(0, 100);

    try {
      const batch = writeBatch(db);
      const orgRef = doc(db, 'organizations', orgId);
      const memberRef = doc(db, 'organizations', orgId, 'members', uid);
      const linkRef = doc(db, 'users', uid, 'org_links', orgId);
      const logId = `log_${Date.now()}`;
      const auditRef = doc(db, 'organizations', orgId, 'audit_logs', logId);

      batch.set(orgRef, {
        id: orgId,
        name: cleanName,
        industry: cleanIndustry,
        planName: 'Professional',
        endpointLimit: 100,
        trialStatus: payload.isDemo ? 'Demo Preview' : 'Active Trial',
        trialDaysRemaining: 90,
        isDemo: payload.isDemo,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(memberRef, {
        uid,
        organization_id: orgId,
        email,
        displayName,
        role: 'Organization Admin',
        status: 'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(linkRef, {
        orgId,
        orgName: cleanName,
        role: 'Organization Admin',
        status: 'Active',
        createdAt: serverTimestamp(),
      });

      batch.set(auditRef, {
        id: logId,
        organization_id: orgId,
        actorUid: uid,
        actorEmail: email,
        actorRole: 'Organization Admin',
        action: 'organization.created',
        resourceType: 'organization',
        resourceId: orgId,
        details: `Created organization "${cleanName}" (${payload.isDemo ? 'Demo' : '90-Day Trial'}).`,
        occurredAt: serverTimestamp(),
      });

      await batch.commit();
      return orgId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `organizations/${orgId}`);
    }
  }

  async updateOrganizationProfile(
    orgId: string,
    actor: User,
    actorRole: UserRole,
    updates: { name: string; industry: string }
  ): Promise<void> {
    const path = `organizations/${orgId}`;
    try {
      await updateDoc(doc(db, 'organizations', orgId), {
        name: updates.name.trim().slice(0, 140),
        industry: updates.industry.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      });
      await this.appendAuditLog(orgId, actor, actorRole, {
        action: 'organization.updated',
        resourceType: 'organization',
        resourceId: orgId,
        details: `Updated organization name to "${updates.name.trim()}".`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  /**
   * Guarded explicit demo seed (<= 10 docs) for newly created Demo/Trial organizations.
   */
  async seedSampleRecordsForOrg(
    orgId: string,
    actor: User,
    actorRole: UserRole
  ): Promise<void> {
    const epPath = `organizations/${orgId}/endpoints`;
    try {
      const existing = await getDocs(query(collection(db, epPath), limit(1)));
      if (!existing.empty) {
        return;
      }

      const batch = writeBatch(db);
      for (const ep of DEMO_ENDPOINTS.slice(0, 3)) {
        const epId = `${ep.id}_${Date.now().toString(36)}`;
        batch.set(doc(db, epPath, epId), {
          ...ep,
          id: epId,
          organization_id: orgId,
          dataOrigin: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const ev of DEMO_SECURITY_EVENTS.slice(0, 3)) {
        const evId = `${ev.id}_${Date.now().toString(36)}`;
        batch.set(doc(db, `organizations/${orgId}/security_events`, evId), {
          ...ev,
          id: evId,
          organization_id: orgId,
          dataOrigin: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const inc of DEMO_INCIDENTS.slice(0, 2)) {
        const incId = `${inc.id}_${Date.now().toString(36)}`;
        const { comments: _ignoredComments, linkedEventIds: _ignoredLinks, ...rest } = inc;
        batch.set(doc(db, `organizations/${orgId}/incidents`, incId), {
          ...rest,
          id: incId,
          organization_id: orgId,
          status: 'Open',
          dataOrigin: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const logId = `log_seed_${Date.now()}`;
      batch.set(doc(db, `organizations/${orgId}/audit_logs`, logId), {
        id: logId,
        organization_id: orgId,
        actorUid: actor.uid,
        actorEmail: (actor.email || 'user@example.com').slice(0, 254),
        actorRole,
        action: 'demo_fixtures.seeded',
        resourceType: 'organization',
        resourceId: orgId,
        details: 'Loaded clearly labelled synthetic DEMO endpoints, events, and incidents.',
        occurredAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, epPath);
    }
  }

  async listEndpoints(orgId: string): Promise<Endpoint[]> {
    const path = `organizations/${orgId}/endpoints`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs.map((d) => d.data() as Endpoint);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async listSecurityEvents(orgId: string): Promise<SecurityEvent[]> {
    const path = `organizations/${orgId}/security_events`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs
        .map((d) => d.data() as SecurityEvent)
        .sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async toggleAcknowledgeEvent(
    orgId: string,
    eventId: string,
    currentAck: boolean,
    actor: User,
    actorRole: UserRole
  ): Promise<void> {
    const path = `organizations/${orgId}/security_events/${eventId}`;
    try {
      await updateDoc(doc(db, path), {
        acknowledged: !currentAck,
        updatedAt: serverTimestamp(),
      });
      await this.appendAuditLog(orgId, actor, actorRole, {
        action: !currentAck ? 'event.acknowledged' : 'event.unacknowledged',
        resourceType: 'security_event',
        resourceId: eventId,
        details: `Marked event ${eventId} as ${!currentAck ? 'acknowledged' : 'unacknowledged'}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async listIncidents(orgId: string): Promise<Incident[]> {
    const path = `organizations/${orgId}/incidents`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      const incidents: Incident[] = [];
      for (const d of snap.docs) {
        const data = d.data();
        const commentsSnap = await getDocs(
          query(collection(db, `${path}/${d.id}/comments`), orderBy('createdAt', 'asc'), limit(30))
        );
        const comments: IncidentComment[] = commentsSnap.docs.map((c) => {
          const cd = c.data();
          return {
            id: c.id,
            authorUid: String(cd.authorUid || ''),
            authorName: String(cd.authorName),
            authorRole: cd.authorRole as UserRole,
            createdAt: timestampToIso(cd.createdAt),
            body: String(cd.body),
          };
        });
        incidents.push({
          id: d.id,
          organization_id: String(data.organization_id),
          referenceCode: String(data.referenceCode),
          title: String(data.title),
          summary: String(data.summary),
          severity: data.severity as SeverityLevel,
          status: data.status as IncidentStatus,
          assigneeName: String(data.assigneeName),
          endpointHostname: String(data.endpointHostname),
          sourceVendor: String(data.sourceVendor),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
          linkedEventIds: [],
          recommendedAction: String(data.recommendedAction),
          comments,
          dataOrigin: data.dataOrigin,
        });
      }
      return incidents.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async createIncident(
    orgId: string,
    actor: User,
    actorRole: UserRole,
    payload: {
      title: string;
      summary: string;
      severity: SeverityLevel;
      endpointHostname: string;
      sourceVendor: string;
      assigneeName: string;
    }
  ): Promise<void> {
    const incidentId = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `organizations/${orgId}/incidents/${incidentId}`;
    const refCode = `INC-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    try {
      await setDoc(doc(db, path), {
        id: incidentId,
        organization_id: orgId,
        referenceCode: refCode,
        title: payload.title.trim().slice(0, 200),
        summary: payload.summary.trim().slice(0, 2500),
        severity: payload.severity,
        status: 'Open',
        assigneeName: (payload.assigneeName.trim() || 'Unassigned').slice(0, 120),
        endpointHostname: payload.endpointHostname.slice(0, 160),
        sourceVendor: payload.sourceVendor.slice(0, 100),
        recommendedAction:
          'Verify event indicators in the source security console and document analyst triage actions.',
        dataOrigin: 'REAL',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await this.appendAuditLog(orgId, actor, actorRole, {
        action: 'incident.created',
        resourceType: 'incident',
        resourceId: incidentId,
        details: `Created incident ${refCode}: ${payload.title.trim().slice(0, 80)}`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async updateIncidentStatus(
    orgId: string,
    incidentId: string,
    nextStatus: IncidentStatus,
    actor: User,
    actorRole: UserRole
  ): Promise<void> {
    const path = `organizations/${orgId}/incidents/${incidentId}`;
    try {
      await updateDoc(doc(db, path), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await this.appendAuditLog(orgId, actor, actorRole, {
        action: 'incident.status_changed',
        resourceType: 'incident',
        resourceId: incidentId,
        details: `Changed incident ${incidentId} status to ${nextStatus}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async addIncidentComment(
    orgId: string,
    incidentId: string,
    actor: User,
    actorRole: UserRole,
    body: string
  ): Promise<void> {
    const trimmed = body.trim().slice(0, 2000);
    if (!trimmed) return;
    const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `organizations/${orgId}/incidents/${incidentId}/comments/${commentId}`;
    try {
      await setDoc(doc(db, path), {
        id: commentId,
        authorUid: actor.uid,
        authorName: (actor.displayName || actor.email || 'Analyst').slice(0, 120),
        authorRole: actorRole,
        body: trimmed,
        createdAt: serverTimestamp(),
      });
      await this.appendAuditLog(orgId, actor, actorRole, {
        action: 'incident.comment_added',
        resourceType: 'incident',
        resourceId: incidentId,
        details: `Added investigation comment to incident ${incidentId}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async listMembers(orgId: string): Promise<OrgMember[]> {
    const path = `organizations/${orgId}/members`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid),
          organization_id: String(data.organization_id),
          email: String(data.email),
          displayName: String(data.displayName),
          role: data.role as UserRole,
          status: data.status as OrgMember['status'],
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async updateMemberRoleOrStatus(
    orgId: string,
    memberUid: string,
    updates: { role: UserRole; status: OrgMember['status']; displayName: string },
    actor: User,
    actorRole: UserRole
  ): Promise<void> {
    const memberPath = `organizations/${orgId}/members/${memberUid}`;
    try {
      await updateDoc(doc(db, memberPath), {
        displayName: updates.displayName.slice(0, 120),
        role: updates.role,
        status: updates.status,
        updatedAt: serverTimestamp(),
      });
      await this.appendAuditLog(orgId, actor, actorRole, {
        action: 'member.updated',
        resourceType: 'member',
        resourceId: memberUid,
        details: `Updated member ${memberUid} role=${updates.role}, status=${updates.status}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, memberPath);
    }
  }

  async listOrgInvitations(orgId: string): Promise<OrganizationInvitation[]> {
    const path = 'invitations';
    try {
      const q = query(collection(db, path), where('organization_id', '==', orgId), limit(30));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          organization_id: String(data.organization_id),
          orgName: String(data.orgName),
          email: String(data.email),
          role: data.role,
          status: data.status,
          invitedByUid: String(data.invitedByUid),
          createdAt: timestampToIso(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async createInvitation(
    org: Organization,
    actor: User,
    actorRole: UserRole,
    payload: { email: string; role: Exclude<UserRole, 'SST Super Admin'> }
  ): Promise<void> {
    const inviteId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `invitations/${inviteId}`;
    const targetEmail = payload.email.trim().toLowerCase().slice(0, 254);
    try {
      await setDoc(doc(db, path), {
        id: inviteId,
        organization_id: org.id,
        orgName: org.name.slice(0, 140),
        email: targetEmail,
        role: payload.role,
        status: 'Pending',
        invitedByUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await this.appendAuditLog(org.id, actor, actorRole, {
        action: 'member.invited',
        resourceType: 'invitation',
        resourceId: inviteId,
        details: `Invited ${targetEmail} with role ${payload.role}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async listMyPendingInvitations(email: string): Promise<OrganizationInvitation[]> {
    if (!email) return [];
    const path = 'invitations';
    try {
      const q = query(
        collection(db, path),
        where('email', '==', email.toLowerCase()),
        limit(20)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            organization_id: String(data.organization_id),
            orgName: String(data.orgName),
            email: String(data.email),
            role: data.role,
            status: data.status,
            invitedByUid: String(data.invitedByUid),
            createdAt: timestampToIso(data.createdAt),
          };
        })
        .filter((inv) => inv.status === 'Pending');
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async acceptInvitation(invitation: OrganizationInvitation, user: User): Promise<void> {
    const uid = user.uid;
    const email = (user.email || invitation.email).toLowerCase().slice(0, 254);
    const displayName = (user.displayName || email).slice(0, 120);
    const path = `invitations/${invitation.id}`;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'organizations', invitation.organization_id, 'members', uid), {
        uid,
        organization_id: invitation.organization_id,
        email,
        displayName,
        role: invitation.role,
        status: 'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'org_links', invitation.organization_id), {
        orgId: invitation.organization_id,
        orgName: invitation.orgName,
        role: invitation.role,
        status: 'Active',
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, path), {
        status: 'Accepted',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async listAuditLogs(orgId: string): Promise<AuditLogEntry[]> {
    const path = `organizations/${orgId}/audit_logs`;
    try {
      const q = query(collection(db, path), orderBy('occurredAt', 'desc'), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          organization_id: String(data.organization_id),
          actorUid: String(data.actorUid),
          actorEmail: String(data.actorEmail),
          actorRole: data.actorRole as UserRole,
          action: String(data.action),
          resourceType: String(data.resourceType),
          resourceId: String(data.resourceId),
          details: String(data.details),
          occurredAt: timestampToIso(data.occurredAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async listVulnerabilities(orgId: string): Promise<VulnerabilityRecord[]> {
    const path = `organizations/${orgId}/vulnerabilities`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      if (snap.empty) {
        return DEMO_VULNERABILITIES.map((v) => ({ ...v, organization_id: orgId }));
      }
      return snap.docs.map((d) => d.data() as VulnerabilityRecord);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  buildDashboardSnapshot(
    organization: Organization,
    endpoints: Endpoint[],
    events: SecurityEvent[],
    incidents: Incident[]
  ): DashboardSnapshot {
    const healthyEndpoints = endpoints.filter((ep) => ep.agentStatus === 'Healthy').length;
    const degradedEndpoints = endpoints.filter((ep) => ep.agentStatus === 'Degraded').length;
    const offlineEndpoints = endpoints.filter((ep) => ep.agentStatus === 'Offline').length;
    const openIncidents = incidents.filter(
      (inc) => inc.status !== 'Resolved' && inc.status !== 'Closed'
    ).length;
    const criticalEvents24h = events.filter(
      (ev) => ev.severity === 'Critical' || ev.severity === 'High'
    ).length;
    const dlpAlerts24h = events.filter((ev) => ev.event_type.startsWith('DLP')).length;

    const computedRisk = Math.min(
      100,
      openIncidents * 14 + criticalEvents24h * 8 + (degradedEndpoints + offlineEndpoints) * 9
    );

    return {
      organization,
      totalEndpoints: endpoints.length,
      healthyEndpoints,
      degradedEndpoints,
      offlineEndpoints,
      openIncidents,
      criticalEvents24h,
      dlpAlerts24h,
      demoRiskScore: endpoints.length === 0 ? 0 : computedRisk,
      riskFactors: DEMO_RISK_FACTORS,
      eventTrends: DEMO_EVENT_TRENDS,
      dataOrigin: organization.isDemo ? 'DEMO' : 'REAL',
    };
  }

  private async appendAuditLog(
    orgId: string,
    actor: User,
    actorRole: UserRole,
    entry: {
      action: string;
      resourceType: string;
      resourceId: string;
      details: string;
    }
  ): Promise<void> {
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `organizations/${orgId}/audit_logs/${logId}`;
    await setDoc(doc(db, path), {
      id: logId,
      organization_id: orgId,
      actorUid: actor.uid,
      actorEmail: (actor.email || 'user@example.com').slice(0, 254),
      actorRole,
      action: entry.action.slice(0, 120),
      resourceType: entry.resourceType.slice(0, 80),
      resourceId: entry.resourceId.slice(0, 128),
      details: entry.details.slice(0, 500),
      occurredAt: serverTimestamp(),
    });
  }
}

export const firestoreService = new FirestoreCyberShieldService();
