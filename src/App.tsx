/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ManageStudentsView,
  ManageTechniciansView,
  ReportsView,
} from './components/AdminManagementViews.tsx';
import { AuthView } from './components/AuthView.tsx';
import { ComplaintDetailModal } from './components/ComplaintDetailModal.tsx';
import { ComplaintsTableView } from './components/ComplaintsTableView.tsx';
import { DashboardOverview } from './components/DashboardOverview.tsx';
import { DashboardShell, type DashboardTab } from './components/DashboardShell.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { SubmitComplaintForm } from './components/SubmitComplaintForm.tsx';
import { api, setAuthToken } from './lib/api.ts';
import type {
  AuthStatusResponse,
  ComplaintRecord,
  DashboardSummary,
  NotificationRecord,
  SafeUser,
  TechnicianRecord,
  UserRole,
} from './types.ts';

type Screen = 'landing' | 'auth' | 'dashboard';

const EMPTY_SUMMARY: DashboardSummary = {
  total: 0,
  pending: 0,
  approved: 0,
  assigned: 0,
  inProgress: 0,
  resolved: 0,
  rejected: 0,
  resolutionRate: 0,
  byCategory: [],
  byLocation: [],
  byMonth: [],
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('student');
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);

  const [user, setUser] = useState<SafeUser | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [summary, setSummary] = useState<DashboardSummary>(EMPTY_SUMMARY);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [students, setStudents] = useState<
    Array<SafeUser & { totalComplaints: number; resolvedComplaints: number }>
  >([]);
  const [technicians, setTechnicians] = useState<TechnicianRecord[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setAuthStatus(status);
    } catch {
      // ignore transient error on public landing
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const loadDashboardData = useCallback(async (currentUser: SafeUser) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [sumRes, cmpRes, ntfRes] = await Promise.all([
        api.getSummary(),
        api.getComplaints(),
        api.getNotifications(),
      ]);
      setSummary(sumRes);
      setComplaints(cmpRes.complaints);
      setNotifications(ntfRes.notifications);

      if (currentUser.role === 'admin') {
        const [stuRes, techRes] = await Promise.all([
          api.getStudents(),
          api.getTechnicians(),
        ]);
        setStudents(stuRes.students);
        setTechnicians(techRes.technicians);
      } else {
        setStudents([]);
        setTechnicians([]);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  function handleOpenAuth(mode: 'login' | 'register', role: UserRole = 'student') {
    setAuthMode(mode);
    setAuthRole(role);
    setScreen('auth');
  }

  function handleAuthenticated(loggedInUser: SafeUser) {
    setUser(loggedInUser);
    setActiveTab('overview');
    setScreen('dashboard');
    void loadDashboardData(loggedInUser);
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // proceed with clearing memory session
    }
    setAuthToken(null);
    setUser(null);
    setComplaints([]);
    setNotifications([]);
    setSelectedComplaint(null);
    setScreen('landing');
    void refreshAuthStatus();
  }

  async function handleMarkAllRead() {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  }

  function handleComplaintCreated() {
    if (user) {
      void loadDashboardData(user);
      void refreshAuthStatus();
    }
  }

  function handleComplaintUpdated(updated: ComplaintRecord) {
    setSelectedComplaint(updated);
    if (user) {
      void loadDashboardData(user);
      void refreshAuthStatus();
    }
  }

  function handleComplaintDeleted() {
    setSelectedComplaint(null);
    if (user) {
      void loadDashboardData(user);
      void refreshAuthStatus();
    }
  }

  if (screen === 'landing') {
    return <LandingPage stats={authStatus} onOpenAuth={handleOpenAuth} />;
  }

  if (screen === 'auth' || !user) {
    return (
      <AuthView
        initialMode={authMode}
        initialRole={authRole}
        authStatus={authStatus}
        onAuthenticated={handleAuthenticated}
        onBackHome={() => setScreen('landing')}
        onRefreshStatus={() => void refreshAuthStatus()}
      />
    );
  }

  return (
    <DashboardShell
      user={user}
      activeTab={activeTab}
      notifications={notifications}
      onTabChange={setActiveTab}
      onMarkAllRead={() => void handleMarkAllRead()}
      onLogout={() => void handleLogout()}
    >
      {dataError && (
        <div
          role="alert"
          className="mb-5 p-3.5 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
        >
          {dataError}
        </div>
      )}

      {loadingData && complaints.length === 0 ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-20 bg-white border border-slate-200 rounded-xl" />
            ))}
          </div>
          <div className="h-80 bg-white border border-slate-200 rounded-xl" />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <DashboardOverview
              role={user.role}
              summary={summary}
              complaints={complaints}
              studentCount={students.length}
              technicianCount={technicians.length}
              onSelectComplaint={setSelectedComplaint}
              onViewAll={() =>
                setActiveTab(
                  user.role === 'admin'
                    ? 'manage-complaints'
                    : user.role === 'technician'
                    ? 'assigned-tasks'
                    : 'my-complaints'
                )
              }
              onQuickSubmit={() => setActiveTab('submit')}
            />
          )}

          {activeTab === 'submit' && user.role === 'student' && (
            <SubmitComplaintForm onSubmitted={handleComplaintCreated} />
          )}

          {activeTab === 'my-complaints' && user.role === 'student' && (
            <ComplaintsTableView
              title="My Complaints"
              subtitle="Track every maintenance issue you have reported and check technician progress."
              role="student"
              complaints={complaints}
              onSelectComplaint={setSelectedComplaint}
            />
          )}

          {activeTab === 'manage-complaints' && user.role === 'admin' && (
            <ComplaintsTableView
              title="Manage Complaints"
              subtitle="Review incoming reports, approve work orders, assign technicians, or remove duplicates."
              role="admin"
              complaints={complaints}
              onSelectComplaint={setSelectedComplaint}
            />
          )}

          {activeTab === 'assigned-tasks' && user.role === 'technician' && (
            <ComplaintsTableView
              title="Assigned Maintenance Tasks"
              subtitle="Inspect assigned campus repairs, log progress notes, and mark completed tasks as Resolved."
              role="technician"
              complaints={complaints}
              onSelectComplaint={setSelectedComplaint}
            />
          )}

          {activeTab === 'students' && user.role === 'admin' && (
            <ManageStudentsView students={students} />
          )}

          {activeTab === 'technicians' && user.role === 'admin' && (
            <ManageTechniciansView
              technicians={technicians}
              onUpdated={(next) => {
                setTechnicians(next);
                void refreshAuthStatus();
              }}
            />
          )}

          {activeTab === 'reports' && user.role === 'admin' && (
            <ReportsView summary={summary} />
          )}
        </>
      )}

      {selectedComplaint && (
        <ComplaintDetailModal
          complaint={selectedComplaint}
          role={user.role}
          technicians={technicians}
          onClose={() => setSelectedComplaint(null)}
          onUpdated={handleComplaintUpdated}
          onDeleted={handleComplaintDeleted}
        />
      )}
    </DashboardShell>
  );
}
