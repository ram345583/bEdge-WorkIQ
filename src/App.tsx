import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from './lib/api';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { OverviewPage } from './pages/OverviewPage';
import { LiveWorkforcePage } from './pages/LiveWorkforcePage';
import { EmployeeTimelinePage } from './pages/EmployeeTimelinePage';
import { AttendanceReportsPage } from './pages/AttendanceReportsPage';
import { ReportsExportsPage } from './pages/ReportsExportsPage';
import { ActivityInsightsPage } from './pages/ActivityInsightsPage';
import { PolicyAlertsPage } from './pages/PolicyAlertsPage';
import { AwayReviewPage } from './pages/AwayReviewPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { DepartmentsShiftsPage } from './pages/DepartmentsShiftsPage';
import { DevicesPage } from './pages/DevicesPage';
import { PoliciesClassificationPage } from './pages/PoliciesClassificationPage';
import { AdministrationAuditPage } from './pages/AdministrationAuditPage';
import { SettingsPage } from './pages/SettingsPage';
import type { AuthUser, Department, Employee, NavPage } from './types/workiq';

const PAGE_META: Record<
  NavPage,
  { title: string; subtitle: string; showRefresh?: boolean }
> = {
  overview: {
    title: 'Overview',
    subtitle: 'Current shift states across your workforce.',
    showRefresh: true,
  },
  'live-workforce': {
    title: 'Live Workforce',
    subtitle: 'Review recorded shifts and device connectivity.',
    showRefresh: true,
  },
  'employee-timeline': {
    title: 'Employee Timeline',
    subtitle: 'Review the source timestamps and device for recorded attendance events.',
    showRefresh: true,
  },
  'attendance-reports': {
    title: 'Attendance & Reports',
    subtitle: 'Review recorded shifts, breaks, and net work time.',
    showRefresh: true,
  },
  'reports-exports': {
    title: 'Reports & Exports',
    subtitle: 'Run filtered attendance reports and download CSV.',
    showRefresh: true,
  },
  activity: {
    title: 'Activity',
    subtitle: 'Review application and website usage when collection is enabled.',
    showRefresh: true,
  },
  'non-work-activity': {
    title: 'Non-Work Activity',
    subtitle: 'Review intervals recorded with a non-work category.',
    showRefresh: true,
  },
  'policy-alerts': {
    title: 'Policy Alerts',
    subtitle: 'Review policy events when monitoring is enabled.',
    showRefresh: true,
  },
  'away-break-review': {
    title: 'Away & Break Review',
    subtitle: 'Review submitted explanations and recorded breaks.',
    showRefresh: true,
  },
  employees: {
    title: 'Employees',
    subtitle: 'Manage employee access and department assignments.',
    showRefresh: true,
  },
  'departments-shifts': {
    title: 'Departments & Shifts',
    subtitle: 'Manage departments and save shift templates.',
    showRefresh: true,
  },
  devices: {
    title: 'Devices',
    subtitle: 'Enroll employee PCs and review device connectivity.',
    showRefresh: true,
  },
  'policies-classification': {
    title: 'Policies & Classification',
    subtitle: 'Manage versioned application and website rules.',
    showRefresh: true,
  },
  'administration-audit': {
    title: 'Administration & Audit',
    subtitle: 'Review administrator actions and role access.',
    showRefresh: true,
  },
  settings: {
    title: 'Settings',
    subtitle: 'View your account details and change your password.',
    showRefresh: false,
  },
};

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [defaultEmail, setDefaultEmail] = useState('vinod.mishra@bedgetechinc.com');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    apiRequest<{ needsSetup: boolean; defaultEmail: string }>('/api/auth/status', null)
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setDefaultEmail(res.defaultEmail);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const loadSharedLookups = async (authToken: string) => {
    const [depts, emps] = await Promise.all([
      apiRequest<Department[]>('/api/departments', authToken),
      apiRequest<Employee[]>('/api/employees', authToken),
    ]);
    setDepartments(depts);
    setEmployees(emps);
  };

  useEffect(() => {
    if (token) {
      loadSharedLookups(token);
    }
  }, [token, refreshSignal]);

  const handleAuthenticated = (nextToken: string, nextUser: AuthUser) => {
    setNeedsSetup(false);
    setToken(nextToken);
    setUser(nextUser);
    setActivePage('overview');
  };

  const handleSignOut = () => {
    setToken(null);
    setUser(null);
    setDepartments([]);
    setEmployees([]);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#172819] flex items-center justify-center text-white/80 text-sm">
        Loading bEdge WorkIQ...
      </div>
    );
  }

  if (!token || !user) {
    return (
      <LoginView
        needsSetup={needsSetup}
        defaultEmail={defaultEmail}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const meta = PAGE_META[activePage];
  const initials = user.email.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#f6f7f2] text-[#152215]">
      <Sidebar activePage={activePage} onNavigate={setActivePage} onSignOut={handleSignOut} />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-[52px] bg-white border-b border-[#e5e8dd] px-7 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="text-[13px] whitespace-nowrap truncate">
            <span className="text-[#667466]">Workspace</span>
            <span className="mx-1.5 text-[#8d9a8d]">/</span>
            <span className="font-bold text-[#152215]">{meta.title}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-7 h-7 rounded-full bg-[#e6eedc] text-[#284520] text-[11px] font-bold flex items-center justify-center">
              {initials}
            </div>
            <span className="text-[13px] text-[#4c5b4c] whitespace-nowrap">{user.email}</span>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-7 py-6 max-w-[1440px] w-full">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h1 className="text-[28px] font-bold text-[#152215] tracking-tight leading-tight">
                {meta.title}
              </h1>
              <p className="text-[13px] text-[#5c6a5c] mt-1">{meta.subtitle}</p>
            </div>

            {meta.showRefresh && (
              <button
                type="button"
                onClick={() => setRefreshSignal((c) => c + 1)}
                className="h-9 px-3.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] inline-flex items-center gap-2 shrink-0 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            )}
          </div>

          {activePage === 'overview' && (
            <OverviewPage
              token={token}
              refreshSignal={refreshSignal}
              departments={departments}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'live-workforce' && (
            <LiveWorkforcePage
              token={token}
              refreshSignal={refreshSignal}
              departments={departments}
            />
          )}
          {activePage === 'employee-timeline' && (
            <EmployeeTimelinePage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
            />
          )}
          {activePage === 'attendance-reports' && (
            <AttendanceReportsPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              departments={departments}
            />
          )}
          {activePage === 'reports-exports' && (
            <ReportsExportsPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              departments={departments}
            />
          )}
          {activePage === 'activity' && (
            <ActivityInsightsPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              departments={departments}
              mode="activity"
            />
          )}
          {activePage === 'non-work-activity' && (
            <ActivityInsightsPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              departments={departments}
              mode="non-work"
            />
          )}
          {activePage === 'policy-alerts' && (
            <PolicyAlertsPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              departments={departments}
            />
          )}
          {activePage === 'away-break-review' && (
            <AwayReviewPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              departments={departments}
            />
          )}
          {activePage === 'employees' && (
            <EmployeesPage
              token={token}
              refreshSignal={refreshSignal}
              departments={departments}
              onDataChanged={() => setRefreshSignal((c) => c + 1)}
            />
          )}
          {activePage === 'departments-shifts' && (
            <DepartmentsShiftsPage
              token={token}
              refreshSignal={refreshSignal}
              departments={departments}
              onDataChanged={() => setRefreshSignal((c) => c + 1)}
            />
          )}
          {activePage === 'devices' && (
            <DevicesPage
              token={token}
              refreshSignal={refreshSignal}
              employees={employees}
              onDataChanged={() => setRefreshSignal((c) => c + 1)}
            />
          )}
          {activePage === 'policies-classification' && (
            <PoliciesClassificationPage token={token} refreshSignal={refreshSignal} />
          )}
          {activePage === 'administration-audit' && (
            <AdministrationAuditPage token={token} refreshSignal={refreshSignal} />
          )}
          {activePage === 'settings' && <SettingsPage token={token} user={user} />}
        </main>
      </div>
    </div>
  );
}
