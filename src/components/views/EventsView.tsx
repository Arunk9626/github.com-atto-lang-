import React, { useMemo, useState } from 'react';
import { Check, Download, Search, X } from 'lucide-react';
import type { SecurityEvent, SeverityLevel, UserRole } from '../../types/cybershield';
import { downloadCsv, formatUtcTimestamp } from '../../utils/exportCsv';
import { EmptyStatePanel, SeverityIndicator } from '../common/StateViews';

interface EventsViewProps {
  events: SecurityEvent[];
  globalSearch: string;
  activeRole: UserRole;
  onToggleAcknowledge: (eventId: string) => void;
}

export function EventsView({
  events,
  globalSearch,
  activeRole,
  onToggleAcknowledge,
}: EventsViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);

  const canModify = activeRole !== 'Read-only Auditor';
  const combinedQuery = (localSearch || globalSearch).trim().toLowerCase();

  const eventTypes = useMemo(
    () => ['All', ...Array.from(new Set(events.map((e) => e.event_type)))],
    [events]
  );

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesSev = severityFilter === 'All' || ev.severity === severityFilter;
      const matchesType = typeFilter === 'All' || ev.event_type === typeFilter;
      const matchesQuery =
        !combinedQuery ||
        ev.title.toLowerCase().includes(combinedQuery) ||
        ev.source_vendor.toLowerCase().includes(combinedQuery) ||
        ev.source_event_id.toLowerCase().includes(combinedQuery) ||
        ev.endpointHostname.toLowerCase().includes(combinedQuery) ||
        ev.description.toLowerCase().includes(combinedQuery);
      return matchesSev && matchesType && matchesQuery;
    });
  }, [events, severityFilter, typeFilter, combinedQuery]);

  const handleExportCsv = () => {
    downloadCsv(
      'attolang-cybershield-demo-events.csv',
      [
        'Source Event ID',
        'Source Vendor',
        'Event Type',
        'Severity',
        'Hostname',
        'Title',
        'Occurred At UTC',
        'Acknowledged',
        'Data Origin',
      ],
      filteredEvents.map((ev) => [
        ev.source_event_id,
        ev.source_vendor,
        ev.event_type,
        ev.severity,
        ev.endpointHostname,
        ev.title,
        formatUtcTimestamp(ev.occurred_at),
        ev.acknowledged ? 'Yes' : 'No',
        ev.dataOrigin,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Normalized Security &amp; DLP Events
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Multi-vendor EDR, XDR, and DLP telemetry with originating vendor attribution · Synthetic DEMO DATA
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export Events CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
            {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by event category"
            className="h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800"
          >
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'All' ? 'All Categories' : type}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search vendor, event ID, host..."
            aria-label="Search security events"
            className="w-full h-9 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>
      </div>

      {/* Table */}
      {filteredEvents.length === 0 ? (
        <EmptyStatePanel
          title="No security events found"
          description="Adjust severity or category filters to inspect normalized demonstration events."
          actionLabel="Reset Event Filters"
          onAction={() => {
            setSeverityFilter('All');
            setTypeFilter('All');
            setLocalSearch('');
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Event &amp; Endpoint</th>
                  <th className="py-3 px-4">Originating Vendor</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Occurred (UTC)</th>
                  <th className="py-3 px-4 text-right">Triage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredEvents.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <SeverityIndicator severity={ev.severity} />
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-medium text-slate-900">{ev.title}</div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                        {ev.endpointHostname} · {ev.source_event_id}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {ev.source_vendor}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {ev.event_type}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                      {formatUtcTimestamp(ev.occurred_at)}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={!canModify}
                        onClick={() => onToggleAcknowledge(ev.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border transition-colors whitespace-nowrap ${
                          ev.acknowledged
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {ev.acknowledged && <Check className="h-3 w-3" aria-hidden="true" />}
                        <span>{ev.acknowledged ? 'Acknowledged' : 'Acknowledge'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Event Detail Modal/Drawer */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Normalized security event detail"
        >
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto border-l border-slate-200 shadow-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-[11px] text-slate-500">
                  Normalized Event · {selectedEvent.dataOrigin} DATA
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-1">
                  {selectedEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close event drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-slate-500">Originating Vendor</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {selectedEvent.source_vendor}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Source Event ID</div>
                <div className="font-mono text-slate-900 mt-0.5">
                  {selectedEvent.source_event_id}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Affected Host</div>
                <div className="font-mono text-slate-900 mt-0.5">
                  {selectedEvent.endpointHostname}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Timestamp (UTC)</div>
                <div className="font-mono text-slate-900 mt-0.5 tabular-nums">
                  {formatUtcTimestamp(selectedEvent.occurred_at)}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-900">Normalized Description</div>
              <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                {selectedEvent.description}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-900 mb-2">
                Normalized Schema Preview (JSON)
              </div>
              <pre className="bg-slate-950 text-slate-100 p-3.5 rounded-md text-[11px] font-mono overflow-x-auto leading-relaxed">
                {JSON.stringify(
                  {
                    organization_id: selectedEvent.organization_id,
                    source_vendor: selectedEvent.source_vendor,
                    source_event_id: selectedEvent.source_event_id,
                    event_type: selectedEvent.event_type,
                    severity: selectedEvent.severity,
                    endpoint_id: selectedEvent.endpoint_id,
                    occurred_at: selectedEvent.occurred_at,
                    data_origin: selectedEvent.dataOrigin,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
