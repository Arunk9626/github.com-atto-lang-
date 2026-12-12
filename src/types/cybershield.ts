export type UserRole =
  | 'SST Super Admin'
  | 'Organization Admin'
  | 'Security Analyst'
  | 'Read-only Auditor'
  | 'Support Agent';

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type DataOrigin = 'DEMO' | 'ESTIMATED' | 'REAL';

export type AgentStatus = 'Healthy' | 'Degraded' | 'Offline';

export type ProtectionStatus = 'Protected' | 'Attention Required' | 'At Risk';

export type IncidentStatus = 'Open' | 'Investigating' | 'Escalated' | 'Resolved' | 'Closed';

export type IntegrationState = 'Not configured' | 'Connected' | 'Syncing' | 'Failed';

export type NavSection =
  | 'dashboard'
  | 'endpoints'
  | 'events'
  | 'incidents'
  | 'vulnerabilities'
  | 'organization'
  | 'users'
  | 'integrations'
  | 'compliance'
  | 'billing'
  | 'install-guide';

export interface Organization {
  id: string;
  name: string;
  industry: string;
  planName: 'Starter' | 'Professional' | 'Business' | 'Enterprise';
  endpointLimit: number;
  trialStatus: 'Demo Preview' | 'Active Trial' | 'Subscribed';
  trialDaysRemaining: number;
  isDemo: boolean;
  ownerUid?: string;
}

export interface OrgMember {
  uid: string;
  organization_id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'Active' | 'Invited' | 'Suspended';
  createdAt?: string;
  updatedAt?: string;
}

export interface OrganizationInvitation {
  id: string;
  organization_id: string;
  orgName: string;
  email: string;
  role: Exclude<UserRole, 'SST Super Admin'>;
  status: 'Pending' | 'Accepted' | 'Revoked';
  invitedByUid: string;
  createdAt?: string;
}

export interface AuditLogEntry {
  id: string;
  organization_id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  occurredAt: string;
}

export interface Endpoint {
  id: string;
  organization_id: string;
  hostname: string;
  os: string;
  osVersion: string;
  ipAddress: string;
  ownerName: string;
  ownerEmail: string;
  department: string;
  location: string;
  agentStatus: AgentStatus;
  protectionStatus: ProtectionStatus;
  primaryVendor: string;
  lastSeenAt: string;
  lastDefinitionUpdateAt: string;
  riskScore: number;
  openVulnerabilities: number;
  installedSoftwareCount: number;
  dataOrigin: DataOrigin;
}

export interface SecurityEvent {
  id: string;
  organization_id: string;
  source_vendor: string;
  source_event_id: string;
  event_type: 'EDR/XDR' | 'DLP - USB' | 'DLP - Cloud' | 'DLP - Email' | 'Vulnerability' | 'Policy';
  severity: SeverityLevel;
  title: string;
  description: string;
  endpoint_id: string;
  endpointHostname: string;
  occurred_at: string;
  acknowledged: boolean;
  correlatedIncidentId?: string;
  dataOrigin: DataOrigin;
}

export interface IncidentComment {
  id: string;
  authorUid?: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
  body: string;
}

export interface Incident {
  id: string;
  organization_id: string;
  referenceCode: string;
  title: string;
  summary: string;
  severity: SeverityLevel;
  status: IncidentStatus;
  assigneeName: string;
  endpointHostname: string;
  sourceVendor: string;
  createdAt: string;
  updatedAt: string;
  linkedEventIds: string[];
  recommendedAction: string;
  comments: IncidentComment[];
  dataOrigin: DataOrigin;
}

export interface VulnerabilityRecord {
  id: string;
  organization_id: string;
  cveId: string;
  packageOrProduct: string;
  severity: SeverityLevel;
  cvssScore: number;
  exploitObserved: boolean;
  affectedEndpointsCount: number;
  remediationOwner: string;
  status: 'Open' | 'In Remediation' | 'Mitigated';
  detectedAt: string;
  dataOrigin: DataOrigin;
}

export interface IntegrationConnector {
  id: string;
  vendorName: string;
  category: 'EDR / XDR' | 'DLP' | 'SIEM' | 'Policy Engine';
  state: IntegrationState;
  lastSuccessfulSync: string | null;
  phaseTarget: string;
  notes: string;
}

export interface RiskFactor {
  id: string;
  label: string;
  weightPercent: number;
  contributionPoints: number;
  evidenceSummary: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'Security' | 'Trial' | 'System';
  read: boolean;
}

export interface EventTrendPoint {
  dateLabel: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface DashboardSnapshot {
  organization: Organization;
  totalEndpoints: number;
  healthyEndpoints: number;
  degradedEndpoints: number;
  offlineEndpoints: number;
  openIncidents: number;
  criticalEvents24h: number;
  dlpAlerts24h: number;
  demoRiskScore: number;
  riskFactors: RiskFactor[];
  eventTrends: EventTrendPoint[];
  dataOrigin: DataOrigin;
}
