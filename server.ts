import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { db, initDatabase } from './server/db.ts';
import {
  DEFAULT_ADMIN_EMAIL,
  hashPassword,
  requireAuth,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';

initDatabase();

const app = express();
const PORT = 3000;
const SPRING_API_URL = process.env.SPRING_API_URL?.trim();

app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// Optional proxy to running Spring Boot + MySQL server if SPRING_API_URL is configured
if (SPRING_API_URL) {
  app.use('/api', async (req: Request, res: Response) => {
    try {
      const targetUrl = new URL(req.originalUrl, SPRING_API_URL).toString();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (req.headers.authorization) headers['Authorization'] = req.headers.authorization;
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body),
      });
      const text = await upstream.text();
      res.status(upstream.status);
      const ct = upstream.headers.get('content-type');
      if (ct) res.setHeader('Content-Type', ct);
      res.send(text);
    } catch {
      res.status(502).json({ error: 'Spring Boot upstream unavailable' });
    }
  });
}

function nowIstIso(): string {
  const istMs = Date.now() + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 19).replace('T', ' ');
}

function recordAudit(action: string, target: string, adminEmail: string): void {
  db.prepare('INSERT INTO audit_logs (action, target, admin_email, recorded_at) VALUES (?, ?, ?, ?)')
    .run(action, target, adminEmail, nowIstIso());
}

function csvSafe(val: unknown): string {
  const raw = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getSettingBool(key: string): boolean {
  const row = db.prepare('SELECT setting_value FROM workspace_settings WHERE setting_key = ?').get(key) as
    | { setting_value: string }
    | undefined;
  return row?.setting_value === 'true';
}

// ---------------- AUTH ROUTES ----------------
app.get('/api/auth/status', (_req: Request, res: Response) => {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const count = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  res.json({
    needsSetup: !envPass && count === 0,
    defaultEmail: DEFAULT_ADMIN_EMAIL,
  });
});

app.post('/api/auth/setup', (req: Request, res: Response) => {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const count = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  if (envPass || count > 0) {
    res.status(409).json({ error: 'Workspace administrator is already configured' });
    return;
  }
  const email = String(req.body?.email || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email.includes('@') || password.length < 6) {
    res.status(400).json({ error: 'Enter a valid work email and a password of at least 6 characters' });
    return;
  }
  const hashed = hashPassword(password);
  db.prepare('INSERT INTO admin_users (email, role_name, password_hash, active) VALUES (?, ?, ?, 1)')
    .run(email, 'Management', hashed);
  recordAudit('workspace admin claimed', email, email);
  const user = { email, role: 'Management' };
  res.json({ token: signToken(user), user });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    res.status(400).json({ error: 'Work email and password are required' });
    return;
  }

  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && email === DEFAULT_ADMIN_EMAIL) {
    const a = Buffer.from(password);
    const b = Buffer.from(envPass);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      const user = { email: DEFAULT_ADMIN_EMAIL, role: 'Management' };
      res.json({ token: signToken(user), user });
      return;
    }
  }

  const admin = db.prepare('SELECT email, role_name, password_hash, active FROM admin_users WHERE lower(email) = ?').get(email) as
    | { email: string; role_name: string; password_hash: string; active: number }
    | undefined;

  if (!admin || !admin.active || !verifyPassword(password, admin.password_hash)) {
    res.status(401).json({ error: 'Invalid work email or password' });
    return;
  }

  const user = { email: admin.email, role: admin.role_name };
  res.json({ token: signToken(user), user });
});

app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters' });
    return;
  }
  const email = req.user!.email;
  const admin = db.prepare('SELECT id, password_hash FROM admin_users WHERE lower(email) = ?').get(email.toLowerCase()) as
    | { id: number; password_hash: string }
    | undefined;

  const envPass = process.env.ADMIN_PASSCODE?.trim();
  let validCurrent = false;
  if (admin && verifyPassword(currentPassword, admin.password_hash)) {
    validCurrent = true;
  } else if (envPass && email.toLowerCase() === DEFAULT_ADMIN_EMAIL) {
    const a = Buffer.from(currentPassword);
    const b = Buffer.from(envPass);
    validCurrent = a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  if (!validCurrent) {
    res.status(401).json({ error: 'Current password is incorrect' });
    return;
  }

  const nextHash = hashPassword(newPassword);
  if (admin) {
    db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(nextHash, admin.id);
  } else {
    db.prepare('INSERT INTO admin_users (email, role_name, password_hash, active) VALUES (?, ?, ?, 1)')
      .run(email, req.user!.role, nextHash);
  }
  recordAudit('password changed', 'account', email);
  res.json({ ok: true });
});

