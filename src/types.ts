export type UserRole = 'student' | 'admin' | 'technician';

export type ComplaintStatus =
  | 'Pending'
  | 'Approved'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export const COMPLAINT_CATEGORIES = [
  'Electricity',
  'Water Supply',
  'Furniture',
  'Classroom Maintenance',
  'Washrooms',
  'Internet and Networking',
  'Building Maintenance',
  'Other Problems',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Pending',
  'Approved',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const CAMPUS_LOCATIONS = [
  'Main Lecture Hall A',
  'Engineering Block B',
  'Science Laboratories C',
  'Central University Library',
  'Student Residence North',
  'Student Residence South',
  'Administration Building',
  'IT & Computer Center',
  'Campus Dining Commons',
  'Sports & Recreation Pavilion',
] as const;

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentId?: string;
  department?: string;
  phone?: string;
  specialty?: string;
  hasPassword: boolean;
  createdAt: string;
}

export interface TechnicianRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  specialty: ComplaintCategory | 'General Maintenance';
  availability: 'Available' | 'Busy' | 'Off Duty';
  hasPassword: boolean;
  assignedCount: number;
  resolvedCount: number;
  createdAt: string;
}

export interface MaintenanceUpdateRecord {
  id: string;
  complaintId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  status: ComplaintStatus;
  note: string;
  createdAt: string;
}

export interface AssignmentRecord {
  id: string;
  complaintId: string;
  technicianId: string;
  technicianName: string;
  assignedBy: string;
  assignedByName: string;
  assignedAt: string;
  dueDate?: string;
}

export interface ComplaintRecord {
  id: string;
  code: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentCode?: string;
  category: ComplaintCategory;
  title: string;
  location: string;
  roomNumber: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  imageUrl?: string;
  status: ComplaintStatus;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  updates: MaintenanceUpdateRecord[];
  assignment?: AssignmentRecord;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  roleTarget?: UserRole;
  title: string;
  message: string;
  complaintId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  total: number;
  pending: number;
  approved: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  resolutionRate: number;
  byCategory: Array<{ category: string; count: number; resolved: number }>;
  byLocation: Array<{ location: string; count: number; resolved: number }>;
  byMonth: Array<{ label: string; submitted: number; resolved: number }>;
}

export interface AuthStatusResponse {
  needsAdminSetup: boolean;
  adminPasscodeConfigured: boolean;
  studentCount: number;
  technicianCount: number;
  resolvedTotal: number;
}
