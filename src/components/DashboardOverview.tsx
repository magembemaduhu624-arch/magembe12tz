import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Users,
  Wrench,
} from 'lucide-react';
import {
  COMPLAINT_STATUSES,
  type ComplaintRecord,
  type DashboardSummary,
  type UserRole,
} from '../types.ts';
import {
  CategoryIcon,
  ResolutionDonut,
  STATUS_META,
  StatusLabel,
  TrendBarChart,
  formatShortDate,
} from './ui.tsx';

interface DashboardOverviewProps {
  role: UserRole;
  summary: DashboardSummary;
  complaints: ComplaintRecord[];
  studentCount?: number;
  technicianCount?: number;
  onSelectComplaint: (c: ComplaintRecord) => void;
  onViewAll: () => void;
  onQuickSubmit?: () => void;
}

export function DashboardOverview({
  role,
  summary,
  complaints,
  studentCount = 0,
  technicianCount = 0,
  onSelectComplaint,
  onViewAll,
  onQuickSubmit,
}: DashboardOverviewProps) {
  const [buildingFilter, setBuildingFilter] = useState<string>('All');

  const buildings = useMemo(() => {
    const unique = Array.from(new Set(complaints.map((c) => c.location)));
    unique.sort();
    return unique;
  }, [complaints]);

  const filteredForDonut = useMemo(() => {
    if (buildingFilter === 'All') return complaints;
    return complaints.filter((c) => c.location === buildingFilter);
  }, [complaints, buildingFilter]);

  const donutResolved = filteredForDonut.filter((c) => c.status === 'Resolved').length;
  const recent = complaints.slice(0, 6);

  const kpis =
    role === 'admin'
      ? [
          {
            label: 'Total Reports',
            value: summary.total,
            icon: <ClipboardList className="w-5 h-5 text-[#0B2E59]" />,
            tile: 'bg-sky-100',
          },
          {
            label: 'Pending Review',
            value: summary.pending,
            icon: <Clock className="w-5 h-5 text-amber-700" />,
            tile: 'bg-amber-100',
          },
          {
            label: 'In Progress',
            value: summary.inProgress + summary.assigned,
            icon: <Wrench className="w-5 h-5 text-blue-700" />,
            tile: 'bg-blue-100',
          },
          {
            label: 'Resolved',
            value: summary.resolved,
            icon: <CheckCircle2 className="w-5 h-5 text-emerald-700" />,
            tile: 'bg-emerald-100',
          },
          {
            label: 'Students',
            value: studentCount,
            icon: <Users className="w-5 h-5 text-indigo-700" />,
            tile: 'bg-indigo-100',
          },
          {
            label: 'Technicians',
            value: technicianCount,
            icon: <Wrench className="w-5 h-5 text-[#0284C7]" />,
            tile: 'bg-sky-100',
          },
        ]
      : [
          {
            label: role === 'technician' ? 'Assigned Tasks' : 'Total Submitted',
            value: summary.total,
            icon: <ClipboardList className="w-5 h-5 text-[#0B2E59]" />,
            tile: 'bg-sky-100',
          },
          {
            label: role === 'technician' ? 'Awaiting Start' : 'Pending',
            value: role === 'technician' ? summary.assigned : summary.pending,
            icon: <Clock className="w-5 h-5 text-amber-700" />,
            tile: 'bg-amber-100',
          },
          {
            label: 'In Progress',
            value: summary.inProgress,
            icon: <Wrench className="w-5 h-5 text-blue-700" />,
            tile: 'bg-blue-100',
          },
          {
            label: 'Resolved',
            value: summary.resolved,
            icon: <CheckCircle2 className="w-5 h-5 text-emerald-700" />,
            tile: 'bg-emerald-100',
          },
        ];

  const statusBreakdown = COMPLAINT_STATUSES.map((st) => {
    const count = complaints.filter((c) => c.status === st).length;
    const pct = summary.total > 0 ? (count / summary.total) * 100 : 0;
    return { status: st, count, pct, color: STATUS_META[st].bar };
  });

  return (
    <div className="space-y-6">
      {/* KPI Metrics Row */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-3 ${
          role === 'admin' ? 'xl:grid-cols-6' : 'lg:grid-cols-4'
        } gap-4`}
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-xl px-4 py-4 flex items-center gap-3.5"
          >
            <div className={`w-10 h-10 rounded-full ${kpi.tile} flex items-center justify-center shrink-0`}>
              {kpi.icon}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{kpi.label}</p>
              <p className="text-xl font-bold text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {kpi.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Main 2-column layout echoing the reference dashboard */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Maintenance Requests */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[#0B2E59]">
              {role === 'technician' ? 'Assigned Maintenance Tasks' : 'Maintenance Requests'}
            </h2>
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-[#0284C7] hover:text-[#0B2E59] whitespace-nowrap cursor-pointer"
            >
              View all
            </button>
          </div>

          {recent.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">
                {role === 'student'
                  ? 'You have not submitted any complaints yet'
                  : role === 'technician'
                  ? 'No maintenance tasks are assigned to you yet'
                  : 'No maintenance complaints found'}
              </p>
              {role === 'student' && onQuickSubmit && (
                <button
                  type="button"
                  onClick={onQuickSubmit}
                  className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] transition-colors cursor-pointer"
                >
                  Submit Your First Report
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Request</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 hidden sm:table-cell">Date</th>
                    <th className="py-3 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((cmp) => (
                    <tr
                      key={cmp.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0">
                            <CategoryIcon category={cmp.category} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500 truncate">
                              <span className="font-mono">{cmp.code}</span> · {cmp.location}
                            </p>
                            <p className="text-sm font-semibold text-[#0F172A] truncate max-w-[260px]">
                              {cmp.title}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusLabel status={cmp.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums hidden sm:table-cell">
                        {formatShortDate(cmp.createdAt)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectComplaint(cmp)}
                          aria-label={`Open ${cmp.code}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0284C7] text-white hover:bg-[#0369A1] transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right: Resolution Rate Donut + Status Breakdown */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="text-base font-bold text-[#0B2E59]">Resolution Rate</h2>
              <select
                aria-label="Filter resolution rate by building"
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                className="text-xs font-medium text-slate-700 bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-1.5 max-w-[170px] truncate focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
              >
                <option value="All">All Campus Buildings</option>
                {buildings.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <ResolutionDonut
              resolved={donutResolved}
              total={filteredForDonut.length}
              label="Resolved"
            />
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#0B2E59]">Status Breakdown</h2>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                Total: {summary.total}
              </span>
            </div>

            <div className="space-y-3">
              {statusBreakdown.map((item) => (
                <div key={item.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.status}
                    </span>
                    <span className="tabular-nums text-slate-600">
                      <strong className="text-slate-900 mr-2">{item.count}</strong>
                      {item.pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Maintenance Statistics Trend */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0B2E59]">Maintenance Statistics</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Total Requests: {summary.total} · Submitted vs. resolved over the past 4 weeks
            </p>
          </div>
        </div>
        <TrendBarChart data={summary.byMonth} />
      </section>
    </div>
  );
}
