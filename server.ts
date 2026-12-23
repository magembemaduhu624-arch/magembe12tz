import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_DIR,
  computeSummary,
  hashPassword,
  hydrateComplaint,
  hydrateTechnicians,
  loadDb,
  safeEqualString,
  saveDb,
  toSafeUser,
  validateAndSaveImageDataUrl,
  verifyPassword,
  type StoredUser,
} from './server/db.ts';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  type ComplaintCategory,
  type ComplaintStatus,
  type UserRole,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (!safeEqualString(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed.userId || !parsed.role || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user || user.role !== payload.role) {
    res.status(401).json({ error: 'Account no longer active.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireRole(...allowed: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser || !allowed.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getAdminEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Basic security headers for API and iframe preview compatibility
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public auth status & non-sensitive landing stats
  app.get('/api/auth/status', (_req, res) => {
    const db = loadDb();
    const hasClaimedAdmin = db.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
    const adminPasscodeConfigured = getAdminEnvPasscode().length > 0;
    res.json({
      needsAdminSetup: !adminPasscodeConfigured && !hasClaimedAdmin,
      adminPasscodeConfigured,
      studentCount: db.users.filter((u) => u.role === 'student').length,
      technicianCount: db.technicians.length,
      resolvedTotal: db.complaints.filter((c) => c.status === 'Resolved').length,
    });
  });

  // One-time first-run administrator account setup (only when ADMIN_PASSCODE is unset and no admin exists)
  app.post('/api/auth/setup-admin', (req, res) => {
    const db = loadDb();
    const adminPasscodeConfigured = getAdminEnvPasscode().length > 0;
    const existingAdmin = db.users.find((u) => u.role === 'admin' && Boolean(u.passwordHash));

    if (adminPasscodeConfigured || existingAdmin) {
      res.status(409).json({ error: 'Administrator account is already configured.' });
      return;
    }

    const fullName = sanitizeText(req.body?.fullName, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter the administrator full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid university email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const adminUser: StoredUser = {
      id: `usr-adm-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      email,
      passwordHash: hashPassword(password),
      role: 'admin',
      department: 'Estates & Facilities Management',
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    saveDb(db);

    const token = signToken({
      userId: adminUser.id,
      role: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, user: toSafeUser(adminUser) });
  });

  // Student self-registration (always assigns role: 'student')
  app.post('/api/auth/register', (req, res) => {
    const db = loadDb();
    const fullName = sanitizeText(req.body?.fullName, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const studentId = sanitizeText(req.body?.studentId, 40);
    const department = sanitizeText(req.body?.department, 100);
    const phone = sanitizeText(req.body?.phone, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email is already registered.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr-stu-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      email,
      passwordHash: hashPassword(password),
      role: 'student',
      studentId: studentId || `STU-${new Date().getFullYear()}-${String(db.users.length + 101)}`,
      department: department || 'General Studies',
      phone,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId: 'all-admin',
      roleTarget: 'admin',
      title: 'New student registered',
      message: `${newUser.fullName} (${newUser.studentId}) joined FIX CAMPUS.`,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    const token = signToken({
      userId: newUser.id,
      role: 'student',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, user: toSafeUser(newUser) });
  });

  // Login for Student, Admin, or Technician
  app.post('/api/auth/login', (req, res) => {
    const db = loadDb();
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole = sanitizeText(req.body?.role, 20) as UserRole | '';

    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    // If signing in as admin and ADMIN_PASSCODE env var is configured, it always overrides
    const envPasscode = getAdminEnvPasscode();
    if (requestedRole === 'admin' && envPasscode.length > 0) {
      if (safeEqualString(password, envPasscode)) {
        let adminUser = db.users.find((u) => u.role === 'admin');
        if (!adminUser) {
          adminUser = {
            id: 'usr-adm-env',
            fullName: 'Campus Administrator',
            email: email && isValidEmail(email) ? email : 'admin@fixcampus.edu',
            passwordHash: null,
            role: 'admin',
            department: 'Estates & Facilities Management',
            createdAt: new Date().toISOString(),
          };
          db.users.push(adminUser);
          saveDb(db);
        }
        const token = signToken({
          userId: adminUser.id,
          role: 'admin',
          exp: Date.now() + 24 * 60 * 60 * 1000,
        });
        res.json({ token, user: toSafeUser(adminUser) });
        return;
      }
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (requestedRole && user.role !== requestedRole) {
      res.status(403).json({
        error: `This account is registered under the ${user.role} portal.`,
      });
      return;
    }

    if (!verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.json({ token, user: toSafeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: toSafeUser(req.authUser!) });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Serve uploaded images strictly confined to UPLOADS_DIR
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!/^cmp_[0-9a-f-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Dashboard summary scoped to role
  app.get('/api/dashboard/summary', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = req.authUser!;
    let visible = db.complaints.map((c) => hydrateComplaint(db, c));

    if (user.role === 'student') {
      visible = visible.filter((c) => c.studentId === user.id);
    } else if (user.role === 'technician') {
      const tech = db.technicians.find((t) => t.userId === user.id);
      visible = tech
        ? visible.filter((c) => c.assignedTechnicianId === tech.id)
        : [];
    }

    res.json(computeSummary(visible));
  });

  // List complaints scoped to role
  app.get('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = req.authUser!;
    let list = db.complaints.map((c) => hydrateComplaint(db, c));

    if (user.role === 'student') {
      list = list.filter((c) => c.studentId === user.id);
    } else if (user.role === 'technician') {
      const tech = db.technicians.find((t) => t.userId === user.id);
      list = tech
        ? list.filter((c) => c.assignedTechnicianId === tech.id)
        : [];
    }

    const statusFilter = sanitizeText(req.query.status, 30);
    const categoryFilter = sanitizeText(req.query.category, 60);
    const queryFilter = sanitizeText(req.query.q, 100).toLowerCase();

    if (statusFilter && statusFilter !== 'All') {
      list = list.filter((c) => c.status === statusFilter);
    }
    if (categoryFilter && categoryFilter !== 'All') {
      list = list.filter((c) => c.category === categoryFilter);
    }
    if (queryFilter) {
      list = list.filter(
        (c) =>
          c.code.toLowerCase().includes(queryFilter) ||
          c.title.toLowerCase().includes(queryFilter) ||
          c.location.toLowerCase().includes(queryFilter) ||
          c.roomNumber.toLowerCase().includes(queryFilter) ||
          c.studentName.toLowerCase().includes(queryFilter) ||
          c.description.toLowerCase().includes(queryFilter)
      );
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ complaints: list });
  });

  // Submit new complaint (students or admins)
  app.post('/api/complaints', requireAuth, requireRole('student', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = req.authUser!;

    const title = sanitizeText(req.body?.title, 140);
    const category = sanitizeText(req.body?.category, 60) as ComplaintCategory;
    const location = sanitizeText(req.body?.location, 100);
    const roomNumber = sanitizeText(req.body?.roomNumber, 60);
    const description = sanitizeText(req.body?.description, 2000);
    const priorityRaw = sanitizeText(req.body?.priority, 20);
    const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';

    if (title.length < 4) {
      res.status(400).json({ error: 'Please enter a brief problem title (at least 4 characters).' });
      return;
    }
    if (!COMPLAINT_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid maintenance category.' });
      return;
    }
    if (!location) {
      res.status(400).json({ error: 'Please select a campus building or location.' });
      return;
    }
    if (description.length < 10) {
      res.status(400).json({ error: 'Please describe the problem in at least 10 characters.' });
      return;
    }

    const priority = (['Low', 'Medium', 'High', 'Urgent'].includes(priorityRaw)
      ? priorityRaw
      : 'Medium') as 'Low' | 'Medium' | 'High' | 'Urgent';

    let imageUrl: string | undefined;
    if (imageDataUrl) {
      const saved = validateAndSaveImageDataUrl(imageDataUrl);
      if (!saved) {
        res.status(400).json({
          error: 'Image must be a valid JPEG, PNG, or WebP file under 5 MB.',
        });
        return;
      }
      imageUrl = saved;
    }

    db.seq += 1;
    const id = `cmp-${db.seq}`;
    const code = `FC-2026-${db.seq}`;
    const now = new Date().toISOString();

    const record = {
      id,
      code,
      studentId: user.id,
      category,
      title,
      location,
      roomNumber: roomNumber || 'General Area',
      description,
      priority,
      imageUrl,
      status: 'Pending' as ComplaintStatus,
      createdAt: now,
      updatedAt: now,
    };
    db.complaints.unshift(record);
    db.maintenance_updates.push({
      id: `upd-${crypto.randomUUID().slice(0, 8)}`,
      complaintId: id,
      authorId: user.id,
      status: 'Pending',
      note: 'Complaint submitted and logged for facilities review.',
      createdAt: now,
    });
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId: 'all-admin',
      roleTarget: 'admin',
      title: `New report ${code}`,
      message: `${category} issue at ${location}: ${title}`,
      complaintId: id,
      isRead: false,
      createdAt: now,
    });
    saveDb(db);

    res.status(201).json({ complaint: hydrateComplaint(db, record) });
  });

  // Update complaint status / add maintenance note
  app.patch('/api/complaints/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = req.authUser!;
    const complaintId = String(req.params.id);
    const complaint = db.complaints.find((c) => c.id === complaintId);

    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    if (user.role === 'student') {
      res.status(403).json({ error: 'Students cannot alter complaint status.' });
      return;
    }

    if (user.role === 'technician') {
      const tech = db.technicians.find((t) => t.userId === user.id);
      const assignment = db.assignments.find((a) => a.complaintId === complaint.id);
      if (!tech || !assignment || assignment.technicianId !== tech.id) {
        res.status(403).json({ error: 'This task is not assigned to you.' });
        return;
      }
    }

    const nextStatus = sanitizeText(req.body?.status, 30) as ComplaintStatus;
    const note = sanitizeText(req.body?.note, 1000);

    if (!COMPLAINT_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid complaint status.' });
      return;
    }

    if (user.role === 'technician' && !['Assigned', 'In Progress', 'Resolved'].includes(nextStatus)) {
      res.status(403).json({
        error: 'Technicians may update assigned tasks to In Progress or Resolved.',
      });
      return;
    }

    const now = new Date().toISOString();
    complaint.status = nextStatus;
    complaint.updatedAt = now;
    if (nextStatus === 'Resolved') {
      complaint.resolvedAt = now;
    }

    db.maintenance_updates.push({
      id: `upd-${crypto.randomUUID().slice(0, 8)}`,
      complaintId: complaint.id,
      authorId: user.id,
      status: nextStatus,
      note: note || `Status updated to ${nextStatus}.`,
      createdAt: now,
    });

    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId: complaint.studentId,
      roleTarget: 'student',
      title: `${complaint.code} is now ${nextStatus}`,
      message: note || `Your maintenance request at ${complaint.location} was updated.`,
      complaintId: complaint.id,
      isRead: false,
      createdAt: now,
    });

    saveDb(db);
    res.json({ complaint: hydrateComplaint(db, complaint) });
  });

  // Assign complaint to a technician (admin only)
  app.post('/api/complaints/:id/assign', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const complaint = db.complaints.find((c) => c.id === String(req.params.id));
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const technicianId = sanitizeText(req.body?.technicianId, 60);
    const dueDate = sanitizeText(req.body?.dueDate, 40);
    const note = sanitizeText(req.body?.note, 500);
    const tech = db.technicians.find((t) => t.id === technicianId);
    if (!tech) {
      res.status(404).json({ error: 'Selected technician not found.' });
      return;
    }
    const techUser = db.users.find((u) => u.id === tech.userId);
    const now = new Date().toISOString();

    const existing = db.assignments.find((a) => a.complaintId === complaint.id);
    if (existing) {
      existing.technicianId = tech.id;
      existing.assignedBy = req.authUser!.id;
      existing.assignedAt = now;
      existing.dueDate = dueDate || existing.dueDate;
    } else {
      db.assignments.push({
        id: `asg-${crypto.randomUUID().slice(0, 8)}`,
        complaintId: complaint.id,
        technicianId: tech.id,
        assignedBy: req.authUser!.id,
        assignedAt: now,
        dueDate: dueDate || undefined,
      });
    }

    if (complaint.status === 'Pending' || complaint.status === 'Approved') {
      complaint.status = 'Assigned';
    }
    complaint.updatedAt = now;

    db.maintenance_updates.push({
      id: `upd-${crypto.randomUUID().slice(0, 8)}`,
      complaintId: complaint.id,
      authorId: req.authUser!.id,
      status: complaint.status,
      note:
        note ||
        `Assigned to ${techUser?.fullName || 'technician'} (${tech.specialty}).`,
      createdAt: now,
    });

    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId: tech.userId,
      roleTarget: 'technician',
      title: `Assigned: ${complaint.code}`,
      message: `${complaint.category} at ${complaint.location} (${complaint.roomNumber}).`,
      complaintId: complaint.id,
      isRead: false,
      createdAt: now,
    });

    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId: complaint.studentId,
      roleTarget: 'student',
      title: `Technician assigned to ${complaint.code}`,
      message: `${techUser?.fullName || 'A campus technician'} has been assigned to your report.`,
      complaintId: complaint.id,
      isRead: false,
      createdAt: now,
    });

    saveDb(db);
    res.json({ complaint: hydrateComplaint(db, complaint) });
  });

  // Delete complaint (admin only)
  app.delete('/api/complaints/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = loadDb();
    const id = String(req.params.id);
    const idx = db.complaints.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    db.complaints.splice(idx, 1);
    db.assignments = db.assignments.filter((a) => a.complaintId !== id);
    db.maintenance_updates = db.maintenance_updates.filter((u) => u.complaintId !== id);
    db.notifications = db.notifications.filter((n) => n.complaintId !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Admin: list registered students
  app.get('/api/students', requireAuth, requireRole('admin'), (_req, res) => {
    const db = loadDb();
    const students = db.users
      .filter((u) => u.role === 'student')
      .map((u) => {
        const count = db.complaints.filter((c) => c.studentId === u.id).length;
        const resolved = db.complaints.filter(
          (c) => c.studentId === u.id && c.status === 'Resolved'
        ).length;
        return { ...toSafeUser(u), totalComplaints: count, resolvedComplaints: resolved };
      });
    res.json({ students });
  });

  // Admin: list technicians
  app.get('/api/technicians', requireAuth, requireRole('admin'), (_req, res) => {
    const db = loadDb();
    res.json({ technicians: hydrateTechnicians(db) });
  });

  // Admin: create a new technician account
  app.post('/api/technicians', requireAuth, requireRole('admin'), (req, res) => {
    const db = loadDb();
    const fullName = sanitizeText(req.body?.fullName, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 40);
    const specialty = sanitizeText(req.body?.specialty, 60) as
      | ComplaintCategory
      | 'General Maintenance';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Technician full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Initial password must be at least 6 characters.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr-tech-${crypto.randomUUID().slice(0, 8)}`;
    const techId = `tech-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    db.users.push({
      id: userId,
      fullName,
      email,
      passwordHash: hashPassword(password),
      role: 'technician',
      department: 'Facilities Maintenance',
      phone,
      specialty: specialty || 'General Maintenance',
      createdAt: now,
    });
    db.technicians.push({
      id: techId,
      userId,
      specialty: specialty || 'General Maintenance',
      availability: 'Available',
      phone,
      createdAt: now,
    });
    saveDb(db);

    res.status(201).json({ technicians: hydrateTechnicians(db) });
  });

  // Admin: update technician availability or reset password
  app.patch('/api/technicians/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = loadDb();
    const tech = db.technicians.find((t) => t.id === String(req.params.id));
    if (!tech) {
      res.status(404).json({ error: 'Technician not found.' });
      return;
    }
    const user = db.users.find((u) => u.id === tech.userId);
    if (!user) {
      res.status(404).json({ error: 'Technician account record missing.' });
      return;
    }

    const availability = sanitizeText(req.body?.availability, 20);
    if (['Available', 'Busy', 'Off Duty'].includes(availability)) {
      tech.availability = availability as 'Available' | 'Busy' | 'Off Duty';
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password) {
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      user.passwordHash = hashPassword(password);
    }

    saveDb(db);
    res.json({ technicians: hydrateTechnicians(db) });
  });

  // Notifications scoped to user
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = req.authUser!;
    const list = db.notifications
      .filter((n) => {
        if (user.role === 'admin') return n.roleTarget === 'admin' || n.userId === user.id;
        return n.userId === user.id;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);
    res.json({ notifications: list });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = req.authUser!;
    for (const n of db.notifications) {
      if (user.role === 'admin' && n.roleTarget === 'admin') n.isRead = true;
      if (n.userId === user.id) n.isRead = true;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // Export CSV maintenance report (admin only)
  app.get('/api/reports/export', requireAuth, requireRole('admin'), (_req, res) => {
    const db = loadDb();
    const rows = db.complaints.map((c) => hydrateComplaint(db, c));
    const header = [
      'Complaint ID',
      'Date Submitted',
      'Student Name',
      'Student Email',
      'Category',
      'Title',
      'Campus Location',
      'Room / Area',
      'Priority',
      'Status',
      'Assigned Technician',
      'Resolved Date',
    ];
    const csvLines = [
      header.map(csvCell).join(','),
      ...rows.map((r) =>
        [
          r.code,
          r.createdAt.slice(0, 10),
          r.studentName,
          r.studentEmail,
          r.category,
          r.title,
          r.location,
          r.roomNumber,
          r.priority,
          r.status,
          r.assignedTechnicianName || 'Unassigned',
          r.resolvedAt ? r.resolvedAt.slice(0, 10) : '',
        ]
          .map(csvCell)
          .join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="fix-campus-maintenance-report.csv"');
    res.send(csvLines.join('\r\n'));
  });

  // Mount Vite middleware in dev, or serve dist in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FIX CAMPUS server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FIX CAMPUS server:', err);
  process.exit(1);
});