// ---------------- WORKSPACE OVERVIEW ----------------
app.get('/api/overview', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const from = typeof req.query.from === 'string' && req.query.from ? req.query.from : '';
  const to = typeof req.query.to === 'string' && req.query.to ? req.query.to : '';
  const deptId = req.query.departmentId ? Number(req.query.departmentId) : null;

  const empStats = db.prepare(`
    SELECT
      COUNT(*) as totalEmployees,
      SUM(CASE WHEN shift_status = 'Working' THEN 1 ELSE 0 END) as working,
      SUM(CASE WHEN shift_status = 'On break' THEN 1 ELSE 0 END) as onBreak,
      SUM(CASE WHEN shift_status = 'Off shift' THEN 1 ELSE 0 END) as offShift
    FROM employees
    WHERE account_status = 'Active'
  `).get() as { totalEmployees: number; working: number; onBreak: number; offShift: number };

  let trendSql = `
    SELECT
      substr(s.start_time, 6, 5) as dayLabel,
      substr(s.start_time, 1, 10) as fullDate,
      SUM(CASE WHEN s.status = 'Completed' THEN 1 ELSE 0 END) as closedShifts,
      SUM(CASE WHEN s.status = 'Open' THEN 1 ELSE 0 END) as openShifts
    FROM attendance_shifts s
    JOIN employees e ON e.id = s.employee_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];
  if (from) {
    trendSql += ' AND substr(s.start_time, 1, 10) >= ?';
    params.push(from);
  }
  if (to) {
    trendSql += ' AND substr(s.start_time, 1, 10) <= ?';
    params.push(to);
  }
  if (deptId) {
    trendSql += ' AND e.department_id = ?';
    params.push(deptId);
  }
  trendSql += ' GROUP BY fullDate ORDER BY fullDate ASC';

  const trend = db.prepare(trendSql).all(...params);
  const monitoringEnabled = getSettingBool('policy_monitoring_enabled');
  const recentAlerts = monitoringEnabled
    ? db.prepare(`
        SELECT a.id, e.name as employeeName, a.alert_message as message, a.status, a.triggered_at as triggeredAt
        FROM policy_alerts a
        JOIN employees e ON e.id = a.employee_id
        ORDER BY a.triggered_at DESC
        LIMIT 5
      `).all()
    : [];

  res.json({
    totalEmployees: empStats.totalEmployees || 0,
    working: empStats.working || 0,
    onBreak: empStats.onBreak || 0,
    offShift: empStats.offShift || 0,
    updatedAt: '2026-12-18 00:28:00',
    trend,
    recentAlerts,
  });
});

// ---------------- EMPLOYEES ----------------
app.get('/api/employees', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;
  const shiftStatus = typeof req.query.shiftStatus === 'string' ? req.query.shiftStatus : '';
  const accountStatus = typeof req.query.accountStatus === 'string' ? req.query.accountStatus : '';

  let sql = `
    SELECT
      e.id, e.employee_code as employeeCode, e.name, e.work_email as workEmail,
      e.department_id as departmentId, d.name as departmentName,
      e.account_status as accountStatus, e.shift_status as shiftStatus,
      e.device_check_in as deviceCheckIn, e.current_shift_start as currentShiftStart
    FROM employees e
    JOIN departments d ON d.id = e.department_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];
  if (q) {
    sql += ' AND (lower(e.name) LIKE ? OR lower(e.employee_code) LIKE ? OR lower(e.work_email) LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  if (shiftStatus) {
    sql += ' AND e.shift_status = ?';
    params.push(shiftStatus);
  }
  if (accountStatus) {
    sql += ' AND e.account_status = ?';
    params.push(accountStatus);
  }
  sql += ' ORDER BY e.id ASC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/employees', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const employeeCode = String(req.body?.employeeCode || '').trim();
  const workEmail = String(req.body?.workEmail || '').trim().toLowerCase();
  const departmentId = Number(req.body?.departmentId);

  if (!name || !employeeCode || !workEmail || !departmentId) {
    res.status(400).json({ error: 'Name, employee code, work email, and department are required' });
    return;
  }
  try {
    const nextIdRow = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 as nextId FROM employees').get() as { nextId: number };
    db.prepare(
      `INSERT INTO employees (id, employee_code, name, work_email, department_id, account_status, shift_status, device_check_in)
       VALUES (?, ?, ?, ?, ?, 'Active', 'Off shift', 'Unknown')`
    ).run(nextIdRow.nextId, employeeCode, name, workEmail, departmentId);
    recordAudit('employee created', `employee #${nextIdRow.nextId}`, req.user!.email);
    res.status(201).json({ id: nextIdRow.nextId, name, employeeCode, workEmail, departmentId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to save employee';
    res.status(400).json({ error: message.includes('UNIQUE') ? 'Employee code or email already exists' : message });
  }
});

