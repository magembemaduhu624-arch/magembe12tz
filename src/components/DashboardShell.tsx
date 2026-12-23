import React, { useState } from 'react';
import {
  Bell,
  Building2,
  ClipboardList,
  FileBarChart2,
  Home,
  LogOut,
  Menu,
  PlusCircle,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { NotificationRecord, SafeUser } from '../types.ts';
import { formatDateTime } from './ui.tsx';

export type DashboardTab =
  | 'overview'
  | 'submit'
  | 'my-complaints'
  | 'manage-complaints'
  | 'students'
  | 'technicians'
  | 'reports'
  | 'assigned-tasks';

interface NavItem {
  id: DashboardTab;
  label: string;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  user: SafeUser;
  activeTab: DashboardTab;
  notifications: NotificationRecord[];
  onTabChange: (tab: DashboardTab) => void;
  onMarkAllRead: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function DashboardShell({
  user,
  activeTab,
  notifications,
  onTabChange,
  onMarkAllRead,
  onLogout,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems: NavItem[] =
    user.role === 'student'
      ? [
          { id: 'overview', label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
          { id: 'submit', label: 'Submit Complaint', icon: <PlusCircle className="w-4 h-4" /> },
          { id: 'my-complaints', label: 'My Complaints', icon: <ClipboardList className="w-4 h-4" /> },
        ]
      : user.role === 'technician'
      ? [
          { id: 'overview', label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
          { id: 'assigned-tasks', label: 'Assigned Tasks', icon: <Wrench className="w-4 h-4" /> },
        ]
      : [
          { id: 'overview', label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
          { id: 'manage-complaints', label: 'Complaints', icon: <ClipboardList className="w-4 h-4" /> },
          { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
          { id: 'technicians', label: 'Technicians', icon: <Wrench className="w-4 h-4" /> },
          { id: 'reports', label: 'Reports', icon: <FileBarChart2 className="w-4 h-4" /> },
        ];

  const roleLabel =
    user.role === 'admin'
      ? 'Administrator'
      : user.role === 'technician'
      ? 'Technician'
      : 'Student';

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen flex bg-[#F5F8FC]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Dark Blue Sidebar (matching screenshot aesthetic) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-gradient-to-b from-[#0B2E59] via-[#0F3D7A] to-[#114B93] text-white flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-6 pt-6 pb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <Building2 className="w-4 h-4 text-sky-200" />
            </div>
            <div>
              <p className="font-bold tracking-tight text-base leading-none">FIX CAMPUS</p>
              <p className="text-[11px] text-sky-200/80 mt-0.5">Maintenance System</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-sky-100 hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User profile header inside sidebar */}
        <div className="mx-4 mb-5 px-3 py-3 rounded-xl bg-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sky-400/25 border border-sky-200/40 flex items-center justify-center text-xs font-bold shrink-0">
            {initials || 'FC'}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-sky-200/80 leading-none mb-1">{roleLabel}</p>
            <p className="text-sm font-semibold truncate leading-tight">{user.fullName}</p>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#0B2E59] shadow-sm'
                    : 'text-sky-100/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-sky-100 hover:bg-white/10 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-5 sm:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0B2E59] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 leading-none truncate">
                {user.fullName}
              </p>
              <h1 className="text-lg font-bold text-[#0B2E59] leading-tight truncate">
                {activeTab === 'overview' ? 'Welcome Back' : navItems.find((n) => n.id === activeTab)?.label || 'FIX CAMPUS'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            {user.role === 'student' && activeTab !== 'submit' && (
              <button
                type="button"
                onClick={() => onTabChange('submit')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                New Report
              </button>
            )}

            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative p-2 text-slate-600 hover:text-[#0B2E59] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0284C7] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setNotifOpen(false)}
                />
                <div className="absolute right-0 top-12 z-40 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#0B2E59]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-xs font-medium text-[#0284C7] hover:text-[#0B2E59] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${n.isRead ? 'bg-white' : 'bg-sky-50/70'}`}
                        >
                          <p className="font-semibold text-slate-800">{n.title}</p>
                          <p className="text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-slate-400 mt-1 tabular-nums">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1320px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
