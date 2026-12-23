import type {
  AuthStatusResponse,
  ComplaintRecord,
  ComplaintStatus,
  DashboardSummary,
  NotificationRecord,
  SafeUser,
  TechnicianRecord,
  UserRole,
} from '../types.ts';

// Hold session token strictly in JS memory (never localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData.error) message = errData.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  getAuthStatus: () => request<AuthStatusResponse>('/api/auth/status'),

  setupAdmin: (payload: { fullName: string; email: string; password: string }) =>
    request<{ token: string; user: SafeUser }>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerStudent: (payload: {
    fullName: string;
    email: string;
    studentId: string;
    department: string;
    phone: string;
    password: string;
  }) =>
    request<{ token: string; user: SafeUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string; role: UserRole }) =>
    request<{ token: string; user: SafeUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: SafeUser }>('/api/auth/me'),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getSummary: () => request<DashboardSummary>('/api/dashboard/summary'),

  getComplaints: (params?: { status?: string; category?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.status && params.status !== 'All') search.set('status', params.status);
    if (params?.category && params.category !== 'All') search.set('category', params.category);
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    return request<{ complaints: ComplaintRecord[] }>(`/api/complaints${qs ? `?${qs}` : ''}`);
  },

  createComplaint: (payload: {
    title: string;
    category: string;
    location: string;
    roomNumber: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High' | 'Urgent';
    imageDataUrl?: string;
  }) =>
    request<{ complaint: ComplaintRecord }>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateComplaintStatus: (id: string, payload: { status: ComplaintStatus; note: string }) =>
    request<{ complaint: ComplaintRecord }>(`/api/complaints/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  assignComplaint: (
    id: string,
    payload: { technicianId: string; dueDate?: string; note?: string }
  ) =>
    request<{ complaint: ComplaintRecord }>(`/api/complaints/${encodeURIComponent(id)}/assign`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteComplaint: (id: string) =>
    request<{ ok: boolean }>(`/api/complaints/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getStudents: () =>
    request<{
      students: Array<SafeUser & { totalComplaints: number; resolvedComplaints: number }>;
    }>('/api/students'),

  getTechnicians: () => request<{ technicians: TechnicianRecord[] }>('/api/technicians'),

  createTechnician: (payload: {
    fullName: string;
    email: string;
    phone: string;
    specialty: string;
    password: string;
  }) =>
    request<{ technicians: TechnicianRecord[] }>('/api/technicians', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTechnician: (
    id: string,
    payload: { availability?: 'Available' | 'Busy' | 'Off Duty'; password?: string }
  ) =>
    request<{ technicians: TechnicianRecord[] }>(`/api/technicians/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getNotifications: () => request<{ notifications: NotificationRecord[] }>('/api/notifications'),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  downloadCsvReport: async () => {
    const headers = new Headers();
    if (memoryToken) headers.set('Authorization', `Bearer ${memoryToken}`);
    const res = await fetch('/api/reports/export', { headers });
    if (!res.ok) throw new Error('Unable to export report.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fix-campus-maintenance-report.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
