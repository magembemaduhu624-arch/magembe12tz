import React, { useState } from 'react';
import {
  Building2,
  Droplets,
  HelpCircle,
  LampDesk,
  MonitorCheck,
  ShowerHead,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import type { ComplaintCategory, ComplaintStatus } from '../types.ts';

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; text: string; bar: string; softBg: string }
> = {
  Pending: {
    label: 'Pending',
    text: 'text-amber-700',
    bar: '#D97706',
    softBg: 'bg-amber-50 text-amber-800',
  },
  Approved: {
    label: 'Approved',
    text: 'text-sky-700',
    bar: '#0284C7',
    softBg: 'bg-sky-50 text-sky-800',
  },
  Assigned: {
    label: 'Assigned',
    text: 'text-indigo-700',
    bar: '#4F46E5',
    softBg: 'bg-indigo-50 text-indigo-800',
  },
  'In Progress': {
    label: 'In Progress',
    text: 'text-blue-700',
    bar: '#1D4ED8',
    softBg: 'bg-blue-50 text-blue-800',
  },
  Resolved: {
    label: 'Resolved',
    text: 'text-emerald-700',
    bar: '#16A34A',
    softBg: 'bg-emerald-50 text-emerald-800',
  },
  Rejected: {
    label: 'Rejected',
    text: 'text-rose-700',
    bar: '#DC2626',
    softBg: 'bg-rose-50 text-rose-800',
  },
};

export function StatusLabel({ status }: { status: ComplaintStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.text}`}>
      <span
        className="w-1.5 h-1.5 rounded-sm shrink-0"
        style={{ backgroundColor: meta.bar }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: ComplaintCategory | string;
  className?: string;
}) {
  switch (category) {
    case 'Electricity':
      return <Zap className={className} />;
    case 'Water Supply':
      return <Droplets className={className} />;
    case 'Furniture':
      return <LampDesk className={className} />;
    case 'Classroom Maintenance':
      return <MonitorCheck className={className} />;
    case 'Washrooms':
      return <ShowerHead className={className} />;
    case 'Internet and Networking':
      return <Wifi className={className} />;
    case 'Building Maintenance':
      return <Building2 className={className} />;
    default:
      return <HelpCircle className={className} />;
  }
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B2E59] to-[#17529C] text-white/90 p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Wrench className="w-8 h-8 mb-2 opacity-80" />
        <span className="text-xs font-medium tracking-wide text-center opacity-90">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/** Crisp SVG donut ring inspired by the dashboard reference */
export function ResolutionDonut({
  resolved,
  total,
  label = 'Resolved',
}: {
  resolved: number;
  total: number;
  label?: string;
}) {
  const pct = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const openPct = total > 0 ? 100 - pct : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-32 h-32 shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="12"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#0284C7"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-[#0F172A] tabular-nums">{pct}%</span>
          <span className="text-[11px] font-medium text-slate-500">{label}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 w-full">
        <div>
          <p className="text-xs text-slate-500">Resolved</p>
          <p className="text-lg font-bold text-[#0B2E59] tabular-nums">{pct.toFixed(1)}%</p>
          <p className="text-xs text-slate-500 tabular-nums">{resolved} tickets</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Active / Open</p>
          <p className="text-lg font-bold text-slate-800 tabular-nums">{openPct.toFixed(1)}%</p>
          <p className="text-xs text-slate-500 tabular-nums">{Math.max(0, total - resolved)} tickets</p>
        </div>
      </div>
    </div>
  );
}

/** Simple SVG bar chart comparing submitted vs resolved complaints over 4 weeks */
export function TrendBarChart({
  data,
}: {
  data: Array<{ label: string; submitted: number; resolved: number }>;
}) {
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.submitted, d.resolved])
  );

  return (
    <div className="w-full">
      <div className="flex items-center justify-end gap-4 mb-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#0B2E59]" />
          Submitted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#0EA5E9]" />
          Resolved
        </span>
      </div>
      <div className="grid grid-cols-4 gap-4 items-end h-36 pt-2 border-b border-slate-200">
        {data.map((bucket) => {
          const subH = Math.max(bucket.submitted > 0 ? 12 : 4, Math.round((bucket.submitted / maxVal) * 100));
          const resH = Math.max(bucket.resolved > 0 ? 12 : 4, Math.round((bucket.resolved / maxVal) * 100));
          return (
            <div key={bucket.label} className="flex flex-col items-center h-full justify-end">
              <div className="flex items-end gap-2 h-full w-full justify-center pb-1">
                <div className="flex flex-col items-center justify-end h-full">
                  <span className="text-[11px] font-medium text-slate-600 tabular-nums mb-1">
                    {bucket.submitted}
                  </span>
                  <div
                    className="w-5 sm:w-7 rounded-t-sm bg-[#0B2E59] transition-all duration-300"
                    style={{ height: `${subH}%` }}
                  />
                </div>
                <div className="flex flex-col items-center justify-end h-full">
                  <span className="text-[11px] font-medium text-sky-700 tabular-nums mb-1">
                    {bucket.resolved}
                  </span>
                  <div
                    className="w-5 sm:w-7 rounded-t-sm bg-[#0EA5E9] transition-all duration-300"
                    style={{ height: `${resH}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-4 gap-4 pt-2 text-center">
        {data.map((bucket) => (
          <span key={bucket.label} className="text-xs text-slate-500 whitespace-nowrap truncate">
            {bucket.label}
          </span>
        ))}
      </div>
    </div>
  );
}
