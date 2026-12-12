import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AgentStatus, IncidentStatus, ProtectionStatus, SeverityLevel } from '../../types/cybershield';

export function SeverityIndicator({ severity }: { severity: SeverityLevel }) {
  const config: Record<SeverityLevel, { colorClass: string; Icon: typeof AlertCircle }> = {
    Critical: { colorClass: 'text-red-700', Icon: ShieldAlert },
    High: { colorClass: 'text-amber-700', Icon: AlertTriangle },
    Medium: { colorClass: 'text-blue-700', Icon: Info },
    Low: { colorClass: 'text-slate-600', Icon: CheckCircle2 },
  };
  const { colorClass, Icon } = config[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{severity}</span>
    </span>
  );
}

export function AgentStatusText({ status }: { status: AgentStatus }) {
  const colorMap: Record<AgentStatus, string> = {
    Healthy: 'text-emerald-700',
    Degraded: 'text-amber-700',
    Offline: 'text-red-700',
  };
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${colorMap[status]}`}>
      {status}
    </span>
  );
}

export function ProtectionStatusText({ status }: { status: ProtectionStatus }) {
  const config: Record<ProtectionStatus, { cls: string; Icon: typeof ShieldCheck }> = {
    Protected: { cls: 'text-emerald-700', Icon: ShieldCheck },
    'Attention Required': { cls: 'text-amber-700', Icon: AlertTriangle },
    'At Risk': { cls: 'text-red-700', Icon: ShieldAlert },
  };
  const { cls, Icon } = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cls}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function IncidentStatusText({ status }: { status: IncidentStatus }) {
  const colorMap: Record<IncidentStatus, string> = {
    Open: 'text-red-700',
    Investigating: 'text-blue-700',
    Escalated: 'text-amber-700',
    Resolved: 'text-emerald-700',
    Closed: 'text-slate-600',
  };
  return <span className={`text-xs font-semibold whitespace-nowrap ${colorMap[status]}`}>{status}</span>;
}

export function TableLoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden" role="status" aria-label="Loading records">
      <div className="h-10 bg-slate-50 border-b border-slate-200 px-4 flex items-center gap-6">
        <div className="h-3 w-28 bg-slate-200 rounded" />
        <div className="h-3 w-20 bg-slate-200 rounded" />
        <div className="h-3 w-24 bg-slate-200 rounded hidden sm:block" />
        <div className="h-3 w-16 bg-slate-200 rounded ml-auto" />
      </div>
      <div className="divide-y divide-slate-200">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-12 px-4 flex items-center gap-6">
            <div className="h-3.5 w-40 bg-slate-100 rounded" />
            <div className="h-3.5 w-24 bg-slate-100 rounded" />
            <div className="h-3.5 w-28 bg-slate-100 rounded hidden md:block" />
            <div className="h-3.5 w-16 bg-slate-100 rounded ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyStatePanel({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-6 py-12 text-center">
      <Info className="h-7 w-7 text-slate-400 mx-auto mb-3" aria-hidden="true" />
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-600 max-w-md mx-auto mt-1.5">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorStatePanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="bg-white border border-red-200 rounded-lg px-6 py-10 text-center" role="alert">
      <AlertCircle className="h-7 w-7 text-red-600 mx-auto mb-3" aria-hidden="true" />
      <h3 className="text-base font-semibold text-slate-900">Unable to load view data</h3>
      <p className="text-sm text-slate-600 max-w-md mx-auto mt-1.5">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Retry Request</span>
      </button>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-dialog-title" className="text-base font-semibold text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-700 p-1 rounded focus-visible:outline-2 focus-visible:outline-blue-700"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
