import React, { useState } from 'react';
import { Download, KeyRound, Plus, Printer, UserPlus } from 'lucide-react';
import { api } from '../lib/api.ts';
import {
  COMPLAINT_CATEGORIES,
  type DashboardSummary,
  type SafeUser,
  type TechnicianRecord,
} from '../types.ts';
import { formatShortDate } from './ui.tsx';

export function ManageStudentsView({
  students,
}: {
  students: Array<SafeUser & { totalComplaints: number; resolvedComplaints: number }>;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#0B2E59]">Registered Students</h2>
        <p className="text-sm text-slate-600 mt-1">
          View all student accounts and their maintenance report activity.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Student Name</th>
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Submitted</th>
                <th className="py-3 px-6 text-right">Resolved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {students.map((stu) => (
                <tr key={stu.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3.5 px-6 font-semibold text-[#0F172A] whitespace-nowrap">
                    {stu.fullName}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {stu.studentId || '—'}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                    {stu.department || 'General'}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{stu.email}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatShortDate(stu.createdAt)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-[#0B2E59] tabular-nums">
                    {stu.totalComplaints}
                  </td>
                  <td className="py-3.5 px-6 text-right font-semibold text-emerald-700 tabular-nums">
                    {stu.resolvedComplaints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ManageTechniciansView({
  technicians,
  onUpdated,
}: {
  technicians: TechnicianRecord[];
  onUpdated: (list: TechnicianRecord[]) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState<string>(COMPLAINT_CATEGORIES[0]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [resetId, setResetId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await api.createTechnician({ fullName, email, phone, specialty, password });
      onUpdated(res.technicians);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setShowAdd(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add technician.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvailability(id: string, availability: 'Available' | 'Busy' | 'Off Duty') {
    try {
      const res = await api.updateTechnician(id, { availability });
      onUpdated(res.technicians);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update availability.');
    }
  }

  async function handleResetPassword(e: React.FormEvent, id: string) {
    e.preventDefault();
    setError(null);
    setResetMessage(null);
    try {
      const res = await api.updateTechnician(id, { password: resetPassword });
      onUpdated(res.technicians);
      setResetId(null);
      setResetPassword('');
      setResetMessage('Technician login password updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B2E59]">Manage Technicians</h2>
          <p className="text-sm text-slate-600 mt-1">
            Add maintenance technicians, update duty status, and issue or reset login credentials.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Technician
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
          {error}
        </div>
      )}

      {resetMessage && (
        <div className="p-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
          {resetMessage}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#0B2E59] font-semibold">
            <UserPlus className="w-4 h-4" />
            <h3>Register New Technician Account</h3>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
            />
            <input
              type="email"
              required
              placeholder="Work email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
            />
            <input
              type="tel"
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
            />
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="General Maintenance">General Maintenance</option>
            </select>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Login password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] cursor-pointer"
              >
                {saving ? 'Saving...' : 'Create Account'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-3 py-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Technician</th>
                <th className="py-3 px-4">Specialty</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Availability</th>
                <th className="py-3 px-4 text-right">Assigned</th>
                <th className="py-3 px-4 text-right">Resolved</th>
                <th className="py-3 px-6 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {technicians.map((tech) => (
                <React.Fragment key={tech.id}>
                  <tr className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-6">
                      <p className="font-semibold text-[#0F172A]">{tech.fullName}</p>
                      <p className="text-xs text-slate-500">{tech.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {tech.specialty}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {tech.phone || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Availability for ${tech.fullName}`}
                        value={tech.availability}
                        onChange={(e) =>
                          handleAvailability(
                            tech.id,
                            e.target.value as 'Available' | 'Busy' | 'Off Duty'
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md"
                      >
                        <option value="Available">Available</option>
                        <option value="Busy">Busy</option>
                        <option value="Off Duty">Off Duty</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[#0B2E59] tabular-nums">
                      {tech.assignedCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-emerald-700 tabular-nums">
                      {tech.resolvedCount}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setResetId(resetId === tech.id ? null : tech.id);
                          setResetPassword('');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:text-[#0B2E59] cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        {tech.hasPassword ? 'Reset password' : 'Set password'}
                      </button>
                    </td>
                  </tr>
                  {resetId === tech.id && (
                    <tr className="bg-sky-50/60">
                      <td colSpan={7} className="px-6 py-3">
                        <form
                          onSubmit={(e) => handleResetPassword(e, tech.id)}
                          className="flex flex-wrap items-center gap-3"
                        >
                          <span className="text-xs font-medium text-slate-700">
                            Set login password for {tech.fullName}:
                          </span>
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={resetPassword}
                            onChange={(e) => setResetPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] cursor-pointer"
                          >
                            Save password
                          </button>
                          <button
                            type="button"
                            onClick={() => setResetId(null)}
                            className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </form>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReportsView({ summary }: { summary: DashboardSummary }) {
  const [exportError, setExportError] = useState<string | null>(null);

  async function handleExport() {
    setExportError(null);
    try {
      await api.downloadCsvReport();
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export CSV.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-[#0B2E59]">Maintenance Reports</h2>
          <p className="text-sm text-slate-600 mt-1">
            Review performance across categories and buildings, or export records for university administration.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0B2E59] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {exportError && (
        <div role="alert" className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
          {exportError}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Logged Reports</p>
          <p className="text-2xl font-bold text-[#0B2E59] tabular-nums mt-1">{summary.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Completed Repairs</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{summary.resolved}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Open Backlog</p>
          <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {summary.pending + summary.approved + summary.assigned + summary.inProgress}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Resolution Rate</p>
          <p className="text-2xl font-bold text-[#0284C7] tabular-nums mt-1">
            {summary.resolutionRate.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0B2E59]">Breakdown by Category</h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-100 text-xs text-slate-500">
                <th className="py-2.5 px-6">Category</th>
                <th className="py-2.5 px-4 text-right">Reports</th>
                <th className="py-2.5 px-6 text-right">Resolved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.byCategory.map((row) => (
                <tr key={row.category}>
                  <td className="py-3 px-6 font-medium text-slate-800">{row.category}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-700">{row.count}</td>
                  <td className="py-3 px-6 text-right tabular-nums font-semibold text-emerald-700">
                    {row.resolved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0B2E59]">Breakdown by Building</h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-100 text-xs text-slate-500">
                <th className="py-2.5 px-6">Campus Location</th>
                <th className="py-2.5 px-4 text-right">Reports</th>
                <th className="py-2.5 px-6 text-right">Resolved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.byLocation.map((row) => (
                <tr key={row.location}>
                  <td className="py-3 px-6 font-medium text-slate-800">{row.location}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-700">{row.count}</td>
                  <td className="py-3 px-6 text-right tabular-nums font-semibold text-emerald-700">
                    {row.resolved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