app.put('/api/employees/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const name = String(req.body?.name || '').trim();
  const employeeCode = String(req.body?.employeeCode || '').trim();
  const workEmail = String(req.body?.workEmail || '').trim().toLowerCase();
  const departmentId = Number(req.body?.departmentId);
  const accountStatus = req.body?.accountStatus === 'Inactive' ? 'Inactive' : 'Active';

  if (!name || !employeeCode || !workEmail || !departmentId) {
    res.status(400).json({ error: 'All employee fields are required' });
    return;
  }
  db.prepare(
    `UPDATE employees
     SET name = ?, employee_code = ?, work_email = ?, department_id = ?, account_status = ?
     WHERE id = ?`
  ).run(name, employeeCode, workEmail, departmentId, accountStatus, id);
  recordAudit('employee updated', `employee #${id}`, req.user!.email);
  res.json({ ok: true });
});

// ---------------- DEPARTMENTS & ATTENDANCE POLICIES ----------------
app.get('/api/departments', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json(db.prepare('SELECT id, name, code FROM departments ORDER BY name ASC').all());
});

app.post('/api/departments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const code = String(req.body?.code || '').trim();
  if (!name || !code) {
    res.status(400).json({ error: 'Department name and code are required' });
    return;
  }
  try {
    const result = db.prepare('INSERT INTO departments (name, code) VALUES (?, ?)').run(name, code);
    recordAudit('department created', 'department', req.user!.email);
    res.status(201).json({ id: result.lastInsertRowid, name, code });
  } catch {
    res.status(400).json({ error: 'Department code already exists' });
  }
});

app.put('/api/departments/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const name = String(req.body?.name || '').trim();
  const code = String(req.body?.code || '').trim();
  if (!name) {
    res.status(400).json({ error: 'Department name is required' });
    return;
  }
  if (code) {
    db.prepare('UPDATE departments SET name = ?, code = ? WHERE id = ?').run(name, code, id);
  } else {
    db.prepare('UPDATE departments SET name = ? WHERE id = ?').run(name, id);
  }
  recordAudit('department renamed', `department #${id}`, req.user!.email);
  res.json({ ok: true });
});

app.get('/api/attendance-policies', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json(
    db.prepare(
      `SELECT id, name, shift_minutes as shiftMinutes, allowed_break_minutes as allowedBreakMinutes,
              away_threshold_minutes as awayThresholdMinutes, is_default as isDefault, updated_at as updatedAt
       FROM attendance_policies ORDER BY id ASC`
    ).all()
  );
});

app.post('/api/attendance-policies', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const shiftMinutes = Number(req.body?.shiftMinutes || 540);
  const allowedBreakMinutes = Number(req.body?.allowedBreakMinutes || 30);
  const awayThresholdMinutes = Number(req.body?.awayThresholdMinutes || 10);
  if (!name) {
    res.status(400).json({ error: 'Policy name is required' });
    return;
  }
  db.prepare(
    'INSERT INTO attendance_policies (name, shift_minutes, allowed_break_minutes, away_threshold_minutes, is_default) VALUES (?, ?, ?, ?, 0)'
  ).run(name, shiftMinutes, allowedBreakMinutes, awayThresholdMinutes);
  recordAudit('shift policy created', name, req.user!.email);
  res.status(201).json({ ok: true });
});

