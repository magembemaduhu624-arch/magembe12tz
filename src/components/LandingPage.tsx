import React from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { COMPLAINT_CATEGORIES, type AuthStatusResponse, type UserRole } from '../types.ts';
import { CategoryIcon, ResilientImage } from './ui.tsx';

interface LandingPageProps {
  stats: AuthStatusResponse | null;
  onOpenAuth: (mode: 'login' | 'register', role?: UserRole) => void;
}

const HERO_IMG = '/src/assets/images/hero_university_campus_1798019957756.jpg';

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Electricity: 'Lighting fixtures, outlets, circuit breakers, and backup generators.',
  'Water Supply': 'Low pressure, broken valves, pipe leaks, and drinking stations.',
  Furniture: 'Lecture desks, lab stools, residence beds, and seminar seating.',
  'Classroom Maintenance': 'Projectors, whiteboards, podium mounts, and acoustic panels.',
  Washrooms: 'Faucets, flush systems, drainage lines, and ventilation units.',
  'Internet and Networking': 'Campus Wi-Fi access points, Ethernet ports, and lab switches.',
  'Building Maintenance': 'Doors, locks, stairwells, roofing leaks, and exterior walkways.',
  'Other Problems': 'Grounds hazards, signage repairs, and miscellaneous facility needs.',
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Submit a maintenance report',
    desc: 'Students select a category, building location, priority level, and attach a photo directly from phone or desktop.',
  },
  {
    num: '02',
    title: 'Administrator review and approval',
    desc: 'Estates staff verify the report, filter duplicates, approve valid work orders, and schedule completion priority.',
  },
  {
    num: '03',
    title: 'Technician dispatch',
    desc: 'Reports are assigned to qualified electrical, plumbing, carpentry, or network technicians with clear task notes.',
  },
  {
    num: '04',
    title: 'Live tracking and resolution',
    desc: 'Students and administrators monitor status updates in real time through In Progress until the issue is marked Resolved.',
  },
];

