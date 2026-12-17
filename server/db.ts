import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), '.data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'workiq.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attendance_policies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      shift_minutes INTEGER NOT NULL DEFAULT 540,
      allowed_break_minutes INTEGER NOT NULL DEFAULT 30,
      away_threshold_minutes INTEGER NOT NULL DEFAULT 10,
      is_default INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY,
      employee_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      work_email TEXT NOT NULL UNIQUE,
      department_id INTEGER NOT NULL,
      account_status TEXT NOT NULL DEFAULT 'Active',
      shift_status TEXT NOT NULL DEFAULT 'Off shift',
      device_check_in TEXT NOT NULL DEFAULT 'Unknown',
      current_shift_start TEXT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_name TEXT NOT NULL,
      employee_id INTEGER NOT NULL,
      check_in_status TEXT NOT NULL DEFAULT 'Recent',
      pairing_code TEXT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      last_heartbeat TEXT NULL,
      enrolled_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS attendance_shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      policy_name TEXT NOT NULL DEFAULT 'Shift Policy',
      start_time TEXT NOT NULL,
      end_time TEXT NULL,
      gross_minutes INTEGER NOT NULL DEFAULT 0,
      break_minutes INTEGER NOT NULL DEFAULT 0,
      net_minutes INTEGER NOT NULL DEFAULT 0,
      break_overrun_minutes INTEGER NOT NULL DEFAULT 0,
      away_minutes INTEGER NOT NULL DEFAULT 0,
      approved_away_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Completed',
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS shift_breaks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER NOT NULL,
      employee_id INTEGER NOT NULL,
      break_start TEXT NOT NULL,
      break_end TEXT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      policy_limit_minutes INTEGER NOT NULL DEFAULT 30,
      overrun_minutes INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (shift_id) REFERENCES attendance_shifts(id),
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS timeline_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      device_name TEXT NULL,
      details TEXT NULL,
      event_time TEXT NOT NULL,
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      activity_type TEXT NOT NULL,
      activity_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Unknown',
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      recorded_at TEXT NOT NULL,
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS policy_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      rule_key TEXT NOT NULL,
      alert_message TEXT NOT NULL,
      non_work_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open',
      triggered_at TEXT NOT NULL,
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS away_explanations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      explanation TEXT NOT NULL DEFAULT 'Awaiting explanation',
      duration_minutes INTEGER NOT NULL DEFAULT 15,
      recorded_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewer_notes TEXT NULL,
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS classification_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      policy_key TEXT NOT NULL UNIQUE,
      rule_type TEXT NOT NULL DEFAULT 'Application',
      name TEXT NOT NULL,
      target_pattern TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'non_work',
      match_method TEXT NOT NULL DEFAULT 'Keyword in name or hostname',
      alert_threshold_minutes INTEGER NOT NULL DEFAULT 5,
      approved_training_exception INTEGER NOT NULL DEFAULT 0,
      version INTEGER NOT NULL DEFAULT 1,
      saved_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      admin_email TEXT NOT NULL,
      recorded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workspace_settings (
      setting_key TEXT PRIMARY KEY,
      setting_value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      role_name TEXT NOT NULL DEFAULT 'Management',
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  const deptCount = (db.prepare('SELECT COUNT(*) as c FROM departments').get() as { c: number }).c;
  if (deptCount === 0) {
    seedInitialData();
  }
}