app.put('/api/attendance-policies/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const name = String(req.body?.name || '').trim();
  const shiftMinutes = Number(req.body?.shiftMinutes || 540);
  const allowedBreakMinutes = Number(req.body?.allowedBreakMinutes || 30);
  const awayThresholdMinutes = Number(req.body?.awayThresholdMinutes || 10);
  db.prepare(
    `UPDATE attendance_policies
     SET name = ?, shift_minutes = ?, allowed_break_minutes = ?, away_threshold_minutes = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(name, shiftMinutes, allowedBreakMinutes, awayThresholdMinutes, id);
  recordAudit('shift policy updated', `policy #${id}`, req.user!.email);
  res.json({ ok: true });
});

// ---------------- DEVICES ----------------
app.get('/api/devices', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare(`
    SELECT
      dv.id, dv.device_name as deviceName, dv.employee_id as employeeId,
      e.name as employeeName, dv.check_in_status as checkInStatus,
      dv.pairing_code as pairingCode, dv.last_heartbeat as lastHeartbeat
    FROM devices dv
    JOIN employees e ON e.id = dv.employee_id
    WHERE dv.revoked = 0
    ORDER BY dv.id ASC
  `).all();
  res.json(rows);
});

app.post('/api/devices/enroll', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const employeeId = Number(req.body?.employeeId);
  const deviceName = String(req.body?.deviceName || '').trim();
  if (!employeeId || !deviceName) {
    res.status(400).json({ error: 'Employee and device name are required' });
    return;
  }
  const pairingCode = String(crypto.randomInt(100000, 999999));
  const now = nowIstIso();
  const result = db.prepare(
    `INSERT INTO devices (device_name, employee_id, check_in_status, pairing_code, revoked, last_heartbeat)
     VALUES (?, ?, 'Recent', ?, 0, ?)`
  ).run(deviceName, employeeId, pairingCode, now);
  recordAudit('device enrollment issued', `employee #${employeeId}`, req.user!.email);
  res.status(201).json({ id: result.lastInsertRowid, deviceName, employeeId, pairingCode, lastHeartbeat: now });
});

app.post('/api/devices/:id/revoke', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE devices SET revoked = 1 WHERE id = ?').run(id);
  recordAudit('device revoked', `device #${id}`, req.user!.email);
  res.json({ ok: true });
});

// ---------------- TIMELINE ----------------
app.get('/api/timeline', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const employeeId = req.query.employeeId ? Number(req.query.employeeId) : null;
  if (!employeeId) {
    res.json([]);
    return;
  }
  const from = typeof req.query.from === 'string' ? req.query.from : '';
  const to = typeof req.query.to === 'string' ? req.query.to : '';
  let sql = `
    SELECT t.id, t.event_type as eventType, t.device_name as deviceName, t.details, t.event_time as eventTime,
           e.name as employeeName, e.employee_code as employeeCode
    FROM timeline_events t
    JOIN employees e ON e.id = t.employee_id
    WHERE t.employee_id = ?
  `;
  const params: Array<string | number> = [employeeId];
  if (from) {
    sql += ' AND substr(t.event_time, 1, 10) >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND substr(t.event_time, 1, 10) <= ?';
    params.push(to);
  }
  sql += ' ORDER BY t.event_time DESC';
  res.json(db.prepare(sql).all(...params));
});

