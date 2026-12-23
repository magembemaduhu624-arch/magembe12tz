import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, ShieldCheck, Users, Wrench } from 'lucide-react';
import { api, setAuthToken } from '../lib/api.ts';
import type { AuthStatusResponse, SafeUser, UserRole } from '../types.ts';

interface AuthViewProps {
  initialMode: 'login' | 'register';
  initialRole: UserRole;
  authStatus: AuthStatusResponse | null;
  onAuthenticated: (user: SafeUser) => void;
  onBackHome: () => void;
  onRefreshStatus: () => void;
}

const ROLE_OPTIONS: Array<{ id: UserRole; label: string; icon: React.ReactNode }> = [
  { id: 'student', label: 'Student', icon: <Users className="w-4 h-4" /> },
  { id: 'admin', label: 'Administrator', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'technician', label: 'Technician', icon: <Wrench className="w-4 h-4" /> },
];

export function AuthView({
  initialMode,
  initialRole,
  authStatus,
  onAuthenticated,
  onBackHome,
  onRefreshStatus,
}: AuthViewProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>(
    initialRole === 'student' ? initialMode : 'login'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login / Admin Claim fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');

  const isAdminFirstRunSetup =
    role === 'admin' && Boolean(authStatus?.needsAdminSetup) && !authStatus?.adminPasscodeConfigured;

  function switchRole(next: UserRole) {
    setRole(next);
    setError(null);
    if (next !== 'student') {
      setMode('login');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isAdminFirstRunSetup) {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const res = await api.setupAdmin({ fullName, email, password });
        setAuthToken(res.token);
        onRefreshStatus();
        onAuthenticated(res.user);
        return;
      }

      if (mode === 'register' && role === 'student') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const res = await api.registerStudent({
          fullName,
          email,
          studentId,
          department,
          phone,
          password,
        });
        setAuthToken(res.token);
        onRefreshStatus();
        onAuthenticated(res.user);
        return;
      }

      const res = await api.login({ email, password, role });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] grid lg:grid-cols-12">
      {/* Left university branding panel */}
      <aside className="hidden lg:flex lg:col-span-5 bg-[#0B2E59] text-white p-12 flex-col justify-between">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm text-sky-200 hover:text-white transition-colors mb-12 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </button>
          <p className="text-sm font-semibold text-sky-300 mb-3">FIX CAMPUS Portal</p>
          <h1 className="text-3xl font-bold leading-tight mb-4" style={{ textWrap: 'balance' }}>
            Campus Maintenance &amp; Problem Reporting System
          </h1>
          <p className="text-sm text-sky-100/80 leading-relaxed max-w-sm">
            Secure role-based access for university students reporting facility issues,
            administrators coordinating dispatch, and technicians resolving work orders.
          </p>
        </div>

        <div className="border-t border-white/15 pt-6 space-y-3 text-xs text-sky-100/75">
          <div className="flex items-center justify-between">
            <span>Completed repairs</span>
            <span className="font-mono text-white tabular-nums">
              {authStatus ? authStatus.resolvedTotal : 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Registered students</span>
            <span className="font-mono text-white tabular-nums">
              {authStatus ? authStatus.studentCount : 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Active technicians</span>
            <span className="font-mono text-white tabular-nums">
              {authStatus ? authStatus.technicianCount : 0}
            </span>
          </div>
        </div>
      </aside>

      {/* Right form panel */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <button
            type="button"
            onClick={onBackHome}
            className="lg:hidden inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#0B2E59] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to FIX CAMPUS
          </button>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#0B2E59]">
                {isAdminFirstRunSetup
                  ? 'Set up Administrator account'
                  : mode === 'register'
                  ? 'Student Registration'
                  : `${role === 'admin' ? 'Administrator' : role === 'technician' ? 'Technician' : 'Student'} Sign In`}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {isAdminFirstRunSetup
                  ? 'First-run setup: create the primary facilities administrator credentials. This locks automatically once claimed.'
                  : mode === 'register'
                  ? 'Create your student account to submit and track campus maintenance reports.'
                  : role === 'technician'
                  ? 'Sign in with the technician account credentials issued by your administrator.'
                  : role === 'admin' && authStatus?.adminPasscodeConfigured
                  ? 'Sign in using the configured administrator passcode.'
                  : 'Enter your campus email and password to access your dashboard.'}
              </p>
            </div>

            {/* Role segmented selector */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-6" role="tablist">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={role === opt.id}
                  onClick={() => switchRole(opt.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    role === opt.id
                      ? 'bg-white text-[#0B2E59] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label === 'Administrator' ? 'Admin' : opt.label}</span>
                </button>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {(isAdminFirstRunSetup || mode === 'register') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-fullname">
                    Full Name
                  </label>
                  <input
                    id="fc-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={role === 'admin' ? 'e.g., Dr. Evelyn Harper' : 'e.g., Jordan Boateng'}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                  />
                </div>
              )}

              {!(role === 'admin' && authStatus?.adminPasscodeConfigured && !isAdminFirstRunSetup) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-email">
                    University Email
                  </label>
                  <input
                    id="fc-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      role === 'admin'
                        ? 'admin@fixcampus.edu'
                        : role === 'technician'
                        ? 'technician@facilities.edu'
                        : 'student@campus.edu'
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                  />
                </div>
              )}

              {mode === 'register' && role === 'student' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-stuid">
                      Student ID
                    </label>
                    <input
                      id="fc-stuid"
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="CS-2026-0142"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-phone">
                      Phone Number
                    </label>
                    <input
                      id="fc-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                    />
                  </div>
                </div>
              )}

              {mode === 'register' && role === 'student' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-dept">
                    Department / Faculty
                  </label>
                  <input
                    id="fc-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Computer Science"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-password">
                  {role === 'admin' && authStatus?.adminPasscodeConfigured && !isAdminFirstRunSetup
                    ? 'Administrator Passcode'
                    : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="fc-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isAdminFirstRunSetup ? 8 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isAdminFirstRunSetup ? 'Minimum 8 characters' : 'Enter your password'}
                    className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {(isAdminFirstRunSetup || mode === 'register') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="fc-confirm">
                    Confirm Password
                  </label>
                  <input
                    id="fc-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : isAdminFirstRunSetup
                  ? 'Create Administrator Account'
                  : mode === 'register'
                  ? 'Complete Registration'
                  : 'Sign In to Portal'}
              </button>
            </form>

            {role === 'student' && (
              <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
                {mode === 'login' ? (
                  <>
                    New to FIX CAMPUS?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError(null);
                      }}
                      className="font-semibold text-[#0284C7] hover:text-[#0B2E59] cursor-pointer"
                    >
                      Register as a student
                    </button>
                  </>
                ) : (
                  <>
                    Already registered?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError(null);
                      }}
                      className="font-semibold text-[#0284C7] hover:text-[#0B2E59] cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            )}

            {role === 'technician' && (
              <p className="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-500 text-center">
                Need credentials? Administrators create technician logins inside Manage Technicians.
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