function seedInitialData(): void {
  const insertDept = db.prepare('INSERT INTO departments (id, name, code) VALUES (?, ?, ?)');
  const departments = [
    [1, 'Career Advisor', 'Career-Advisor'],
    [2, 'Digital Marketing', 'Digital-Marketing'],
    [3, 'Human Resource', 'Human-Resource'],
    [4, 'IT & Network', 'IT-Network'],
    [5, 'Management', 'MANAGEMENT'],
    [6, 'Marketing', 'Marketing'],
    [7, 'Software Development', 'Software-Development'],
  ];
  for (const d of departments) insertDept.run(...d);

  const insertPolicy = db.prepare(
    'INSERT INTO attendance_policies (name, shift_minutes, allowed_break_minutes, away_threshold_minutes, is_default) VALUES (?, ?, ?, ?, ?)'
  );
  insertPolicy.run('Shift Policy', 540, 30, 10, 1);
  insertPolicy.run('Flexible Hybrid Policy', 480, 45, 15, 0);

  const insertSetting = db.prepare('INSERT INTO workspace_settings (setting_key, setting_value) VALUES (?, ?)');
  insertSetting.run('activity_collection_enabled', 'false');
  insertSetting.run('policy_monitoring_enabled', 'false');
  insertSetting.run('timezone', 'Asia/Kolkata');

  const insertEmp = db.prepare(
    'INSERT INTO employees (id, employee_code, name, work_email, department_id, account_status, shift_status, device_check_in, current_shift_start) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );

  // 42 employees: 19 Working, 0 On break, 23 Off shift
  const employees: Array<[number, string, string, string, number, string, string, string, string | null]> = [
    [4, 'I175', 'Yash Jadav', 'yash.jadav@bedgetechinc.com', 6, 'Active', 'Working', 'Recent', '2026-12-17 21:05:00'],
    [9, 'I192', 'Rashmi Modi', 'rashmi.modi@bedgetechinc.com', 1, 'Active', 'Working', 'Stale', '2026-12-11 23:46:00'],
    [10, 'I112', 'Virat Motvani', 'virat.motvani@bedgetechinc.com', 1, 'Active', 'Off shift', 'Stale', null],
    [34, 'I051', 'Kishan Parekh', 'parekhkishan2012@gmail.com', 4, 'Active', 'Off shift', 'Stale', null],
    [35, 'I052', 'Dipesh Sharma', 'dipesh.sharma@bedgetechinc.com', 7, 'Active', 'Off shift', 'Unknown', null],
    [36, 'I053', 'Kajol Sharma', 'hr@infiniti-sync.com', 3, 'Active', 'Off shift', 'Unknown', null],
    [37, 'I054', 'Alpesh Modi', 'alpesh.modi@bedgetechinc.com', 6, 'Active', 'Off shift', 'Unknown', null],
    [38, 'I059', 'Khushbu Yadav', 'khushbu.yadav@bedgetechinc.com', 7, 'Active', 'Off shift', 'Unknown', null],
    [39, 'I060', 'Neha Jangid', 'neha.jangid@bedgetechinc.com', 7, 'Active', 'Off shift', 'Unknown', null],
    [40, 'I063', 'Himanshi Saini', 'himanshi.saini@bedgetechinc.com', 6, 'Active', 'Working', 'Recent', '2026-12-17 22:12:00'],
    [41, 'I085', 'Jay Soni', 'jay.soni@bedgetechinc.com', 2, 'Active', 'Working', 'Recent', '2026-12-17 21:18:00'],
    [42, 'I092', 'Rex Goswami', 'rex.goswami@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 20:45:00'],
    [43, 'I093', 'Hardik Soni', 'hardik.soni@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 21:30:00'],
    [44, 'I100', 'Rahul Shingadiya', 'rahul.shingadiya@bedgetechinc.com', 4, 'Active', 'Working', 'Recent', '2026-12-17 20:55:00'],
    [45, 'I102', 'Naman Mishra', 'naman.mishra@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 21:10:00'],
    [46, 'I107', 'Ranu Patel', 'ranu.patel@bedgetechinc.com', 3, 'Active', 'Working', 'Recent', '2026-12-17 21:02:00'],
    [47, 'I109', 'Chirag Premlani', 'chirag.premlani@bedgetechinc.com', 2, 'Active', 'Working', 'Recent', '2026-12-17 21:40:00'],
    [48, 'I117', 'Sanjaykumar Katheria', 'sanjay.katheria@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 21:15:00'],
    [49, 'I122', 'Ram Ishwer Kumar', 'ram.kumar@bedgetechinc.com', 4, 'Active', 'Working', 'Recent', '2026-12-17 21:08:00'],
    [50, 'I176', 'Garvit Tyagi', 'garvit.tyagi@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 21:00:00'],
    [51, 'I131', 'Mayank Adalaja', 'mayank.adalaja@bedgetechinc.com', 6, 'Active', 'Off shift', 'Stale', null],
    [52, 'I135', 'Harnish Patel', 'harnish.patel@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 22:00:00'],
    [53, 'I141', 'Priya Verma', 'priya.verma@bedgetechinc.com', 1, 'Active', 'Working', 'Recent', '2026-12-17 21:25:00'],
    [54, 'I142', 'Aarav Mehta', 'aarav.mehta@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 21:35:00'],
    [55, 'I144', 'Sneha Kulkarni', 'sneha.kulkarni@bedgetechinc.com', 2, 'Active', 'Working', 'Recent', '2026-12-17 21:45:00'],
    [56, 'I148', 'Rohan Deshmukh', 'rohan.deshmukh@bedgetechinc.com', 7, 'Active', 'Working', 'Recent', '2026-12-17 21:50:00'],
    [57, 'I150', 'Ananya Nair', 'ananya.nair@bedgetechinc.com', 3, 'Active', 'Working', 'Recent', '2026-12-18 00:05:00'],
    [58, 'I152', 'Karan Malhotra', 'karan.malhotra@bedgetechinc.com', 1, 'Active', 'Off shift', 'Stale', null],
    [59, 'I155', 'Meera Joshi', 'meera.joshi@bedgetechinc.com', 2, 'Active', 'Off shift', 'Unknown', null],
    [60, 'I158', 'Siddharth Rao', 'siddharth.rao@bedgetechinc.com', 7, 'Active', 'Off shift', 'Unknown', null],
    [61, 'I161', 'Pooja Bhatt', 'pooja.bhatt@bedgetechinc.com', 6, 'Active', 'Off shift', 'Unknown', null],
    [62, 'I164', 'Vikram Chauhan', 'vikram.chauhan@bedgetechinc.com', 4, 'Active', 'Off shift', 'Stale', null],
    [63, 'I166', 'Divya Nair', 'divya.nair@bedgetechinc.com', 1, 'Active', 'Off shift', 'Unknown', null],
    [64, 'I169', 'Nikhil Bansal', 'nikhil.bansal@bedgetechinc.com', 7, 'Active', 'Off shift', 'Unknown', null],
    [65, 'I171', 'Tanvi Kapoor', 'tanvi.kapoor@bedgetechinc.com', 2, 'Active', 'Off shift', 'Unknown', null],
    [66, 'I173', 'Arjun Saxena', 'arjun.saxena@bedgetechinc.com', 7, 'Active', 'Off shift', 'Stale', null],
    [67, 'I179', 'Isha Tiwari', 'isha.tiwari@bedgetechinc.com', 6, 'Active', 'Off shift', 'Unknown', null],
    [68, 'I182', 'Manish Gupta', 'manish.gupta@bedgetechinc.com', 5, 'Active', 'Off shift', 'Stale', null],
    [69, 'I185', 'Shreya Iyer', 'shreya.iyer@bedgetechinc.com', 3, 'Active', 'Off shift', 'Unknown', null],
    [70, 'I188', 'Devendra Thakur', 'devendra.thakur@bedgetechinc.com', 4, 'Active', 'Off shift', 'Unknown', null],
    [71, 'I190', 'Ritu Choudhary', 'ritu.choudhary@bedgetechinc.com', 1, 'Active', 'Off shift', 'Unknown', null],
    [72, 'I195', 'Vinod Mishra', 'vinod.mishra@bedgetechinc.com', 5, 'Active', 'Off shift', 'Stale', null],
  ];
  for (const e of employees) insertEmp.run(...e);

  const insertDev = db.prepare(
    'INSERT INTO devices (device_name, employee_id, check_in_status, pairing_code, revoked, last_heartbeat) VALUES (?, ?, ?, ?, 0, ?)'
  );
  insertDev.run('Yash Jadav - PC', 4, 'Recent', '849201', '2026-12-18 00:32:00');
  insertDev.run('Rashmi - PC', 9, 'Stale', '412990', '2026-12-14 21:02:00');
  insertDev.run('Virat - PC', 10, 'Stale', '553810', '2026-12-17 04:40:00');
  insertDev.run('Garvit - PC', 50, 'Recent', '774129', '2026-12-18 00:32:00');
  insertDev.run('Kishan - pc', 34, 'Stale', '104882', '2026-12-17 03:59:00');
  insertDev.run('Mayank - PC', 51, 'Stale', '298341', '2026-12-17 23:32:00');
  insertDev.run('Harnish - PC', 52, 'Recent', '991244', '2026-12-18 00:32:00');
  insertDev.run('Himanshi - PC', 40, 'Recent', '604123', '2026-12-18 00:31:00');

  const insertShift = db.prepare(
    `INSERT INTO attendance_shifts
      (employee_id, policy_name, start_time, end_time, gross_minutes, break_minutes, net_minutes, break_overrun_minutes, away_minutes, approved_away_minutes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  // 12-14 (1 closed)
  const s1 = insertShift.run(4, 'Shift Policy', '2026-12-14 19:14:00', '2026-12-15 04:31:00', 557, 219, 337, 189, 0, 0, 'Completed').lastInsertRowid;
  // 12-15 (2 closed)
  const s2 = insertShift.run(10, 'Shift Policy', '2026-12-15 19:16:00', '2026-12-16 04:31:00', 555, 60, 494, 27, 0, 0, 'Completed').lastInsertRowid;
  const s3 = insertShift.run(4, 'Shift Policy', '2026-12-15 19:17:00', '2026-12-16 04:30:00', 552, 221, 330, 173, 0, 0, 'Completed').lastInsertRowid;
  // 12-16 (2 closed)
  const s4 = insertShift.run(10, 'Shift Policy', '2026-12-16 19:28:00', '2026-12-17 04:39:00', 551, 42, 508, 27, 0, 0, 'Completed').lastInsertRowid;
  const s5 = insertShift.run(4, 'Shift Policy', '2026-12-16 21:13:00', '2026-12-17 04:31:00', 437, 74, 363, 44, 24, 0, 'Completed').lastInsertRowid;
  // 12-17 (4 closed + 17 open = 21)
  const s6 = insertShift.run(50, 'Shift Policy', '2026-12-17 01:23:00', '2026-12-17 04:34:00', 190, 18, 172, 3, 30, 30, 'Completed').lastInsertRowid;
  insertShift.run(50, 'Shift Policy', '2026-12-17 04:34:00', '2026-12-17 19:28:00', 893, 0, 893, 0, 0, 0, 'Completed');
  insertShift.run(4, 'Shift Policy', '2026-12-17 19:22:00', '2026-12-17 21:05:00', 102, 0, 102, 0, 0, 0, 'Completed');
  insertShift.run(40, 'Shift Policy', '2026-12-17 09:00:00', '2026-12-17 18:10:00', 550, 30, 520, 0, 0, 0, 'Completed');

  const openIds17 = [4, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 52, 53, 54, 55, 56];
  for (const empId of openIds17) {
    insertShift.run(empId, 'Shift Policy', '2026-12-17 21:05:00', null, 185, 0, 185, 0, 0, 0, 'Open');
  }
  // 12-18 (1 open)
  insertShift.run(57, 'Shift Policy', '2026-12-18 00:05:00', null, 35, 0, 35, 0, 0, 0, 'Open');

  const insertBreak = db.prepare(
    'INSERT INTO shift_breaks (shift_id, employee_id, break_start, break_end, duration_minutes, policy_limit_minutes, overrun_minutes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insertBreak.run(s1, 4, '2026-12-14 22:10:00', '2026-12-15 01:49:00', 219, 30, 189);
  insertBreak.run(s2, 10, '2026-12-15 23:00:00', '2026-12-16 00:00:00', 60, 33, 27);
  insertBreak.run(s3, 4, '2026-12-15 22:20:00', '2026-12-16 02:01:00', 221, 48, 173);
  insertBreak.run(s4, 10, '2026-12-16 23:10:00', '2026-12-16 23:52:00', 42, 15, 27);
  insertBreak.run(s5, 4, '2026-12-17 00:10:00', '2026-12-17 01:24:00', 74, 30, 44);
  insertBreak.run(s6, 50, '2026-12-17 02:40:00', '2026-12-17 02:58:00', 18, 15, 3);

  const insertTimeline = db.prepare(
    'INSERT INTO timeline_events (employee_id, event_type, device_name, details, event_time) VALUES (?, ?, ?, ?, ?)'
  );
  insertTimeline.run(4, 'Shift started', 'Yash Jadav - PC', 'Clock-in recorded via desktop agent', '2026-12-17 21:05:00');
  insertTimeline.run(4, 'Device heartbeat', 'Yash Jadav - PC', 'Desktop agent active check-in', '2026-12-18 00:32:00');
  insertTimeline.run(4, 'Shift ended', 'Yash Jadav - PC', 'Prior short session closed (1h 42m)', '2026-12-17 21:05:00');
  insertTimeline.run(4, 'Shift started', 'Yash Jadav - PC', 'Evening shift started', '2026-12-17 19:22:00');
  insertTimeline.run(4, 'Away interval', 'Yash Jadav - PC', 'Idle screen detected for 24 minutes', '2026-12-17 02:10:00');
  insertTimeline.run(9, 'Away interval', 'Rashmi - PC', 'Awaiting explanation', '2026-12-14 20:02:00');
  insertTimeline.run(50, 'Away interval', 'Garvit - PC', 'Approved: Meeting (30m)', '2026-12-17 01:30:00');

  const insertAway = db.prepare(
    'INSERT INTO away_explanations (employee_id, explanation, duration_minutes, recorded_at, status) VALUES (?, ?, ?, ?, ?)'
  );
  insertAway.run(9, 'Awaiting explanation', 18, '2026-12-12 00:38:00', 'pending');
  insertAway.run(4, 'Awaiting explanation', 22, '2026-12-12 03:23:00', 'pending');
  insertAway.run(9, 'Awaiting explanation', 14, '2026-12-12 02:06:00', 'pending');
  insertAway.run(9, 'Awaiting explanation', 16, '2026-12-14 19:21:00', 'pending');
  insertAway.run(9, 'Awaiting explanation', 12, '2026-12-14 19:39:00', 'pending');
  insertAway.run(9, 'Awaiting explanation', 20, '2026-12-14 20:02:00', 'pending');
  insertAway.run(50, 'Meeting', 30, '2026-12-17 01:30:00', 'approved');

  const insertRule = db.prepare(
    `INSERT INTO classification_rules
      (policy_key, rule_type, name, target_pattern, category, match_method, alert_threshold_minutes, approved_training_exception, version, saved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertRule.run('youtube-non-work', 'Application', 'YouTube', 'YouTube', 'non_work', 'Keyword in name or hostname', 5, 0, 1, '2026-12-11 02:52:00');

  const insertActivity = db.prepare(
    'INSERT INTO activity_logs (employee_id, activity_type, activity_name, category, duration_minutes, recorded_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertActivity.run(4, 'Application', 'Visual Studio Code', 'Work', 145, '2026-12-17 22:15:00');
  insertActivity.run(4, 'Application', 'YouTube', 'Non-work', 14, '2026-12-17 23:05:00');
  insertActivity.run(50, 'Application', 'IntelliJ IDEA', 'Work', 220, '2026-12-17 14:20:00');
  insertActivity.run(40, 'Website', 'ads.google.com', 'Work', 95, '2026-12-17 16:40:00');
  insertActivity.run(41, 'Website', 'instagram.com', 'Non-work', 19, '2026-12-17 22:45:00');

  const insertAlert = db.prepare(
    'INSERT INTO policy_alerts (employee_id, rule_key, alert_message, non_work_minutes, status, triggered_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertAlert.run(4, 'youtube-non-work', 'YouTube exceeded 5m threshold (14m recorded)', 14, 'open', '2026-12-17 23:05:00');

  const insertAudit = db.prepare(
    'INSERT INTO audit_logs (action, target, admin_email, recorded_at) VALUES (?, ?, ?, ?)'
  );
  const audits: Array<[string, string, string, string]> = [
    ['department created', 'department', 'vinod.mishra@bedgetechinc.com', '2026-12-09 02:49:00'],
    ['employee created', 'employee #1', 'vinod.mishra@bedgetechinc.com', '2026-12-09 02:50:00'],
    ['device enrollment issued', 'employee #1', 'vinod.mishra@bedgetechinc.com', '2026-12-09 03:03:00'],
    ['employee created', 'employee #2', 'vinod.mishra@bedgetechinc.com', '2026-12-09 03:35:00'],
    ['employee created', 'employee #3', 'vinod.mishra@bedgetechinc.com', '2026-12-09 03:54:00'],
    ['device enrollment issued', 'employee #3', 'vinod.mishra@bedgetechinc.com', '2026-12-09 03:54:00'],
    ['attendance exported', 'attendance', 'vinod.mishra@bedgetechinc.com', '2026-12-09 04:03:00'],
    ['device revoked', 'device #2', 'vinod.mishra@bedgetechinc.com', '2026-12-09 04:07:00'],
    ['device enrollment issued', 'employee #3', 'vinod.mishra@bedgetechinc.com', '2026-12-09 04:09:00'],
    ['device enrollment issued', 'employee #2', 'vinod.mishra@bedgetechinc.com', '2026-12-09 19:53:00'],
    ['department created', 'department', 'vinod.mishra@bedgetechinc.com', '2026-12-09 20:18:00'],
    ['employee created', 'employee #4', 'vinod.mishra@bedgetechinc.com', '2026-12-09 20:19:00'],
    ['device enrollment issued', 'employee #4', 'vinod.mishra@bedgetechinc.com', '2026-12-09 20:20:00'],
    ['device revoked', 'device #1', 'vinod.mishra@bedgetechinc.com', '2026-12-09 20:22:00'],
    ['attendance exported', 'attendance #4', 'vinod.mishra@bedgetechinc.com', '2026-12-09 21:42:00'],
  ];
  for (const a of audits) insertAudit.run(...a);
}