// ---------------- ATTENDANCE & BREAKS ----------------
function queryAttendance(query: Request['query']) {
  const from = typeof query.from === 'string' ? query.from : '';
  const to = typeof query.to === 'string' ? query.to : '';
  const employeeId = query.employeeId ? Number(query.employeeId) : null;
  const departmentId = query.departmentId ? Number(query.departmentId) : null;
  const status = typeof query.status === 'string' ? query.status : '';

  let sql = `
    SELECT
      s.id, s.employee_id as employeeId, e.name as employeeName, e.employee_code as employeeCode,
      d.name as departmentName, s.policy_name as policyName,
      s.start_time as startTime, s.end_time as endTime,
      s.gross_minutes as grossMinutes, s.break_minutes as breakMinutes,
      s.net_minutes as netMinutes, s.break_overrun_minutes as breakOverrunMinutes,
      s.away_minutes as awayMinutes, s.approved_away_minutes as approvedAwayMinutes,
      s.status
    FROM attendance_shifts s
    JOIN employees e ON e.id = s.employee_id
    JOIN departments d ON d.id = e.department_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];
  if (from) {
    sql += ' AND substr(s.start_time, 1, 10) >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND substr(s.start_time, 1, 10) <= ?';
    params.push(to);
  }
  if (employeeId) {
    sql += ' AND s.employee_id = ?';
    params.push(employeeId);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  if (status) {
    sql += ' AND s.status = ?';
    params.push(status);
  }
  sql += ' ORDER BY s.start_time ASC, s.id ASC';
  return db.prepare(sql).all(...params);
}

app.get('/api/attendance', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json(queryAttendance(req.query));
});

app.get('/api/attendance/:shiftId/breaks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const shiftId = Number(req.params.shiftId);
  const breaks = db.prepare(`
    SELECT id, break_start as breakStart, break_end as breakEnd, duration_minutes as durationMinutes,
           policy_limit_minutes as policyLimitMinutes, overrun_minutes as overrunMinutes
    FROM shift_breaks WHERE shift_id = ? ORDER BY break_start ASC
  `).all(shiftId);
  res.json(breaks);
});

app.get('/api/attendance/export', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = queryAttendance(req.query) as Array<Record<string, unknown>>;
  const header = ['Employee', 'Code', 'Department', 'Start (IST)', 'End (IST)', 'Gross (m)', 'Break (m)', 'Net (m)', 'Policy', 'Overrun (m)', 'Away (m)', 'Status'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push([
      csvSafe(r.employeeName),
      csvSafe(r.employeeCode),
      csvSafe(r.departmentName),
      csvSafe(r.startTime),
      csvSafe(r.endTime || 'Open'),
      csvSafe(r.grossMinutes),
      csvSafe(r.breakMinutes),
      csvSafe(r.netMinutes),
      csvSafe(r.policyName),
      csvSafe(r.breakOverrunMinutes),
      csvSafe(r.awayMinutes),
      csvSafe(r.status),
    ].join(','));
  }
  recordAudit('attendance exported', 'attendance', req.user!.email);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="workiq-attendance.csv"');
  res.send(lines.join('\n'));
});

app.get('/api/breaks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const employeeId = req.query.employeeId ? Number(req.query.employeeId) : null;
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;
  let sql = `
    SELECT b.id, b.shift_id as shiftId, e.name as employeeName, e.employee_code as employeeCode,
           d.name as departmentName, b.break_start as breakStart, b.break_end as breakEnd,
           b.duration_minutes as durationMinutes, b.policy_limit_minutes as policyLimitMinutes,
           b.overrun_minutes as overrunMinutes
    FROM shift_breaks b
    JOIN employees e ON e.id = b.employee_id
    JOIN departments d ON d.id = e.department_id
    WHERE 1=1
  `;
  const params: Array<number> = [];
  if (employeeId) {
    sql += ' AND b.employee_id = ?';
    params.push(employeeId);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  sql += ' ORDER BY b.break_start DESC';
  res.json(db.prepare(sql).all(...params));
});

// ---------------- INSIGHTS: ACTIVITY, ALERTS, AWAY ----------------
app.get('/api/activity', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const enabled = getSettingBool('activity_collection_enabled');
  if (!enabled) {
    res.json({ enabled: false, items: [] });
    return;
  }
  const activityType = typeof req.query.type === 'string' ? req.query.type : 'Application';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const employeeId = req.query.employeeId ? Number(req.query.employeeId) : null;
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;

  let sql = `
    SELECT a.id, e.name as employeeName, e.employee_code as employeeCode, d.name as departmentName,
           a.activity_type as activityType, a.activity_name as activityName, a.category,
           a.duration_minutes as durationMinutes, a.recorded_at as recordedAt
    FROM activity_logs a
    JOIN employees e ON e.id = a.employee_id
    JOIN departments d ON d.id = e.department_id
    WHERE a.activity_type = ?
  `;
  const params: Array<string | number> = [activityType];
  if (category) {
    sql += ' AND a.category = ?';
    params.push(category);
  }
  if (search) {
    sql += ' AND lower(a.activity_name) LIKE ?';
    params.push(`%${search}%`);
  }
  if (employeeId) {
    sql += ' AND a.employee_id = ?';
    params.push(employeeId);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  sql += ' ORDER BY a.recorded_at DESC';
  res.json({ enabled: true, items: db.prepare(sql).all(...params) });
});

app.get('/api/non-work', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const enabled = getSettingBool('activity_collection_enabled');
  if (!enabled) {
    res.json({ enabled: false, items: [] });
    return;
  }
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const employeeId = req.query.employeeId ? Number(req.query.employeeId) : null;
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;

  let sql = `
    SELECT a.id, e.name as employeeName, e.employee_code as employeeCode, d.name as departmentName,
           a.activity_type as activityType, a.activity_name as activityName, a.category,
           a.duration_minutes as durationMinutes, a.recorded_at as recordedAt
    FROM activity_logs a
    JOIN employees e ON e.id = a.employee_id
    JOIN departments d ON d.id = e.department_id
    WHERE a.category = 'Non-work'
  `;
  const params: Array<string | number> = [];
  if (search) {
    sql += ' AND lower(a.activity_name) LIKE ?';
    params.push(`%${search}%`);
  }
  if (employeeId) {
    sql += ' AND a.employee_id = ?';
    params.push(employeeId);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  sql += ' ORDER BY a.recorded_at DESC';
  res.json({ enabled: true, items: db.prepare(sql).all(...params) });
});

app.get('/api/alerts', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const enabled = getSettingBool('policy_monitoring_enabled');
  if (!enabled) {
    res.json({ enabled: false, items: [] });
    return;
  }
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const employeeId = req.query.employeeId ? Number(req.query.employeeId) : null;
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;
  let sql = `
    SELECT a.id, e.name as employeeName, e.employee_code as employeeCode, d.name as departmentName,
           a.rule_key as ruleKey, a.alert_message as alertMessage, a.non_work_minutes as nonWorkMinutes,
           a.status, a.triggered_at as triggeredAt
    FROM policy_alerts a
    JOIN employees e ON e.id = a.employee_id
    JOIN departments d ON d.id = e.department_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];
  if (status) {
    sql += ' AND a.status = ?';
    params.push(status);
  }
  if (employeeId) {
    sql += ' AND a.employee_id = ?';
    params.push(employeeId);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  sql += ' ORDER BY a.triggered_at DESC';
  res.json({ enabled: true, items: db.prepare(sql).all(...params) });
});

