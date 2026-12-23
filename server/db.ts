import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AssignmentRecord,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  DashboardSummary,
  MaintenanceUpdateRecord,
  NotificationRecord,
  SafeUser,
  TechnicianRecord,
  UserRole,
} from '../src/types.ts';

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string | null;
  role: UserRole;
  studentId?: string;
  department?: string;
  phone?: string;
  specialty?: ComplaintCategory | 'General Maintenance';
  createdAt: string;
}

export interface StoredTechnician {
  id: string;
  userId: string;
  specialty: ComplaintCategory | 'General Maintenance';
  availability: 'Available' | 'Busy' | 'Off Duty';
  phone: string;
  createdAt: string;
}

export interface StoredComplaint {
  id: string;
  code: string;
  studentId: string;
  category: ComplaintCategory;
  title: string;
  location: string;
  roomNumber: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  imageUrl?: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface StoredAssignment {
  id: string;
  complaintId: string;
  technicianId: string;
  assignedBy: string;
  assignedAt: string;
  dueDate?: string;
}

export interface StoredMaintenanceUpdate {
  id: string;
  complaintId: string;
  authorId: string;
  status: ComplaintStatus;
  note: string;
  createdAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  technicians: StoredTechnician[];
  complaints: StoredComplaint[];
  assignments: StoredAssignment[];
  maintenance_updates: StoredMaintenanceUpdate[];
  notifications: NotificationRecord[];
  seq: number;
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DB_FILE = path.join(DATA_DIR, 'fix_campus_db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isoDaysAgo(days: number, hourOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(9 + hourOffset, 15, 0, 0);
  return d.toISOString();
}

function createInitialSeed(): DatabaseSchema {
  const stu1Id = 'usr-stu-001';
  const stu2Id = 'usr-stu-002';
  const stu3Id = 'usr-stu-003';
  const stu4Id = 'usr-stu-004';

  const techUser1 = 'usr-tech-001';
  const techUser2 = 'usr-tech-002';
  const techUser3 = 'usr-tech-003';
  const techUser4 = 'usr-tech-004';

  const tech1 = 'tech-001';
  const tech2 = 'tech-002';
  const tech3 = 'tech-003';
  const tech4 = 'tech-004';

  const users: StoredUser[] = [
    {
      id: stu1Id,
      fullName: 'Amara Okafor',
      email: 'amara.okafor@campus.edu',
      passwordHash: null,
      role: 'student',
      studentId: 'CS-2024-0184',
      department: 'Computer Science',
      phone: '+1 (555) 204-8812',
      createdAt: isoDaysAgo(64),
    },
    {
      id: stu2Id,
      fullName: 'Daniel Mwangi',
      email: 'daniel.mwangi@campus.edu',
      passwordHash: null,
      role: 'student',
      studentId: 'ENG-2023-0412',
      department: 'Civil Engineering',
      phone: '+1 (555) 391-4420',
      createdAt: isoDaysAgo(58),
    },
    {
      id: stu3Id,
      fullName: 'Sophia Patel',
      email: 'sophia.patel@campus.edu',
      passwordHash: null,
      role: 'student',
      studentId: 'BIO-2025-0097',
      department: 'Biological Sciences',
      phone: '+1 (555) 482-9103',
      createdAt: isoDaysAgo(42),
    },
    {
      id: stu4Id,
      fullName: 'Lucas Fernandez',
      email: 'lucas.fernandez@campus.edu',
      passwordHash: null,
      role: 'student',
      studentId: 'ARC-2024-0261',
      department: 'Architecture',
      phone: '+1 (555) 619-7734',
      createdAt: isoDaysAgo(35),
    },
    {
      id: techUser1,
      fullName: 'Samuel Mensah',
      email: 's.mensah@facilities.edu',
      passwordHash: null,
      role: 'technician',
      department: 'Facilities Electrical',
      phone: '+1 (555) 810-2201',
      specialty: 'Electricity',
      createdAt: isoDaysAgo(120),
    },
    {
      id: techUser2,
      fullName: 'Grace Kimani',
      email: 'g.kimani@facilities.edu',
      passwordHash: null,
      role: 'technician',
      department: 'Plumbing & Water Systems',
      phone: '+1 (555) 810-2204',
      specialty: 'Water Supply',
      createdAt: isoDaysAgo(118),
    },
    {
      id: techUser3,
      fullName: 'Robert Alvarez',
      email: 'r.alvarez@facilities.edu',
      passwordHash: null,
      role: 'technician',
      department: 'Carpentry & Fixtures',
      phone: '+1 (555) 810-2209',
      specialty: 'Furniture',
      createdAt: isoDaysAgo(105),
    },
    {
      id: techUser4,
      fullName: 'Hannah Brooks',
      email: 'h.brooks@facilities.edu',
      passwordHash: null,
      role: 'technician',
      department: 'Campus Network Operations',
      phone: '+1 (555) 810-2215',
      specialty: 'Internet and Networking',
      createdAt: isoDaysAgo(90),
    },
  ];

  const technicians: StoredTechnician[] = [
    {
      id: tech1,
      userId: techUser1,
      specialty: 'Electricity',
      availability: 'Busy',
      phone: '+1 (555) 810-2201',
      createdAt: isoDaysAgo(120),
    },
    {
      id: tech2,
      userId: techUser2,
      specialty: 'Water Supply',
      availability: 'Available',
      phone: '+1 (555) 810-2204',
      createdAt: isoDaysAgo(118),
    },
    {
      id: tech3,
      userId: techUser3,
      specialty: 'Furniture',
      availability: 'Available',
      phone: '+1 (555) 810-2209',
      createdAt: isoDaysAgo(105),
    },
    {
      id: tech4,
      userId: techUser4,
      specialty: 'Internet and Networking',
      availability: 'Busy',
      phone: '+1 (555) 810-2215',
      createdAt: isoDaysAgo(90),
    },
  ];

  const complaints: StoredComplaint[] = [
    {
      id: 'cmp-101',
      code: 'FC-2026-101',
      studentId: stu1Id,
      category: 'Electricity',
      title: 'Flickering ceiling light fixture in rear row',
      location: 'Main Lecture Hall A',
      roomNumber: 'Hall A-204',
      description: 'The fluorescent fixture above row G flickers continuously and emits a humming noise during lectures. Dimmer than neighboring strips.',
      priority: 'High',
      imageUrl: '/src/assets/images/sample_electrical_issue_1798019958225.jpg',
      status: 'In Progress',
      createdAt: isoDaysAgo(3, 1),
      updatedAt: isoDaysAgo(1, 2),
    },
    {
      id: 'cmp-102',
      code: 'FC-2026-102',
      studentId: stu2Id,
      category: 'Washrooms',
      title: 'Leaking stainless faucet at second-floor washbasin',
      location: 'Engineering Block B',
      roomNumber: '2F East Restroom',
      description: 'Persistent drip from the left basin faucet with water pooling around the base gasket and under-sink compression valve.',
      priority: 'Medium',
      imageUrl: '/src/assets/images/sample_water_leak_1798019958924.jpg',
      status: 'Assigned',
      createdAt: isoDaysAgo(4, 2),
      updatedAt: isoDaysAgo(2, 3),
    },
    {
      id: 'cmp-103',
      code: 'FC-2026-103',
      studentId: stu3Id,
      category: 'Furniture',
      title: 'Loose hinged writing arm on lecture desk',
      location: 'Science Laboratories C',
      roomNumber: 'Room C-112',
      description: 'The wooden hinged writing tablet near the south window has missing bolts and tilts downward under textbook weight.',
      priority: 'Medium',
      imageUrl: '/src/assets/images/sample_classroom_desk_1798019958889.jpg',
      status: 'Pending',
      createdAt: isoDaysAgo(1, 4),
      updatedAt: isoDaysAgo(1, 4),
    },
    {
      id: 'cmp-104',
      code: 'FC-2026-104',
      studentId: stu4Id,
      category: 'Internet and Networking',
      title: 'Wi-Fi access point drops connections on 3rd floor',
      location: 'Central University Library',
      roomNumber: '3F Quiet Study Wing',
      description: 'Multiple students lose campus wireless signal every 10 minutes near study carrels 301 to 318. Wired port 3B is unaffected.',
      priority: 'High',
      status: 'Approved',
      createdAt: isoDaysAgo(2, 0),
      updatedAt: isoDaysAgo(1, 1),
    },
    {
      id: 'cmp-105',
      code: 'FC-2026-105',
      studentId: stu1Id,
      category: 'Water Supply',
      title: 'Low cold water pressure in kitchen pantry',
      location: 'Student Residence North',
      roomNumber: 'Floor 4 Common Kitchen',
      description: 'Cold water tap takes over a minute to reach steady pressure during peak morning hours.',
      priority: 'Medium',
      status: 'Resolved',
      createdAt: isoDaysAgo(14, 1),
      updatedAt: isoDaysAgo(10, 5),
      resolvedAt: isoDaysAgo(10, 5),
    },
    {
      id: 'cmp-106',
      code: 'FC-2026-106',
      studentId: stu2Id,
      category: 'Classroom Maintenance',
      title: 'Projector HDMI wall plate intermittent signal',
      location: 'Engineering Block B',
      roomNumber: 'Room B-305',
      description: 'Laptop displays disconnect intermittently when connected through the front podium HDMI wall jack.',
      priority: 'High',
      status: 'Resolved',
      createdAt: isoDaysAgo(18, 3),
      updatedAt: isoDaysAgo(15, 2),
      resolvedAt: isoDaysAgo(15, 2),
    },
    {
      id: 'cmp-107',
      code: 'FC-2026-107',
      studentId: stu3Id,
      category: 'Building Maintenance',
      title: 'Drafty stairwell fire door fails to latch',
      location: 'Administration Building',
      roomNumber: 'West Stairwell L2',
      description: 'Hydraulic closer arm loses tension before full close, leaving the stairwell door slightly ajar.',
      priority: 'Urgent',
      status: 'In Progress',
      createdAt: isoDaysAgo(5, 0),
      updatedAt: isoDaysAgo(1, 6),
    },
    {
      id: 'cmp-108',
      code: 'FC-2026-108',
      studentId: stu4Id,
      category: 'Other Problems',
      title: 'Personal desk lamp replacement request',
      location: 'Student Residence South',
      roomNumber: 'Room 218',
      description: 'Submitted duplicate inquiry for replacing a privately purchased desk lamp inside student quarters.',
      priority: 'Low',
      status: 'Rejected',
      createdAt: isoDaysAgo(9, 2),
      updatedAt: isoDaysAgo(8, 1),
    },
    {
      id: 'cmp-109',
      code: 'FC-2026-109',
      studentId: stu1Id,
      category: 'Internet and Networking',
      title: 'Ethernet wall port dead at lab station 14',
      location: 'IT & Computer Center',
      roomNumber: 'Lab 2',
      description: 'No link light detected when connecting workstation 14 to jack NET-214. Tested with replacement Cat6 cable.',
      priority: 'Medium',
      status: 'Resolved',
      createdAt: isoDaysAgo(26, 2),
      updatedAt: isoDaysAgo(22, 4),
      resolvedAt: isoDaysAgo(22, 4),
    },
    {
      id: 'cmp-110',
      code: 'FC-2026-110',
      studentId: stu2Id,
      category: 'Electricity',
      title: 'Two power outlets inactive along east wall',
      location: 'Campus Dining Commons',
      roomNumber: 'Mezzanine Study Area',
      description: 'GFCI sockets near booths 4 and 5 show no power after attempting reset button.',
      priority: 'Medium',
      status: 'Pending',
      createdAt: isoDaysAgo(0, 1),
      updatedAt: isoDaysAgo(0, 1),
    },
    {
      id: 'cmp-111',
      code: 'FC-2026-111',
      studentId: stu3Id,
      category: 'Building Maintenance',
      title: 'Loose walkway paver outside main entrance',
      location: 'Sports & Recreation Pavilion',
      roomNumber: 'South Courtyard Entry',
      description: 'One stone paver near the ramp edge rocks noticeably when stepped on.',
      priority: 'High',
      status: 'Resolved',
      createdAt: isoDaysAgo(32, 0),
      updatedAt: isoDaysAgo(28, 3),
      resolvedAt: isoDaysAgo(28, 3),
    },
    {
      id: 'cmp-112',
      code: 'FC-2026-112',
      studentId: stu4Id,
      category: 'Furniture',
      title: 'Broken chair caster wheel at seminar table',
      location: 'Central University Library',
      roomNumber: 'Seminar Room 2B',
      description: 'Rolling office chair rear caster snapped off from the star base.',
      priority: 'Low',
      status: 'Resolved',
      createdAt: isoDaysAgo(41, 2),
      updatedAt: isoDaysAgo(38, 1),
      resolvedAt: isoDaysAgo(38, 1),
    },
  ];

  const assignments: StoredAssignment[] = [
    {
      id: 'asg-101',
      complaintId: 'cmp-101',
      technicianId: tech1,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(2, 1),
      dueDate: isoDaysAgo(-1),
    },
    {
      id: 'asg-102',
      complaintId: 'cmp-102',
      technicianId: tech2,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(2, 3),
      dueDate: isoDaysAgo(-2),
    },
    {
      id: 'asg-105',
      complaintId: 'cmp-105',
      technicianId: tech2,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(13, 0),
    },
    {
      id: 'asg-106',
      complaintId: 'cmp-106',
      technicianId: tech1,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(17, 1),
    },
    {
      id: 'asg-107',
      complaintId: 'cmp-107',
      technicianId: tech3,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(4, 0),
      dueDate: isoDaysAgo(-1),
    },
    {
      id: 'asg-109',
      complaintId: 'cmp-109',
      technicianId: tech4,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(25, 1),
    },
    {
      id: 'asg-111',
      complaintId: 'cmp-111',
      technicianId: tech3,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(30, 1),
    },
    {
      id: 'asg-112',
      complaintId: 'cmp-112',
      technicianId: tech3,
      assignedBy: 'system',
      assignedAt: isoDaysAgo(40, 2),
    },
  ];

  const maintenance_updates: StoredMaintenanceUpdate[] = [
    {
      id: 'upd-101',
      complaintId: 'cmp-101',
      authorId: stu1Id,
      status: 'Pending',
      note: 'Report submitted with ceiling inspection photo.',
      createdAt: isoDaysAgo(3, 1),
    },
    {
      id: 'upd-102',
      complaintId: 'cmp-101',
      authorId: techUser1,
      status: 'In Progress',
      note: 'Ballast assembly diagnosed as failing. Replacement LED driver ordered from stores and scheduled for installation after 5 PM lecture.',
      createdAt: isoDaysAgo(1, 2),
    },
    {
      id: 'upd-103',
      complaintId: 'cmp-102',
      authorId: stu2Id,
      status: 'Pending',
      note: 'Submitted photo of continuous drip under ceramic basin.',
      createdAt: isoDaysAgo(4, 2),
    },
    {
      id: 'upd-104',
      complaintId: 'cmp-102',
      authorId: techUser2,
      status: 'Assigned',
      note: 'Assigned to Plumbing & Water Systems team for washer and cartridge replacement.',
      createdAt: isoDaysAgo(2, 3),
    },
    {
      id: 'upd-105',
      complaintId: 'cmp-105',
      authorId: techUser2,
      status: 'Resolved',
      note: 'Cleared sediment buildup from aerator and adjusted riser shut-off valve. Steady pressure verified.',
      createdAt: isoDaysAgo(10, 5),
    },
    {
      id: 'upd-106',
      complaintId: 'cmp-106',
      authorId: techUser1,
      status: 'Resolved',
      note: 'Replaced worn podium HDMI wall plate and re-terminated shielded cable run. Tested across three laptops.',
      createdAt: isoDaysAgo(15, 2),
    },
    {
      id: 'upd-107',
      complaintId: 'cmp-107',
      authorId: techUser3,
      status: 'In Progress',
      note: 'Tightened latch strike plate; hydraulic door closer replacement scheduled for morning shift.',
      createdAt: isoDaysAgo(1, 6),
    },
    {
      id: 'upd-108',
      complaintId: 'cmp-108',
      authorId: stu4Id,
      status: 'Rejected',
      note: 'Outside university facilities scope. Privately owned room lamps are not maintained by campus estates.',
      createdAt: isoDaysAgo(8, 1),
    },
    {
      id: 'upd-109',
      complaintId: 'cmp-109',
      authorId: techUser4,
      status: 'Resolved',
      note: 'Re-patched switch port in IDF closet and confirmed gigabit link on workstation 14.',
      createdAt: isoDaysAgo(22, 4),
    },
    {
      id: 'upd-110',
      complaintId: 'cmp-111',
      authorId: techUser3,
      status: 'Resolved',
      note: 'Re-bedded walkway stone paver with compacted polymeric sand and leveled edge.',
      createdAt: isoDaysAgo(28, 3),
    },
    {
      id: 'upd-111',
      complaintId: 'cmp-112',
      authorId: techUser3,
      status: 'Resolved',
      note: 'Swapped broken caster with heavy-duty replacement wheel.',
      createdAt: isoDaysAgo(38, 1),
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: 'ntf-1',
      userId: 'all-admin',
      roleTarget: 'admin',
      title: 'New electrical complaint',
      message: 'FC-2026-110 reported at Campus Dining Commons awaiting review.',
      complaintId: 'cmp-110',
      isRead: false,
      createdAt: isoDaysAgo(0, 1),
    },
    {
      id: 'ntf-2',
      userId: 'all-admin',
      roleTarget: 'admin',
      title: 'Furniture report pending',
      message: 'FC-2026-103 in Science Laboratories C requires technician assignment.',
      complaintId: 'cmp-103',
      isRead: false,
      createdAt: isoDaysAgo(1, 4),
    },
    {
      id: 'ntf-3',
      userId: techUser1,
      roleTarget: 'technician',
      title: 'Task in progress',
      message: 'Remember to log final check notes once FC-2026-101 LED driver is installed.',
      complaintId: 'cmp-101',
      isRead: false,
      createdAt: isoDaysAgo(1, 2),
    },
  ];

  return {
    users,
    technicians,
    complaints,
    assignments,
    maintenance_updates,
    notifications,
    seq: 112,
  };
}

let cachedDb: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    cachedDb = JSON.parse(raw) as DatabaseSchema;
    return cachedDb;
  }
  const initial = createInitialSeed();
  saveDb(initial);
  cachedDb = initial;
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): void {
  ensureDirs();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedDb = db;
}

