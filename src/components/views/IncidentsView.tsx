import React, { useMemo, useState } from 'react';
import { MessageSquarePlus, Plus, X } from 'lucide-react';
import type {
  Endpoint,
  Incident,
  IncidentStatus,
  SeverityLevel,
  UserRole,
} from '../../types/cybershield';
import { formatUtcTimestamp } from '../../utils/exportCsv';
import {
  ConfirmDialog,
  EmptyStatePanel,
  IncidentStatusText,
  SeverityIndicator,
} from '../common/StateViews';

interface IncidentsViewProps {
  incidents: Incident[];
  endpoints: Endpoint[];
  activeRole: UserRole;
  globalSearch: string;
  onUpdateStatus: (incidentId: string, nextStatus: IncidentStatus) => void;
  onAddComment: (incidentId: string, body: string) => void;
  onCreateIncident: (payload: {
    title: string;
    summary: string;
    severity: SeverityLevel;
    endpointHostname: string;
    sourceVendor: string;
    assigneeName: string;
  }) => void;
}

const STATUS_OPTIONS: IncidentStatus[] = [
  'Open',
  'Investigating',
  'Escalated',
  'Resolved',
  'Closed',
];

export function IncidentsView({
  incidents,
  endpoints,
  activeRole,
  globalSearch,
  onUpdateStatus,
  onAddComment,
  onCreateIncident,
}: IncidentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(incidents[0]?.id ?? '');
  const [commentDraft, setCommentDraft] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    incidentId: string;
    nextStatus: IncidentStatus;
  } | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newSeverity, setNewSeverity] = useState<SeverityLevel>('High');
  const [newHost, setNewHost] = useState(endpoints[0]?.hostname ?? 'FIN-WS-014.apex.demo');
  const [newVendor, setNewVendor] = useState('Microsoft Defender for Endpoint');
  const [newAssignee, setNewAssignee] = useState('Meera Iyer');

  const canModify = activeRole !== 'Read-only Auditor';
  const query = globalSearch.trim().toLowerCase();

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchesStatus = statusFilter === 'All' || inc.status === statusFilter;
      const matchesQuery =
        !query ||
        inc.title.toLowerCase().includes(query) ||
        inc.referenceCode.toLowerCase().includes(query) ||
        inc.endpointHostname.toLowerCase().includes(query) ||
        inc.sourceVendor.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [incidents, statusFilter, query]);

  const activeIncident =
    filteredIncidents.find((i) => i.id === selectedIncidentId) ?? filteredIncidents[0] ?? null;

  const handleStatusSelect = (incidentId: string, nextStatus: IncidentStatus) => {
    if (nextStatus === 'Closed' || nextStatus === 'Escalated') {
      setPendingStatusChange({ incidentId, nextStatus });
    } else {
      onUpdateStatus(incidentId, nextStatus);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) return;
    onCreateIncident({
      title: newTitle,
      summary: newSummary,
      severity: newSeverity,
      endpointHostname: newHost,
      sourceVendor: newVendor,
      assigneeName: newAssignee,
    });
    setNewTitle('');
    setNewSummary('');
    setCreateOpen(false);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIncident || !commentDraft.trim()) return;
    onAddComment(activeIncident.id, commentDraft);
    setCommentDraft('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Incident Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create, assign, investigate, escalate, and document response steps · Demo Workflow
          </p>
        </div>
        <button
          type="button"
          disabled={!canModify}
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Create Demo Incident</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
          {(['All', ...STATUS_OPTIONS] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
        {!canModify && (
          <div className="text-xs text-amber-800 font-medium">
            Read-only Auditor mode active · Editing actions disabled
          </div>
        )}
      </div>

      {filteredIncidents.length === 0 ? (
        <EmptyStatePanel
          title="No incidents in this status"
          description="Switch the status filter or create a demonstration incident to test triage workflows."
          actionLabel="Show All Incidents"
          onAction={() => setStatusFilter('All')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Incident List */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 overflow-hidden">
            {filteredIncidents.map((inc) => {
              const selected = activeIncident?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => setSelectedIncidentId(inc.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-500 tabular-nums">
                      {inc.referenceCode}
                    </span>
                    <IncidentStatusText status={inc.status} />
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1">{inc.title}</div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <SeverityIndicator severity={inc.severity} />
                    <span className="font-mono truncate">{inc.endpointHostname}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Incident Workspace */}
          {activeIncident && (
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums">
                    {activeIncident.referenceCode} · {activeIncident.dataOrigin} DATA
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 mt-1">
                    {activeIncident.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <SeverityIndicator severity={activeIncident.severity} />
                    <span aria-hidden="true">·</span>
                    <span>Assignee: {activeIncident.assigneeName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Source: {activeIncident.sourceVendor}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <label
                    htmlFor="incident-status-select"
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    Workflow Status
                  </label>
                  <select
                    id="incident-status-select"
                    disabled={!canModify}
                    value={activeIncident.status}
                    onChange={(e) =>
                      handleStatusSelect(activeIncident.id, e.target.value as IncidentStatus)
                    }
                    className="h-9 px-3 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 disabled:opacity-50"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">Incident Summary</div>
                  <p className="text-slate-700 mt-1 leading-relaxed">{activeIncident.summary}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <div className="text-slate-500">Target Endpoint</div>
                    <div className="font-mono font-medium text-slate-900 mt-0.5">
                      {activeIncident.endpointHostname}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Last Updated</div>
                    <div className="font-mono text-slate-900 mt-0.5 tabular-nums">
                      {formatUtcTimestamp(activeIncident.updatedAt)}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <div className="font-semibold text-slate-900">
                    Recommended Human-Approved Action
                  </div>
                  <p className="text-slate-700 mt-1 leading-relaxed">
                    {activeIncident.recommendedAction}
                  </p>
                </div>
              </div>

              {/* Analyst Comments */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Investigation Notes ({activeIncident.comments.length})
                </h3>

                {activeIncident.comments.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No investigation comments recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activeIncident.comments.map((cmt) => (
                      <div
                        key={cmt.id}
                        className="bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-slate-500">
                          <span className="font-semibold text-slate-800">
                            {cmt.authorName} · {cmt.authorRole}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatUtcTimestamp(cmt.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-700 mt-1.5 leading-relaxed">{cmt.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleCommentSubmit} className="space-y-2.5">
                  <textarea
                    rows={3}
                    disabled={!canModify}
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder={
                      canModify
                        ? 'Add triage findings or containment approval notes...'
                        : 'Read-only Auditors cannot post incident comments.'
                    }
                    className="w-full p-3 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!canModify || !commentDraft.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Note</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Demo Incident Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create demonstration incident"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Create Demo Incident</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Incident Title</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Unusual outbound SSH connection from Finance host"
                  className="w-full h-9 px-3 border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Severity</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as SeverityLevel)}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Endpoint</label>
                  <select
                    value={newHost}
                    onChange={(e) => setNewHost(e.target.value)}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded-md bg-white font-mono"
                  >
                    {endpoints.map((ep) => (
                      <option key={ep.id} value={ep.hostname}>
                        {ep.hostname}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Originating Vendor</label>
                  <input
                    type="text"
                    value={newVendor}
                    onChange={(e) => setNewVendor(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Assignee</label>
                  <input
                    type="text"
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Summary</label>
                <textarea
                  required
                  rows={3}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Describe observed indicators and context..."
                  className="w-full p-3 border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                Save Demo Incident
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Dialog for Escalate / Close */}
      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title={`Confirm status change to ${pendingStatusChange?.nextStatus ?? ''}`}
        description="In production phases, escalating or closing an incident records an immutable audit log entry attributed to your authenticated user session. Proceed in Demo Mode?"
        confirmLabel={`Mark as ${pendingStatusChange?.nextStatus ?? ''}`}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={() => {
          if (pendingStatusChange) {
            onUpdateStatus(pendingStatusChange.incidentId, pendingStatusChange.nextStatus);
          }
          setPendingStatusChange(null);
        }}
      />
    </div>
  );
}
