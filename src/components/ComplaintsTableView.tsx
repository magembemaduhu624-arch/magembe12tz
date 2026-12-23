import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  type ComplaintRecord,
  type UserRole,
} from '../types.ts';
import { CategoryIcon, StatusLabel, formatShortDate } from './ui.tsx';

interface ComplaintsTableViewProps {
  title: string;
  subtitle: string;
  role: UserRole;
  complaints: ComplaintRecord[];
  onSelectComplaint: (c: ComplaintRecord) => void;
}

export function ComplaintsTableView({
  title,
  subtitle,
  role,
  complaints,
  onSelectComplaint,
}: ComplaintsTableViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.roomNumber.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, statusFilter, categoryFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#0B2E59]">{title}</h2>
        <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
      </div>

      {/* Filters bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, building, student..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No complaints match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">Complaint ID</th>
                  <th className="py-3 px-4">Problem &amp; Category</th>
                  {role !== 'student' && <th className="py-3 px-4">Student</th>}
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Technician</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((cmp) => (
                  <tr key={cmp.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0B2E59] whitespace-nowrap">
                      {cmp.code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5 min-w-[200px]">
                        <span className="text-[#0284C7] shrink-0">
                          <CategoryIcon category={cmp.category} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F172A] truncate max-w-[260px]">
                            {cmp.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {cmp.category} · {cmp.priority}
                          </p>
                        </div>
                      </div>
                    </td>
                    {role !== 'student' && (
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {cmp.studentName}
                      </td>
                    )}
                    <td className="py-3.5 px-4">
                      <p className="text-slate-800 whitespace-nowrap">{cmp.location}</p>
                      <p className="text-xs text-slate-500">{cmp.roomNumber}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatShortDate(cmp.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {cmp.assignedTechnicianName || 'Unassigned'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusLabel status={cmp.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectComplaint(cmp)}
                        aria-label={`View ${cmp.code}`}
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
      </div>
    </div>
  );
}
