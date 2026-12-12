import React, { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import type { AgentStatus, Endpoint, SecurityEvent } from '../../types/cybershield';
import { downloadCsv, formatUtcTimestamp } from '../../utils/exportCsv';
import {
  AgentStatusText,
  EmptyStatePanel,
  ProtectionStatusText,
} from '../common/StateViews';

interface EndpointsViewProps {
  endpoints: Endpoint[];
  events: SecurityEvent[];
  globalSearch: string;
}

export function EndpointsView({ endpoints, events, globalSearch }: EndpointsViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AgentStatus>('All');
  const [selectedEndpoint, setSelectedEndpoint] = useState<Endpoint | null>(null);

  const combinedQuery = (localSearch || globalSearch).trim().toLowerCase();

  const filteredEndpoints = useMemo(() => {
    return endpoints.filter((ep) => {
      const matchesStatus = statusFilter === 'All' || ep.agentStatus === statusFilter;
      const matchesQuery =
        !combinedQuery ||
        ep.hostname.toLowerCase().includes(combinedQuery) ||
        ep.ipAddress.toLowerCase().includes(combinedQuery) ||
        ep.ownerName.toLowerCase().includes(combinedQuery) ||
        ep.department.toLowerCase().includes(combinedQuery) ||
        ep.os.toLowerCase().includes(combinedQuery) ||
        ep.primaryVendor.toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [endpoints, statusFilter, combinedQuery]);

  const handleExportCsv = () => {
    downloadCsv(
      'attolang-cybershield-demo-endpoints.csv',
      [
        'Hostname',
        'OS',
        'IP Address',
        'Owner',
        'Department',
        'Location',
        'Agent Status',
        'Protection Status',
        'Primary Vendor',
        'Risk Score',
        'Last Seen UTC',
        'Data Origin',
      ],
      filteredEndpoints.map((ep) => [
        ep.hostname,
        `${ep.os} ${ep.osVersion}`,
        ep.ipAddress,
        ep.ownerName,
        ep.department,
        ep.location,
        ep.agentStatus,
        ep.protectionStatus,
        ep.primaryVendor,
        ep.riskScore,
        formatUtcTimestamp(ep.lastSeenAt),
        ep.dataOrigin,
      ])
    );
  };

  const relatedEvents = useMemo(() => {
    if (!selectedEndpoint) return [];
    return events.filter((ev) => ev.endpoint_id === selectedEndpoint.id);
  }, [selectedEndpoint, events]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Endpoint Inventory
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Sample managed hosts, agent health, and protection posture · Synthetic DEMO DATA
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export Endpoints CSV</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
          {(['All', 'Healthy', 'Degraded', 'Offline'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter hostname, IP, owner, OS..."
            aria-label="Filter endpoints"
            className="w-full h-9 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>
      </div>

      {/* Endpoints Table */}
      {filteredEndpoints.length === 0 ? (
        <EmptyStatePanel
          title="No endpoints match current filters"
          description="Try clearing the search query or switching the agent status filter back to All."
          actionLabel="Clear Filters"
          onAction={() => {
            setLocalSearch('');
            setStatusFilter('All');
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4">Hostname</th>
                  <th className="py-3 px-4">OS &amp; IP</th>
                  <th className="py-3 px-4">Owner &amp; Location</th>
                  <th className="py-3 px-4">Agent Status</th>
                  <th className="py-3 px-4">Protection</th>
                  <th className="py-3 px-4">Last Seen</th>
                  <th className="py-3 px-4 text-right">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredEndpoints.map((ep) => (
                  <tr
                    key={ep.id}
                    onClick={() => setSelectedEndpoint(ep)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-blue-800">{ep.hostname}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{ep.primaryVendor}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{ep.os}</div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {ep.ipAddress}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{ep.ownerName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{ep.location}</div>
                    </td>
                    <td className="py-3 px-4">
                      <AgentStatusText status={ep.agentStatus} />
                    </td>
                    <td className="py-3 px-4">
                      <ProtectionStatusText status={ep.protectionStatus} />
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                      {formatUtcTimestamp(ep.lastSeenAt)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {ep.riskScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Endpoint Detail Drawer */}
      {selectedEndpoint && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label={`Endpoint details for ${selectedEndpoint.hostname}`}
        >
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto border-l border-slate-200 shadow-xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] text-slate-500">Endpoint Record · DEMO DATA</div>
                <h2 className="text-lg font-mono font-semibold text-slate-900 mt-0.5">
                  {selectedEndpoint.hostname}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEndpoint(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close endpoint drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-500">Operating System</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {selectedEndpoint.os} ({selectedEndpoint.osVersion})
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">IP Address</div>
                  <div className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">
                    {selectedEndpoint.ipAddress}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Assigned Owner</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {selectedEndpoint.ownerName}
                  </div>
                  <div className="text-slate-500">{selectedEndpoint.ownerEmail}</div>
                </div>
                <div>
                  <div className="text-slate-500">Department &amp; Location</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {selectedEndpoint.department}
                  </div>
                  <div className="text-slate-500">{selectedEndpoint.location}</div>
                </div>
                <div>
                  <div className="text-slate-500">Agent Health</div>
                  <div className="mt-0.5">
                    <AgentStatusText status={selectedEndpoint.agentStatus} />
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Protection Posture</div>
                  <div className="mt-0.5">
                    <ProtectionStatusText status={selectedEndpoint.protectionStatus} />
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Last Definition Update</div>
                  <div className="font-mono text-slate-900 mt-0.5 tabular-nums">
                    {formatUtcTimestamp(selectedEndpoint.lastDefinitionUpdateAt)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Inventory Summary</div>
                  <div className="font-mono text-slate-900 mt-0.5 tabular-nums">
                    {selectedEndpoint.openVulnerabilities} CVEs ·{' '}
                    {selectedEndpoint.installedSoftwareCount} packages
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  Recent Correlated Events ({relatedEvents.length})
                </h3>
                {relatedEvents.length === 0 ? (
                  <p className="text-xs text-slate-500 mt-2">
                    No demo security events recorded for this endpoint.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md">
                    {relatedEvents.map((ev) => (
                      <div key={ev.id} className="p-3 text-xs">
                        <div className="flex items-center justify-between gap-2 text-slate-500">
                          <span className="font-mono">{ev.source_event_id}</span>
                          <span>{formatUtcTimestamp(ev.occurred_at)}</span>
                        </div>
                        <div className="font-medium text-slate-900 mt-1">{ev.title}</div>
                        <div className="text-slate-600 mt-0.5">
                          {ev.source_vendor} · {ev.event_type} · {ev.severity}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
