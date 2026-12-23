import React, { useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import {
  CAMPUS_LOCATIONS,
  COMPLAINT_CATEGORIES,
  type ComplaintRecord,
} from '../types.ts';

interface SubmitComplaintFormProps {
  onSubmitted: (complaint: ComplaintRecord) => void;
}

export function SubmitComplaintForm({ onSubmitted }: SubmitComplaintFormProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(COMPLAINT_CATEGORIES[0]);
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [roomNumber, setRoomNumber] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High' | 'Urgent'>('Medium');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<ComplaintRecord | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be under 5 MB.');
      return;
    }
    setError(null);
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImageDataUrl(null);
    setImageName('');
    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await api.createComplaint({
        title,
        category,
        location,
        roomNumber,
        priority,
        description,
        imageDataUrl: imageDataUrl || undefined,
      });
      setSuccess(res.complaint);
      setTitle('');
      setRoomNumber('');
      setDescription('');
      clearImage();
      onSubmitted(res.complaint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0B2E59]">Submit Maintenance Complaint</h2>
        <p className="text-sm text-slate-600 mt-1">
          Provide the exact campus location and a clear description so facilities staff can dispatch the right technician.
        </p>
      </div>

      {success && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-sm text-emerald-900">
            <p className="font-semibold">Report submitted successfully ({success.code})</p>
            <p className="mt-0.5 text-emerald-800">
              Your complaint has been logged as Pending and sent to the facilities office for review.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-6 p-3.5 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cmp-title">
            Problem Title
          </label>
          <input
            id="cmp-title"
            type="text"
            required
            minLength={4}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Broken wall outlet in rear study row"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cmp-category">
              Maintenance Category
            </label>
            <select
              id="cmp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cmp-priority">
              Priority Level
            </label>
            <select
              id="cmp-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'Low' | 'Medium' | 'High' | 'Urgent')}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
            >
              <option value="Low">Low — Cosmetic or non-urgent</option>
              <option value="Medium">Medium — Needs routine repair</option>
              <option value="High">High — Disrupts classes or access</option>
              <option value="Urgent">Urgent — Safety or active leak</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cmp-location">
              Campus Building / Location
            </label>
            <select
              id="cmp-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
            >
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cmp-room">
              Room / Floor / Area
            </label>
            <input
              id="cmp-room"
              type="text"
              maxLength={60}
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="e.g., Room B-204 or 2F East Washroom"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cmp-desc">
            Problem Description
          </label>
          <textarea
            id="cmp-desc"
            required
            rows={4}
            minLength={10}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what is broken, when you noticed it, and any safety concern..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Photo Attachment (optional, JPEG/PNG/WebP up to 5 MB)
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {!imageDataUrl ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full border border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 hover:bg-sky-50/50 hover:border-[#0284C7] hover:text-[#0B2E59] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-6 h-6 mb-2" />
              <span className="text-sm font-medium">Click to attach a photo of the issue</span>
              <span className="text-xs text-slate-400 mt-0.5">Helps technicians bring the right tools</span>
            </button>
          ) : (
            <div className="flex items-center gap-4 p-3 border border-slate-200 rounded-lg bg-[#F5F8FC]">
              <img
                src={imageDataUrl}
                alt="Preview of uploaded issue"
                className="w-20 h-16 object-cover rounded border border-slate-200 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-800 truncate">{imageName}</p>
                <p className="text-xs text-slate-500">Ready to upload</p>
              </div>
              <button
                type="button"
                onClick={clearImage}
                className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                aria-label="Remove attached photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