app.put('/api/alerts/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || 'acknowledged');
  db.prepare('UPDATE policy_alerts SET status = ? WHERE id = ?').run(status, id);
  recordAudit(`alert ${status}`, `alert #${id}`, req.user!.email);
  res.json({ ok: true });
});

app.get('/api/away-reviews', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const employeeId = req.query.employeeId ? Number(req.query.employeeId) : null;
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;

  let sql = `
    SELECT aw.id, aw.employee_id as employeeId, e.name as employeeName, e.employee_code as employeeCode,
           d.name as departmentName, aw.explanation, aw.duration_minutes as durationMinutes,
           aw.recorded_at as recordedAt, aw.status, aw.reviewer_notes as reviewerNotes
    FROM away_explanations aw
    JOIN employees e ON e.id = aw.employee_id
    JOIN departments d ON d.id = e.department_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];
  if (status) {
    sql += ' AND aw.status = ?';
    params.push(status);
  }
  if (employeeId) {
    sql += ' AND aw.employee_id = ?';
    params.push(employeeId);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(departmentId);
  }
  sql += ' ORDER BY aw.recorded_at ASC';
  res.json(db.prepare(sql).all(...params));
});

app.put('/api/away-reviews/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || 'pending');
  const explanation = String(req.body?.explanation || 'Awaiting explanation');
  const reviewerNotes = String(req.body?.reviewerNotes || '');
  db.prepare('UPDATE away_explanations SET status = ?, explanation = ?, reviewer_notes = ? WHERE id = ?')
    .run(status, explanation, reviewerNotes, id);
  recordAudit(`away explanation ${status}`, `away #${id}`, req.user!.email);
  res.json({ ok: true });
});

// ---------------- POLICIES & CLASSIFICATION ----------------
app.get('/api/policies', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const ruleType = req.query.ruleType === 'Website' ? 'Website' : 'Application';
  const rows = db.prepare(`
    SELECT id, policy_key as policyKey, rule_type as ruleType, name, target_pattern as targetPattern,
           category, match_method as matchMethod, alert_threshold_minutes as alertThresholdMinutes,
           approved_training_exception as approvedTrainingException, version, saved_at as savedAt
    FROM classification_rules
    WHERE rule_type = ?
    ORDER BY saved_at DESC
  `).all(ruleType);
  res.json(rows);
});