export function LandingPage({ stats, onOpenAuth }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-white text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[#0B2E59] whitespace-nowrap shrink-0"
          >
            FIX CAMPUS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#about" className="hover:text-[#0B2E59] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#features" className="hover:text-[#0B2E59] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#0B2E59] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#contact" className="hover:text-[#0B2E59] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onOpenAuth('login', 'student')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-[1200px] mx-auto px-6 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#0284C7] mb-3">
                University Estates &amp; Facilities Portal
              </p>
              <h1
                className="text-[clamp(2.25rem,4vw,3.4rem)] font-bold leading-[1.1] tracking-tight text-[#0B2E59] mb-5"
                style={{ textWrap: 'balance' }}
              >
                Keep every campus building working smoothly
              </h1>
              <p className="text-base leading-relaxed text-slate-600 max-w-xl mb-8">
                FIX CAMPUS connects students, facilities administrators, and maintenance
                technicians in one unified reporting platform. Log classroom faults, water
                leaks, electrical outages, and network drops with photo evidence and clear
                resolution tracking.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'student')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Register as Student
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'admin')}
                  className="px-5 py-3 text-sm font-semibold text-[#0B2E59] bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Staff &amp; Technician Portal
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[280px] lg:min-h-[380px]">
              <ResilientImage
                src={HERO_IMG}
                alt="Modern university campus courtyard with academic buildings and walkways"
                fallbackTitle="FIX CAMPUS University Facilities"
                className="w-full h-full object-cover rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* 4-column KPI strip below hero */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-12 pt-8 border-t border-slate-200">
            <div>
              <p className="text-3xl font-bold text-[#0B2E59] tabular-nums">
                {stats ? stats.resolvedTotal : 0}
              </p>
              <p className="text-sm text-slate-600 mt-1">Completed work orders</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#0B2E59] tabular-nums">
                {stats ? stats.studentCount : 0}
              </p>
              <p className="text-sm text-slate-600 mt-1">Registered students</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#0B2E59] tabular-nums">
                {stats ? stats.technicianCount : 0}
              </p>
              <p className="text-sm text-slate-600 mt-1">Campus technicians</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#0B2E59] tabular-nums">8</p>
              <p className="text-sm text-slate-600 mt-1">Maintenance categories</p>
            </div>
          </div>
        </section>

        {/* About the System */}
        <section id="about" className="bg-[#F5F8FC] border-y border-slate-200 py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-[#0284C7] mb-2">About FIX CAMPUS</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#0B2E59] mb-4" style={{ textWrap: 'balance' }}>
                Three dedicated portals built around accountability
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Paper logbooks and scattered emails slow down campus repairs. FIX CAMPUS gives
                every stakeholder clear visibility from the moment an issue is noticed until a
                technician closes the job.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                <div className="w-10 h-10 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-[#0B2E59] mb-2">Student Portal</h3>
                <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-5">
                  Submit maintenance requests with exact room numbers and photos, monitor status
                  updates, and receive alerts when repairs progress or complete.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'student')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B2E59] transition-colors cursor-pointer"
                >
                  Open Student Login
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                <div className="w-10 h-10 rounded-lg bg-[#0B2E59]/10 text-[#0B2E59] flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-[#0B2E59] mb-2">Administrator Console</h3>
                <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-5">
                  Approve or reject incoming reports, assign tasks to specialized technicians,
                  manage user rosters, and export CSV or printable maintenance reports.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'admin')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B2E59] transition-colors cursor-pointer"
                >
                  Open Admin Console
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                  <Wrench className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-[#0B2E59] mb-2">Technician Workspace</h3>
                <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-5">
                  Inspect assigned work orders, review student descriptions and photos, post
                  field maintenance notes, and mark repairs resolved on completion.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'technician')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B2E59] transition-colors cursor-pointer"
                >
                  Open Technician Login
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* System Features / Categories */}
        <section id="features" className="py-16 lg:py-20 max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-sm font-semibold text-[#0284C7] mb-2">Coverage Areas</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#0B2E59]">
                Eight maintenance categories across campus
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Every submitted complaint is routed by category and building so facilities leads
              can dispatch the right trade without delays.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-slate-200">
            {COMPLAINT_CATEGORIES.map((category) => (
              <div
                key={category}
                className="p-6 border-r border-b border-slate-200 hover:bg-[#F5F8FC] transition-colors"
              >
                <div className="text-[#0284C7] mb-3">
                  <CategoryIcon category={category} className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-[#0B2E59] mb-1.5">{category}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {CATEGORY_DESCRIPTIONS[category]}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-[#0B2E59] text-white py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-sky-300 mb-2">How It Works</p>
              <h2 className="text-3xl font-bold tracking-tight mb-3" style={{ textWrap: 'balance' }}>
                From issue report to completed repair in four clear steps
              </h2>
              <p className="text-sky-100/85 leading-relaxed">
                Every ticket advances through documented statuses: Pending, Approved, Assigned,
                In Progress, Resolved, or Rejected.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {WORKFLOW_STEPS.map((step) => (
                <div key={step.num} className="border-t border-white/20 pt-5">
                  <span className="font-mono text-sm font-medium text-sky-300 tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="text-lg font-semibold mt-2 mb-2">{step.title}</h3>
                  <p className="text-sm text-sky-100/80 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Information */}
        <section id="contact" className="py-16 lg:py-20 max-w-[1200px] mx-auto px-6">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-[#0284C7] mb-2">Contact Facilities</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#0B2E59] mb-4">
                Estates &amp; Maintenance Help Desk
              </h2>
              <p className="text-slate-600 leading-relaxed mb-6">
                For urgent electrical hazards, burst water mains, or locked safety exits, contact
                campus dispatch immediately alongside submitting a portal ticket.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('register', 'student')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2E59] rounded-lg hover:bg-[#11407A] transition-colors cursor-pointer"
              >
                Create Student Account
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
              <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-6">
                <MapPin className="w-5 h-5 text-[#0284C7] mb-3" />
                <h3 className="font-semibold text-[#0B2E59] mb-1">Facilities Office</h3>
                <p className="text-sm text-slate-600">
                  Administration Annex, Room 104<br />
                  Central University Campus
                </p>
              </div>
              <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-6">
                <Phone className="w-5 h-5 text-[#0284C7] mb-3" />
                <h3 className="font-semibold text-[#0B2E59] mb-1">Emergency Hotline</h3>
                <p className="text-sm text-slate-600 tabular-nums">
                  +1 (555) 810-2200 (24/7 Dispatch)<br />
                  Ext. 2200 from campus phones
                </p>
              </div>
              <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-6">
                <Mail className="w-5 h-5 text-[#0284C7] mb-3" />
                <h3 className="font-semibold text-[#0B2E59] mb-1">Support Email</h3>
                <p className="text-sm text-slate-600">
                  facilities@fixcampus.edu<br />
                  helpdesk@fixcampus.edu
                </p>
              </div>
              <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-6">
                <Clock className="w-5 h-5 text-[#0284C7] mb-3" />
                <h3 className="font-semibold text-[#0B2E59] mb-1">Desk Hours</h3>
                <p className="text-sm text-slate-600">
                  Monday to Friday: 7:30 AM – 6:00 PM<br />
                  Weekend on-call emergency team
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-[#F5F8FC] py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-[#0B2E59]">
            <Building2 className="w-4 h-4 text-[#0284C7]" />
            <span>FIX CAMPUS</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="hover:text-[#0B2E59] cursor-pointer"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'admin')}
              className="hover:text-[#0B2E59] cursor-pointer"
            >
              Administrator
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'technician')}
              className="hover:text-[#0B2E59] cursor-pointer"
            >
              Technician
            </button>
          </div>
          <p className="text-xs text-slate-500">
            <ClipboardCheck className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
            Campus Maintenance Management
          </p>
        </div>
      </footer>
    </div>
  );
}
