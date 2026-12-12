import {
  DEMO_ENDPOINTS,
  DEMO_EVENT_TRENDS,
  DEMO_INCIDENTS,
  DEMO_INTEGRATIONS,
  DEMO_ORGANIZATIONS,
  DEMO_RISK_FACTORS,
  DEMO_SECURITY_EVENTS,
  DEMO_VULNERABILITIES,
} from '../data/demoFixtures';
import type {
  DashboardSnapshot,
  Endpoint,
  Incident,
  IncidentStatus,
  IntegrationConnector,
  Organization,
  SecurityEvent,
  UserRole,
  VulnerabilityRecord,
} from '../types/cybershield';

/**
 * Data access abstraction for Atto-Lang CyberShield AI.
 * Phase 1 uses deterministic synthetic demo fixtures in memory so Phase 2+
 * can swap these async methods to authenticated /api/v1/* REST calls without
 * rewriting UI components.
 */
class CyberShieldDataService {
  private endpoints: Endpoint[] = structuredClone(DEMO_ENDPOINTS);
  private events: SecurityEvent[] = structuredClone(DEMO_SECURITY_EVENTS);
  private incidents: Incident[] = structuredClone(DEMO_INCIDENTS);
  private vulnerabilities: VulnerabilityRecord[] = structuredClone(DEMO_VULNERABILITIES);
  private integrations: IntegrationConnector[] = structuredClone(DEMO_INTEGRATIONS);

  async listOrganizations(): Promise<Organization[]> {
    return DEMO_ORGANIZATIONS;
  }

  async getDashboardSnapshot(organizationId: string): Promise<DashboardSnapshot> {
    const org =
      DEMO_ORGANIZATIONS.find((item) => item.id === organizationId) ?? DEMO_ORGANIZATIONS[0];
    const orgEndpoints = this.endpoints.filter((ep) => ep.organization_id === org.id);
    const orgEvents = this.events.filter((ev) => ev.organization_id === org.id);
    const orgIncidents = this.incidents.filter((inc) => inc.organization_id === org.id);

    const healthyEndpoints = orgEndpoints.filter((ep) => ep.agentStatus === 'Healthy').length;
    const degradedEndpoints = orgEndpoints.filter((ep) => ep.agentStatus === 'Degraded').length;
    const offlineEndpoints = orgEndpoints.filter((ep) => ep.agentStatus === 'Offline').length;
    const openIncidents = orgIncidents.filter(
      (inc) => inc.status !== 'Resolved' && inc.status !== 'Closed'
    ).length;
    const criticalEvents24h = orgEvents.filter(
      (ev) => ev.severity === 'Critical' || ev.severity === 'High'
    ).length;
    const dlpAlerts24h = orgEvents.filter((ev) => ev.event_type.startsWith('DLP')).length;

    const demoRiskScore = DEMO_RISK_FACTORS.reduce(
      (sum, factor) => sum + factor.contributionPoints,
      0
    );

    return {
      organization: org,
      totalEndpoints: orgEndpoints.length,
      healthyEndpoints,
      degradedEndpoints,
      offlineEndpoints,
      openIncidents,
      criticalEvents24h,
      dlpAlerts24h,
      demoRiskScore: org.id === 'org-demo-001' ? demoRiskScore : 34,
      riskFactors: DEMO_RISK_FACTORS,
      eventTrends: DEMO_EVENT_TRENDS,
      dataOrigin: 'DEMO',
    };
  }

  async listEndpoints(organizationId: string): Promise<Endpoint[]> {
    return this.endpoints.filter((ep) => ep.organization_id === organizationId);
  }

  async listSecurityEvents(organizationId: string): Promise<SecurityEvent[]> {
    return this.events
      .filter((ev) => ev.organization_id === organizationId)
      .sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime());
  }

  async toggleAcknowledgeEvent(organizationId: string, eventId: string): Promise<SecurityEvent[]> {
    this.events = this.events.map((ev) =>
      ev.id === eventId && ev.organization_id === organizationId
        ? { ...ev, acknowledged: !ev.acknowledged }
        : ev
    );
    return this.listSecurityEvents(organizationId);
  }

  async listIncidents(organizationId: string): Promise<Incident[]> {
    return this.incidents
      .filter((inc) => inc.organization_id === organizationId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async updateIncidentStatus(
    organizationId: string,
    incidentId: string,
    nextStatus: IncidentStatus
  ): Promise<Incident[]> {
    const now = new Date().toISOString();
    this.incidents = this.incidents.map((inc) =>
      inc.id === incidentId && inc.organization_id === organizationId
        ? { ...inc, status: nextStatus, updatedAt: now }
        : inc
    );
    return this.listIncidents(organizationId);
  }

  async addIncidentComment(
    organizationId: string,
    incidentId: string,
    authorName: string,
    authorRole: UserRole,
    body: string
  ): Promise<Incident[]> {
    const trimmed = body.trim();
    if (!trimmed) {
      return this.listIncidents(organizationId);
    }
    const now = new Date().toISOString();
    this.incidents = this.incidents.map((inc) =>
      inc.id === incidentId && inc.organization_id === organizationId
        ? {
            ...inc,
            updatedAt: now,
            comments: [
              ...inc.comments,
              {
                id: `cmt-${Date.now()}`,
                authorName,
                authorRole,
                createdAt: now,
                body: trimmed,
              },
            ],
          }
        : inc
    );
    return this.listIncidents(organizationId);
  }

  async createDemoIncident(
    organizationId: string,
    payload: {
      title: string;
      summary: string;
      severity: Incident['severity'];
      endpointHostname: string;
      sourceVendor: string;
      assigneeName: string;
    }
  ): Promise<Incident[]> {
    const now = new Date().toISOString();
    const nextNum = 143 + this.incidents.length;
    const newIncident: Incident = {
      id: `inc-${Date.now()}`,
      organization_id: organizationId,
      referenceCode: `INC-2026-0${nextNum}`,
      title: payload.title.trim(),
      summary: payload.summary.trim(),
      severity: payload.severity,
      status: 'Open',
      assigneeName: payload.assigneeName.trim() || 'Unassigned',
      endpointHostname: payload.endpointHostname,
      sourceVendor: payload.sourceVendor,
      createdAt: now,
      updatedAt: now,
      linkedEventIds: [],
      recommendedAction:
        'Validate event evidence in the source security console and document analyst triage steps.',
      comments: [],
      dataOrigin: 'DEMO',
    };
    this.incidents = [newIncident, ...this.incidents];
    return this.listIncidents(organizationId);
  }

  async listVulnerabilities(organizationId: string): Promise<VulnerabilityRecord[]> {
    return this.vulnerabilities.filter((v) => v.organization_id === organizationId);
  }

  async listIntegrations(): Promise<IntegrationConnector[]> {
    return this.integrations;
  }

  resetDemoState(): void {
    this.endpoints = structuredClone(DEMO_ENDPOINTS);
    this.events = structuredClone(DEMO_SECURITY_EVENTS);
    this.incidents = structuredClone(DEMO_INCIDENTS);
    this.vulnerabilities = structuredClone(DEMO_VULNERABILITIES);
    this.integrations = structuredClone(DEMO_INTEGRATIONS);
  }
}

export const cyberShieldService = new CyberShieldDataService();
