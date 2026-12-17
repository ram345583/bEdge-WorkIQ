export type NavPage =
  | 'overview'
  | 'live-workforce'
  | 'employee-timeline'
  | 'attendance-reports'
  | 'reports-exports'
  | 'activity'
  | 'non-work-activity'
  | 'policy-alerts'
  | 'away-break-review'
  | 'employees'
  | 'departments-shifts'
  | 'devices'
  | 'policies-classification'
  | 'administration-audit'
  | 'settings';

export interface AuthUser {
  email: string;
  role: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
}

export interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  workEmail: string;
  departmentId: number;
  departmentName: string;
  accountStatus: 'Active' | 'Inactive';
  shiftStatus: 'Working' | 'On break' | 'Off shift';
  deviceCheckIn: 'Recent' | 'Stale' | 'Unknown';
  currentShiftStart: string | null;
}

export interface OverviewTrendPoint {
  dayLabel: string;
  fullDate: string;
  closedShifts: number;
  openShifts: number;
}

export interface OverviewData {
  totalEmployees: number;
  working: number;
  onBreak: number;
  offShift: number;
  updatedAt: string;
  trend: OverviewTrendPoint[];
  recentAlerts: Array<{
    id: number;
    employeeName: string;
    message: string;
    status: string;
    triggeredAt: string;
  }>;
}

export interface AttendanceShift {
  id: number;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  policyName: string;
  startTime: string;
  endTime: string | null;
  grossMinutes: number;
  breakMinutes: number;
  netMinutes: number;
  breakOverrunMinutes: number;
  awayMinutes: number;
  approvedAwayMinutes: number;
  status: 'Open' | 'Completed';
}

export interface ShiftBreak {
  id: number;
  shiftId?: number;
  employeeName?: string;
  employeeCode?: string;
  departmentName?: string;
  breakStart: string;
  breakEnd: string | null;
  durationMinutes: number;
  policyLimitMinutes: number;
  overrunMinutes: number;
}

export interface TimelineEvent {
  id: number;
  eventType: string;
  deviceName: string | null;
  details: string | null;
  eventTime: string;
  employeeName: string;
  employeeCode: string;
}

export interface DeviceItem {
  id: number;
  deviceName: string;
  employeeId: number;
  employeeName: string;
  checkInStatus: 'Recent' | 'Stale' | 'Unknown';
  pairingCode: string | null;
  lastHeartbeat: string | null;
}

export interface AwayReview {
  id: number;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  explanation: string;
  durationMinutes: number;
  recordedAt: string;
  status: 'pending' | 'approved' | 'rejected' | 'clarification';
  reviewerNotes: string | null;
}

export interface ActivityItem {
  id: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  activityType: string;
  activityName: string;
  category: string;
  durationMinutes: number;
  recordedAt: string;
}

export interface PolicyAlert {
  id: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  ruleKey: string;
  alertMessage: string;
  nonWorkMinutes: number;
  status: 'open' | 'acknowledged' | 'dismissed' | 'resolved';
  triggeredAt: string;
}

export interface ClassificationRule {
  id: number;
  policyKey: string;
  ruleType: 'Application' | 'Website';
  name: string;
  targetPattern: string;
  category: 'work' | 'neutral' | 'non_work' | 'unknown';
  matchMethod: string;
  alertThresholdMinutes: number;
  approvedTrainingException: number;
  version: number;
  savedAt: string;
}

export interface AttendancePolicy {
  id: number;
  name: string;
  shiftMinutes: number;
  allowedBreakMinutes: number;
  awayThresholdMinutes: number;
  isDefault: number;
  updatedAt: string;
}

export interface AuditLog {
  id: number;
  action: string;
  target: string;
  adminEmail: string;
  recordedAt: string;
}

export interface WorkspaceSettings {
  activityCollectionEnabled: boolean;
  policyMonitoringEnabled: boolean;
  timezone: string;
}
