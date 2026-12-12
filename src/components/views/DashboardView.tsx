import React from 'react';
import { ArrowRight, Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  DashboardSnapshot,
  Endpoint,
  Incident,
  NavSection,
  SecurityEvent,
} from '../../types/cybershield';
import { downloadCsv, formatUtcTimestamp } from '../../utils/exportCsv';
import { IncidentStatusText, SeverityIndicator } from '../common/StateViews';

interface DashboardViewProps {
  snapshot: DashboardSnapshot;
  endpoints: Endpoint[];
  events: SecurityEvent[];
  incidents: Incident[];
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({
  snapshot,
  endpoints,
  events,
  incidents,
  onNavigate,
}: DashboardViewProps) {
  const maxTrendTotal = Math.max(
    1,
    ...snapshot.eventTrends.map((pt) => pt.critical + pt.high + pt.medium + pt.low)
  );

  const severityCounts = {
    Critical: events.filter((e) => e.severity === 'Critical').length,
    High: events.filter((e) => e.severity === 'High').length,
    Medium: events.filter((e) => e.severity === 'Medium').length,
    Low: events.filter((e) => e.severity === 'Low').length,
  };
  const totalEvents = Math.max(1, events.length);

  const handleExportOverview = () => {
    downloadCsv(
      `attolang-cybershield-demo-summary-${snapshot.organization.id}.csv`,
      ['Metric', 'Value', 'Data Origin', 'Organization'],
      [
        ['Total Endpoints', snapshot.totalEndpoints, 'DEMO', snapshot.organization.name],
        ['Healthy Endpoints', snapshot.healthyEndpoints, 'DEMO', snapshot.organization.name],
        ['Degraded Endpoints', snapshot.degradedEndpoints, 'DEMO', snapshot.organization.name],
        ['Offline Endpoints', snapshot.offlineEndpoints, 'DEMO', snapshot.organization.name],
        ['Open Incidents', snapshot.openIncidents, 'DEMO', snapshot.organization.name],
        ['High/Critical Alerts', snapshot.criticalEvents24h, 'DEMO', snapshot.organization.name],
        ['DLP Events', snapshot.dlpAlerts24h, 'DEMO', snapshot.organization.name],
        ['Demo Risk Model Index', snapshot.demoRiskScore, 'DEMO', snapshot.organization.name],
      ]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight text-balance">
            Security Posture Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {snapshot.organization.name} · {snapshot.organization.industry} · Demo Data Preview
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportOverview}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('incidents')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Review Incidents</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Monitored Endpoints (Demo)</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
              {snapshot.totalEndpoints}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              Limit {snapshot.organization.endpointLimit}
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-600 tabular-nums">
            {snapshot.healthyEndpoints} Healthy · {snapshot.degradedEndpoints} Degraded ·{' '}
            {snapshot.offlineEndpoints} Offline
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Open Incidents (Demo)</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
              {snapshot.openIncidents}
            </span>
            <span className="text-xs text-red-700 font-medium">Active triage</span>
          </div>
          <div className="mt-3 text-xs text-slate-600 tabular-nums">
            {incidents.filter((i) => i.severity === 'Critical').length} Critical ·{' '}
            {incidents.filter((i) => i.severity === 'High').length} High severity
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Normalized Events (Demo)</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
              {events.length}
            </span>
            <span className="text-xs text-amber-700 font-medium tabular-nums">
              {snapshot.dlpAlerts24h} DLP matches
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-600">
            EDR, XDR &amp; DLP multi-vendor feed
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Explainable Risk Model (Demo)
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
              {snapshot.demoRiskScore}
              <span className="text-sm font-normal text-slate-500"> / 100</span>
            </span>
            <span className="text-xs text-slate-600 font-medium">Unverified demo</span>
          </div>
          <div className="mt-3 text-xs text-slate-600">
            Deterministic score · Not a certified rating
          </div>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Event Trend Chart */}
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                7-Day Normalized Event Volume (Demo)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stacked daily alert counts across vendor connectors
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-red-600 rounded-xs inline-block" />
                Critical
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-amber-500 rounded-xs inline-block" />
                High
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-blue-600 rounded-xs inline-block" />
                Medium
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-slate-300 rounded-xs inline-block" />
                Low
              </span>
            </div>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-4 border-b border-slate-200 pb-2">
            {snapshot.eventTrends.map((point) => {
              const total = point.critical + point.high + point.medium + point.low;
              const heightPct = (total / maxTrendTotal) * 100;
              return (
                <div key={point.dateLabel} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 mb-1.5">
                    {total}
                  </div>
                  <div
                    className="w-full max-w-[44px] flex flex-col-reverse rounded-t overflow-hidden bg-slate-100"
                    style={{ height: `${Math.max(12, heightPct)}%` }}
                    title={`${point.dateLabel}: ${point.critical} Critical, ${point.high} High, ${point.medium} Medium, ${point.low} Low`}
                  >
                    {point.low > 0 && (
                      <div
                        className="bg-slate-300 w-full"
                        style={{ height: `${(point.low / total) * 100}%` }}
                      />
                    )}
                    {point.medium > 0 && (
                      <div
                        className="bg-blue-600 w-full"
                        style={{ height: `${(point.medium / total) * 100}%` }}
                      />
                    )}
                    {point.high > 0 && (
                      <div
                        className="bg-amber-500 w-full"
                        style={{ height: `${(point.high / total) * 100}%` }}
                      />
                    )}
                    {point.critical > 0 && (
                      <div
                        className="bg-red-600 w-full"
                        style={{ height: `${(point.critical / total) * 100}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-3 pt-2">
            {snapshot.eventTrends.map((point) => (
              <div
                key={point.dateLabel}
                className="flex-1 text-center text-[11px] font-mono text-slate-500"
              >
                {point.dateLabel}
              </div>
            ))}
          </div>
        </section>

        {/* Severity Distribution & Endpoint Health */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Alert Severity Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated from active demo event stream
            </p>

            <div className="mt-4 space-y-3">
              {(['Critical', 'High', 'Medium', 'Low'] as const).map((sev) => {
                const count = severityCounts[sev];
                const pct = Math.round((count / totalEvents) * 100);
                const barColors = {
                  Critical: 'bg-red-600',
                  High: 'bg-amber-500',
                  Medium: 'bg-blue-600',
                  Low: 'bg-slate-400',
                };
                return (
                  <div key={sev}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">{sev}</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColors[sev]} rounded-full`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">Agent Health Summary</span>
              <button
                type="button"
                onClick={() => onNavigate('endpoints')}
                className="text-blue-700 hover:underline font-medium"
              >
                View all hosts
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-4 text-xs text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {snapshot.healthyEndpoints} Healthy
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                {snapshot.degradedEndpoints + snapshot.offlineEndpoints} Needs Review
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Explainable Risk Factors & Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Explainable Risk Score Contributors
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Deterministic formula weights · Demo data calculation
              </p>
            </div>
            <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
              {snapshot.demoRiskScore} pts
            </span>
          </div>
          <div className="divide-y divide-slate-200">
            {snapshot.riskFactors.map((factor) => (
              <div key={factor.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-800">{factor.label}</span>
                  <span className="text-xs font-mono tabular-nums text-blue-700 font-medium whitespace-nowrap">
                    +{factor.contributionPoints} pts ({factor.weightPercent}% weight)
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{factor.evidenceSummary}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Active Incidents (Demo)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Correlated alerts requiring analyst investigation
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('incidents')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
            >
              Open queue
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {incidents.slice(0, 4).map((inc) => (
              <div key={inc.id} className="px-5 py-3.5 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {inc.referenceCode} · {inc.endpointHostname}
                  </span>
                  <IncidentStatusText status={inc.status} />
                </div>
                <div className="text-sm font-medium text-slate-900 mt-1">{inc.title}</div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                  <SeverityIndicator severity={inc.severity} />
                  <span>
                    {inc.sourceVendor} · {formatUtcTimestamp(inc.updatedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Highest Risk Endpoints Preview */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Endpoints Requiring Attention (Demo)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sorted by deterministic demo risk score
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('endpoints')}
            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
          >
            Full inventory
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4">Hostname</th>
                <th className="py-2.5 px-4">Owner &amp; Department</th>
                <th className="py-2.5 px-4">Primary Sensor</th>
                <th className="py-2.5 px-4">Agent</th>
                <th className="py-2.5 px-4 text-right">Risk Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {[...endpoints]
                .sort((a, b) => b.riskScore - a.riskScore)
                .slice(0, 4)
                .map((ep) => (
                  <tr key={ep.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {ep.hostname}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {ep.ownerName} · {ep.department}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{ep.primaryVendor}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{ep.agentStatus}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {ep.riskScore} / 100
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
