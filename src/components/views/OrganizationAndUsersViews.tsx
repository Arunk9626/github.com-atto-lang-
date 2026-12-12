import React, { useState } from 'react';
import { Building2, Database, MailPlus, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import type {
  AuditLogEntry,
  Organization,
  OrganizationInvitation,
  OrgMember,
  UserRole,
} from '../../types/cybershield';
import { formatUtcTimestamp } from '../../utils/exportCsv';

interface OrganizationViewProps {
  organization: Organization;
  isAuthenticated: boolean;
  activeRole: UserRole;
  endpointCount: number;
  onUpdateProfile: (updates: { name: string; industry: string }) => Promise<void>;
  onCreateOrganization: (payload: {
    name: string;
    industry: string;
    isDemo: boolean;
  }) => Promise<void>;
  onSeedDemoRecords: () => Promise<void>;
}

export function OrganizationView({
  organization,
  isAuthenticated,
  activeRole,
  endpointCount,
  onUpdateProfile,
  onCreateOrganization,
  onSeedDemoRecords,
}: OrganizationViewProps) {
  const [name, setName] = useState(organization.name);
  const [industry, setIndustry] = useState(organization.industry);
  const [saving, setSaving] = useState(false);

  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgIndustry, setNewOrgIndustry] = useState('Technology & SaaS');
  const [newOrgDemo, setNewOrgDemo] = useState(false);
  const [creating, setCreating] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const canEdit =
    isAuthenticated &&
    (activeRole === 'Organization Admin' || activeRole === 'SST Super Admin');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !name.trim() || !industry.trim()) return;
    setSaving(true);
    try {
      await onUpdateProfile({ name, industry });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !newOrgName.trim()) return;
    setCreating(true);
    try {
      await onCreateOrganization({
        name: newOrgName,
        industry: newOrgIndustry,
        isDemo: newOrgDemo,
      });
      setNewOrgName('');
    } finally {
      setCreating(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedDemoRecords();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Organization Management
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Tenant profile, isolation boundary, and multi-organization provisioning
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
            <Building2 className="h-4.5 w-4.5 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">Active Tenant Profile</h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Organization ID</label>
              <div className="font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                {organization.id}
              </div>
            </div>

            <div>
              <label htmlFor="org-name-input" className="block font-medium text-slate-700 mb-1">
                Company / Institution Name
              </label>
              <input
                id="org-name-input"
                type="text"
                disabled={!canEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="org-industry-input"
                className="block font-medium text-slate-700 mb-1"
              >
                Industry Sector
              </label>
              <input
                id="org-industry-input"
                type="text"
                disabled={!canEdit}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full h-9 px-3 border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <div className="text-slate-500">Current Plan</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {organization.planName} · {organization.endpointLimit} endpoints
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <div className="text-slate-500">Trial Status</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {organization.trialStatus} ({organization.trialDaysRemaining}d)
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            {isAuthenticated && endpointCount === 0 && (
              <button
                type="button"
                disabled={seeding || !canEdit}
                onClick={handleSeed}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{seeding ? 'Loading Demo Records...' : 'Load Sample Demo Records'}</span>
              </button>
            )}
            <button
              type="submit"
              disabled={!canEdit || saving}
              className="ml-auto px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Organization Profile'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleCreateOrg}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
            <Plus className="h-4.5 w-4.5 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Provision New Isolated Tenant
            </h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Creates an independent tenant organization in Firestore with strict tenant isolation rules and assigns you as its initial Organization Admin.
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="new-org-name" className="block font-medium text-slate-700 mb-1">
                New Organization Name
              </label>
              <input
                id="new-org-name"
                type="text"
                required
                disabled={!isAuthenticated}
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="e.g., Horizon Logistics Pvt Ltd"
                className="w-full h-9 px-3 border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="new-org-industry"
                className="block font-medium text-slate-700 mb-1"
              >
                Industry
              </label>
              <input
                id="new-org-industry"
                type="text"
                required
                disabled={!isAuthenticated}
                value={newOrgIndustry}
                onChange={(e) => setNewOrgIndustry(e.target.value)}
                className="w-full h-9 px-3 border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100"
              />
            </div>

            <label className="flex items-center gap-2 text-slate-700 pt-1">
              <input
                type="checkbox"
                disabled={!isAuthenticated}
                checked={newOrgDemo}
                onChange={(e) => setNewOrgDemo(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Mark as Demo Sandbox organization</span>
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={!isAuthenticated || creating || !newOrgName.trim()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
            >
              {creating ? 'Provisioning...' : 'Create Organization'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface UsersRolesViewProps {
  organization: Organization;
  members: OrgMember[];
  invitations: OrganizationInvitation[];
  myPendingInvitations: OrganizationInvitation[];
  activeRole: UserRole;
  isAuthenticated: boolean;
  onInviteMember: (payload: {
    email: string;
    role: Exclude<UserRole, 'SST Super Admin'>;
  }) => Promise<void>;
  onUpdateMember: (
    memberUid: string,
    updates: { role: UserRole; status: OrgMember['status']; displayName: string }
  ) => Promise<void>;
  onAcceptInvitation: (invitation: OrganizationInvitation) => Promise<void>;
}

const ASSIGNABLE_ROLES: Array<Exclude<UserRole, 'SST Super Admin'>> = [
  'Organization Admin',
  'Security Analyst',
  'Read-only Auditor',
  'Support Agent',
];

export function UsersRolesView({
  organization,
  members,
  invitations,
  myPendingInvitations,
  activeRole,
  isAuthenticated,
  onInviteMember,
  onUpdateMember,
  onAcceptInvitation,
}: UsersRolesViewProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] =
    useState<Exclude<UserRole, 'SST Super Admin'>>('Security Analyst');
  const [submitting, setSubmitting] = useState(false);

  const canManageUsers =
    isAuthenticated &&
    (activeRole === 'Organization Admin' || activeRole === 'SST Super Admin');

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers || !inviteEmail.trim()) return;
    setSubmitting(true);
    try {
      await onInviteMember({ email: inviteEmail, role: inviteRole });
      setInviteEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Users &amp; Role Management
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Tenant-scoped invitations, role assignments, and account status for {organization.name}
        </p>
      </div>

      {myPendingInvitations.length > 0 && (
        <section className="bg-blue-50 border border-blue-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-950">
            <MailPlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>Pending Organization Invitations for Your Account</span>
          </div>
          <div className="divide-y divide-blue-200">
            {myPendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">{inv.orgName}</span>
                  <span className="text-slate-600"> · Role: {inv.role}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void onAcceptInvitation(inv)}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
                >
                  Accept Invitation
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {canManageUsers && (
        <form
          onSubmit={handleInviteSubmit}
          className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-end gap-3"
        >
          <div className="flex-1 text-xs">
            <label htmlFor="invite-email" className="block font-medium text-slate-700 mb-1">
              Invite Teammate by Verified Google Email
            </label>
            <input
              id="invite-email"
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="analyst@company.com"
              className="w-full h-9 px-3 border border-slate-300 rounded-md"
            />
          </div>
          <div className="w-full md:w-52 text-xs">
            <label htmlFor="invite-role" className="block font-medium text-slate-700 mb-1">
              Assigned Role
            </label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(e.target.value as Exclude<UserRole, 'SST Super Admin'>)
              }
              className="w-full h-9 px-2.5 border border-slate-300 rounded-md bg-white"
            >
              {ASSIGNABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={submitting || !inviteEmail.trim()}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? 'Sending...' : 'Send Invitation'}</span>
          </button>
        </form>
      )}

      {/* Members Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Active &amp; Suspended Members ({members.length})
          </h2>
          <span className="text-xs text-slate-500">Enforced by Firestore Rules &amp; Backend RBAC</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                    {isAuthenticated
                      ? 'No members found for this organization.'
                      : 'Sign in with Google to manage live organization members.'}
                  </td>
                </tr>
              ) : (
                members.map((member) => (
                  <tr key={member.uid} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {member.displayName}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{member.email}</td>
                    <td className="py-3 px-4">
                      {canManageUsers && member.role !== 'SST Super Admin' ? (
                        <select
                          aria-label={`Change role for ${member.email}`}
                          value={member.role}
                          onChange={(e) =>
                            void onUpdateMember(member.uid, {
                              role: e.target.value as UserRole,
                              status: member.status,
                              displayName: member.displayName,
                            })
                          }
                          className="h-8 px-2 border border-slate-300 rounded bg-white text-xs"
                        >
                          {ASSIGNABLE_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-medium text-slate-800">{member.role}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {canManageUsers ? (
                        <select
                          aria-label={`Change status for ${member.email}`}
                          value={member.status}
                          onChange={(e) =>
                            void onUpdateMember(member.uid, {
                              role: member.role,
                              status: e.target.value as OrgMember['status'],
                              displayName: member.displayName,
                            })
                          }
                          className="h-8 px-2 border border-slate-300 rounded bg-white text-xs"
                        >
                          <option value="Active">Active</option>
                          <option value="Suspended">Suspended</option>
                        </select>
                      ) : (
                        <span>{member.status}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 tabular-nums">
                      {member.updatedAt ? formatUtcTimestamp(member.updatedAt) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {invitations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Organization Invitations ({invitations.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-200 text-xs">
            {invitations.map((inv) => (
              <div key={inv.id} className="px-5 py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono font-medium text-slate-900">{inv.email}</span>
                  <span className="text-slate-500"> · {inv.role}</span>
                </div>
                <span className="font-medium text-slate-700">{inv.status}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function AuditTrailPanel({
  auditLogs,
  isAuthenticated,
}: {
  auditLogs: AuditLogEntry[];
  isAuthenticated: boolean;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-blue-700" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Immutable Organization Audit Logs
          </h2>
        </div>
        <span className="text-xs text-slate-500">Append-only · Updates/Deletes denied</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              <th className="py-3 px-4">Timestamp (UTC)</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Resource</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {auditLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                  {isAuthenticated
                    ? 'No audit events recorded for this organization yet.'
                    : 'Sign in with Google to view live persisted audit log entries.'}
                </td>
              </tr>
            ) : (
              auditLogs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                    {formatUtcTimestamp(entry.occurredAt)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{entry.actorEmail}</div>
                    <div className="text-[11px] text-slate-500">{entry.actorRole}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-800">{entry.action}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">
                    {entry.resourceType}:{entry.resourceId}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{entry.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
