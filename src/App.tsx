import { onAuthStateChanged, type User } from 'firebase/auth';
import { Building2, MailPlus, Shield } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ErrorStatePanel, TableLoadingSkeleton } from './components/common/StateViews';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/views/DashboardView';
import { EndpointsView } from './components/views/EndpointsView';
import { EventsView } from './components/views/EventsView';
import { IncidentsView } from './components/views/IncidentsView';
import {
  OrganizationView,
  UsersRolesView,
} from './components/views/OrganizationAndUsersViews';
import {
  BillingTrialView,
  ComplianceView,
  InstallGuideView,
  IntegrationsView,
  VulnerabilitiesRiskView,
} from './components/views/RoadmapPreviewViews';
import { DEMO_NOTIFICATIONS } from './data/demoFixtures';
import {
  auth,
  authFetch,
  logOut,
  signInWithGoogle,
  testFirestoreConnection,
} from './lib/firebase';
import { cyberShieldService } from './services/dataService';
import { firestoreService } from './services/firestoreService';
import type {
  AuditLogEntry,
  DashboardSnapshot,
  Endpoint,
  Incident,
  IncidentStatus,
  IntegrationConnector,
  NavSection,
  NotificationItem,
  Organization,
  OrganizationInvitation,
  OrgMember,
  SecurityEvent,
  SeverityLevel,
  UserRole,
  VulnerabilityRecord,
} from './types/cybershield';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [orgRoleMap, setOrgRoleMap] = useState<Record<string, UserRole>>({});
  const [activeOrgId, setActiveOrgId] = useState<string>('org-demo-001');
  const [demoRole, setDemoRole] = useState<UserRole>('Organization Admin');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEMO_NOTIFICATIONS);

  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConnector[]>([]);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [myPendingInvitations, setMyPendingInvitations] = useState<OrganizationInvitation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Onboarding form state when signed in with zero organizations
  const [onboardingOrgName, setOnboardingOrgName] = useState('');
  const [onboardingIndustry, setOnboardingIndustry] = useState('Technology & SaaS');
  const [onboardingSeedDemo, setOnboardingSeedDemo] = useState(true);
  const [onboardingSubmitting, setOnboardingSubmitting] = useState(false);

  const isAuthenticated = Boolean(currentUser);
  const activeRole: UserRole = isAuthenticated
    ? isSuperAdmin
      ? 'SST Super Admin'
      : orgRoleMap[activeOrgId] ?? 'Read-only Auditor'
    : demoRole;

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const { isSuperAdmin: superFlag } = await firestoreService.syncAuthenticatedUser(user);
          setIsSuperAdmin(superFlag);
          // Verify token cryptographically with Node.js Express backend
          try {
            const resp = await authFetch('/api/v1/session/me');
            if (resp.ok) {
              const sessionInfo = (await resp.json()) as { isBootstrappedSuperAdmin?: boolean };
              if (sessionInfo.isBootstrappedSuperAdmin) {
                setIsSuperAdmin(true);
              }
            }
          } catch {
            // Backend session probe failure is non-blocking if Firebase Auth is valid
          }
        } catch (err) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to synchronize user profile.'
          );
        }
      } else {
        setIsSuperAdmin(false);
        setMembers([]);
        setInvitations([]);
        setMyPendingInvitations([]);
        setAuditLogs([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadLiveWorkspace = useCallback(
    async (user: User, superFlag: boolean, preferredOrgId?: string) => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const [orgEntries, pendingInvites, ints] = await Promise.all([
          firestoreService.listUserOrganizations(user.uid, superFlag),
          firestoreService.listMyPendingInvitations(user.email || ''),
          cyberShieldService.listIntegrations(),
        ]);

        const orgList = orgEntries.map((item) => item.organization);
        const roleLookup: Record<string, UserRole> = {};
        for (const item of orgEntries) {
          roleLookup[item.organization.id] = item.role;
        }

        setOrganizations(orgList);
        setOrgRoleMap(roleLookup);
        setMyPendingInvitations(pendingInvites);
        setIntegrations(ints);

        if (orgList.length === 0) {
          setSnapshot(null);
          setEndpoints([]);
          setEvents([]);
          setIncidents([]);
          setVulnerabilities([]);
          setMembers([]);
          setInvitations([]);
          setAuditLogs([]);
          return;
        }

        const chosenOrg =
          orgList.find((o) => o.id === preferredOrgId) ??
          orgList.find((o) => o.id === activeOrgId) ??
          orgList[0];
        setActiveOrgId(chosenOrg.id);

        const actorRole = superFlag
          ? 'SST Super Admin'
          : roleLookup[chosenOrg.id] ?? 'Read-only Auditor';
        const canSeeInvites =
          actorRole === 'Organization Admin' || actorRole === 'SST Super Admin';

        const [eps, evs, incs, vulns, mems, logs, orgInvs] = await Promise.all([
          firestoreService.listEndpoints(chosenOrg.id),
          firestoreService.listSecurityEvents(chosenOrg.id),
          firestoreService.listIncidents(chosenOrg.id),
          firestoreService.listVulnerabilities(chosenOrg.id),
          firestoreService.listMembers(chosenOrg.id),
          firestoreService.listAuditLogs(chosenOrg.id),
          canSeeInvites ? firestoreService.listOrgInvitations(chosenOrg.id) : Promise.resolve([]),
        ]);

        setEndpoints(eps);
        setEvents(evs);
        setIncidents(incs);
        setVulnerabilities(vulns);
        setMembers(mems);
        setAuditLogs(logs);
        setInvitations(orgInvs);
        setSnapshot(firestoreService.buildDashboardSnapshot(chosenOrg, eps, evs, incs));
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load tenant workspace data.'
        );
      } finally {
        setLoading(false);
      }
    },
    [activeOrgId]
  );

  const loadDemoWorkspace = useCallback(async (orgId: string) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [orgs, dash, eps, evs, incs, vulns, ints] = await Promise.all([
        cyberShieldService.listOrganizations(),
        cyberShieldService.getDashboardSnapshot(orgId),
        cyberShieldService.listEndpoints(orgId),
        cyberShieldService.listSecurityEvents(orgId),
        cyberShieldService.listIncidents(orgId),
        cyberShieldService.listVulnerabilities(orgId),
        cyberShieldService.listIntegrations(),
      ]);
      setOrganizations(orgs);
      setSnapshot(dash);
      setEndpoints(eps);
      setEvents(evs);
      setIncidents(incs);
      setVulnerabilities(vulns);
      setIntegrations(ints);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unexpected failure loading demo data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (currentUser) {
      void loadLiveWorkspace(currentUser, isSuperAdmin);
    } else {
      const demoId = activeOrgId.startsWith('org-demo-') ? activeOrgId : 'org-demo-001';
      if (demoId !== activeOrgId) setActiveOrgId(demoId);
      void loadDemoWorkspace(demoId);
    }
  }, [authReady, currentUser, isSuperAdmin, activeOrgId, loadLiveWorkspace, loadDemoWorkspace]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setActiveOrgId('org-demo-001');
  };

  const handleToggleAcknowledge = async (eventId: string) => {
    if (currentUser) {
      const target = events.find((e) => e.id === eventId);
      if (!target) return;
      await firestoreService.toggleAcknowledgeEvent(
        activeOrgId,
        eventId,
        target.acknowledged,
        currentUser,
        activeRole
      );
      await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
      return;
    }
    const updated = await cyberShieldService.toggleAcknowledgeEvent(activeOrgId, eventId);
    setEvents(updated);
  };

  const handleUpdateIncidentStatus = async (incidentId: string, nextStatus: IncidentStatus) => {
    if (currentUser) {
      await firestoreService.updateIncidentStatus(
        activeOrgId,
        incidentId,
        nextStatus,
        currentUser,
        activeRole
      );
      await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
      return;
    }
    const updated = await cyberShieldService.updateIncidentStatus(
      activeOrgId,
      incidentId,
      nextStatus
    );
    setIncidents(updated);
    setSnapshot(await cyberShieldService.getDashboardSnapshot(activeOrgId));
  };

  const handleAddIncidentComment = async (incidentId: string, body: string) => {
    if (currentUser) {
      await firestoreService.addIncidentComment(
        activeOrgId,
        incidentId,
        currentUser,
        activeRole,
        body
      );
      await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
      return;
    }
    const actorName =
      activeRole === 'Organization Admin'
        ? 'Vikram Kulkarni'
        : activeRole === 'Security Analyst'
          ? 'Meera Iyer'
          : activeRole;
    const updated = await cyberShieldService.addIncidentComment(
      activeOrgId,
      incidentId,
      actorName,
      activeRole,
      body
    );
    setIncidents(updated);
  };

  const handleCreateIncident = async (payload: {
    title: string;
    summary: string;
    severity: SeverityLevel;
    endpointHostname: string;
    sourceVendor: string;
    assigneeName: string;
  }) => {
    if (currentUser) {
      await firestoreService.createIncident(activeOrgId, currentUser, activeRole, payload);
      await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
      return;
    }
    const updated = await cyberShieldService.createDemoIncident(activeOrgId, payload);
    setIncidents(updated);
    setSnapshot(await cyberShieldService.getDashboardSnapshot(activeOrgId));
  };

  const handleCreateOrganization = async (payload: {
    name: string;
    industry: string;
    isDemo: boolean;
    seedDemo?: boolean;
  }) => {
    if (!currentUser) return;
    const newOrgId = await firestoreService.createOrganization(currentUser, {
      name: payload.name,
      industry: payload.industry,
      isDemo: payload.isDemo,
    });
    if (payload.seedDemo) {
      await firestoreService.seedSampleRecordsForOrg(newOrgId, currentUser, 'Organization Admin');
    }
    await loadLiveWorkspace(currentUser, isSuperAdmin, newOrgId);
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !onboardingOrgName.trim()) return;
    setOnboardingSubmitting(true);
    try {
      await handleCreateOrganization({
        name: onboardingOrgName,
        industry: onboardingIndustry,
        isDemo: onboardingSeedDemo,
        seedDemo: onboardingSeedDemo,
      });
      setOnboardingOrgName('');
    } finally {
      setOnboardingSubmitting(false);
    }
  };

  const handleAcceptInvitation = async (inv: OrganizationInvitation) => {
    if (!currentUser) return;
    await firestoreService.acceptInvitation(inv, currentUser);
    await loadLiveWorkspace(currentUser, isSuperAdmin, inv.organization_id);
  };

  if (!authReady || (organizations.length === 0 && loading)) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 max-w-6xl mx-auto">
        <TableLoadingSkeleton rows={6} />
      </div>
    );
  }

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      organizations={organizations}
      activeOrgId={activeOrgId}
      onChangeOrg={(orgId) => setActiveOrgId(orgId)}
      activeRole={activeRole}
      onChangeRole={setDemoRole}
      isAuthenticated={isAuthenticated}
      userEmail={currentUser?.email ?? null}
      onSignIn={() => void handleSignIn()}
      onSignOut={() => void handleSignOut()}
      globalSearch={globalSearch}
      onChangeGlobalSearch={setGlobalSearch}
      notifications={notifications}
      onMarkAllRead={() =>
        setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
      }
      onResetDemoData={() => {
        cyberShieldService.resetDemoState();
        setNotifications(DEMO_NOTIFICATIONS);
        void loadDemoWorkspace(activeOrgId);
      }}
    >
      {errorMessage ? (
        <ErrorStatePanel
          message={errorMessage}
          onRetry={() =>
            currentUser
              ? void loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId)
              : void loadDemoWorkspace(activeOrgId)
          }
        />
      ) : loading ? (
        <TableLoadingSkeleton rows={6} />
      ) : isAuthenticated && organizations.length === 0 ? (
        <div className="max-w-2xl mx-auto space-y-6 py-4">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <h1 className="text-lg font-semibold text-slate-900">
                Welcome to Atto-Lang CyberShield AI
              </h1>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your Google account ({currentUser?.email}) is verified. Provision your first isolated tenant organization below or accept a pending invitation.
            </p>
          </div>

          {myPendingInvitations.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-950">
                <MailPlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Pending Organization Invitations</span>
              </div>
              {myPendingInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-4 text-xs pt-2 border-t border-blue-200"
                >
                  <span>
                    <strong>{inv.orgName}</strong> · Role: {inv.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleAcceptInvitation(inv)}
                    className="px-3.5 py-1.5 bg-blue-700 text-white rounded-md font-medium hover:bg-blue-800"
                  >
                    Join Organization
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleOnboardingSubmit}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Building2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>Create Your First Organization</span>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={onboardingOrgName}
                  onChange={(e) => setOnboardingOrgName(e.target.value)}
                  placeholder="e.g., Acme Security Operations"
                  className="w-full h-9 px-3 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Industry</label>
                <input
                  type="text"
                  required
                  value={onboardingIndustry}
                  onChange={(e) => setOnboardingIndustry(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-md"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={onboardingSeedDemo}
                  onChange={(e) => setOnboardingSeedDemo(e.target.checked)}
                />
                <span>Populate clearly labelled sample DEMO endpoints and alerts</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={onboardingSubmitting || !onboardingOrgName.trim()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
            >
              {onboardingSubmitting ? 'Creating Organization...' : 'Provision Organization'}
            </button>
          </form>
        </div>
      ) : !snapshot ? (
        <TableLoadingSkeleton rows={6} />
      ) : (
        <>
          {activeSection === 'dashboard' && (
            <DashboardView
              snapshot={snapshot}
              endpoints={endpoints}
              events={events}
              incidents={incidents}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'endpoints' && (
            <EndpointsView
              endpoints={endpoints}
              events={events}
              globalSearch={globalSearch}
            />
          )}
          {activeSection === 'events' && (
            <EventsView
              events={events}
              globalSearch={globalSearch}
              activeRole={activeRole}
              onToggleAcknowledge={(id) => void handleToggleAcknowledge(id)}
            />
          )}
          {activeSection === 'incidents' && (
            <IncidentsView
              incidents={incidents}
              endpoints={endpoints}
              activeRole={activeRole}
              globalSearch={globalSearch}
              onUpdateStatus={(id, status) => void handleUpdateIncidentStatus(id, status)}
              onAddComment={(id, body) => void handleAddIncidentComment(id, body)}
              onCreateIncident={(payload) => void handleCreateIncident(payload)}
            />
          )}
          {activeSection === 'organization' && (
            <OrganizationView
              organization={snapshot.organization}
              isAuthenticated={isAuthenticated}
              activeRole={activeRole}
              endpointCount={endpoints.length}
              onUpdateProfile={async (updates) => {
                if (!currentUser) return;
                await firestoreService.updateOrganizationProfile(
                  activeOrgId,
                  currentUser,
                  activeRole,
                  updates
                );
                await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
              }}
              onCreateOrganization={handleCreateOrganization}
              onSeedDemoRecords={async () => {
                if (!currentUser) return;
                await firestoreService.seedSampleRecordsForOrg(
                  activeOrgId,
                  currentUser,
                  activeRole
                );
                await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
              }}
            />
          )}
          {activeSection === 'users' && (
            <UsersRolesView
              organization={snapshot.organization}
              members={members}
              invitations={invitations}
              myPendingInvitations={myPendingInvitations}
              activeRole={activeRole}
              isAuthenticated={isAuthenticated}
              onInviteMember={async (payload) => {
                if (!currentUser) return;
                await firestoreService.createInvitation(
                  snapshot.organization,
                  currentUser,
                  activeRole,
                  payload
                );
                await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
              }}
              onUpdateMember={async (memberUid, updates) => {
                if (!currentUser) return;
                await firestoreService.updateMemberRoleOrStatus(
                  activeOrgId,
                  memberUid,
                  updates,
                  currentUser,
                  activeRole
                );
                await loadLiveWorkspace(currentUser, isSuperAdmin, activeOrgId);
              }}
              onAcceptInvitation={handleAcceptInvitation}
            />
          )}
          {activeSection === 'vulnerabilities' && (
            <VulnerabilitiesRiskView
              vulnerabilities={vulnerabilities}
              riskScore={snapshot.demoRiskScore}
              riskFactors={snapshot.riskFactors}
            />
          )}
          {activeSection === 'integrations' && (
            <IntegrationsView integrations={integrations} />
          )}
          {activeSection === 'compliance' && (
            <ComplianceView
              organization={snapshot.organization}
              auditLogs={auditLogs}
              isAuthenticated={isAuthenticated}
            />
          )}
          {activeSection === 'billing' && (
            <BillingTrialView organization={snapshot.organization} />
          )}
          {activeSection === 'install-guide' && <InstallGuideView />}
        </>
      )}
    </AppShell>
  );
}