export function toSafeUser(user: StoredUser): SafeUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
    department: user.department,
    phone: user.phone,
    specialty: user.specialty,
    hasPassword: Boolean(user.passwordHash),
    createdAt: user.createdAt,
  };
}

export function hydrateComplaint(db: DatabaseSchema, c: StoredComplaint): ComplaintRecord {
  const student = db.users.find((u) => u.id === c.studentId);
  const assignment = db.assignments.find((a) => a.complaintId === c.id);
  const technician = assignment
    ? db.technicians.find((t) => t.id === assignment.technicianId)
    : undefined;
  const techUser = technician
    ? db.users.find((u) => u.id === technician.userId)
    : undefined;
  const assigner = assignment
    ? db.users.find((u) => u.id === assignment.assignedBy)
    : undefined;

  const updates: MaintenanceUpdateRecord[] = db.maintenance_updates
    .filter((u) => u.complaintId === c.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((u) => {
      const author = db.users.find((usr) => usr.id === u.authorId);
      return {
        id: u.id,
        complaintId: u.complaintId,
        authorId: u.authorId,
        authorName: author?.fullName || 'Facilities Administrator',
        authorRole: author?.role || 'admin',
        status: u.status,
        note: u.note,
        createdAt: u.createdAt,
      };
    });

  const hydratedAssignment: AssignmentRecord | undefined = assignment
    ? {
        id: assignment.id,
        complaintId: assignment.complaintId,
        technicianId: assignment.technicianId,
        technicianName: techUser?.fullName || 'Assigned Technician',
        assignedBy: assignment.assignedBy,
        assignedByName: assigner?.fullName || 'Facilities Administrator',
        assignedAt: assignment.assignedAt,
        dueDate: assignment.dueDate,
      }
    : undefined;

  return {
    id: c.id,
    code: c.code,
    studentId: c.studentId,
    studentName: student?.fullName || 'Registered Student',
    studentEmail: student?.email || '',
    studentCode: student?.studentId,
    category: c.category,
    title: c.title,
    location: c.location,
    roomNumber: c.roomNumber,
    description: c.description,
    priority: c.priority,
    imageUrl: c.imageUrl,
    status: c.status,
    assignedTechnicianId: technician?.id,
    assignedTechnicianName: techUser?.fullName,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    resolvedAt: c.resolvedAt,
    updates,
    assignment: hydratedAssignment,
  };
}

export function hydrateTechnicians(db: DatabaseSchema): TechnicianRecord[] {
  return db.technicians.map((t) => {
    const user = db.users.find((u) => u.id === t.userId);
    const assigned = db.assignments.filter((a) => a.technicianId === t.id);
    const resolvedCount = assigned.filter((a) => {
      const cmp = db.complaints.find((c) => c.id === a.complaintId);
      return cmp?.status === 'Resolved';
    }).length;

    return {
      id: t.id,
      userId: t.userId,
      fullName: user?.fullName || 'Technician',
      email: user?.email || '',
      phone: t.phone || user?.phone || '',
      specialty: t.specialty,
      availability: t.availability,
      hasPassword: Boolean(user?.passwordHash),
      assignedCount: assigned.length,
      resolvedCount,
      createdAt: t.createdAt,
    };
  });
}

export function computeSummary(complaints: ComplaintRecord[]): DashboardSummary {
  const total = complaints.length;
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const approved = complaints.filter((c) => c.status === 'Approved').length;
  const assigned = complaints.filter((c) => c.status === 'Assigned').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const rejected = complaints.filter((c) => c.status === 'Rejected').length;

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 1000) / 10 : 0;

  const categoryMap = new Map<string, { count: number; resolved: number }>();
  const locationMap = new Map<string, { count: number; resolved: number }>();
  for (const c of complaints) {
    const cat = categoryMap.get(c.category) || { count: 0, resolved: 0 };
    cat.count += 1;
    if (c.status === 'Resolved') cat.resolved += 1;
    categoryMap.set(c.category, cat);

    const loc = locationMap.get(c.location) || { count: 0, resolved: 0 };
    loc.count += 1;
    if (c.status === 'Resolved') loc.resolved += 1;
    locationMap.set(c.location, loc);
  }

  const byCategory = Array.from(categoryMap.entries())
    .map(([category, vals]) => ({ category, ...vals }))
    .sort((a, b) => b.count - a.count);

  const byLocation = Array.from(locationMap.entries())
    .map(([location, vals]) => ({ location, ...vals }))
    .sort((a, b) => b.count - a.count);

  // Build 4-week rolling breakdown based on real timestamps
  const byMonth: Array<{ label: string; submitted: number; resolved: number }> = [];
  const now = Date.now();
  const weekLabels = ['3 wks ago', '2 wks ago', 'Last week', 'This week'];
  for (let i = 3; i >= 0; i--) {
    const startMs = now - (i + 1) * 7 * 86400000;
    const endMs = now - i * 7 * 86400000;
    const submitted = complaints.filter((c) => {
      const t = new Date(c.createdAt).getTime();
      return t >= startMs && t < endMs;
    }).length;
    const resolvedWeek = complaints.filter((c) => {
      if (!c.resolvedAt) return false;
      const t = new Date(c.resolvedAt).getTime();
      return t >= startMs && t < endMs;
    }).length;
    byMonth.push({
      label: weekLabels[3 - i],
      submitted,
      resolved: resolvedWeek,
    });
  }

  return {
    total,
    pending,
    approved,
    assigned,
    inProgress,
    resolved,
    rejected,
    resolutionRate,
    byCategory,
    byLocation,
    byMonth,
  };
}

export function validateAndSaveImageDataUrl(dataUrl: string): string | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const buffer = Buffer.from(match[2], 'base64');
  // Max 5 MB
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return null;
  }

  // Verify real file magic bytes
  let ext = '';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    ext = '.jpg';
  } else if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    ext = '.png';
  } else if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    ext = '.webp';
  } else {
    return null;
  }

  ensureDirs();
  const filename = `cmp_${crypto.randomUUID()}${ext}`;
  const resolvedPath = path.resolve(UPLOADS_DIR, filename);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }

  fs.writeFileSync(resolvedPath, buffer);
  return `/api/uploads/${filename}`;
}
