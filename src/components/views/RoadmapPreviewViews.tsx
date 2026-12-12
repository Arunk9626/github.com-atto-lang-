import React, { useState } from 'react';
import { Check, Copy, Plug, Shield, Terminal } from 'lucide-react';
import type {
  AuditLogEntry,
  IntegrationConnector,
  Organization,
  RiskFactor,
  VulnerabilityRecord,
} from '../../types/cybershield';
import { formatUtcTimestamp } from '../../utils/exportCsv';
import { SeverityIndicator } from '../common/StateViews';
import { AuditTrailPanel } from './OrganizationAndUsersViews';

export function VulnerabilitiesRiskView({
  vulnerabilities,
  riskScore,
  riskFactors,
}: {
  vulnerabilities: VulnerabilityRecord[];
  riskScore: number;
  riskFactors: RiskFactor[];
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Vulnerabilities &amp; Explainable Risk Engine
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          CVE exposure inventory and deterministic risk scoring breakdown · Synthetic DEMO DATA
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Organization Risk Calculation ({riskScore} / 100 · Demo)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Deterministic formula combining severity, verified exploitability, agent health, and exposure age. Not a certified rating.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600">Phase 3: PostgreSQL Risk Snapshots</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          {riskFactors.map((factor) => (
            <div key={factor.id} className="border border-slate-200 rounded-md p-4 bg-slate-50">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                <span>{factor.label}</span>
                <span className="font-mono tabular-nums text-blue-700">
                  +{factor.contributionPoints} pts ({factor.weightPercent}%)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5">{factor.evidenceSummary}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Tracked Vulnerabilities (Demo)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">CVE ID</th>
                <th className="py-3 px-4">Affected Package / Product</th>
                <th className="py-3 px-4">Severity &amp; CVSS</th>
                <th className="py-3 px-4">Assets</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Detected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {vulnerabilities.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900">{v.cveId}</td>
                  <td className="py-3 px-4 text-slate-800">{v.packageOrProduct}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <SeverityIndicator severity={v.severity} />
                      <span className="font-mono text-slate-500 tabular-nums">
                        ({v.cvssScore.toFixed(1)})
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-800">
                    {v.affectedEndpointsCount}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{v.remediationOwner}</td>
                  <td className="py-3 px-4 font-medium text-slate-800">{v.status}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                    {formatUtcTimestamp(v.detectedAt)}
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

export function IntegrationsView({ integrations }: { integrations: IntegrationConnector[] }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Integration Center
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Connectors for existing EDR, XDR, DLP, SIEM, and AttoEngineAdapter. All connectors are currently Not configured in Phase 1.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Plug className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">{item.vendorName}</h2>
                </div>
                <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                  {item.state}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {item.category} · Scheduled for {item.phaseTarget}
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">{item.notes}</p>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
              <span>Last successful sync: Never (Phase 1 UI)</span>
              <span>Encrypted secrets via Secret Manager</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ComplianceView({
  organization,
  auditLogs,
  isAuthenticated,
}: {
  organization: Organization;
  auditLogs: AuditLogEntry[];
  isAuthenticated: boolean;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Compliance &amp; Audit Readiness
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Tenant-isolated audit trail and management reporting architecture for {organization.name}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Shield className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Active Phase 2 Isolation &amp; Audit Safeguards
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
          Atto-Lang CyberShield AI does not claim external compliance certifications until verified audits are completed. Every tenant-owned record enforces strict organization_id isolation via Firestore Security Rules, PostgreSQL Row Level Security migrations, server-side Firebase ID token verification, and append-only audit logs.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="border border-slate-200 rounded-md p-4 bg-slate-50">
            <div className="font-semibold text-slate-900">Multi-Tenant Isolation</div>
            <div className="text-slate-600 mt-1">
              Hardened Firestore security rules + PostgreSQL RLS policies (Phase 2 active).
            </div>
          </div>
          <div className="border border-slate-200 rounded-md p-4 bg-slate-50">
            <div className="font-semibold text-slate-900">Immutable Audit Logs</div>
            <div className="text-slate-600 mt-1">
              Tracks org creation, role updates, event triage, and incident transitions.
            </div>
          </div>
          <div className="border border-slate-200 rounded-md p-4 bg-slate-50">
            <div className="font-semibold text-slate-900">Human-in-the-Loop AI</div>
            <div className="text-slate-600 mt-1">
              Gemini security summaries require explicit approval before any host action (Phase 4).
            </div>
          </div>
        </div>
      </div>

      <AuditTrailPanel auditLogs={auditLogs} isAuthenticated={isAuthenticated} />
    </div>
  );
}

export function BillingTrialView({ organization }: { organization: Organization }) {
  const plans = [
    {
      name: 'Starter',
      audience: 'For schools and small teams',
      price: 'INR 1,499 / month',
      limit: 'Up to 25 endpoints',
      notes: 'Core endpoint inventory, normalized alerts, and 90-day trial eligibility.',
    },
    {
      name: 'Professional',
      audience: 'For growing businesses',
      price: 'INR 4,999 / month',
      limit: 'Up to 100 endpoints',
      notes: 'Multi-vendor EDR/DLP connectors, explainable risk scoring, and Gemini summaries.',
    },
    {
      name: 'Business',
      audience: 'For multi-site enterprises',
      price: 'INR 14,999 / month',
      limit: 'Up to 500 endpoints',
      notes: 'Extended audit retention, SIEM webhook ingestion, and priority support.',
    },
    {
      name: 'Enterprise',
      audience: 'For large regulated deployments',
      price: 'Custom pricing',
      limit: '500+ endpoints',
      notes: 'Dedicated onboarding, custom entitlements, and SLA governance.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Subscription Plans &amp; 90-Day Trial Model
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configurable initial plan proposals · Billing webhooks &amp; UTC trial enforcement implement in Phase 6
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div>
          <div className="font-semibold text-slate-900">
            90-Day Free Trial Policy (Preview Specification)
          </div>
          <p className="text-slate-600 mt-1">
            No mandatory payment card during activation. UTC server timestamps track trial_started_at and trial_ends_at with automated reminders at Day 1, 7, 30, 60, 75, 85, and 90.
          </p>
        </div>
        <div className="font-mono font-semibold text-blue-800 whitespace-nowrap">
          {organization.trialDaysRemaining} days (Demo Preview)
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="text-xs text-slate-500">{plan.audience}</div>
              <h2 className="text-base font-semibold text-slate-900 mt-1">{plan.name}</h2>
              <div className="text-lg font-mono font-semibold text-blue-800 mt-2 tabular-nums">
                {plan.price}
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">{plan.limit}</div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">{plan.notes}</p>
            </div>
            <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500">
              Configurable initial proposal · Tax settings applied at Phase 6 checkout
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InstallGuideView() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCommand = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const blocks = [
    {
      id: 'clone',
      title: '1. Clone or Initialize GitHub Repository (Private Initially)',
      cmd: `git init
git add .
git commit -m "Phase 1: Atto-Lang CyberShield AI UI and architecture"
gh repo create atto-lang-cybershield-ai --private --source=. --remote=origin --push`,
    },
    {
      id: 'install',
      title: '2. Local Installation & Development Server',
      cmd: `git clone https://github.com/<your-org>/atto-lang-cybershield-ai.git
cd atto-lang-cybershield-ai
cp .env.example .env
npm install
npm run dev`,
    },
    {
      id: 'verify',
      title: '3. Typecheck & Production Build Verification',
      cmd: `npm run lint
npm run build`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          GitHub Repository &amp; Installation Guide
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Repository setup, local installation, and Cloud Run preparation for Atto-Lang CyberShield AI
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 text-xs space-y-2">
        <div className="font-semibold text-slate-900">Repository Naming &amp; Security Policy</div>
        <p className="text-slate-600 leading-relaxed">
          Recommended repository slug: <span className="font-mono text-slate-900">atto-lang-cybershield-ai</span> (create as a <strong>PRIVATE</strong> repository initially). Never commit <span className="font-mono">.env</span> files, API keys, database passwords, or customer telemetry dumps. Full documentation is maintained in <span className="font-mono">README.md</span> and <span className="font-mono">docs/INSTALLATION.md</span>.
        </p>
      </div>

      <div className="space-y-4">
        {blocks.map((block) => (
          <div key={block.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Terminal className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                <span>{block.title}</span>
              </div>
              <button
                type="button"
                onClick={() => copyCommand(block.id, block.cmd)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
              >
                {copiedId === block.id ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
              {block.cmd}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
