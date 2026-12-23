import React, { useState } from 'react';
import { Calendar, MapPin, Trash2, UserCheck, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import {
  COMPLAINT_STATUSES,
  type ComplaintRecord,
  type ComplaintStatus,
  type TechnicianRecord,
  type UserRole,
} from '../types.ts';
import {
  CategoryIcon,
  ResilientImage,
  StatusLabel,
  formatDateTime,
  formatShortDate,
} from './ui.tsx';

interface ComplaintDetailModalProps {
  complaint: ComplaintRecord;
  role: UserRole;
  technicians: TechnicianRecord[];
  onClose: () => void;
  onUpdated: (updated: ComplaintRecord) => void;
  onDeleted: (deletedId: string) => void;
}

export function ComplaintDetailModal({
  complaint,
  role,
  technicians,
  onClose,
  onUpdated,
  onDeleted,
}: ComplaintDetailModalProps) {
  const [status, setStatus] = useState<ComplaintStatus>(complaint.status);
  const [note, setNote] = useState('');
  const [selectedTechId, setSelectedTechId] = useState(
    complaint.assignedTechnicianId || (technicians[0]?.id ?? '')
  );
  const [dueDate, setDueDate] = useState(complaint.assignment?.dueDate?.slice(0, 10) || '');
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const allowedStatuses: ComplaintStatus[] =
    role === 'technician'
      ? ['Assigned', 'In Progress', 'Resolved']
      : COMPLAINT_STATUSES;

  async function handleStatusSave(e: React.FormEvent) {
    e.preventDefault();
    setSavingStatus(true);
    setFeedback(null);
    try {
      const res = await api.updateComplaintStatus(complaint.id, { status, note });
      setNote('');
      setFeedback({ type: 'ok', text: `Updated status to ${status}.` });
      onUpdated(res.complaint);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update complaint status.',
      });
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTechId) return;
    setSavingAssign(true);
    setFeedback(null);
    try {
      const res = await api.assignComplaint(complaint.id, {
        technicianId: selectedTechId,
        dueDate: dueDate || undefined,
        note: note || undefined,
      });
      setStatus(res.complaint.status);
      setNote('');
      setFeedback({
        type: 'ok',
        text: `Assigned to ${res.complaint.assignedTechnicianName || 'technician'}.`,
      });
      onUpdated(res.complaint);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to assign technician.',
      });
    } finally {
      setSavingAssign(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setFeedback(null);
    try {
      await api.deleteComplaint(complaint.id);
      onDeleted(complaint.id);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete complaint.',
      });
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Complaint details ${complaint.code}`}
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mb-1">
              <span className="font-mono font-semibold text-[#0B2E59]">{complaint.code}</span>
              <span aria-hidden="true">·</span>
              <span>{complaint.category}</span>
              <span aria-hidden="true">·</span>
              <StatusLabel status={complaint.status} />
            </div>
            <h2 className="text-lg font-bold text-[#0F172A] leading-snug">{complaint.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {feedback && (
            <div
              className={`px-4 py-2.5 text-sm rounded-lg border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Core Info */}
          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Problem Description</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{complaint.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="font-medium text-slate-800 flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                    <span className="truncate">{complaint.location}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{complaint.roomNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Submitted</p>
                  <p className="font-medium text-slate-800 flex items-center gap-1.5 mt-0.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                    {formatShortDate(complaint.createdAt)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Priority: {complaint.priority}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Reported By</p>
                  <p className="font-medium text-slate-800 mt-0.5">{complaint.studentName}</p>
                  {complaint.studentCode && (
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{complaint.studentCode}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500">Assigned Technician</p>
                  <p className="font-medium text-slate-800 flex items-center gap-1.5 mt-0.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                    <span className="truncate">
                      {complaint.assignedTechnicianName || 'Unassigned'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="md:col-span-5">
              {complaint.imageUrl ? (
                <ResilientImage
                  src={complaint.imageUrl}
                  alt={`Attachment for ${complaint.title}`}
                  fallbackTitle={complaint.category}
                  className="w-full h-48 object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <div className="w-full h-40 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                  <CategoryIcon category={complaint.category} className="w-7 h-7 mb-2" />
                  <span className="text-xs">No photo attached</span>
                </div>
              )}
            </div>
          </div>

          {/* Admin Assign Section */}
          {role === 'admin' && technicians.length > 0 && (
            <form
              onSubmit={handleAssign}
              className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-[#0B2E59]">Assign Technician</h3>
              <div className="grid sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="assign-tech">
                    Technician
                  </label>
                  <select
                    id="assign-tech"
                    value={selectedTechId}
                    onChange={(e) => setSelectedTechId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
                  >
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.specialty})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="assign-due">
                    Target Date
                  </label>
                  <input
                    id="assign-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={savingAssign}
                    className="w-full px-4 py-2 text-sm font-semibold text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {savingAssign ? 'Saving...' : 'Assign'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Admin / Technician Status & Notes Update */}
          {(role === 'admin' || role === 'technician') && (
            <form
              onSubmit={handleStatusSave}
              className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-[#0B2E59]">
                {role === 'technician' ? 'Update Task Progress' : 'Update Complaint Status'}
              </h3>
              <div className="grid sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="upd-status">
                    Status
                  </label>
                  <select
                    id="upd-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
                  >
                    {allowedStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-8">
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="upd-note">
                    Maintenance Note
                  </label>
                  <input
                    id="upd-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add inspection findings, parts ordered, or completion details..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {role === 'admin' ? (
                  <div>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete report
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-rose-700 font-medium">Confirm delete?</span>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={handleDelete}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 rounded hover:bg-rose-700 cursor-pointer"
                        >
                          {deleting ? 'Removing...' : 'Yes, delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={savingStatus}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {savingStatus ? 'Updating...' : 'Save Update'}
                </button>
              </div>
            </form>
          )}

          {/* Maintenance Updates History */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2E59] mb-3">
              Activity &amp; Maintenance Updates
            </h3>
            {complaint.updates.length === 0 ? (
              <p className="text-sm text-slate-500">No updates recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {complaint.updates.map((upd) => (
                  <div key={upd.id} className="p-3.5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-slate-800">{upd.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{upd.authorRole}</span>
                        <span aria-hidden="true">·</span>
                        <StatusLabel status={upd.status} />
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{upd.note}</p>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                      {formatDateTime(upd.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