app.post('/api/policies', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const policyKey = String(req.body?.policyKey || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const ruleType = req.body?.ruleType === 'Website' ? 'Website' : 'Application';
  const name = String(req.body?.name || '').trim();
  const targetPattern = String(req.body?.targetPattern || name).trim();
  const category = String(req.body?.category || 'non_work');
  const matchMethod = String(req.body?.matchMethod || 'Keyword in name or hostname');
  const alertThresholdMinutes = Number(req.body?.alertThresholdMinutes || 5);
  const approvedTrainingException = req.body?.approvedTrainingException ? 1 : 0;

  if (!policyKey || !name || !targetPattern) {
    res.status(400).json({ error: 'Policy key, name, and match target are required' });
    return;
  }

  const existing = db.prepare('SELECT id, version FROM classification_rules WHERE policy_key = ?').get(policyKey) as
    | { id: number; version: number }
    | undefined;
  const now = nowIstIso();

  if (existing) {
    db.prepare(`
      UPDATE classification_rules
      SET rule_type = ?, name = ?, target_pattern = ?, category = ?, match_method = ?,
          alert_threshold_minutes = ?, approved_training_exception = ?, version = ?, saved_at = ?
      WHERE id = ?
    `).run(ruleType, name, targetPattern, category, matchMethod, alertThresholdMinutes, approvedTrainingException, existing.version + 1, now, existing.id);
    recordAudit('classification rule updated', `${policyKey} v${existing.version + 1}`, req.user!.email);
  } else {
    db.prepare(`
      INSERT INTO classification_rules
        (policy_key, rule_type, name, target_pattern, category, match_method, alert_threshold_minutes, approved_training_exception, version, saved_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(policyKey, ruleType, name, targetPattern, category, matchMethod, alertThresholdMinutes, approvedTrainingException, now);
    recordAudit('classification rule created', policyKey, req.user!.email);
  }
  res.status(201).json({ ok: true });
});

// ---------------- ADMIN, AUDIT & SETTINGS ----------------
app.get('/api/audit-logs', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json(
    db.prepare(`
      SELECT id, action, target, admin_email as adminEmail, recorded_at as recordedAt
      FROM audit_logs ORDER BY recorded_at ASC, id ASC
    `).all()
  );
});

app.get('/api/roles', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const admins = db.prepare('SELECT id, email, role_name as roleName, active, created_at as createdAt FROM admin_users').all() as Array<Record<string, unknown>>;
  if (admins.length === 0) {
    res.json([
      { id: 1, email: DEFAULT_ADMIN_EMAIL, roleName: 'Management', active: 1, permissions: ['Workspace Admin', 'Policies', 'Audit', 'Exports'] },
    ]);
    return;
  }
  res.json(admins.map((a) => ({ ...a, permissions: ['Workspace Admin', 'Policies', 'Audit', 'Exports'] })));
});

app.get('/api/settings', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json({
    activityCollectionEnabled: getSettingBool('activity_collection_enabled'),
    policyMonitoringEnabled: getSettingBool('policy_monitoring_enabled'),
    timezone: 'Asia/Kolkata',
  });
});

app.put('/api/settings', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (typeof req.body?.activityCollectionEnabled === 'boolean') {
    db.prepare('INSERT OR REPLACE INTO workspace_settings (setting_key, setting_value) VALUES (?, ?)')
      .run('activity_collection_enabled', req.body.activityCollectionEnabled ? 'true' : 'false');
    recordAudit('activity collection toggled', req.body.activityCollectionEnabled ? 'enabled' : 'disabled', req.user!.email);
  }
  if (typeof req.body?.policyMonitoringEnabled === 'boolean') {
    db.prepare('INSERT OR REPLACE INTO workspace_settings (setting_key, setting_value) VALUES (?, ?)')
      .run('policy_monitoring_enabled', req.body.policyMonitoringEnabled ? 'true' : 'false');
    recordAudit('policy monitoring toggled', req.body.policyMonitoringEnabled ? 'enabled' : 'disabled', req.user!.email);
  }
  res.json({ ok: true });
});

// ---------------- STATIC / VITE MIDDLEWARE ----------------
async function startServer(): Promise<void> {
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
    app.get('*', async (req, res, next) => {
      try {
        const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`bEdge WorkIQ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
